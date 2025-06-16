import { SUBTESTS, type SubtestName, type ParticipantInfo } from "@shared/schema";
import { generateQuestion, scoreResponse, generateClinicalInterpretation } from "./openai";

export class AssessmentService {
  
  static calculateDifficultyLevel(subtest: SubtestName, questionIndex: number, previousScores: number[]): number {
    // Start at medium difficulty and adjust based on performance
    let baseDifficulty = 5;
    
    if (previousScores.length > 0) {
      const avgScore = previousScores.reduce((a, b) => a + b, 0) / previousScores.length;
      const percentCorrect = avgScore / 19; // Max scaled score is 19
      
      if (percentCorrect > 0.8) {
        baseDifficulty = Math.min(9, baseDifficulty + 2);
      } else if (percentCorrect < 0.4) {
        baseDifficulty = Math.max(2, baseDifficulty - 2);
      }
    }
    
    return Math.max(1, Math.min(10, baseDifficulty));
  }

  static async generateNextQuestion(
    sessionId: string,
    subtest: SubtestName,
    questionIndex: number,
    participantInfo: ParticipantInfo,
    previousResponses: any[] = [],
    previousQuestions: any[] = []
  ): Promise<any> {
    const difficulty = this.calculateDifficultyLevel(subtest, questionIndex, 
      previousResponses.map(r => r.scaledScore || 10));

    return await generateQuestion({
      subtest,
      difficulty,
      participantInfo,
      previousResponses,
    });
  }

  static async scoreUserResponse(
    subtest: SubtestName,
    question: any,
    response: string,
    participantInfo: ParticipantInfo,
    timeSpent: number
  ): Promise<any> {
    return await scoreResponse({
      subtest,
      question,
      response,
      participantInfo,
      timeSpent,
    });
  }

  static calculateDomainScores(subtestScores: Record<string, any>): any {
    const domains = {
      "Verbal Comprehension": ["vocabulary", "similarities"],
      "Perceptual Reasoning": ["logic_sequences", "pattern_completion"],
      "Working Memory": ["arithmetic", "digit_span"],
      "Processing Speed": ["logic_sequences", "pattern_completion"], // Adapted for text-based
    };

    const domainScores: Record<string, any> = {};

    for (const [domainName, subtests] of Object.entries(domains)) {
      const relevantScores = subtests
        .map(subtest => subtestScores[subtest]?.scaledScore || 10)
        .filter(score => score !== undefined);

      if (relevantScores.length > 0) {
        const sum = relevantScores.reduce((a, b) => a + b, 0);
        const standardScore = Math.round((sum / relevantScores.length - 10) * 15 + 100);
        
        domainScores[domainName] = {
          standardScore: Math.max(45, Math.min(155, standardScore)),
          subtestScores: subtests.map(subtest => ({
            name: subtest,
            scaledScore: subtestScores[subtest]?.scaledScore || 10
          })),
          percentile: this.scoreToPercentile(standardScore),
          classification: this.getClassification(standardScore),
        };
      }
    }

    return domainScores;
  }

  static calculateFullScaleIQ(domainScores: Record<string, any>): any {
    const domainStandardScores = Object.values(domainScores)
      .map((domain: any) => domain.standardScore)
      .filter(score => score !== undefined);

    if (domainStandardScores.length === 0) {
      return { fullScaleIQ: 100, percentile: 50, classification: "Average" };
    }

    const avgStandardScore = domainStandardScores.reduce((a, b) => a + b, 0) / domainStandardScores.length;
    const fullScaleIQ = Math.max(45, Math.min(155, Math.round(avgStandardScore)));

    return {
      fullScaleIQ,
      confidenceInterval: `${fullScaleIQ - 5}-${fullScaleIQ + 5}`,
      percentile: this.scoreToPercentile(fullScaleIQ),
      classification: this.getClassification(fullScaleIQ),
    };
  }

