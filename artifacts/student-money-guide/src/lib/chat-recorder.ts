import { recordChatTurn as apiRecordChatTurn } from "@workspace/api-client-react";
import { SEED_RECORDED_CHATS } from "./seed-chats";

export interface RecordedChatTurn {
  id: string;
  sessionId: string;
  studentMessage: string;
  coachReply: string;
  empathyLevel: number;
  empathyStage: number;
  stageTitle?: string;
  goalOrientation?: number;
  goal?: string;
  provider: 'gemini' | 'openai' | 'built-in';
  model?: string;
  createdAt: string;
}

export interface RecordedChatSession {
  sessionId: string;
  startedAt: string;
  lastMessageAt: string;
  turns: RecordedChatTurn[];
  primaryEmpathyStage: number;
  provider: string;
  firstQuestion: string;
}

const STORAGE_KEY = "pennywise_recorded_chats";
const SEEDED_KEY = "pennywise_chats_seeded_v_original_386";
const ACTIVE_SESSION_KEY = "pennywise_active_session_id";
const ACTIVE_MESSAGES_KEY = "pennywise_current_chat_session";

export const SYNTHETIC_SESSION_IDS = new Set([
  "sess_ref_framework_5000",
  "sess_pillar1_unaware_spender",
  "sess_pillar2_lifestyle_spender",
  "sess_pillar3_wealth_builder",
  "sess_pillar4_stretched_budget",
  "sess_pillar5_structured_planner",
  "sess_persona_rude_aunty",
  "sess_persona_child",
  "sess_persona_drill_sergeant",
  "sess_persona_sarcastic",
  "sess_domain_offtopic_twist",
  "sess_inactivity_check",
]);

export function isSyntheticTurn(turn: { id?: string; sessionId?: string }): boolean {
  if (turn.id && turn.id.startsWith("seed_turn_")) return true;
  if (turn.sessionId && SYNTHETIC_SESSION_IDS.has(turn.sessionId)) return true;
  return false;
}

/**
 * Get or initialize current conversation session ID
 */
export function getCurrentSessionId(): string {
  try {
    let id = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!id) {
      id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem(ACTIVE_SESSION_KEY, id);
    }
    return id;
  } catch {
    return `sess_${Date.now()}`;
  }
}

/**
 * Start a brand-new conversation session ID
 */
export function startNewChatSession(): string {
  const newId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, newId);
    localStorage.removeItem(ACTIVE_MESSAGES_KEY);
  } catch {}
  return newId;
}

/**
 * Get active message history from local storage for seamless page reloads
 */
export function getSavedActiveMessages(): Array<{ role: 'student' | 'coach'; text: string }> {
  try {
    const raw = localStorage.getItem(ACTIVE_MESSAGES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

/**
 * Save active message history to local storage
 */
export function saveActiveMessages(messages: Array<{ role: 'student' | 'coach'; text: string }>): void {
  try {
    localStorage.setItem(ACTIVE_MESSAGES_KEY, JSON.stringify(messages));
  } catch {}
}

/**
 * Record a single turn (question + answer + context metadata)
 */
export async function recordChatTurn(turn: Omit<RecordedChatTurn, "id" | "createdAt">): Promise<RecordedChatTurn> {
  const fullTurn: RecordedChatTurn = {
    ...turn,
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  // 1. Persist locally to localStorage (offline-safe & permanent)
  try {
    const existing = getRecordedChatTurns();
    existing.unshift(fullTurn);
    // Keep up to 1000 turns locally
    if (existing.length > 1000) {
      existing.length = 1000;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch (err) {
    console.warn("[Penny Recorder] Could not save to localStorage:", err);
  }

  // 2. Dispatch storage event for live UI tab synchronization
  try {
    window.dispatchEvent(new CustomEvent("pennywise:chat-recorded", { detail: fullTurn }));
  } catch {}

  // 3. Sync to API backend if available
  try {
    await apiRecordChatTurn({
      sessionId: fullTurn.sessionId,
      studentMessage: fullTurn.studentMessage,
      coachReply: fullTurn.coachReply,
      empathyLevel: fullTurn.empathyLevel,
      empathyStage: fullTurn.empathyStage,
      stageTitle: fullTurn.stageTitle,
      goalOrientation: fullTurn.goalOrientation,
      goal: fullTurn.goal,
      provider: fullTurn.provider,
      model: fullTurn.model,
    });
  } catch {
    // Ignore backend network failures in local dev
  }

  return fullTurn;
}

/**
 * Retrieve all raw recorded turns from localStorage
 */
export function getRecordedChatTurns(): RecordedChatTurn[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const seedVersion = localStorage.getItem(SEEDED_KEY);

    if (seedVersion === "cleared") {
      return [];
    }

    if (seedVersion === "v_original_386" && raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= SEED_RECORDED_CHATS.length) {
        const clean = parsed.filter((t) => !isSyntheticTurn(t));
        if (clean.length !== parsed.length) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        }
        return clean;
      }
    }

    // Reset strictly to the authentic original 386 records:
    let extraUserTurns: RecordedChatTurn[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const seedIds = new Set(SEED_RECORDED_CHATS.map((s) => s.id));
          extraUserTurns = parsed.filter(
            (t) => !isSyntheticTurn(t) && !seedIds.has(t.id) && String(t.id).startsWith("chat_turn_user_")
          );
        }
      } catch {}
    }

    const cleanList = [...extraUserTurns, ...SEED_RECORDED_CHATS.filter((t) => !isSyntheticTurn(t))];
    cleanList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanList));
    localStorage.setItem(SEEDED_KEY, "v_original_386");
    return cleanList;
  } catch {}
  return [...SEED_RECORDED_CHATS.filter((t) => !isSyntheticTurn(t))];
}

