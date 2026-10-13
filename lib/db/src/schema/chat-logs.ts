import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const chatLogsTable = pgTable("chat_logs", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  studentMessage: text("student_message").notNull(),
  coachReply: text("coach_reply").notNull(),
  empathyLevel: integer("empathy_level").notNull().default(7),
  empathyStage: integer("empathy_stage").notNull().default(4),
  stageTitle: text("stage_title"),
  goalOrientation: integer("goal_orientation").default(6),
  goal: text("goal"),
  provider: text("provider").notNull().default("built-in"),
  model: text("model"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ChatLog = typeof chatLogsTable.$inferSelect;
export type InsertChatLog = typeof chatLogsTable.$inferInsert;
