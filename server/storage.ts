import { 
  users, 
  assessmentSessions, 
  questions,
  type User, 
  type InsertUser,
  type AssessmentSession,
  type InsertAssessmentSession,
  type Question,
  type InsertQuestion
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createAssessmentSession(session: InsertAssessmentSession): Promise<AssessmentSession>;
  getAssessmentSession(sessionId: string): Promise<AssessmentSession | undefined>;
  updateAssessmentSession(sessionId: string, updates: Partial<AssessmentSession>): Promise<AssessmentSession | undefined>;
  
  createQuestion(question: InsertQuestion): Promise<Question>;
  getQuestionsBySession(sessionId: string): Promise<Question[]>;
  updateQuestion(id: number, updates: Partial<Question>): Promise<Question | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private assessmentSessions: Map<string, AssessmentSession>;
  private questions: Map<number, Question>;
  private currentUserId: number;
  private currentSessionId: number;
  private currentQuestionId: number;

  constructor() {
    this.users = new Map();
    this.assessmentSessions = new Map();
    this.questions = new Map();
    this.currentUserId = 1;
    this.currentSessionId = 1;
    this.currentQuestionId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createAssessmentSession(insertSession: InsertAssessmentSession): Promise<AssessmentSession> {
    const id = this.currentSessionId++;
    const session: AssessmentSession = {
      id,
      ...insertSession,
      startedAt: new Date(),
      completedAt: null,
    };
    this.assessmentSessions.set(insertSession.sessionId, session);
    return session;
  }

  async getAssessmentSession(sessionId: string): Promise<AssessmentSession | undefined> {
    return this.assessmentSessions.get(sessionId);
  }

  async updateAssessmentSession(sessionId: string, updates: Partial<AssessmentSession>): Promise<AssessmentSession | undefined> {
    const session = this.assessmentSessions.get(sessionId);
    if (!session) return undefined;

    const updatedSession = { ...session, ...updates };
    this.assessmentSessions.set(sessionId, updatedSession);
    return updatedSession;
  }

  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const id = this.currentQuestionId++;
    const question: Question = {
      id,
      ...insertQuestion,
      createdAt: new Date(),
    };
    this.questions.set(id, question);
    return question;
  }

  async getQuestionsBySession(sessionId: string): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(
      (question) => question.sessionId === sessionId,
    );
  }

  async updateQuestion(id: number, updates: Partial<Question>): Promise<Question | undefined> {
    const question = this.questions.get(id);
    if (!question) return undefined;

    const updatedQuestion = { ...question, ...updates };
    this.questions.set(id, updatedQuestion);
    return updatedQuestion;
  }
}

export const storage = new MemStorage();