/**
 * Group recorded chat turns into distinct conversation sessions
 */
export function getRecordedChatSessions(): RecordedChatSession[] {
  const turns = getRecordedChatTurns();
  const sessionMap = new Map<string, RecordedChatTurn[]>();

  for (const turn of turns) {
    const list = sessionMap.get(turn.sessionId) || [];
    list.push(turn);
    sessionMap.set(turn.sessionId, list);
  }

  const sessions: RecordedChatSession[] = [];
  for (const [sessionId, sessionTurns] of sessionMap.entries()) {
    // Sort turns chronologically
    sessionTurns.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const firstTurn = sessionTurns[0];
    const lastTurn = sessionTurns[sessionTurns.length - 1];

    sessions.push({
      sessionId,
      startedAt: firstTurn.createdAt,
      lastMessageAt: lastTurn.createdAt,
      turns: sessionTurns,
      primaryEmpathyStage: lastTurn.empathyStage,
      provider: lastTurn.provider,
      firstQuestion: firstTurn.studentMessage,
    });
  }

  // Sort sessions newest first
  sessions.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  return sessions;
}

/**
 * Clear all recorded chat logs
 */
export function clearAllRecordedChats(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "[]");
    localStorage.setItem(SEEDED_KEY, "cleared");
    localStorage.removeItem(ACTIVE_MESSAGES_KEY);
    window.dispatchEvent(new CustomEvent("pennywise:chat-recorded", { detail: null }));
  } catch {}
}

/**
 * Delete a specific individual conversation session
 */
export function deleteRecordedChatSession(sessionId: string): void {
  try {
    const existing = getRecordedChatTurns();
    const remaining = existing.filter((t) => t.sessionId !== sessionId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));

    const activeId = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (activeId === sessionId) {
      localStorage.removeItem(ACTIVE_MESSAGES_KEY);
      startNewChatSession();
    }

    window.dispatchEvent(new CustomEvent("pennywise:chat-recorded", { detail: null }));
  } catch (err) {
    console.warn("[Penny Recorder] Could not delete session:", err);
  }
}

/**
 * Export transcripts as downloadable JSON
 */
export function exportChatsAsJSON(): string {
  const sessions = getRecordedChatSessions();
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: "Pennywise - Student Money Guide",
      totalSessions: sessions.length,
      totalTurns: sessions.reduce((acc, s) => acc + s.turns.length, 0),
      sessions,
    },
    null,
    2,
  );
}

/**
 * Export transcripts as CSV format
 */
export function exportChatsAsCSV(): string {
  const turns = getRecordedChatTurns();
  const header = [
    "Timestamp",
    "Session ID",
    "Student Message",
    "Penny Reply",
    "Empathy Level",
    "Empathy Stage",
    "Provider",
    "Model",
    "Goal Orientation",
    "Goal",
  ];

  const rows = turns.map((t) => [
    `"${t.createdAt}"`,
    `"${t.sessionId}"`,
    `"${(t.studentMessage || "").replace(/"/g, '""')}"`,
    `"${(t.coachReply || "").replace(/"/g, '""')}"`,
    t.empathyLevel,
    t.empathyStage,
    `"${t.provider}"`,
    `"${t.model || ""}"`,
    t.goalOrientation ?? "",
    `"${(t.goal || "").replace(/"/g, '""')}"`,
  ]);

  return [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
