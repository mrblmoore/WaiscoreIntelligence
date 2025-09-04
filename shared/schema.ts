import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  isGuest: boolean("is_guest").default(false),
  preferredLanguage: text("preferred_language").default("en"),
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
  age: z.number().min(6).max(100),
  preferredLanguage: z.enum(["en", "es", "hi", "pt", "zh", "fr", "de", "ar", "sw"]).default("en"),
  education: z.enum([
    "elementary",
    "middle_school",
    "less_than_high_school",
    "high_school", 
    "some_college",
    "associates",
    "bachelors",
    "masters",
    "doctorate"
  ]),
  occupation: z.string().optional().default(""),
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
  testType: z.enum(["adult", "child"]).optional(), // Auto-determined by age
});

// Adult Test Configurations (Ages 16+) - WAIS-V Style
export const ADULT_TEST_CONFIGURATIONS = {
  very_short: { 
    name: "Very Short Screener", 
    questions: 25, 
    reliability: "Low (~±15 IQ pts)", 
    useCase: "Quick triage",
    subtests: ["vocabulary", "similarities", "arithmetic", "digit_span", "logic_sequences"],
    questionsPerSubtest: 5,
    ageRange: "16+"
  },
  short: { 
    name: "Short-Form Assessment", 
    questions: 48, 
    reliability: "Moderate (~±7 IQ pts)", 
    useCase: "Educational/career assessment",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "symbol_search"],
    questionsPerSubtest: 6,
    ageRange: "16+"
  },
  extended: { 
    name: "Extended Assessment", 
    questions: 78, 
    reliability: "Good (~±6 IQ pts)", 
    useCase: "Comprehensive profiling",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning"],
    questionsPerSubtest: 6,
    ageRange: "16+"
  },
  full: { 
    name: "Full Assessment", 
    questions: 180, 
    reliability: "High (~±5 IQ pts)", 
    useCase: "High-fidelity profiling",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning", "sustained_attention", "decision_making", "auditory_discrimination", "cognitive_flexibility", "emotional_regulation"],
    questionsPerSubtest: 10,
    ageRange: "16+"
  },
  clinical: { 
    name: "Clinical Gold Standard", 
    questions: 216, 
    reliability: "Very high (±3 IQ pts)", 
    useCase: "Legal, diagnostic, professional",
    subtests: ["vocabulary", "similarities", "comprehension", "arithmetic", "digit_span", "letter_number_sequencing", "logic_sequences", "pattern_completion", "figure_weights", "symbol_search", "coding", "visual_puzzles", "matrix_reasoning", "sustained_attention", "decision_making", "auditory_discrimination", "cognitive_flexibility", "emotional_regulation"],
    questionsPerSubtest: 12,
    ageRange: "16+"
  }
} as const;

// Child Test Configurations (Ages 6-15) - WISC-V Style
export const CHILD_TEST_CONFIGURATIONS = {
  short: { 
    name: "Short Child Assessment", 
    questions: 30, 
    reliability: "Moderate (~±8 IQ pts)", 
    useCase: "Educational screening",
    subtests: ["child_vocabulary", "child_similarities", "child_arithmetic", "child_digit_span", "child_block_design", "child_coding"],
    questionsPerSubtest: 5,
    ageRange: "6-15"
  },
  full: { 
    name: "Full Child Assessment", 
    questions: 60, 
    reliability: "High (~±6 IQ pts)", 
    useCase: "Comprehensive child profiling",
    subtests: ["child_vocabulary", "child_similarities", "child_comprehension", "child_arithmetic", "child_digit_span", "child_letter_number", "child_block_design", "child_visual_puzzles", "child_matrix_reasoning", "child_coding", "child_symbol_search", "child_picture_concepts"],
    questionsPerSubtest: 5,
    ageRange: "6-15"
  },
  clinical: { 
    name: "Clinical Child Assessment", 
    questions: 84, 
    reliability: "Very high (~±4 IQ pts)", 
    useCase: "Clinical diagnosis and evaluation",
    subtests: ["child_vocabulary", "child_similarities", "child_comprehension", "child_arithmetic", "child_digit_span", "child_letter_number", "child_block_design", "child_visual_puzzles", "child_matrix_reasoning", "child_coding", "child_symbol_search", "child_picture_concepts"],
    questionsPerSubtest: 7,
    ageRange: "6-15"
  }
} as const;

// Legacy export for backward compatibility
export const TEST_CONFIGURATIONS = ADULT_TEST_CONFIGURATIONS;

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

