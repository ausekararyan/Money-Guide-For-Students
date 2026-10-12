import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const agentSettingsTable = pgTable("agent_settings", {
  id: integer("id").primaryKey(),
  persona: text("persona").notNull(),
  tone: text("tone").notNull(),
  empathy: integer("empathy").notNull(),
  goalOrientation: integer("goal_orientation").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AgentSettings = typeof agentSettingsTable.$inferSelect;
