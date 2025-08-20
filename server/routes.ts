import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { participantInfoSchema, ADULT_SUBTESTS, CHILD_SUBTESTS } from "@shared/schema";
import { AssessmentService } from "./services/assessment";
import { nanoid } from "nanoid";
import session from "express-session";
import { authRouter } from "./auth";
import { setupOAuth } from "./oauth";
import MemoryStore from "memorystore";
import passport from "passport";

declare module "express-session" {
  interface SessionData {
    userId?: string | number;
    isGuest?: boolean;
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Session middleware
  const SessionStore = MemoryStore(session);
  app.use(session({
    store: new SessionStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    secret: process.env.SESSION_SECRET || 'fallback-session-secret-myiqlabs',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // set to true in production with HTTPS
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    }
  }));

  // Setup Passport
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Setup OAuth
  setupOAuth(app);
  
  // Auth routes
  app.use("/api/auth", authRouter);
  
  // Create new assessment session
  app.post("/api/assessment/start", async (req, res) => {
    try {
      const participantInfo = participantInfoSchema.parse(req.body);
      const sessionId = nanoid();

      // Add user ID to assessment session if authenticated
      const userId = req.session.userId;
      
      // Determine test type and starting subtest based on age
      const isChild = participantInfo.age < 16;
      const subtests = isChild ? CHILD_SUBTESTS : ADULT_SUBTESTS;
      
      const session = await storage.createAssessmentSession({
        sessionId,
        userId: typeof userId === 'number' ? userId : undefined,
        participantInfo,
        currentSubtest: subtests[0].name,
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

  // Resume session endpoint
  app.post("/api/assessment/resume", async (req, res) => {
    try {
      const { sessionId } = req.body;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      if (session.isCompleted) {
        return res.status(400).json({ error: "Session already completed" });
      }
      
      res.json({ sessionId: session.sessionId, session });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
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
      
      // Extract concepts/words from previous questions to prevent repetition
      const previousConcepts = currentSubtestQuestions.map(q => {
        if (q.questionData && typeof q.questionData === 'object') {
          const questionData = q.questionData as any;
          const question = questionData.question || '';
          
          // Extract key concepts based on subtest type
          switch (session.currentSubtest) {
            case 'vocabulary':
              // Extract the word being defined
              const wordMatch = question.match(/define.*?['"](\w+)['"]|word ['"](\w+)['"]|meaning.*?['"](\w+)['"]|what.*?['"](\w+)['"].*mean/i);
              return wordMatch ? (wordMatch[1] || wordMatch[2] || wordMatch[3] || wordMatch[4]) : '';
            
            case 'similarities':
              // Extract the concepts being compared
              const conceptMatch = question.match(/how.*?(\w+).*?and.*?(\w+).*?alike|similarity.*?(\w+).*?(\w+)/i);
              return conceptMatch ? `${conceptMatch[1] || conceptMatch[3]} vs ${conceptMatch[2] || conceptMatch[4]}` : '';
            
            case 'comprehension':
              // Extract the main topic
              const topicMatch = question.match(/why.*?(\w+)|what.*?(\w+)|how.*?(\w+)/i);
              return topicMatch ? (topicMatch[1] || topicMatch[2] || topicMatch[3]) : '';
            
            default:
              return typeof question === 'string' ? question.slice(0, 50) : String(question || '').slice(0, 50); // First 50 chars for other subtests
          }
        }
        return '';
      }).filter(Boolean);
      
      const questionData = await AssessmentService.generateNextQuestion(
        sessionId,
        session.currentSubtest as any,
        currentSubtestQuestions.length,
        session.participantInfo as any,
        currentSubtestQuestions.map(q => q.aiAnalysis).filter(Boolean),
        previousConcepts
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
      const testConfig = (session.participantInfo as any)?.testLength || (session.participantInfo as any)?.testConfiguration || 'full';
      const { TEST_CONFIGURATIONS } = await import('@shared/schema');
      const config = TEST_CONFIGURATIONS[testConfig as keyof typeof TEST_CONFIGURATIONS];
      const questionsPerSubtest = config.questionsPerSubtest;

      let nextSubtest = session.currentSubtest;
      let newQuestionIndex = currentSubtestQuestions.length;
      let isCompleted = false;

      console.log(`Question completion check: ${currentSubtestQuestions.length}/${questionsPerSubtest} for ${session.currentSubtest}`);

      if (currentSubtestQuestions.length >= questionsPerSubtest) {
        const availableSubtests = config.subtests;
        const currentIndex = availableSubtests.findIndex(s => s === session.currentSubtest);
        
        console.log(`Subtest ${session.currentSubtest} complete. Moving from index ${currentIndex}/${availableSubtests.length - 1}`);
        
        if (currentIndex < availableSubtests.length - 1) {
          nextSubtest = availableSubtests[currentIndex + 1];
          newQuestionIndex = 0; // Reset question index for new subtest
          console.log(`Moving to next subtest: ${nextSubtest}`);
        } else {
          isCompleted = true;
          console.log(`Assessment completed! Total questions: ${questions.length}/${config.questions}`);
        }
      }

      await storage.updateAssessmentSession(sessionId, {
        currentSubtest: nextSubtest,
        currentQuestionIndex: newQuestionIndex,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      });

      // Additional debug info
      const finalQuestionCount = questions.length;
      console.log(`Session updated. Final question count: ${finalQuestionCount}, Expected: ${config.questions}, Completed: ${isCompleted}`);

      res.json({ analysis, isCompleted, nextSubtest, questionCount: finalQuestionCount, expectedQuestions: config.questions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get question details for review
  app.get("/api/assessment/:sessionId/questions", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      const questions = await storage.getQuestionsBySession(sessionId);
      
      // Format questions for review
      const reviewData = questions.map(q => {
        const questionData = q.questionData as any || {};
        const aiAnalysis = q.aiAnalysis as any || {};
        
        return {
          id: q.id,
          subtest: q.subtest,
          question: questionData.question || 'Question not available',
          userResponse: q.userResponse || 'No response',
          expectedAnswer: questionData.expectedAnswer || 'Not specified',
          score: aiAnalysis.rawScore || 0,
          scaledScore: aiAnalysis.scaledScore || 0,
          analysis: aiAnalysis.analysis || 'No analysis available',
          strengths: aiAnalysis.strengths || [],
          weaknesses: aiAnalysis.weaknesses || [],
          timeSpent: q.timeSpent || 0,
          timeLimit: questionData.timeLimit || 0,
          isCorrect: (aiAnalysis.rawScore || 0) >= 2
        };
      });

      res.json({ questions: reviewData, totalQuestions: reviewData.length });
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
      const isChild = (session.participantInfo as any).age < 16;
      const availableSubtests = isChild ? CHILD_SUBTESTS : ADULT_SUBTESTS;
      const subtestScores: Record<string, any> = {};
      for (const subtest of availableSubtests) {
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
      
      // Calculate Full Scale IQ with correct margin of error
      const participantInfo = session.participantInfo as any;
      const testConfiguration = participantInfo?.testLength || participantInfo?.testConfiguration || 'full';
      const fullScaleResults = AssessmentService.calculateFullScaleIQ(domainScores, testConfiguration);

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
        learningStyle: clinicalInterpretation.learningStyle,
        careerMapping: clinicalInterpretation.careerMapping,
        cognitiveFlags: clinicalInterpretation.cognitiveFlags,
        improvements: clinicalInterpretation.improvements,
        disclaimer: clinicalInterpretation.disclaimer,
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

  // Download PDF report
  app.get("/api/assessment/:sessionId/download", async (req, res) => {
    try {
      const { sessionId } = req.params;
      const session = await storage.getAssessmentSession(sessionId);
      
      if (!session || !session.isCompleted) {
        return res.status(404).json({ error: "Completed session not found" });
      }

      const questions = await storage.getQuestionsBySession(sessionId);
      
      // Calculate scores (same logic as results endpoint)
      const isChild = (session.participantInfo as any).age < 16;
      const availableSubtests = isChild ? CHILD_SUBTESTS : ADULT_SUBTESTS;
      const subtestScores: Record<string, any> = {};
      for (const subtest of availableSubtests) {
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

      const domainScores = AssessmentService.calculateDomainScores(subtestScores);
      const fullScaleResults = AssessmentService.calculateFullScaleIQ(domainScores);
      const finalReport = await AssessmentService.generateFinalReport({
        participantInfo: session.participantInfo,
        subtestScores,
        domainScores,
        fullScaleResults,
        sessionData: { questionsAnswered: questions.length, totalTime: null }
      });

      // Generate comprehensive HTML report
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>WAIS-IV Assessment Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; }
            .section { margin: 30px 0; }
            .score-box { background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 10px 0; }
            ul { margin: 10px 0; }
            .disclaimer { font-style: italic; color: #666; margin-top: 40px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Cognitive Assessment Report</h1>
            <p>WAIS-IV Style Comprehensive Analysis</p>
            <p>Session ID: ${sessionId}</p>
          </div>
          
          <div class="section">
            <h2>Overall Results</h2>
            <div class="score-box">
              <h3>Full Scale IQ: ${fullScaleResults.standardScore}</h3>
              <p><strong>Classification:</strong> ${fullScaleResults.classification}</p>
              <p><strong>Percentile Rank:</strong> ${fullScaleResults.percentile}th percentile</p>
              <p><strong>Confidence Interval:</strong> ${fullScaleResults.confidenceInterval}</p>
            </div>
          </div>
          
          <div class="section">
            <h2>Learning Style Analysis</h2>
            <div class="score-box">
              <h3>${finalReport.learningStyle?.learningStyle || 'Not Available'}</h3>
              <p>${finalReport.learningStyle?.description || 'Analysis not available'}</p>
            </div>
          </div>
          
          <div class="section">
            <h2>Career Fit Analysis</h2>
            <p>Based on your cognitive strengths, these career paths align well with your abilities:</p>
            <ul>
              ${finalReport.careerMapping?.map((career: string) => `<li>${career}</li>`).join('') || '<li>Analysis not available</li>'}
            </ul>
          </div>
          
          <div class="section">
            <h2>Cognitive Development Training Plan</h2>
            ${finalReport.improvements?.map((imp: any) => `
              <div class="score-box">
                <h3>${imp.domain}</h3>
                <ul>
                  ${imp.activities.map((act: string) => `<li>${act}</li>`).join('')}
                </ul>
              </div>
            `).join('') || '<p>No specific recommendations available</p>'}
          </div>
          
          <div class="disclaimer">
            <p><strong>Disclaimer:</strong> ${finalReport.disclaimer || 'This assessment is for educational purposes only.'}</p>
          </div>
        </body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      res.setHeader('Content-Disposition', `attachment; filename="cognitive-assessment-report-${sessionId}.html"`);
      res.send(htmlContent);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
