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
    previousResponses: any[] = []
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

  static async generateFinalReport(assessmentData: any): Promise<any> {
    return await generateClinicalInterpretation(assessmentData);
  }
}
