import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const assessmentSessions = pgTable("assessment_sessions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull().unique(),
  participantInfo: jsonb("participant_info").notNull(),
  currentSubtest: text("current_subtest"),
  currentQuestionIndex: integer("current_question_index").default(0),
  subtestResponses: jsonb("subtest_responses").default({}),
  scores: jsonb("scores"),
  isCompleted: boolean("is_completed").default(false),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  subtest: text("subtest").notNull(),
  questionData: jsonb("question_data").notNull(),
  userResponse: text("user_response"),
  aiAnalysis: jsonb("ai_analysis"),
  score: integer("score"),
  timeSpent: integer("time_spent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Zod schemas
export const participantInfoSchema = z.object({
  age: z.number().min(18).max(100),
  education: z.enum([
    "less_than_high_school",
    "high_school", 
    "some_college",
    "associates",
    "bachelors",
    "masters",
    "doctorate"
  ]),
  nativeLanguages: z.string().min(1),
  culturalBackground: z.string().optional(),
  conditions: z.object({
    none: z.boolean().default(false),
    adhd: z.boolean().default(false),
    dyslexia: z.boolean().default(false),
    anxiety: z.boolean().default(false),
    other: z.boolean().default(false),
  }),
  otherConditions: z.string().optional(),
  testLength: z.enum(["very_short", "short", "extended", "full", "clinical"]).default("full"),
});

export const TEST_CONFIGURATIONS = {
  very_short: { 
    name: "Very Short Screener", 
    questions: 25, 
    reliability: "Low (~±15 IQ pts)", 
    useCase: "Quick triage",
    subtests: ["vocabulary", "similarities", "arithmetic", "digit_span", "logic_sequences"],
    questionsPerSubtest: 5
  },
  short: { 
    name: "Short-Form WAIS", 
    questions: 48, 
    reliability: "Moderate (~±7 IQ pts)", 
    useCase: "Educational/career assessment",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "symbol_search"],
    questionsPerSubtest: 6
  },
  extended: { 
    name: "Extended Assessment", 
    questions: 78, 
    reliability: "Good (~±6 IQ pts)", 
    useCase: "Comprehensive profiling",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning"],
    questionsPerSubtest: 6
  },
  full: { 
    name: "Full Test", 
    questions: 130, 
    reliability: "High (~±5 IQ pts)", 
    useCase: "High-fidelity profiling",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning"],
    questionsPerSubtest: 10
  },
  clinical: { 
    name: "Clinical Gold Standard", 
    questions: 156, 
    reliability: "Very high (±3 IQ pts)", 
    useCase: "Legal, diagnostic, Mensa-level",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning"],
    questionsPerSubtest: 12
  }
} as const;

export const insertAssessmentSessionSchema = createInsertSchema(assessmentSessions).omit({
  id: true,
  startedAt: true,
  completedAt: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type ParticipantInfo = z.infer<typeof participantInfoSchema>;
export type InsertAssessmentSession = z.infer<typeof insertAssessmentSessionSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type AssessmentSession = typeof assessmentSessions.$inferSelect;
export type Question = typeof questions.$inferSelect;

export const SUBTESTS = [
  { name: "vocabulary", domain: "Verbal Comprehension", timeLimit: 30 },
  { name: "similarities", domain: "Verbal Comprehension", timeLimit: 30 },
  { name: "comprehension", domain: "Verbal Comprehension", timeLimit: 90 },
  { name: "arithmetic", domain: "Working Memory", timeLimit: 60 },
  { name: "digit_span", domain: "Working Memory", timeLimit: 120 },
  { name: "letter_number_sequencing", domain: "Working Memory", timeLimit: 30 },
  { name: "logic_sequences", domain: "Perceptual Reasoning", timeLimit: 90 },
  { name: "pattern_completion", domain: "Perceptual Reasoning", timeLimit: 90 },
  { name: "figure_weights", domain: "Perceptual Reasoning", timeLimit: 60 },
  { name: "symbol_search", domain: "Processing Speed", timeLimit: 15 },
  { name: "coding", domain: "Processing Speed", timeLimit: 12 },
  { name: "visual_puzzles", domain: "Perceptual Reasoning", timeLimit: 45 },
  { name: "matrix_reasoning", domain: "Perceptual Reasoning", timeLimit: 60 },
] as const;

export type SubtestName = typeof SUBTESTS[number]["name"];
