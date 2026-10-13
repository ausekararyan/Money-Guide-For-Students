import fs from "fs";
import path from "path";
import type { RecordChatInput } from "@workspace/api-zod";
import { db, chatLogsTable, type ChatLog } from "@workspace/db";
import { desc, eq, inArray } from "drizzle-orm";
import { SEED_STORED_CHAT_RECORDS } from "./seed-chats";

export interface StoredChatRecord {
  id: string;
  sessionId: string;
  studentMessage: string;
  coachReply: string;
  empathyLevel: number;
  empathyStage: number;
  stageTitle?: string;
  goalOrientation?: number;
  goal?: string;
  provider: string;
  model?: string;
  createdAt: string;
}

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

function resolveDataFilePath(): string {
  const possiblePaths = [
    path.resolve(process.cwd(), "artifacts/api-server/data/recorded-chats.json"),
    path.resolve(process.cwd(), "data/recorded-chats.json"),
    path.resolve(__dirname, "../../data/recorded-chats.json"),
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }

  const target = possiblePaths[0];
  try {
    const dir = path.dirname(target);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {}
  return target;
}

function loadPersistedChatLogs(): StoredChatRecord[] {
  const filePath = resolveDataFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const clean = parsed.filter((r) => !isSyntheticTurn(r));
        if (clean.length > 0) return clean;
      }
    }
  } catch (err) {
    console.warn("[Penny ChatLogger] Could not read persisted file:", err);
  }

  // Fallback to the authentic 193 original records
  return SEED_STORED_CHAT_RECORDS.filter((r) => !isSyntheticTurn(r));
}

function persistChatLogs(records: StoredChatRecord[]): void {
  const filePath = resolveDataFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const clean = records.filter((r) => !isSyntheticTurn(r));
    fs.writeFileSync(filePath, JSON.stringify(clean, null, 2), "utf-8");
  } catch (err) {
    console.warn("[Penny ChatLogger] Could not persist chat logs to disk:", err);
  }
}

// In-memory cache loaded with only original 193 recorded chats
const memoryLogs: StoredChatRecord[] = loadPersistedChatLogs();

// Clean out any synthetic records from DB if database is connected
setTimeout(async () => {
  try {
    const syntheticArray = Array.from(SYNTHETIC_SESSION_IDS);
    await db.delete(chatLogsTable).where(inArray(chatLogsTable.sessionId, syntheticArray));
  } catch {}
}, 2000);

export async function logChatTurn(input: RecordChatInput): Promise<StoredChatRecord> {
  const fallbackRecord: StoredChatRecord = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    sessionId: input.sessionId,
    studentMessage: input.studentMessage,
    coachReply: input.coachReply,
    empathyLevel: input.empathyLevel,
    empathyStage: input.empathyStage,
    stageTitle: input.stageTitle,
    goalOrientation: input.goalOrientation,
    goal: input.goal,
    provider: input.provider,
    model: input.model,
    createdAt: new Date().toISOString(),
  };

  try {
    const [row] = await db
      .insert(chatLogsTable)
      .values({
        sessionId: input.sessionId,
        studentMessage: input.studentMessage,
        coachReply: input.coachReply,
        empathyLevel: input.empathyLevel,
        empathyStage: input.empathyStage,
        stageTitle: input.stageTitle,
        goalOrientation: input.goalOrientation,
        goal: input.goal,
        provider: input.provider,
        model: input.model,
        createdAt: new Date(),
      })
      .returning();

    if (row) {
      const record: StoredChatRecord = {
        id: String(row.id),
        sessionId: row.sessionId,
        studentMessage: row.studentMessage,
        coachReply: row.coachReply,
        empathyLevel: row.empathyLevel,
        empathyStage: row.empathyStage,
        stageTitle: row.stageTitle ?? undefined,
        goalOrientation: row.goalOrientation ?? undefined,
        goal: row.goal ?? undefined,
        provider: row.provider,
        model: row.model ?? undefined,
        createdAt: row.createdAt.toISOString(),
      };
      memoryLogs.unshift(record);
      persistChatLogs(memoryLogs);
      return record;
    }
  } catch (err) {
    // Database connection or table not yet migrated, fall through to memoryLogs
  }

  memoryLogs.unshift(fallbackRecord);
  persistChatLogs(memoryLogs);
  return fallbackRecord;
}

export async function getRecordedChatLogs(): Promise<StoredChatRecord[]> {
  const mergedMap = new Map<string, StoredChatRecord>();

  // Include only authentic memory logs
  for (const log of memoryLogs) {
    if (!isSyntheticTurn(log)) {
      mergedMap.set(log.id, log);
    }
  }

  try {
    const rows = await db
      .select()
      .from(chatLogsTable)
      .orderBy(desc(chatLogsTable.createdAt))
      .limit(1000);

    if (rows && rows.length > 0) {
      for (const row of rows as ChatLog[]) {
        if (!isSyntheticTurn({ id: String(row.id), sessionId: row.sessionId })) {
          mergedMap.set(String(row.id), {
            id: String(row.id),
            sessionId: row.sessionId,
            studentMessage: row.studentMessage,
            coachReply: row.coachReply,
            empathyLevel: row.empathyLevel,
            empathyStage: row.empathyStage,
            stageTitle: row.stageTitle ?? undefined,
            goalOrientation: row.goalOrientation ?? undefined,
            goal: row.goal ?? undefined,
            provider: row.provider,
            model: row.model ?? undefined,
            createdAt: row.createdAt.toISOString(),
          });
        }
      }
    }
  } catch (err) {
    // Database not available, use memoryLogs
  }

  const result = Array.from(mergedMap.values());
  result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return result;
}

export async function clearRecordedChatLogs(): Promise<void> {
  memoryLogs.length = 0;
  persistChatLogs(memoryLogs);
  try {
    await db.delete(chatLogsTable);
  } catch (err) {
    // Ignore error if table not provisioned
  }
}

export async function deleteRecordedChatSession(sessionId: string): Promise<void> {
  const filtered = memoryLogs.filter((m) => m.sessionId !== sessionId);
  memoryLogs.length = 0;
  memoryLogs.push(...filtered);
  persistChatLogs(memoryLogs);

  try {
    await db.delete(chatLogsTable).where(eq(chatLogsTable.sessionId, sessionId));
  } catch (err) {
    // Ignore error if table not provisioned
  }
}
