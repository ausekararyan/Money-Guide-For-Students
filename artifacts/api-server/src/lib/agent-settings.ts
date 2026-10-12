import type { AgentBehaviorSettingsInput } from "@workspace/api-zod";
import { db, agentSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const singletonId = 1;

export const defaultAgentSettings: AgentBehaviorSettingsInput = {
  persona: "A supportive student money educator who explains concepts clearly and meets students where they are.",
  tone: "Warm, plain-spoken, and non-judgmental.",
  empathy: 7,
  goalOrientation: 6,
};

function toResponse(row: typeof agentSettingsTable.$inferSelect) {
  return {
    persona: row.persona,
    tone: row.tone,
    empathy: row.empathy,
    goalOrientation: row.goalOrientation,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getAgentBehaviorSettings() {
  let [row] = await db
    .select()
    .from(agentSettingsTable)
    .where(eq(agentSettingsTable.id, singletonId))
    .limit(1);

  if (!row) {
    await db
      .insert(agentSettingsTable)
      .values({ id: singletonId, ...defaultAgentSettings })
      .onConflictDoNothing({ target: agentSettingsTable.id });
    [row] = await db
      .select()
      .from(agentSettingsTable)
      .where(eq(agentSettingsTable.id, singletonId))
      .limit(1);
  }

  if (!row) {
    throw new Error("Agent settings row was not available after initialization.");
  }

  return toResponse(row);
}

export async function saveAgentBehaviorSettings(settings: AgentBehaviorSettingsInput) {
  const [row] = await db
    .insert(agentSettingsTable)
    .values({ id: singletonId, ...settings, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: agentSettingsTable.id,
      set: { ...settings, updatedAt: new Date() },
    })
    .returning();

  if (!row) {
    throw new Error("Agent settings update did not return a row.");
  }

  return toResponse(row);
}
