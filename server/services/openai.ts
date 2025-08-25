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
  previousConcepts?: string[];
}

export interface ScoringRequest {
  subtest: string;
  question: any;
  response: string;
  participantInfo: any;
  timeSpent: number;
}

export async function generateQuestion(request: QuestionGenerationRequest): Promise<any> {
  const { subtest, difficulty, participantInfo, previousResponses, previousConcepts } = request;
  const isChild = participantInfo.age < 16;
  
  // Language mapping for OpenAI prompts
  const languageMapping: { [key: string]: string } = {
    en: "English",
    es: "Spanish (Español)",
    hi: "Hindi (हिन्दी)",
    pt: "Portuguese (Português)",
    zh: "Chinese (中文)",
    fr: "French (Français)",
    de: "German (Deutsch)",
    ar: "Arabic (العربية)",
    sw: "Swahili (Kiswahili)"
  };
  
  const targetLanguage = participantInfo.preferredLanguage || 'en';
  const languageName = languageMapping[targetLanguage] || "English";
  const isMultilingual = targetLanguage !== 'en';

  // Use extracted concepts for better diversity tracking
  const conceptsUsed = previousConcepts && previousConcepts.length > 0 
    ? previousConcepts.join(', ') 
    : previousResponses?.slice(-5)
        .filter(r => r.questionData?.question)
        .map(r => r.questionData.question)
        .join('; ') || 'None';
  
  const assessmentType = isChild ? "WISC-V (child)" : "WAIS-IV (adult)";
  const languageInstruction = isMultilingual 
    ? `\n\nCRITICAL LANGUAGE REQUIREMENT: Generate the question in ${languageName}. The entire question text, instructions, and expected answer should be in ${languageName}. However, keep the JSON field names in English (question, expectedAnswer, etc.).`
    : '';
    
  const systemPrompt = `You are a licensed clinical psychologist trained in administering ${assessmentType} cognitive assessments. Generate a ${subtest} question appropriate for:
- Age: ${participantInfo.age}
- Education: ${participantInfo.education}
- Native Language(s): ${participantInfo.nativeLanguages}
- Cultural Background: ${participantInfo.culturalBackground || 'Not specified'}
- Assessment Language: ${languageName}${languageInstruction}

CRITICAL: AVOID REPEATING CONCEPTS! Previously covered topics/words: ${conceptsUsed}
- Generate questions about COMPLETELY DIFFERENT concepts/words
- For vocabulary: Use entirely different words, not variations of the same word
- Ensure conceptual diversity, not just different phrasing

The question should be:
1. Clinically appropriate for ${assessmentType} standards - completely open-ended requiring explanation
2. Culturally sensitive and bias-aware
3. Difficulty level: ${difficulty}/10 ${isChild ? "(adjusted for child development)" : ""}
4. Text-based (no visual elements)
5. Unique and distinct from previous questions
6. NO multiple choice options - all responses must be explanatory and descriptive
${isChild ? "7. Age-appropriate language and concepts for children aged 6-15" : ""}

CRITICAL: Generate ONLY open-ended questions that require reasoning explanation. NEVER include A/B/C/D options or selection lists.

Return response in JSON format with: question, expectedAnswer, scoringCriteria, timeLimit, and isAudioOnly (boolean).`;

  let userPrompt = "";

  switch (subtest) {
    case "vocabulary":
    case "child_vocabulary":
      if (isChild) {
        userPrompt = `Generate a vocabulary definition question with a COMPLETELY NEW WORD appropriate for children aged ${participantInfo.age}. 
        - Choose age-appropriate words: animals, school items, emotions, family, everyday activities, etc.
        - Use simple words that children encounter in school or at home
        - Avoid any word that shares the same root, meaning, or concept as previously asked words
        - Examples for children: "brave" → "helpful" → "curious" → "honest" → "patient"`;
      } else {
        userPrompt = `Generate a vocabulary definition question with a COMPLETELY NEW WORD that has never been used before in this session. 
        - Choose from diverse semantic categories: emotions, abstract concepts, technical terms, descriptive adjectives, action verbs, etc.
        - Avoid any word that shares the same root, meaning, or concept as previously asked words
        - Ensure the word is appropriate for difficulty level ${difficulty}/10 and cultural context
        - Examples of good diversity: "melancholy" → "perseverance" → "abrupt" → "contemplate" → "frugal"`;
      }
      break;
    case "similarities":
    case "child_similarities":
      if (isChild) {
        userPrompt = `Generate a similarities question asking how two things are alike, using concepts familiar to children. 
        - Use concrete objects, animals, or activities children know: pets, toys, school subjects, family members, etc.
        - Examples: "How are a cat and a dog the same?" or "How are reading and math the same?"
        - Keep language simple and age-appropriate`;
      } else {
        userPrompt = `Generate a similarities question asking how two concepts are alike. The concepts should be culturally appropriate and test abstract reasoning.`;
      }
      break;
    case "arithmetic":
    case "child_arithmetic":
      if (isChild) {
        userPrompt = `Generate an age-appropriate math word problem for a ${participantInfo.age}-year-old child.
        - Use scenarios children understand: toys, candy, playground, pets, school supplies
        - Problems should be solvable mentally without paper
        - Adjust difficulty to age level (simple addition/subtraction for younger children, multiplication/division for older)
        - Example: "Sarah has 8 stickers. She gives 3 to her friend. How many stickers does she have left?"`;
      } else {
        userPrompt = `Generate an arithmetic word problem that requires mental calculation without paper/calculator. Make it contextually appropriate.`;
      }
      break;
    case "digit_span":
      userPrompt = `Generate a digit span sequence for backwards recall. Length should match difficulty level (${Math.max(3, Math.min(8, difficulty))} digits). This should be audio-only - set isAudioOnly to true. Provide clear audio instructions.`;
      break;
    case "comprehension":
      userPrompt = `Generate a comprehension question that tests social judgment, ethics, and real-world application. Ask about social conventions, moral reasoning, or practical problem-solving. Examples: "Why are laws important?" or "What should you do if you see someone drop their wallet?"`;
      break;
    case "letter_number_sequencing":
      userPrompt = `Generate a letter-number sequencing task with VERY CLEAR audio instructions. 

TASK FORMAT:
1. Begin with explicit instructions: "I will say a sequence of letters and numbers. Listen carefully. You must repeat them back with numbers first in order, then letters in alphabetical order."
2. Give a clear example: "For example, if I say B-3-A-1, you would answer: 1-3-A-B"
3. Then say: "Are you ready? Here is your sequence:"
4. Present the mixed sequence clearly with pauses: "C... 7... A... 4"
5. End with: "Now repeat them back: numbers first in order, then letters in alphabetical order"

Requirements:
- Length should be ${Math.max(4, Math.min(8, difficulty))} items
- Mix letters and numbers evenly
- Use clear, slow pronunciation
- Include pauses between items
- Set isAudioOnly to true
- Expected answer format: "4-7-A-C" (numbers first in numerical order, then letters in alphabetical order)

This tests dual-task working memory - holding both sequences while mentally reorganizing them.`;
      break;
    case "figure_weights":
      userPrompt = `Generate a figure weights problem using symbolic balance scales. Present equations with symbols representing weights, then ask a balance question. Use simple symbols like ⚫, ▲, □, ◆. Example: "If ⚫ = 3 and ▲ = 2, and ⚫ + ▲ = □, how many ⚫ do you need to balance 2 □?"`;
      break;
    case "logic_sequences":
      userPrompt = `Generate a WAIS-IV style logical reasoning sequence problem:

TASK FORMAT:
1. Present a sequence of numbers, letters, or logical relationships
2. Ask the participant to describe the pattern and provide the next element
3. Use open-ended questioning that requires explanation of reasoning

EXAMPLE:
"Look at this sequence: 2, 5, 11, 23, 47, ?
What comes next and why? Explain the pattern you see."

This tests:
- Abstract reasoning and pattern recognition
- Logical deduction skills
- Ability to articulate reasoning process

Avoid: Multiple choice options. Require full explanation of pattern and reasoning.`;
      break;
    case "pattern_completion":
      userPrompt = `Generate a WAIS-IV style pattern completion problem:

TASK FORMAT:
1. Present a visual or conceptual pattern using text descriptions
2. Ask participant to identify and describe the missing element
3. Require explanation of the underlying pattern

EXAMPLE:
"Consider this pattern: Circle, Square, Triangle, Circle, Square, ?
What shape comes next and what is the rule governing this sequence?"

This tests:
- Perceptual reasoning and pattern identification
- Sequential processing abilities
- Verbal explanation of visual-spatial concepts

Avoid: Multiple choice. Require description of pattern and reasoning.`;
      break;
    case "symbol_search":
      userPrompt = `Generate a WAIS-IV style Symbol Search task for visual scanning speed assessment:

TASK FORMAT:
1. Show 2 target symbols (use Unicode symbols like: ★ ◊ ● △ □ ○ ▲ ◆ ☆ ♦ ♠ ♣ ♥ ⬢ ⬡ ◯ ◐)
2. Present a row of 5-7 search symbols containing the targets mixed with distractors
3. Ask: "Do either target symbols appear in this row of symbols?"
4. Answer should be Yes/No

EXAMPLE:
Target symbols: ★ ◊
Symbol row: ○ ● ◊ △ □
Question: "Do either target symbols (★ ◊) appear in this symbol row: ○ ● ◊ △ □?"
Expected Answer: "Yes" (because ◊ appears)

This tests:
- Visual scanning speed (15-second time limit)
- Attention to detail
- Pattern recognition without working memory load

Avoid: Number sequences, digit reordering, mathematical logic - focus purely on visual symbol matching.`;
      break;
    case "coding":
      userPrompt = `Generate a WAIS-IV style Coding task for processing speed assessment:

TASK FORMAT:
1. Present a coding key (e.g., A=1, B=2, C=3, D=4, E=5)
2. Give a sequence of letters to convert using the key
3. Ask for the corresponding number sequence
4. Time limit: 12 seconds

EXAMPLE:
Coding Key: A=1, B=2, C=3, D=4, E=5
Convert: "CAD"
Expected Answer: "3-1-4" or "314"

This tests:
- Symbol-digit association speed
- Working memory for key retention
- Processing speed under time pressure

Keep sequences 3-4 characters long for appropriate difficulty level ${difficulty}/10.`;
      break;
    case "visual_puzzles":
      userPrompt = `Generate a WAIS-IV style visual puzzles task:

TASK FORMAT:
1. Describe geometric shapes or pieces using text
2. Ask participant to explain how pieces would combine to form a target shape
3. Require detailed explanation of spatial relationships

EXAMPLE:
"You have these pieces: Triangle A (pointing up), Rectangle B (horizontal), Circle C (small)
How would you arrange these pieces to create a house shape? Describe the spatial arrangement."

This tests:
- Spatial visualization and mental rotation
- Part-to-whole relationships
- Verbal description of visual-spatial concepts

Avoid: Multiple choice options. Require detailed spatial reasoning explanation.`;
      break;
    case "matrix_reasoning":
      userPrompt = `Generate a cognitive matrix reasoning problem:

TASK FORMAT:
1. Present a 2x2 or 3x3 matrix using symbols, patterns, or relationships
2. Ask participant to describe the pattern and identify what belongs in the missing cell
3. Require explanation of the underlying logical rule

EXAMPLE:
"Matrix:
Row 1: ●●  ●●●
Row 2: ○○  ???
What belongs in the missing cell and what rule governs this matrix?"

This tests:
- Abstract visual reasoning
- Pattern analysis and rule extraction
- Logical thinking and explanation ability

Avoid: Multiple choice answers. Require description of pattern and reasoning.`;
      break;
    case "sustained_attention":
      userPrompt = `Generate a sustained attention/vigilance task:

TASK FORMAT:
1. Present a long sequence of symbols or letters with rare target items
2. Ask participant to identify when they see specific targets
3. This is a 5-minute endurance task testing focus maintenance

EXAMPLE:
"You will see a sequence of letters. Respond 'TARGET' whenever you see the letter 'X' appear.
Stay focused for the full sequence: A B C D X M N O P X Q R S T..."

This tests:
- Sustained attention over time
- Vigilance and alertness maintenance
- ADHD-related attention patterns

Continue for 5+ minutes with sparse targets to test attention endurance.`;
      break;
    case "decision_making":
      userPrompt = `Generate a decision-making under pressure task:

TASK FORMAT:
1. Present a scenario requiring adaptive problem-solving with changing rules
2. Add time pressure and consequences for decisions
3. Test flexibility when rules change mid-task

EXAMPLE:
"You're managing resources with changing priorities. Initially: Save as much as possible.
After 3 decisions, NEW RULE: Speed is more important than savings.
Make quick decisions as conditions change."

This tests:
- Executive function and adaptability
- Decision-making under pressure
- Prefrontal lobe function and inhibition

Include rule changes and time constraints.`;
      break;
    case "auditory_discrimination":
      userPrompt = `Generate an auditory discrimination and working memory task:

TASK FORMAT:
1. Present sequences of spoken words or sounds (described in text)
2. Ask for recall in reverse order with interference
3. Test auditory processing and left-hemisphere function

EXAMPLE:
"Listen to this sequence: CAR - TREE - MOON - BOOK
Now repeat the LAST WORD you heard, then work backwards.
(Interference: Think of a color while doing this)"

This tests:
- Auditory working memory
- Left-hemispheric processing
- Reading and verbal learning foundations

Focus on reverse recall with interference.`;
      break;
    case "cognitive_flexibility":
      userPrompt = `Generate a cognitive flexibility/set-shifting task:

TASK FORMAT:
1. Start with one mental rule or pattern
2. Switch to a completely different rule mid-task
3. Test ability to shift mental sets quickly

EXAMPLE:
"Start: Arrange by NUMBER: 3, 7, 12, 18...
SWITCH NOW: Arrange by COLOR: Red, Blue, Green, Yellow...
Continue switching between number and color sorting."

This tests:
- Mental set shifting abilities
- Cognitive flexibility for problem-solving
- Real-world adaptation skills

Force multiple rule changes during the task.`;
      break;
    case "emotional_regulation":
      userPrompt = `Generate an emotional regulation bias task:

TASK FORMAT:
1. Present reasoning problems with emotional distractors
2. Include facial expressions or emotional content
3. Test how emotion affects cognitive performance

EXAMPLE:
"Solve this logic problem while looking at these emotional faces:
😠 😢 😊 
If A > B and B > C, then A > C. 
How do the emotional expressions affect your reasoning?"

This tests:
- Emotional interference in cognition
- Social decision-making patterns
- Emotional regulation during cognitive tasks

Include subtle emotional biases in reasoning tasks.`;
      break;
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result;
  } catch (error: any) {
    console.error(`OpenAI question generation failed:`, error);
    throw new Error(`Failed to generate question: ${error.message}`);
  }
}