  static scoreToPercentile(standardScore: number): number {
    // Approximate conversion from standard score to percentile
    const z = (standardScore - 100) / 15;
    
    // Approximate normal distribution percentile conversion
    if (z >= 2.33) return 99;
    if (z >= 2.05) return 98;
    if (z >= 1.88) return 97;
    if (z >= 1.75) return 96;
    if (z >= 1.64) return 95;
    if (z >= 1.28) return 90;
    if (z >= 1.04) return 85;
    if (z >= 0.84) return 80;
    if (z >= 0.67) return 75;
    if (z >= 0.52) return 70;
    if (z >= 0.39) return 65;
    if (z >= 0.25) return 60;
    if (z >= 0.13) return 55;
    if (z >= 0) return 50;
    if (z >= -0.13) return 45;
    if (z >= -0.25) return 40;
    if (z >= -0.39) return 35;
    if (z >= -0.52) return 30;
    if (z >= -0.67) return 25;
    if (z >= -0.84) return 20;
    if (z >= -1.04) return 15;
    if (z >= -1.28) return 10;
    if (z >= -1.64) return 5;
    return 1;
  }

  static getClassification(standardScore: number): string {
    if (standardScore >= 130) return "Very Superior";
    if (standardScore >= 120) return "Superior";
    if (standardScore >= 110) return "Above Average";
    if (standardScore >= 90) return "Average";
    if (standardScore >= 80) return "Below Average";
    if (standardScore >= 70) return "Borderline";
    return "Extremely Low";
  }

  static inferLearningStyle(subtestScores: Record<string, any>): any {
    const verbalScores = (subtestScores.vocabulary?.scaledScore || 10) + (subtestScores.similarities?.scaledScore || 10);
    const spatialScores = (subtestScores.visual_puzzles?.scaledScore || 10) + (subtestScores.matrix_reasoning?.scaledScore || 10);
    const speedScores = (subtestScores.symbol_search?.scaledScore || 10) + (subtestScores.coding?.scaledScore || 10);
    const workingMemoryScores = (subtestScores.arithmetic?.scaledScore || 10) + (subtestScores.digit_span?.scaledScore || 10);
    
    const dominantStrength = Math.max(verbalScores, spatialScores, speedScores, workingMemoryScores);
    
    let learningStyle = "";
    let description = "";
    
    if (dominantStrength === verbalScores) {
      learningStyle = "Verbal-Linguistic";
      description = "You learn best through words, reading, discussion, and verbal explanation. You likely benefit from lectures, note-taking, and verbal processing.";
    } else if (dominantStrength === spatialScores) {
      learningStyle = "Visual-Spatial";
      description = "You learn best through diagrams, charts, images, and spatial relationships. You likely benefit from visual aids and hands-on activities.";
    } else if (dominantStrength === speedScores) {
      learningStyle = "Sequential-Rapid";
      description = "You excel at fast problem-solving and sequential processing. You likely benefit from structured, step-by-step approaches and time-efficient methods.";
    } else {
      learningStyle = "Logical-Mathematical";
      description = "You learn best through logical patterns, abstract reasoning, and systematic approaches. You likely benefit from structured problem-solving and analytical methods.";
    }
    
    return { learningStyle, description, scores: { verbalScores, spatialScores, speedScores, workingMemoryScores } };
  }

  static generateCareerMapping(subtestScores: Record<string, any>): any {
    const verbalHigh = (subtestScores.vocabulary?.scaledScore || 10) >= 13;
    const spatialHigh = (subtestScores.visual_puzzles?.scaledScore || 10) >= 13;
    const speedHigh = (subtestScores.symbol_search?.scaledScore || 10) >= 13;
    const reasoningHigh = (subtestScores.logic_sequences?.scaledScore || 10) >= 13;
    
    const careerSuggestions = [];
    
    if (verbalHigh && reasoningHigh) {
      careerSuggestions.push("Law, journalism, teaching, consulting, policy writing");
    }
    if (spatialHigh && reasoningHigh) {
      careerSuggestions.push("Engineering, architecture, software development, UX design");
    }
    if (speedHigh && spatialHigh) {
      careerSuggestions.push("Emergency medicine, air traffic control, technical support");
    }
    if (reasoningHigh) {
      careerSuggestions.push("Research, strategic planning, AI development, philosophy");
    }
    if (verbalHigh) {
      careerSuggestions.push("Public speaking, writing, education, communications");
    }
    if (spatialHigh) {
      careerSuggestions.push("Mechanical work, drafting, logistics, visual arts");
    }
    
    return careerSuggestions.length > 0 ? careerSuggestions : ["Balanced cognitive profile suitable for diverse career paths"];
  }

