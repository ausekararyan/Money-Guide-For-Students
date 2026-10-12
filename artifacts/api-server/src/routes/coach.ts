import { AskMoneyCoachBody, AskMoneyCoachResponse } from "@workspace/api-zod";
import { Router, type IRouter } from "express";
import { buildAgentSystemPrompt } from "../lib/agent-prompt";
import { getAgentBehaviorSettings } from "../lib/agent-settings";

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

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    req.log.error("OPENAI_API_KEY is not configured");
    res.status(503).json({ error: "Penny’s AI service is not configured yet." });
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
        model: "gpt-5-mini",
        max_completion_tokens: 8192,
        messages: [
          { role: "system", content: buildAgentSystemPrompt(settings) },
          ...parsed.data.messages,
        ],
      }),
      signal: controller.signal,
    });

    if (!completionResponse.ok) {
      req.log.error({ status: completionResponse.status }, "OpenAI money coach request failed");
      res.status(502).json({ error: "Penny couldn’t reach the AI service. Please try again shortly." });
      return;
    }

    const completion = (await completionResponse.json()) as OpenAIChatCompletion;
    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      req.log.error("OpenAI returned an empty money coach response");
      res.status(502).json({ error: "Penny couldn’t prepare a response. Please try again." });
      return;
    }

    res.json(AskMoneyCoachResponse.parse({ reply }));
  } catch (error) {
    req.log.error({ err: error }, "OpenAI money coach request failed");
    res.status(502).json({ error: "Penny couldn’t connect just now. Please try again in a moment." });
  } finally {
    clearTimeout(timeout);
  }
});

export default router;
