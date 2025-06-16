import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { participantInfoSchema, SUBTESTS } from "@shared/schema";
import { AssessmentService } from "./services/assessment";
import { nanoid } from "nanoid";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Create new assessment session
  app.post("/api/assessment/start", async (req, res) => {
    try {
      const participantInfo = participantInfoSchema.parse(req.body);
      const sessionId = nanoid();

      const session = await storage.createAssessmentSession({
        sessionId,
        participantInfo,
        currentSubtest: SUBTESTS[0].name,
        currentQuestionIndex: 0,
        subtestResponses: {},
        scores: null,
        isCompleted: false,
      });

      res.json({ sessionId, session });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get session info
  app.get("/api/assessment/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const questions = await storage.getQuestionsBySession(sessionId);
      res.json({ session, questions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Generate next question
  app.post("/api/assessment/:sessionId/next-question", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const questions = await storage.getQuestionsBySession(sessionId);
      const currentSubtestQuestions = questions.filter(q => q.subtest === session.currentSubtest);
      
      const questionData = await AssessmentService.generateNextQuestion(
        sessionId,
        session.currentSubtest as any,
        currentSubtestQuestions.length,
        session.participantInfo as any,
        currentSubtestQuestions.map(q => q.aiAnalysis).filter(Boolean)
      );

      const question = await storage.createQuestion({
        sessionId,
        subtest: session.currentSubtest!,
        questionData,
        userResponse: null,
        aiAnalysis: null,
        score: null,
        timeSpent: null,
      });

      // Update session with current question index
      const newQuestionIndex = currentSubtestQuestions.length;
      await storage.updateAssessmentSession(sessionId, {
        currentQuestionIndex: newQuestionIndex,
      });

      res.json({ question, questionData });
    } catch (error: any) {
      console.error(`Failed to generate question:`, error);
      res.status(500).json({ error: error.message });
    }
  });

  // Submit answer
  app.post("/api/assessment/:sessionId/submit-answer", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const { questionId, response, timeSpent } = req.body;

      const session = await storage.getAssessmentSession(sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const question = await storage.updateQuestion(questionId, {
        userResponse: response,
        timeSpent,
      });

      if (!question) {
        return res.status(404).json({ error: "Question not found" });
      }

      // Score the response
      const analysis = await AssessmentService.scoreUserResponse(
        question.subtest as any,
        question.questionData,
        response,
        session.participantInfo as any,
        timeSpent
      );

      await storage.updateQuestion(questionId, {
        aiAnalysis: analysis,
        score: analysis.scaledScore,
      });

      // Check if subtest is complete and update progress
      const questions = await storage.getQuestionsBySession(sessionId);
      const currentSubtestQuestions = questions.filter(q => q.subtest === session.currentSubtest);
      
      // Get test configuration from participant info
      const testConfig = (session.participantInfo as any)?.testLength || 'full';
      const { TEST_CONFIGURATIONS } = await import('@shared/schema');
      const config = TEST_CONFIGURATIONS[testConfig as keyof typeof TEST_CONFIGURATIONS];
      const questionsPerSubtest = config.questionsPerSubtest;

      let nextSubtest = session.currentSubtest;
      let newQuestionIndex = currentSubtestQuestions.length;
      let isCompleted = false;

      if (currentSubtestQuestions.length >= questionsPerSubtest) {
        const availableSubtests = config.subtests;
        const currentIndex = availableSubtests.findIndex(s => s === session.currentSubtest);
        if (currentIndex < availableSubtests.length - 1) {
          nextSubtest = availableSubtests[currentIndex + 1];
          newQuestionIndex = 0; // Reset question index for new subtest
        } else {
          isCompleted = true;
        }
      }

      await storage.updateAssessmentSession(sessionId, {
        currentSubtest: nextSubtest,
        currentQuestionIndex: newQuestionIndex,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      });

      res.json({ analysis, isCompleted, nextSubtest });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get results
  app.get("/api/assessment/:sessionId/results", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      if (!session.isCompleted) {
        return res.status(400).json({ error: "Assessment not completed" });
      }

      const questions = await storage.getQuestionsBySession(sessionId);
      
      // Calculate subtest scores
      const subtestScores: Record<string, any> = {};
      for (const subtest of SUBTESTS) {
        const subtestQuestions = questions.filter(q => q.subtest === subtest.name);
        const scores = subtestQuestions.map(q => (q.aiAnalysis as any)?.scaledScore || 10).filter(Boolean);
        
        if (scores.length > 0) {
          const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
          subtestScores[subtest.name] = {
            rawScore: scores.reduce((a, b) => a + b, 0),
            scaledScore: Math.round(avgScore),
            domain: subtest.domain,
            questions: subtestQuestions.length,
          };
        }
      }

      // Calculate domain scores
      const domainScores = AssessmentService.calculateDomainScores(subtestScores);
      
      // Calculate Full Scale IQ
      const fullScaleResults = AssessmentService.calculateFullScaleIQ(domainScores);

      // Generate clinical interpretation
      const clinicalInterpretation = await AssessmentService.generateFinalReport({
        participantInfo: session.participantInfo,
        subtestScores,
        domainScores,
        fullScaleResults,
        sessionData: { questionsAnswered: questions.length, totalTime: null }
      });

      const results = {
        fullScaleResults,
        domainScores,
        subtestScores,
        clinicalInterpretation,
        participantInfo: session.participantInfo,
      };

      // Update session with final scores
      await storage.updateAssessmentSession(sessionId, {
        scores: results,
      });

      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
