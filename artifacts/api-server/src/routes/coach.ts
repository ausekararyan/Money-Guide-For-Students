import {
  AskMoneyCoachBody,
  AskMoneyCoachResponse,
  RecordChatTurnBody,
  RecordChatTurnResponse,
} from "@workspace/api-zod";
import { Router, type IRouter } from "express";
import { buildAgentSystemPrompt } from "../lib/agent-prompt";
import { getAgentBehaviorSettings } from "../lib/agent-settings";
import { generateCoachResponse, getEmpathyStageIndex } from "../lib/coach-engine";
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

  const userQuestion = parsed.data.messages.at(-1)?.content ?? "";
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    const reply = generateCoachResponse(userQuestion, settings);
    res.json(AskMoneyCoachResponse.parse({ reply }));
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const completionResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_completion_tokens: 8192,
        messages: [
          { role: "system", content: buildAgentSystemPrompt(settings) },
          ...parsed.data.messages,
        ],
      }),
      signal: controller.signal,
    });

    if (!completionResponse.ok) {
      req.log.warn({ status: completionResponse.status }, "OpenAI money coach request failed, using coach engine");
      const reply = generateCoachResponse(userQuestion, settings);
      res.json(AskMoneyCoachResponse.parse({ reply }));
      return;
    }

    const completion = (await completionResponse.json()) as OpenAIChatCompletion;
    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      const fallbackReply = generateCoachResponse(userQuestion, settings);
      res.json(AskMoneyCoachResponse.parse({ reply: fallbackReply }));
      return;
    }

    res.json(AskMoneyCoachResponse.parse({ reply }));
  } catch (error) {
    req.log.warn({ err: error }, "OpenAI money coach request errored, using coach engine");
    const reply = generateCoachResponse(userQuestion, settings);
    res.json(AskMoneyCoachResponse.parse({ reply }));
  } finally {
    clearTimeout(timeout);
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
