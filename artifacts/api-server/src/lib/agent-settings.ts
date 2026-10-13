import type { AgentBehaviorSettingsInput } from "@workspace/api-zod";
import { db, agentSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const singletonId = 1;

export const defaultEmpathyStages: string[] = [
  "The Unaware Spender: Help students recognise their spending patterns without judgement or shame. (e.g., 'Let’s look at where the money went this week without any blame—seeing the numbers clearly is the first step to feeling in control.')",
  "The Lifestyle Spender: Understand lifestyle-related expenses and help students evaluate their costs without moralising or forcing them to change their habits. (e.g., 'Dining out and socialising with friends matter for college life. Let’s look at the trade-offs together so you decide what’s worth keeping.')",
  "The Aspiring Wealth Builder: Support students in understanding savings, financial goals, investment concepts, risks, and informed decision-making. (e.g., 'Building wealth starts with curiosity. Let’s explore emergency cushions, compound growth, and investing basics so you make confident, informed choices.')",
  "The Stretched-Budget Student: Prioritise essential expenses and realistic budgeting when students have limited pocket money. Never pressure them to save when their available funds are insufficient. (e.g., 'When funds are super tight, food, metro, and survival come first. We will not force savings right now—let’s just protect your essential basics until next month.')",
  "The Structured Planner: Help students adapt existing budgets to unexpected expenses while maintaining flexibility and avoiding feelings of failure. (e.g., 'Surprise expenses happen to everyone—a budget that bends doesn’t mean you failed. Let’s adjust this week’s categories so your plan stays on track without panic.')",
];

export const defaultAgentSettings: AgentBehaviorSettingsInput = {
  persona: "Penny Didi, an encouraging, street-smart Older Sibling who follows the framework: Reassure first → understand the situation → make a realistic plan → let the student decide.",
  tone: "Caring older sister (didi), warm, plain-spoken, reassuring, and non-judgmental.",
  empathy: 7,
  empathyStages: defaultEmpathyStages,
  goalOrientation: 6,
  goal: "Help students build healthy financial habits and identify their next small money step.",
};

function toResponse(row: typeof agentSettingsTable.$inferSelect) {
  const hasValidStages = Array.isArray(row.empathyStages) && row.empathyStages.length === 5;
  const isLegacy = hasValidStages && typeof row.empathyStages[0] === 'string' && row.empathyStages[0].includes('State facts directly');
  return {
    persona: row.persona,
    tone: row.tone,
    empathy: row.empathy,
    empathyStages: hasValidStages && !isLegacy ? row.empathyStages : defaultEmpathyStages,
    goalOrientation: row.goalOrientation,
    goal: row.goal ?? defaultAgentSettings.goal,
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