// Adult Subtests (Ages 16+) - WAIS-V Style
export const ADULT_SUBTESTS = [
  { name: "vocabulary", domain: "Verbal Comprehension", timeLimit: 60, description: "Define vocabulary words", ageRange: "16+" },
  { name: "similarities", domain: "Verbal Comprehension", timeLimit: 60, description: "Explain how two concepts are alike", ageRange: "16+" },
  { name: "comprehension", domain: "Verbal Comprehension", timeLimit: 120, description: "Answer questions about social situations and concepts", ageRange: "16+" },
  { name: "arithmetic", domain: "Working Memory", timeLimit: 60, description: "Solve math problems mentally", ageRange: "16+" },
  { name: "digit_span", domain: "Working Memory", timeLimit: 30, description: "Repeat number sequences forwards and backwards", ageRange: "16+" },
  { name: "letter_number_sequencing", domain: "Working Memory", timeLimit: 60, description: "Repeat mixed sequences in order", ageRange: "16+" },
  { name: "logic_sequences", domain: "Perceptual Reasoning", timeLimit: 90, description: "Complete logical sequences and patterns", ageRange: "16+" },
  { name: "pattern_completion", domain: "Perceptual Reasoning", timeLimit: 60, description: "Complete visual patterns", ageRange: "16+" },
  { name: "figure_weights", domain: "Perceptual Reasoning", timeLimit: 90, description: "Balance scale reasoning problems", ageRange: "16+" },
  { name: "symbol_search", domain: "Processing Speed", timeLimit: 120, description: "Search for symbols in arrays", ageRange: "16+" },
  { name: "coding", domain: "Processing Speed", timeLimit: 120, description: "Code symbols according to a key", ageRange: "16+" },
  { name: "visual_puzzles", domain: "Perceptual Reasoning", timeLimit: 90, description: "Analyze and construct visual puzzles", ageRange: "16+" },
  { name: "matrix_reasoning", domain: "Perceptual Reasoning", timeLimit: 90, description: "Complete visual matrices", ageRange: "16+" },
  // New advanced subtests
  { name: "sustained_attention", domain: "Attention & Vigilance", timeLimit: 300, description: "Maintain focus over extended periods", ageRange: "16+" },
  { name: "decision_making", domain: "Executive Function", timeLimit: 120, description: "Make decisions under changing conditions", ageRange: "16+" },
  { name: "auditory_discrimination", domain: "Auditory Processing", timeLimit: 90, description: "Process and recall auditory information", ageRange: "16+" },
  { name: "cognitive_flexibility", domain: "Executive Function", timeLimit: 120, description: "Adapt thinking to new rules", ageRange: "16+" },
  { name: "emotional_regulation", domain: "Social Cognition", timeLimit: 90, description: "Understand and manage emotional responses", ageRange: "16+" },
] as const;

// Child Subtests (Ages 6-15) - WISC-V Style
export const CHILD_SUBTESTS = [
  { name: "child_vocabulary", domain: "Verbal Comprehension", timeLimit: 45, description: "Define age-appropriate vocabulary words", ageRange: "6-15" },
  { name: "child_similarities", domain: "Verbal Comprehension", timeLimit: 45, description: "Explain how objects or concepts are alike", ageRange: "6-15" },
  { name: "child_comprehension", domain: "Verbal Comprehension", timeLimit: 60, description: "Answer questions about everyday situations", ageRange: "6-15" },
  { name: "child_arithmetic", domain: "Working Memory", timeLimit: 45, description: "Solve age-appropriate math problems", ageRange: "6-15" },
  { name: "child_digit_span", domain: "Working Memory", timeLimit: 30, description: "Repeat number sequences", ageRange: "6-15" },
  { name: "child_letter_number", domain: "Working Memory", timeLimit: 45, description: "Repeat letters and numbers in order", ageRange: "6-15" },
  { name: "child_block_design", domain: "Perceptual Reasoning", timeLimit: 60, description: "Recreate patterns with blocks (described)", ageRange: "6-15" },
  { name: "child_visual_puzzles", domain: "Perceptual Reasoning", timeLimit: 60, description: "Complete visual puzzles", ageRange: "6-15" },
  { name: "child_matrix_reasoning", domain: "Perceptual Reasoning", timeLimit: 60, description: "Complete visual matrices", ageRange: "6-15" },
  { name: "child_coding", domain: "Processing Speed", timeLimit: 90, description: "Copy symbols according to a key", ageRange: "6-15" },
  { name: "child_symbol_search", domain: "Processing Speed", timeLimit: 90, description: "Search for target symbols", ageRange: "6-15" },
  { name: "child_picture_concepts", domain: "Perceptual Reasoning", timeLimit: 60, description: "Find conceptual relationships in pictures", ageRange: "6-15" },
] as const;

// Combined subtests for easy access
export const ALL_SUBTESTS = [...ADULT_SUBTESTS, ...CHILD_SUBTESTS] as const;

// Legacy export for backward compatibility
export const SUBTESTS = ADULT_SUBTESTS;

export type SubtestName = typeof SUBTESTS[number]["name"];
