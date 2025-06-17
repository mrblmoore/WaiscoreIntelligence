import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, ArrowRight, ArrowLeft, Pause, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Timer from "@/components/timer";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SUBTESTS } from "@shared/schema";

interface TestInterfaceProps {
  sessionId: string;
  sessionData: any;
  onComplete: () => void;
}

export default function TestInterface({ sessionId, sessionData, onComplete }: TestInterfaceProps) {
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [userResponse, setUserResponse] = useState("");
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [actualQuestionStart, setActualQuestionStart] = useState<Date | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Audio functionality for memory tests
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasPlayedAudio, setHasPlayedAudio] = useState(false);

  // Extract session early to avoid scoping issues
  const session = sessionData?.session;

  const speakQuestion = (text: string) => {
    if ('speechSynthesis' in window) {
      // Stop any current speech
      speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Enhanced settings for memory tests - especially Letter-Number Sequencing
      if (session.currentSubtest === "letter_number_sequencing") {
        utterance.rate = 0.6; // Even slower for complex dual-task instructions
        utterance.pitch = 1.1; // Slightly higher pitch for clarity
        utterance.volume = 1.0; // Maximum volume
        
        // Try to use a higher quality voice if available
        const voices = speechSynthesis.getVoices();
        const englishVoices = voices.filter(voice => voice.lang.startsWith('en'));
        if (englishVoices.length > 0) {
          // Prefer neural/premium voices if available
          const premiumVoice = englishVoices.find(voice => 
            voice.name.includes('Neural') || 
            voice.name.includes('Premium') || 
            voice.name.includes('Enhanced')
          );
          utterance.voice = premiumVoice || englishVoices[0];
        }
      } else {
        utterance.rate = 0.7; // Standard rate for other memory tests
        utterance.pitch = 1.0;
        utterance.volume = 0.9;
      }
      
      utterance.onstart = () => {
        setIsPlaying(true);
        setHasPlayedAudio(true);
      };
      
      utterance.onend = () => {
        setIsPlaying(false);
      };
      
      speechSynthesis.speak(utterance);
    }
  };

  // Get next question
  const generateQuestionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/assessment/${sessionId}/next-question`);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentQuestion(data.question);
      setUserResponse("");
      setStartTime(new Date());
      setHasPlayedAudio(false);
      setIsPlaying(false);
      // Set actual question start time for more accurate timing
      setTimeout(() => {
        setActualQuestionStart(new Date());
        // Auto-play audio for memory subtests
        if (sessionData?.session?.currentSubtest === "digit_span" || 
            sessionData?.session?.currentSubtest === "letter_number_sequencing") {
          setTimeout(() => speakQuestion(data.question?.questionData?.question || ""), 500);
        }
      }, 100);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Submit answer
  const submitAnswerMutation = useMutation({
    mutationFn: async ({ questionId, response, timeSpent }: any) => {
      const submitResponse = await apiRequest("POST", `/api/assessment/${sessionId}/submit-answer`, {
        questionId,
        response,
        timeSpent,
      });
      return submitResponse.json();
    },
    onSuccess: (data) => {
      if (data.isCompleted) {
        onComplete();
      } else {
        // Small delay before generating next question to prevent rapid requests
        setTimeout(() => {
          if (!generateQuestionMutation.isPending) {
            generateQuestionMutation.mutate();
          }
        }, 200);
      }
      queryClient.invalidateQueries({ queryKey: [`/api/assessment/${sessionId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error submitting answer",
        description: "Please try again. Your progress has been saved.",
        variant: "destructive",
      });
      // Try to recover by refetching session data
      queryClient.invalidateQueries({ queryKey: [`/api/assessment/${sessionId}`] });
    },
  });

  // Load first question with better error handling and auto-play audio for memory tests
  useEffect(() => {
    if (!currentQuestion && sessionData?.session && !sessionData.session.isCompleted && !generateQuestionMutation.isPending) {
      // Add delay to prevent rapid refetching during page refresh
      const timer = setTimeout(() => {
        generateQuestionMutation.mutate();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [sessionData, currentQuestion]);

  // Auto-play audio for memory tests when question loads
  useEffect(() => {
    if (currentQuestion && sessionData?.session && (sessionData.session.currentSubtest === "digit_span" || sessionData.session.currentSubtest === "letter_number_sequencing")) {
      // Reset audio state for new question
      setHasPlayedAudio(false);
      setIsPlaying(false);
      
      // Auto-play after brief delay to let user read instructions
      const timer = setTimeout(() => {
        setStartTime(new Date());
        setTimeout(() => {
          setActualQuestionStart(new Date());
          speakQuestion(currentQuestion.questionData?.question || "");
        }, 500);
      }, 1500); // 1.5 second delay for Letter-Number Sequencing instructions
      
      return () => clearTimeout(timer);
    } else if (currentQuestion && !startTime) {
      // For non-audio questions, just start timing
      setStartTime(new Date());
      setTimeout(() => {
        setActualQuestionStart(new Date());
      }, 500);
    }
  }, [currentQuestion, sessionData?.session?.currentSubtest]);

  // Prevent page refresh during assessment
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (currentQuestion && !sessionData?.session?.isCompleted) {
        e.preventDefault();
        e.returnValue = 'You have an assessment in progress. Are you sure you want to leave?';
        return 'You have an assessment in progress. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentQuestion, sessionData]);

  const handleSubmitAnswer = () => {
    if (!currentQuestion || !userResponse.trim()) {
      toast({
        title: "Please provide an answer",
        description: "You must enter a response before continuing.",
        variant: "destructive",
      });
      return;
    }

    // Use more accurate timing that accounts for processing delays
    const timeSpent = actualQuestionStart 
      ? Math.floor((new Date().getTime() - actualQuestionStart.getTime()) / 1000)
      : startTime 
      ? Math.floor((new Date().getTime() - startTime.getTime()) / 1000)
      : 0;
    
    submitAnswerMutation.mutate({
      questionId: currentQuestion.id,
      response: userResponse.trim(), // Remove extra spaces for better validation
      timeSpent,
    });
  };

  const handleSkipQuestion = () => {
    // Use more accurate timing that accounts for processing delays
    const timeSpent = actualQuestionStart 
      ? Math.floor((new Date().getTime() - actualQuestionStart.getTime()) / 1000)
      : startTime 
      ? Math.floor((new Date().getTime() - startTime.getTime()) / 1000)
      : 0;
    
    submitAnswerMutation.mutate({
      questionId: currentQuestion.id,
      response: "",
      timeSpent,
    });
  };

  if (!session) {
    return <div>Loading...</div>;
  }

  const currentSubtest = SUBTESTS.find(s => s.name === session.currentSubtest);
  const currentSubtestIndex = SUBTESTS.findIndex(s => s.name === session.currentSubtest);
  
  // Get test configuration for progress calculation
  const testConfig = session.participantInfo?.testConfiguration || 'full';
  const configOptions = {
    very_short: { questionsPerSubtest: 5, subtests: 5 },
    short: { questionsPerSubtest: 6, subtests: 8 },
    extended: { questionsPerSubtest: 6, subtests: 13 },
    full: { questionsPerSubtest: 10, subtests: 13 },
    clinical: { questionsPerSubtest: 12, subtests: 13 }
  };
  const config = configOptions[testConfig as keyof typeof configOptions] || configOptions.full;
  
  const questionsPerSubtest = config.questionsPerSubtest;
  const totalQuestions = config.subtests * questionsPerSubtest;
  const questionsCompleted = (currentSubtestIndex * questionsPerSubtest) + session.currentQuestionIndex;
  const progress = (questionsCompleted / totalQuestions) * 100;
  
  // Current subtest progress
  const subtestProgress = (session.currentQuestionIndex / questionsPerSubtest) * 100;

  return (
    <div className="space-y-6">
      {/* Progress Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="text-sm text-slate-600">
                Current Subtest: <span className="font-medium text-slate-900">{currentSubtest?.name.replace('_', ' ').toUpperCase()}</span>
              </div>
              <div className="text-sm text-slate-600">
                Domain: <Badge variant="secondary">{currentSubtest?.domain}</Badge>
              </div>
              <div className="text-sm text-slate-600">
                Question: <span className="font-medium text-slate-900">{session.currentQuestionIndex + 1}</span> of <span className="font-medium text-slate-900">{questionsPerSubtest}</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {currentQuestion && startTime && (
                <Timer startTime={startTime} timeLimit={currentSubtest?.timeLimit || 60} />
              )}
              <div className="text-sm">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  {Math.round(progress)}% Complete
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Overall Progress</span>
              <span>{questionsCompleted} of {totalQuestions} questions</span>
            </div>
            <Progress value={progress} className="w-full mb-2" />
            
            <div className="flex justify-between text-xs text-slate-500">
              <span>Current Subtest: {currentSubtest?.name.replace('_', ' ')}</span>
              <span>{session.currentQuestionIndex} of {questionsPerSubtest}</span>
            </div>
            <Progress value={subtestProgress} className="w-full h-2" />
          </div>
          
          {/* Subtest Navigation */}
          <div className="flex flex-wrap gap-2">
            {SUBTESTS.map((subtest, index) => {
              let status = "upcoming";
              if (index < currentSubtestIndex) status = "completed";
              if (index === currentSubtestIndex) status = "current";
              
              return (
                <div key={subtest.name} className="flex items-center space-x-1 text-xs">
                  <div className={`w-3 h-3 rounded-full ${
                    status === "completed" ? "bg-green-500" :
                    status === "current" ? "bg-clinical-blue" :
                    "bg-slate-300"
                  }`} />
                  <span className={
                    status === "current" ? "text-slate-900 font-medium" :
                    status === "completed" ? "text-slate-600" :
                    "text-slate-400"
                  }>
                    {subtest.name.replace('_', ' ')}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Question Card */}
      {currentQuestion && (
        <Card>
          <CardHeader className="border-b border-slate-200">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                {currentSubtest?.name.replace('_', ' ').toUpperCase()} Subtest
              </CardTitle>
              <Badge variant="secondary">{currentSubtest?.domain}</Badge>
            </div>
            <p className="text-slate-600">
              {getSubtestInstructions(session.currentSubtest)}
            </p>
          </CardHeader>
          
          <CardContent className="p-8">
            {/* Audio-Only Notice for Memory Tests */}
            {(session.currentSubtest === "digit_span" || session.currentSubtest === "letter_number_sequencing") && (
              <div className="space-y-4 mb-6">
                <Alert className="bg-amber-50 border-amber-200">
                  <AlertDescription className="flex items-center justify-between">
                    <span className="text-amber-800">
                      <strong>Audio Question:</strong> This is an auditory memory test. Listen carefully and do not read the question text.
                    </span>
                    <div className="flex items-center space-x-2">
                      <button 
                        className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                          isPlaying 
                            ? 'bg-red-600 text-white hover:bg-red-700' 
                            : 'bg-amber-600 text-white hover:bg-amber-700'
                        }`}
                        onClick={() => speakQuestion(currentQuestion.questionData?.question || "")}
                        disabled={isPlaying}
                      >
                        {isPlaying ? 'Playing...' : hasPlayedAudio ? 'Replay Audio' : 'Play Audio'}
                      </button>
                      {hasPlayedAudio && (
                        <span className="text-xs text-amber-700 bg-amber-100 px-2 py-1 rounded">
                          Audio played
                        </span>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
                
                {session.currentSubtest === "letter_number_sequencing" && (
                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertDescription>
                      <div className="space-y-2">
                        <div className="text-blue-900 font-semibold text-sm">Letter-Number Sequencing Task:</div>
                        <div className="text-blue-800 text-sm space-y-1">
                          <div><strong>Step 1:</strong> Listen to the sequence of letters and numbers</div>
                          <div><strong>Step 2:</strong> Repeat them back in this order:</div>
                          <div className="ml-4 space-y-1">
                            <div>• <strong>Numbers first</strong> (in numerical order: 1, 2, 3...)</div>
                            <div>• <strong>Then letters</strong> (in alphabetical order: A, B, C...)</div>
                          </div>
                          <div className="bg-blue-100 p-2 rounded text-xs">
                            <strong>Example:</strong> If you hear "B-3-A-1" → Answer "1-3-A-B"
                          </div>
                        </div>
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            <div className="mb-8">
              <div className={`text-xl font-medium text-slate-900 mb-4 ${(session.currentSubtest === "digit_span" || session.currentSubtest === "letter_number_sequencing") ? "blur-lg opacity-10 select-none pointer-events-none filter saturate-0" : ""}`}>
                {currentQuestion.questionData?.question}
              </div>
              {currentQuestion.questionData?.hint && (
                <Alert className="bg-blue-50 border-l-4 border-clinical-blue">
                  <AlertDescription>
                    {currentQuestion.questionData.hint}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Response Area */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-slate-700">Your Response:</label>
              
              {renderResponseInput(session.currentSubtest, userResponse, setUserResponse)}
              
              <div className="flex justify-between items-center text-sm text-slate-500">
                <span>Be specific and comprehensive in your response</span>
                <span>{userResponse.length}/500 characters</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between mt-8 pt-6 border-t border-slate-200">
              <Button
                variant="outline"
                onClick={handleSkipQuestion}
                disabled={submitAnswerMutation.isPending}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Skip Question
              </Button>
              <div className="space-x-3">
                <Button variant="outline">
                  <Pause className="mr-2 h-4 w-4" />
                  Save & Pause
                </Button>
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={submitAnswerMutation.isPending || !userResponse.trim()}
                  className="bg-clinical-blue hover:bg-blue-700 text-white"
                >
                  {submitAnswerMutation.isPending ? "Submitting..." : "Submit Answer"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {generateQuestionMutation.isPending && (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-clinical-blue mx-auto mb-4"></div>
            <p className="text-slate-600 mb-2">AI is generating your personalized question...</p>
            <p className="text-sm text-slate-500">This may take a few seconds as we create content tailored to your background</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function getSubtestInstructions(subtest: string): string {
  switch (subtest) {
    case "vocabulary":
      return "Define the meaning of the given word as clearly and completely as possible.";
    case "similarities":
      return "Explain how these two things are similar or alike.";
    case "symbol_search":
      return "Find the matching symbol or pattern as quickly as possible. Speed is important.";
    case "coding":
      return "Use the provided key to decode the sequence as quickly as possible.";
    case "visual_puzzles":
      return "Determine which pieces fit together to form the target shape.";
    case "matrix_reasoning":
      return "Select the option that best completes the pattern matrix.";
    case "arithmetic":
      return "Solve the following problem without using pencil, paper, or calculator.";
    case "digit_span":
      return "Repeat the following number sequence in reverse order.";
    case "letter_number_sequencing":
      return "Listen to the sequence of letters and numbers. Repeat them back with NUMBERS FIRST (in numerical order), then LETTERS (in alphabetical order). Example: If you hear 'B-3-A-1', answer '1-3-A-B'.";
    case "logic_sequences":
      return "Complete the logical sequence or pattern.";
    case "pattern_completion":
      return "Identify what comes next in the pattern.";
    default:
      return "Follow the instructions provided with the question.";
  }
}

function renderResponseInput(subtest: string, value: string, onChange: (value: string) => void) {
  switch (subtest) {
    case "arithmetic":
      return (
        <div className="flex items-center space-x-3 max-w-md">
          <Input
            type="number"
            placeholder="0"
            value={value.split('|')[0] || ""}
            onChange={(e) => onChange(`${e.target.value}|${value.split('|')[1] || 'number'}`)}
            className="text-center text-lg"
          />
          <Select 
            value={value.split('|')[1] || 'number'} 
            onValueChange={(unit) => onChange(`${value.split('|')[0] || ''}|${unit}`)}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="number">number</SelectItem>
              <SelectItem value="mph">mph</SelectItem>
              <SelectItem value="minutes">minutes</SelectItem>
              <SelectItem value="dollars">dollars</SelectItem>
              <SelectItem value="percent">percent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      );
    
    case "digit_span":
      return (
        <Input
          type="text"
          placeholder="Enter digits separated by spaces"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-center text-xl font-mono tracking-wider max-w-md mx-auto"
        />
      );
    
    default:
      return (
        <Textarea
          rows={4}
          placeholder="Type your answer here..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="resize-none"
          maxLength={500}
        />
      );
  }
}
