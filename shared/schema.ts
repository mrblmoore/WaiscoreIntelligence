import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  isGuest: boolean("is_guest").default(false),
  lastTestDate: timestamp("last_test_date"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const assessmentSessions = pgTable("assessment_sessions", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull().unique(),
  userId: integer("user_id").references(() => users.id),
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
  occupation: z.string().min(1),
  nativeLanguages: z.string().min(1),
  culturalBackground: z.string().optional(),
  conditions: z.object({
    none: z.boolean().default(false),
    adhd: z.boolean().default(false),
    asd: z.boolean().default(false),
    anxiety: z.boolean().default(false),
    tbi: z.boolean().default(false),
    dyslexia: z.boolean().default(false),
    epilepsy: z.boolean().default(false),
    other: z.boolean().default(false),
  }),
  otherConditions: z.string().optional(),
  learningHistory: z.object({
    giftedProgram: z.boolean().default(false),
    iep: z.boolean().default(false),
    previousTesting: z.boolean().default(false),
  }),
  workstyle: z.object({
    teamwork: z.enum(["independent", "team", "mixed"]),
    thinking: z.enum(["creative", "analytical", "mixed"]),
    approach: z.enum(["hands_on", "abstract", "mixed"]),
  }),
  lifestyle: z.object({
    sleepQuality: z.enum(["excellent", "good", "fair", "poor"]),
    sleepHours: z.number().min(3).max(12),
    substances: z.object({
      none: z.boolean().default(false),
      stimulants: z.boolean().default(false),
      antidepressants: z.boolean().default(false),
      sleep_meds: z.boolean().default(false),
      other: z.boolean().default(false),
    }),
    substanceDetails: z.string().optional(),
    exercise: z.enum(["daily", "weekly", "monthly", "rarely", "never"]),
    diet: z.enum(["excellent", "good", "fair", "poor"]),
  }),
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
    name: "Short-Form Assessment", 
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
    name: "Full Assessment", 
    questions: 180, 
    reliability: "High (~±5 IQ pts)", 
    useCase: "High-fidelity profiling",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning", "sustained_attention", "decision_making", "auditory_discrimination", "cognitive_flexibility", "emotional_regulation"],
    questionsPerSubtest: 10
  },
  clinical: { 
    name: "Clinical Gold Standard", 
    questions: 216, 
    reliability: "Very high (±3 IQ pts)", 
    useCase: "Legal, diagnostic, professional",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning", "sustained_attention", "decision_making", "auditory_discrimination", "cognitive_flexibility", "emotional_regulation"],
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
  email: true,
  password: true,
  isGuest: true,
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
});

export type ParticipantInfo = z.infer<typeof participantInfoSchema>;
export type InsertAssessmentSession = z.infer<typeof insertAssessmentSessionSchema>;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type AssessmentSession = typeof assessmentSessions.$inferSelect;
export type Question = typeof questions.$inferSelect;

export const SUBTESTS = [
  { name: "vocabulary", domain: "Verbal Comprehension", timeLimit: 35 },
  { name: "similarities", domain: "Verbal Comprehension", timeLimit: 35 },
  { name: "comprehension", domain: "Verbal Comprehension", timeLimit: 95 },
  { name: "arithmetic", domain: "Working Memory", timeLimit: 65 },
  { name: "digit_span", domain: "Working Memory", timeLimit: 125 },
  { name: "letter_number_sequencing", domain: "Working Memory", timeLimit: 35 },
  { name: "logic_sequences", domain: "Perceptual Reasoning", timeLimit: 95 },
  { name: "pattern_completion", domain: "Perceptual Reasoning", timeLimit: 95 },
  { name: "figure_weights", domain: "Perceptual Reasoning", timeLimit: 65 },
  { name: "symbol_search", domain: "Processing Speed", timeLimit: 20 },
  { name: "coding", domain: "Processing Speed", timeLimit: 17 },
  { name: "visual_puzzles", domain: "Perceptual Reasoning", timeLimit: 50 },
  { name: "matrix_reasoning", domain: "Perceptual Reasoning", timeLimit: 65 },
  // New advanced subtests
  { name: "sustained_attention", domain: "Attention & Vigilance", timeLimit: 300 }, // 5 minutes
  { name: "decision_making", domain: "Executive Function", timeLimit: 120 },
  { name: "auditory_discrimination", domain: "Auditory Processing", timeLimit: 45 },
  { name: "cognitive_flexibility", domain: "Executive Function", timeLimit: 90 },
  { name: "emotional_regulation", domain: "Social Cognition", timeLimit: 60 },
] as const;

export type SubtestName = typeof SUBTESTS[number]["name"];