export async function scoreResponse(request: ScoringRequest): Promise<any> {
  const { subtest, question, response, participantInfo, timeSpent } = request;
  
  // Language mapping for scoring context
  const languageMapping: { [key: string]: string } = {
    en: "English",
    es: "Spanish (Español)",
    hi: "Hindi (हिन्दी)", 
    pt: "Portuguese (Português)",
    zh: "Chinese (中文)",
    fr: "French (Français)",
    de: "German (Deutsch)",
    ar: "Arabic (العربية)",
    sw: "Swahili (Kiswahili)"
  };
  
  const targetLanguage = participantInfo.preferredLanguage || 'en';
  const languageName = languageMapping[targetLanguage] || "English";
  const isMultilingual = targetLanguage !== 'en';
  
  const languageNote = isMultilingual 
    ? `\n\nLANGUAGE CONSIDERATIONS: The participant's response is in ${languageName}. Evaluate the conceptual understanding and reasoning quality, not language fluency. Consider that complex cognitive concepts may be expressed differently across languages. Focus on the cognitive content rather than linguistic precision.`
    : '';

  const systemPrompt = `You are a licensed clinical psychologist trained in administering and interpreting WAIS-IV cognitive assessments. Evaluate the following response using the enhanced 5-point scoring system:

ENHANCED SCORING CRITERIA (0-4 scale):
- Score 0: Incorrect, illogical, or blank response
- Score 1: Vague, partial, or misdirected logic with minimal understanding
- Score 2: Mostly correct with minor reasoning flaws or incomplete explanation
- Score 3: Fully correct, clear, and fluent demonstration of understanding
- Score 4: Exceptional insight or elegant expression showing superior cognitive ability

Consider the participant's background:
- Age: ${participantInfo.age}
- Education: ${participantInfo.education}  
- Native Language(s): ${participantInfo.nativeLanguages}
- Cultural Background: ${participantInfo.culturalBackground || 'Not specified'}
- Assessment Language: ${languageName}
- Learning considerations: ${JSON.stringify(participantInfo.conditions)}${languageNote}

Use the full 0-4 range to capture nuanced performance differences. Consider cultural context and educational background when scoring. Provide appropriate credit for responses that show reasoning relative to background.

CRITICAL ANSWER VALIDATION RULES:
- IGNORE extra spaces, capitalization differences, and minor formatting issues
- For arithmetic: Accept equivalent answers (e.g., "12", "twelve", "12.0", " 12 ", "12.00")
- For symbols: Accept common variations (e.g., "×" vs "x", "÷" vs "/", "—" vs "-")
- Focus on CONCEPTUAL CORRECTNESS over exact formatting
- Trim whitespace and normalize responses before evaluation

Return response in JSON format with: rawScore (0-4), scaledScore (1-19), percentile, analysis, strengths, weaknesses, culturalConsiderations, and confidenceLevel.`;

  // Adjust timing for web-based format technical delays and question complexity
  let adjustedTimeSpent = timeSpent;
  let complexityBonus = 0;
  
  if (subtest === "symbol_search" || subtest === "coding") {
    // Subtract 6 seconds to account for: 1s loading + 5s submission processing
    adjustedTimeSpent = Math.max(1, timeSpent - 6);
    
    // Add complexity adjustments based on question difficulty
    const questionText = JSON.stringify(question).toLowerCase();
    
    if (subtest === "symbol_search") {
      // Symbol Search complexity factors
      const symbolCount = (questionText.match(/[★◊●△□○▲◆☆♦♠♣♥⬢⬡◯◐]/g) || []).length;
      const searchArraySize = symbolCount - 2; // Subtract 2 target symbols
      
      if (searchArraySize >= 7) complexityBonus = 2; // Large search array
      else if (searchArraySize >= 6) complexityBonus = 1; // Medium search array
      // 5 symbols or less = no bonus (baseline)
      
    } else if (subtest === "coding") {
      // Coding complexity factors
      const hasLongSequence = questionText.includes('"') && questionText.match(/"[a-e]{4,}"/i);
      const hasComplexKey = (questionText.match(/[a-e]=/gi) || []).length >= 5;
      
      if (hasLongSequence && hasComplexKey) complexityBonus = 3; // Long sequence + full alphabet
      else if (hasLongSequence) complexityBonus = 2; // Long sequence
      else if (hasComplexKey) complexityBonus = 1; // Complex key
    }
    
    // Apply complexity bonus (more time allowed for harder questions)
    adjustedTimeSpent = Math.max(1, adjustedTimeSpent - complexityBonus);
  }

  const userPrompt = `
Question: ${JSON.stringify(question)}
User Response: "${response.trim()}"
Time Spent: ${adjustedTimeSpent} seconds (adjusted for web-based format)
Original Time: ${timeSpent} seconds
Subtest: ${subtest}

PROCESSING SPEED SCORING ADJUSTMENTS FOR WEB FORMAT:
For Symbol Search and Coding subtests, use these adjusted thresholds:
- 0-4 seconds (adjusted): Score 4 (Superior - 99th percentile)
- 5-8 seconds (adjusted): Score 3 (Above Average - 84th percentile)  
- 9-12 seconds (adjusted): Score 2 (Average - 50th percentile)
- 13-16 seconds (adjusted): Score 1 (Below Average - 16th percentile)
- 17+ seconds (adjusted): Score 0 (Significantly Below Average)

COMPLEXITY ADJUSTMENTS APPLIED:
- Time has been adjusted for technical delays (6 seconds subtracted)
- Additional complexity bonus applied: ${complexityBonus} seconds
- Harder questions (more symbols, longer sequences) get more time allowance
- This ensures fair scoring regardless of question difficulty variation

LIBERAL ANSWER ACCEPTANCE GUIDELINES:
- Remove all extra whitespace and normalize formatting before evaluation
- For arithmetic answers: Accept "12", "twelve", "12.0", " 12 ", "12.00", "12 units", "twelve units" as equivalent
- For pattern/sequence answers: Accept variations like "triangle", "Triangle", "▲", "tri", as equivalent when conceptually correct
- For yes/no responses: Accept "yes", "Yes", "y", "true", "correct", "found", "present" as affirmative
- For coding/symbol tasks: Accept various formatting (spaces, dashes, commas) as long as sequence is correct
- For reasoning tasks: Credit partial understanding and give points for correct logic even with imperfect expression
- Prioritize CONCEPTUAL CORRECTNESS over exact wording, spelling, or formatting
- Be especially generous with non-native speakers and different cultural expressions
- Apply cultural sensitivity and educational context in evaluation standards

Please provide a comprehensive evaluation using the adjusted timing for Processing Speed subtests.`;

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
    throw new Error(`Failed to score response: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
    throw new Error(`Failed to generate clinical interpretation: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
