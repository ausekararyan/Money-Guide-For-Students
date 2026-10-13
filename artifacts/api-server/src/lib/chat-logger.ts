import type { RecordChatInput } from "@workspace/api-zod";
import { db, chatLogsTable, type ChatLog } from "@workspace/db";
import { desc, eq } from "drizzle-orm";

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

const memoryLogs: StoredChatRecord[] = [];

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
      return record;
    }
  } catch (err) {
    // Database connection or table not yet migrated, fall through to memoryLogs
  }

  memoryLogs.unshift(fallbackRecord);
  return fallbackRecord;
}

export async function getRecordedChatLogs(): Promise<StoredChatRecord[]> {
  try {
    const rows = await db
      .select()
      .from(chatLogsTable)
      .orderBy(desc(chatLogsTable.createdAt))
      .limit(500);

    if (rows && rows.length > 0) {
      return rows.map((row: ChatLog) => ({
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
      }));
    }
  } catch (err) {
    // Database not available, use memoryLogs
  }

  return memoryLogs;
}

export async function clearRecordedChatLogs(): Promise<void> {
  memoryLogs.length = 0;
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

  try {
    await db.delete(chatLogsTable).where(eq(chatLogsTable.sessionId, sessionId));
  } catch (err) {
    // Ignore error if table not provisioned
  }
}
