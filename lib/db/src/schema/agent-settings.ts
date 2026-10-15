import { integer, json, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const agentSettingsTable = pgTable("agent_settings", {
  id: integer("id").primaryKey(),
  persona: text("persona").notNull(),
  tone: text("tone").notNull(),
  empathy: integer("empathy").notNull(),
  empathyStages: json("empathy_stages").$type<string[]>(),
  goalOrientation: integer("goal_orientation").notNull(),
  goal: text("goal").notNull().default("Help students build healthy financial habits and identify their next small money step."),
  scopeCoverage: text("scope_coverage"),
  scopeNotCover: text("scope_not_cover"),
  scopeDo: text("scope_do"),
  handover: text("handover"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AgentSettings = typeof agentSettingsTable.$inferSelect;
