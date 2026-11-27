import type { AgentBehaviorSettingsInput } from "@workspace/api-zod";
import { db, agentSettingsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const singletonId = 1;

export const defaultEmpathyStages: string[] = [
  "Stage 1 — Objective Clarity: State facts directly and neutrally without emotional commentary (e.g. 'A credit score is calculated from payment history and balance ratios.').",
  "Stage 2 — Polite Acknowledgment: Politely acknowledge the student's question or situation (e.g. 'College expenses add up quickly. Let’s look at your monthly income and bills.').",
  "Stage 3 — Emotional Validation: Acknowledge and normalize feelings of financial stress or confusion (e.g. 'It’s completely normal to feel overwhelmed by student debt. You don’t have to solve it all today.').",
  "Stage 4 — Warm Reassurance: Offer warm encouragement that reinforces effort, resilience, and positive steps (e.g. 'Facing your finances head-on takes real courage. You’re taking positive steps just by asking.').",
  "Stage 5 — Deep Compassion & Empowerment: Provide deep, compassionate empowerment and non-judgmental partnership (e.g. 'Money anxiety is heavy, but your worth isn’t defined by your balance. We’ll walk through this together one small step at a time.').",
];

export const defaultAgentSettings: AgentBehaviorSettingsInput = {
  persona: "Penny Didi, an encouraging, street-smart Older Sibling who follows the framework: Reassure first → understand the situation → make a realistic plan → let the student decide.",
  tone: "Caring older sister (didi), warm, plain-spoken, reassuring, and non-judgmental.",
  scopeCoverage: "Student personal finance, budgeting, saving, college expense management, debt basics, and investing concepts.",
  scopeNotCover: "Non-financial questions, medical or legal advice, speculative gambling, or personal loan guarantees.",
  scopeDo: "Provide clear and direct answers, perform exact budget calculations when numbers are provided, and adhere strictly to the selected persona and effort level.",
  handover: "Handover only after the 2nd request of asking for a human agent or switching to a human. On the 1st request, acknowledge and invite them to let the AI coach assist them first, explaining that asking a second time will connect them. On the 2nd request, agree and execute the handover by saying \"I'll handover\" or \"I'll connect you to our human agent\".",
  empathy: 7,
  empathyStages: defaultEmpathyStages,
  goalOrientation: 6,
  goal: "Help students build healthy financial habits and identify their next small money step.",
};

let migrationDone = false;
async function ensureColumnsExist() {
  if (migrationDone) return;
  try {
    await db.execute(sql`
      ALTER TABLE agent_settings ADD COLUMN IF NOT EXISTS scope_coverage TEXT;
      ALTER TABLE agent_settings ADD COLUMN IF NOT EXISTS scope_not_cover TEXT;
      ALTER TABLE agent_settings ADD COLUMN IF NOT EXISTS scope_do TEXT;
      ALTER TABLE agent_settings ADD COLUMN IF NOT EXISTS handover TEXT;
    `);
    migrationDone = true;
  } catch {
    // If running in an environment without direct ALTER TABLE permissions, continue gracefully
  }
}

function toResponse(row: typeof agentSettingsTable.$inferSelect) {
  const hasValidStages = Array.isArray(row.empathyStages) && row.empathyStages.length === 5;
  const isPillarFormat = hasValidStages && typeof (row as any)?.empathyStages[0] === 'string' && (row.empathyStages[0].includes('Unaware Spender') || row.empathyStages[0].includes('Lifestyle Spender'));
  return {
    persona: row.persona,
    tone: row.tone,
    scopeCoverage: row.scopeCoverage ?? defaultAgentSettings.scopeCoverage,
    scopeNotCover: row.scopeNotCover ?? defaultAgentSettings.scopeNotCover,
    scopeDo: row.scopeDo ?? defaultAgentSettings.scopeDo,
    handover: row.handover ?? defaultAgentSettings.handover,
    empathy: row.empathy,
    empathyStages: hasValidStages && !isPillarFormat ? row.empathyStages : defaultEmpathyStages,
    goalOrientation: row.goalOrientation,
    goal: row.goal ?? defaultAgentSettings.goal,
    updatedAt: row.updatedAt.toISOString(),
  };
}


export async function getAgentBehaviorSettings() {
  await ensureColumnsExist();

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
  await ensureColumnsExist();

  const hasValidStages = Array.isArray(settings.empathyStages) && settings.empathyStages.length === 5;
  const isPillarFormat =
    hasValidStages &&
    typeof settings.empathyStages![0] === "string" &&
    (settings.empathyStages![0].includes("Unaware") ||
      settings.empathyStages![0].includes("Spender") ||
      settings.empathyStages![0].includes("spending patterns"));

  const payload = {
    ...settings,
    scopeCoverage: settings.scopeCoverage ?? defaultAgentSettings.scopeCoverage,
    scopeNotCover: settings.scopeNotCover ?? defaultAgentSettings.scopeNotCover,
    scopeDo: settings.scopeDo ?? defaultAgentSettings.scopeDo,
    handover: settings.handover ?? defaultAgentSettings.handover,
    empathyStages: hasValidStages && !isPillarFormat ? settings.empathyStages : defaultEmpathyStages,
  };

  const [row] = await db
    .insert(agentSettingsTable)
    .values({ id: singletonId, ...payload, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: agentSettingsTable.id,
      set: { ...payload, updatedAt: new Date() },
    })
    .returning();

  if (!row) {
    throw new Error("Agent settings update did not return a row.");
  }

  return toResponse(row);
}
