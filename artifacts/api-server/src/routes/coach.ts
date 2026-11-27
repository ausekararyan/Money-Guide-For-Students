import {
  AskMoneyCoachBody,
  AskMoneyCoachResponse,
  RecordChatTurnBody,
  RecordChatTurnResponse,
} from "@workspace/api-zod";
import { Router, type IRouter } from "express";
import { buildAgentSystemPrompt } from "../lib/agent-prompt";
import { getAgentBehaviorSettings } from "../lib/agent-settings";
import { generateCoachResponse, getEmpathyStageIndex, sanitizeCoachReply, isHandoverRequest } from "../lib/coach-engine";
import { logChatTurn } from "../lib/chat-logger";

const router: IRouter = Router();

type OpenAIChatCompletion = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

type VisitorWindow = {
  startedAt: number;
  requests: number;
};

const requestsByIp = new Map<string, VisitorWindow>();
const rateWindowMs = 60_000;
const maxRequestsPerWindow = 40;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const visitor = requestsByIp.get(ip);

  if (!visitor || now - visitor.startedAt >= rateWindowMs) {
    requestsByIp.set(ip, { startedAt: now, requests: 1 });
  } else if (visitor.requests >= maxRequestsPerWindow) {
    return true;
  } else {
    visitor.requests += 1;
  }

  if (requestsByIp.size > 1000) {
    for (const [address, window] of requestsByIp) {
      if (now - window.startedAt >= rateWindowMs) {
        requestsByIp.delete(address);
      }
    }
  }

  return false;
}

router.post("/coach/chat", async (req, res): Promise<void> => {
  const parsed = AskMoneyCoachBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ issueCount: parsed.error.issues.length }, "Rejected invalid money coach request");
    res.status(400).json({ error: "Please send a valid money question." });
    return;
  }

  if (parsed.data.messages.at(-1)?.role !== "user") {
    res.status(400).json({ error: "The latest message must be a question from you." });
    return;
  }

  if (isRateLimited(req.ip ?? "unknown")) {
    res.status(429).json({ error: "Penny is getting a lot of questions. Please try again shortly." });
    return;
  }

  let settings;
  try {
    settings = await getAgentBehaviorSettings();
  } catch (error) {
    req.log.error({ err: error }, "Could not load agent behavior settings for chat");
    res.status(503).json({ error: "Penny’s settings are temporarily unavailable." });
    return;
  }

  // Merge any active settings sent from client
  const clientSettings = (req.body as any)?.settings;
  if (clientSettings && typeof clientSettings === 'object') {
    settings = {
      ...settings,
      ...clientSettings,
    };
  }

  const userQuestion = parsed.data.messages.at(-1)?.content ?? "";
  const priorHistory = parsed.data.messages.slice(0, -1);
  const apiKey = (clientSettings?.apiKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY)?.trim();
  const isGemini = apiKey?.startsWith('AIza') || clientSettings?.apiProvider === 'gemini';

  // 1. Intercept handover intent deterministically across all engines (requires 2 requests before agreeing)
  if (isHandoverRequest(userQuestion)) {
    const reply = sanitizeCoachReply(generateCoachResponse(userQuestion, settings, priorHistory));
    res.json(AskMoneyCoachResponse.parse({ reply }));
    return;
  }

  if (!apiKey) {
    const reply = sanitizeCoachReply(generateCoachResponse(userQuestion, settings, priorHistory));
    res.json(AskMoneyCoachResponse.parse({ reply }));
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  const lengthPref = (settings as any).responseLength || 'medium';
  const maxTokensLimit = lengthPref === 'short' ? 110 : lengthPref === 'detailed' ? 320 : 180;

  try {
    if (isGemini) {
      const geminiPrompt = buildAgentSystemPrompt(settings);
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const geminiRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: geminiPrompt }] },
          contents: parsed.data.messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig: {
            maxOutputTokens: maxTokensLimit,
            temperature: 0.65,
          },
        }),
        signal: controller.signal,
      });

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const text = geminiData as any.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          res.json(AskMoneyCoachResponse.parse({ reply: sanitizeCoachReply(text) }));
          return;
        }
      }
    } else {
      const completionResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          max_tokens: maxTokensLimit,
          temperature: 0.65,
          messages: [
            { role: "system", content: buildAgentSystemPrompt(settings) },
            ...parsed.data.messages,
          ],
        }),
        signal: controller.signal,
      });

      if (completionResponse.ok) {
        const completion = (await completionResponse.json()) as OpenAIChatCompletion;
        const reply = completion.choices?.[0]?.message?.content?.trim();
        if (reply) {
          res.json(AskMoneyCoachResponse.parse({ reply: sanitizeCoachReply(reply) }));
          return;
        }
      }
    }

    const reply = sanitizeCoachReply(generateCoachResponse(userQuestion, settings, priorHistory));
    res.json(AskMoneyCoachResponse.parse({ reply }));
  } catch (error) {
    req.log.warn({ err: error }, "LLM request errored, using coach engine");
    const reply = sanitizeCoachReply(generateCoachResponse(userQuestion, settings, priorHistory));
    res.json(AskMoneyCoachResponse.parse({ reply }));
  } finally {
    clearTimeout(timeout);
  }
});

router.get("/coach/settings", async (_req, res): Promise<void> => {
  try {
    const settings = await getAgentBehaviorSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: "Penny’s settings are temporarily unavailable." });
  }
});

router.post("/coach/record", async (req, res): Promise<void> => {
  const parsed = RecordChatTurnBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid chat record payload." });
    return;
  }

  try {
    const record = await logChatTurn(parsed.data);
    res.json(RecordChatTurnResponse.parse({ recorded: true, id: record.id }));
  } catch (error) {
    req.log.error({ err: error }, "Failed to record chat turn");
    res.status(500).json({ error: "Could not record chat turn." });
  }
});

export default router;