  static generateCognitiveFlags(subtestScores: Record<string, any>): any {
    const flags = [];
    const workingMemory = (subtestScores.arithmetic?.scaledScore || 10) + (subtestScores.digit_span?.scaledScore || 10);
    const processingSpeed = (subtestScores.symbol_search?.scaledScore || 10) + (subtestScores.coding?.scaledScore || 10);
    const verbal = (subtestScores.vocabulary?.scaledScore || 10) + (subtestScores.similarities?.scaledScore || 10);
    const spatial = (subtestScores.visual_puzzles?.scaledScore || 10) + (subtestScores.matrix_reasoning?.scaledScore || 10);
    
    if (workingMemory < 18 && processingSpeed < 18) {
      flags.push({
        type: "attention",
        message: "Consistently lower scores in working memory and processing speed may suggest attention-related challenges or executive function considerations.",
        severity: "moderate"
      });
    }
    
    if (Math.abs(verbal - spatial) > 6) {
      flags.push({
        type: "cognitive_profile",
        message: "Significant difference between verbal and spatial reasoning abilities. This pattern is common and may inform learning preferences.",
        severity: "low"
      });
    }
    
    if (processingSpeed > 26 && workingMemory < 20) {
      flags.push({
        type: "performance_pattern",
        message: "High processing speed with lower working memory may indicate anxiety-related rushing or different cognitive strategies.",
        severity: "low"
      });
    }
    
    return flags;
  }

  static generateImprovementSuggestions(subtestScores: Record<string, any>): any {
    const suggestions = [];
    
    if ((subtestScores.arithmetic?.scaledScore || 10) < 10) {
      suggestions.push({
        domain: "Working Memory",
        activities: [
          "Practice mental math daily (start with 2-digit addition/subtraction)",
          "Use dual n-back training apps (Brain Workshop, Cogmed)",
          "Practice chunking: break large numbers into smaller groups",
          "Play memory card games and sequence recall exercises",
          "Practice holding multiple pieces of information while solving problems"
        ]
      });
    }
    if ((subtestScores.vocabulary?.scaledScore || 10) < 10) {
      suggestions.push({
        domain: "Verbal Comprehension",
        activities: [
          "Read advanced literature and non-fiction daily (30+ mins)",
          "Learn 5 new vocabulary words daily using spaced repetition",
          "Practice explaining complex concepts in simple terms",
          "Join discussion groups or debate clubs",
          "Write summaries of articles or books you read"
        ]
      });
    }
    if ((subtestScores.logic_sequences?.scaledScore || 10) < 10) {
      suggestions.push({
        domain: "Abstract Reasoning",
        activities: [
          "Solve logic puzzles and riddles daily (15-20 mins)",
          "Practice Sudoku, starting with easy and progressing to hard",
          "Play pattern recognition games (Set card game, Raven's Matrices)",
          "Learn programming or mathematical proofs",
          "Practice analogical reasoning exercises"
        ]
      });
    }
    if ((subtestScores.symbol_search?.scaledScore || 10) < 10) {
      suggestions.push({
        domain: "Processing Speed",
        activities: [
          "Practice speed typing (aim for 60+ WPM with accuracy)",
          "Play timed matching games and visual search tasks",
          "Use attention training apps (Focus, Lumosity)",
          "Practice rapid naming exercises (colors, objects, numbers)",
          "Do timed crossword puzzles and word searches"
        ]
      });
    }
    
    return suggestions.length > 0 ? suggestions : [{
      domain: "General Cognitive Fitness",
      activities: [
        "Continue challenging yourself across diverse cognitive domains",
        "Maintain regular physical exercise (improves cognitive function)",
        "Practice mindfulness meditation (enhances attention)",
        "Learn new skills or hobbies that challenge different abilities",
        "Engage in complex social interactions and discussions"
      ]
    }];
  }

  static async generateFinalReport(assessmentData: any): Promise<any> {
    const { subtestScores, domainScores, fullScaleResults, participantInfo } = assessmentData;
    
    const learningStyle = this.inferLearningStyle(subtestScores);
    const careerMapping = this.generateCareerMapping(subtestScores);
    const cognitiveFlags = this.generateCognitiveFlags(subtestScores);
    const improvements = this.generateImprovementSuggestions(subtestScores);
    
    const clinicalInterpretation = await generateClinicalInterpretation(assessmentData);
    
    return {
      ...clinicalInterpretation,
      learningStyle,
      careerMapping,
      cognitiveFlags,
      improvements,
      disclaimer: "This assessment is for educational and career guidance purposes. It is not a diagnostic tool. If performance patterns interfere with daily life, consult a licensed psychologist for comprehensive evaluation."
    };
  }
}
