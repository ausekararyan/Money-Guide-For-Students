import {
  GetAgentBehaviorSettingsResponse,
  GetRecordedChatsResponse,
  LoginAdminBody,
  LoginAdminResponse,
  UpdateAgentBehaviorSettingsBody,
  UpdateAgentBehaviorSettingsResponse,
} from "@workspace/api-zod";
import { Router, type IRouter, type Request, type Response } from "express";
import {
  clearAdminSessionCookie,
  createAdminSession,
  getAdminPassword,
  isAdminAuthenticated,
  setAdminSessionCookie,
  verifyAdminPassword,
} from "../lib/admin-auth";
import {
  getAgentBehaviorSettings,
  saveAgentBehaviorSettings,
} from "../lib/agent-settings";
import {
  clearRecordedChatLogs,
  deleteRecordedChatSession,
  getRecordedChatLogs,
} from "../lib/chat-logger";

const router: IRouter = Router();
const loginWindowMs = 5 * 60 * 1000;
const maxLoginAttempts = 10;

type LoginWindow = {
  startedAt: number;
  attempts: number;
};

const loginAttempts = new Map<string, LoginWindow>();

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  const current = loginAttempts.get(ip);

  if (!current || now - current.startedAt >= loginWindowMs) {
    loginAttempts.set(ip, { startedAt: now, attempts: 1 });
  } else if (current.attempts >= maxLoginAttempts) {
    return true;
  } else {
    current.attempts += 1;
  }

  if (loginAttempts.size > 1000) {
    for (const [address, window] of loginAttempts) {
      if (now - window.startedAt >= loginWindowMs) {
        loginAttempts.delete(address);
      }
    }
  }

  return false;
}

function requireAdmin(req: Request, res: Response): boolean {
  if (!getAdminPassword()) {
    res.status(503).json({ error: "Admin access is not configured." });
    return false;
  }
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ error: "Please sign in to manage Penny." });
    return false;
  }
  return true;
}

router.post("/admin/login", (req, res): void => {
  const parsed = LoginAdminBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter a valid admin password." });
    return;
  }

  const configuredPassword = getAdminPassword();
  if (!configuredPassword) {
    req.log.error("ADMIN_PASSWORD is not configured");
    res.status(503).json({ error: "Admin access is not configured." });
    return;
  }

  const ip = req.ip ?? "unknown";
  if (isLoginRateLimited(ip)) {
    res.status(429).json({ error: "Too many sign-in attempts. Please wait a few minutes." });
    return;
  }

  if (!verifyAdminPassword(parsed.data.password, configuredPassword)) {
    req.log.warn("Rejected admin sign-in attempt");
    res.status(401).json({ error: "That password did not match." });
    return;
  }

  loginAttempts.delete(ip);
  setAdminSessionCookie(res, createAdminSession(configuredPassword));
  res.json(LoginAdminResponse.parse({ authenticated: true }));
});

router.post("/admin/logout", (_req, res): void => {
  clearAdminSessionCookie(res);
  res.status(204).end();
});

router.get("/admin/settings", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  try {
    const settings = await getAgentBehaviorSettings();
    res.json(GetAgentBehaviorSettingsResponse.parse(settings));
  } catch (error) {
    req.log.error({ err: error }, "Could not load agent behavior settings");
    res.status(503).json({ error: "Penny’s settings are temporarily unavailable." });
  }
});

router.put("/admin/settings", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const parsed = UpdateAgentBehaviorSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ issueCount: parsed.error.issues.length }, "Rejected invalid agent settings");
    res.status(400).json({ error: "Check the persona, tone, and scale values." });
    return;
  }

  try {
    const settings = await saveAgentBehaviorSettings(parsed.data);
    res.json(UpdateAgentBehaviorSettingsResponse.parse(settings));
  } catch (error) {
    req.log.error({ err: error }, "Could not save agent behavior settings");
    res.status(503).json({ error: "Penny’s settings could not be saved. Please try again." });
  }
});

router.get("/admin/chats", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  try {
    const records = await getRecordedChatLogs();
    res.json(GetRecordedChatsResponse.parse({ records }));
  } catch (error) {
    req.log.error({ err: error }, "Could not retrieve recorded chats");
    res.status(500).json({ error: "Could not retrieve recorded chats." });
  }
});

router.delete("/admin/chats", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  try {
    await clearRecordedChatLogs();
    res.status(204).end();
  } catch (error) {
    req.log.error({ err: error }, "Could not clear recorded chats");
    res.status(500).json({ error: "Could not clear recorded chats." });
  }
});

router.delete("/admin/chats/:sessionId", async (req, res): Promise<void> => {
  if (!requireAdmin(req, res)) return;

  const { sessionId } = req.params;
  if (!sessionId) {
    res.status(400).json({ error: "Session ID required" });
    return;
  }

  try {
    await deleteRecordedChatSession(sessionId);
    res.status(204).end();
  } catch (error) {
    req.log.error({ err: error, sessionId }, "Could not delete recorded chat session");
    res.status(500).json({ error: "Could not delete conversation." });
  }
});

export default router;
