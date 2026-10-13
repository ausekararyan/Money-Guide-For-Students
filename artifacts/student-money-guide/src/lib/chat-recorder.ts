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
const SEEDED_KEY = "pennywise_chats_seeded_v2";
const ACTIVE_SESSION_KEY = "pennywise_active_session_id";
const ACTIVE_MESSAGES_KEY = "pennywise_current_chat_session";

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
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        if (seedVersion === "cleared" && parsed.length === 0) {
          return [];
        }
        if (seedVersion === "v2" && parsed.length >= SEED_RECORDED_CHATS.length) {
          return parsed;
        }

        // If from older seed or missing turns, merge so all 193 original chats are present without losing newer turns
        const existingIds = new Set(parsed.map((p: any) => p.id));
        const missingFromSeed = SEED_RECORDED_CHATS.filter((s) => !existingIds.has(s.id));
        const combined = [...parsed, ...missingFromSeed];
        combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
        localStorage.setItem(SEEDED_KEY, "v2");
        return combined;
      }
    }

    // Fresh visit: initialize with all 193 pre-recorded conversations
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_RECORDED_CHATS));
    localStorage.setItem(SEEDED_KEY, "v2");
    return [...SEED_RECORDED_CHATS];
  } catch {}
  return [...SEED_RECORDED_CHATS];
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
