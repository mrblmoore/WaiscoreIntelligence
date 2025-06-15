import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || ""
});

export interface QuestionGenerationRequest {
  subtest: string;
  difficulty: number;
  participantInfo: any;
  previousResponses?: any[];
}

export interface ScoringRequest {
  subtest: string;
  question: any;
  response: string;
  participantInfo: any;
  timeSpent: number;
}

export async function generateQuestion(request: QuestionGenerationRequest): Promise<any> {
  const { subtest, difficulty, participantInfo } = request;

  console.log(`[DEBUG] OpenAI generateQuestion - subtest: ${subtest}, difficulty: ${difficulty}`);
  console.log(`[DEBUG] Participant info:`, participantInfo);

  const systemPrompt = `You are a licensed clinical psychologist trained in administering WAIS-IV cognitive assessments. Generate a ${subtest} question appropriate for:
- Age: ${participantInfo.age}
- Education: ${participantInfo.education}
- Native Language(s): ${participantInfo.nativeLanguages}
- Cultural Background: ${participantInfo.culturalBackground || 'Not specified'}

The question should be:
1. Clinically appropriate for WAIS-IV standards
2. Culturally sensitive and bias-aware
3. Difficulty level: ${difficulty}/10
4. Text-based (no visual elements)

Return response in JSON format with: question, expectedAnswer, scoringCriteria, and timeLimit.`;

  let userPrompt = "";

  switch (subtest) {
    case "vocabulary":
      userPrompt = `Generate a vocabulary definition question. Ask the participant to define a word. Choose a word appropriate for the difficulty level and cultural context.`;
      break;
    case "similarities":
      userPrompt = `Generate a similarities question asking how two concepts are alike. The concepts should be culturally appropriate and test abstract reasoning.`;
      break;
    case "arithmetic":
      userPrompt = `Generate an arithmetic word problem that requires mental calculation without paper/calculator. Make it contextually appropriate.`;
      break;
    case "digit_span":
      userPrompt = `Generate a digit span sequence for backwards recall. Length should match difficulty level (${Math.max(3, Math.min(8, difficulty))} digits).`;
      break;
    case "logic_sequences":
      userPrompt = `Generate a logical reasoning sequence or pattern completion problem using text/numbers only.`;
      break;
    case "pattern_completion":
      userPrompt = `Generate a pattern completion problem using text, numbers, or letter sequences that tests perceptual reasoning.`;
      break;
  }

  try {
    console.log(`[DEBUG] Making OpenAI API call for question generation...`);
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    console.log(`[DEBUG] OpenAI response received, parsing JSON...`);
    const result = JSON.parse(response.choices[0].message.content || "{}");
    console.log(`[DEBUG] Question generated:`, result);
    return result;
  } catch (error: any) {
    console.error(`[ERROR] OpenAI question generation failed:`, error);
    throw new Error(`Failed to generate question: ${error.message}`);
  }
}

export async function scoreResponse(request: ScoringRequest): Promise<any> {
  const { subtest, question, response, participantInfo, timeSpent } = request;

  const systemPrompt = `You are a licensed clinical psychologist trained in administering and interpreting WAIS-IV cognitive assessments. Evaluate the following response for:
- Accuracy
- Cognitive strategy  
- Reasoning quality
- Cultural/contextual appropriateness

Consider the participant's background:
- Age: ${participantInfo.age}
- Education: ${participantInfo.education}  
- Native Language(s): ${participantInfo.nativeLanguages}
- Cultural Background: ${participantInfo.culturalBackground || 'Not specified'}
- Learning considerations: ${JSON.stringify(participantInfo.conditions)}

Score the answer on a scale appropriate to the WAIS-IV subdomain, and explain the reasoning clearly and professionally. Avoid inflation. Calibrate the response according to normative adult scoring.

If the user has low educational exposure, allow alternate but concrete answers.
If the answer is wrong but shows insight or effort, give partial credit with justification.

Return response in JSON format with: rawScore (0-19), scaledScore (1-19), percentile, analysis, strengths, weaknesses, and culturalConsiderations.`;

  const userPrompt = `
Question: ${JSON.stringify(question)}
User Response: "${response}"
Time Spent: ${timeSpent} seconds
Subtest: ${subtest}

Please provide a comprehensive evaluation.`;

  try {
    const aiResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    return JSON.parse(aiResponse.choices[0].message.content || "{}");
  } catch (error) {
    throw new Error(`Failed to score response: ${error.message}`);
  }
}

export async function generateClinicalInterpretation(assessmentData: any): Promise<any> {
  const systemPrompt = `You are a licensed clinical psychologist providing a comprehensive WAIS-IV interpretation. Analyze the complete assessment results and provide professional clinical interpretation including:

1. Overall cognitive profile analysis
2. Domain strengths and weaknesses  
3. Cultural and background considerations
4. Clinical recommendations
5. Validity assessment

Write in professional clinical language appropriate for a psychological report. Be thorough, accurate, and culturally sensitive.

Return response in JSON format with: overallAnalysis, domainAnalysis, culturalConsiderations, recommendations, and validityAssessment.`;

  const userPrompt = `Assessment Results: ${JSON.stringify(assessmentData)}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
    });

    return JSON.parse(response.choices[0].message.content || "{}");
  } catch (error) {
    throw new Error(`Failed to generate clinical interpretation: ${error.message}`);
  }
}
