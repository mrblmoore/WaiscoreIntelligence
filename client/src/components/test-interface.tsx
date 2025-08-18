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
  const [submissionTime, setSubmissionTime] = useState<Date | null>(null);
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
      
      // Enhanced voice settings for Letter-Number Sequencing
      utterance.rate = 0.7; // Slower for better comprehension
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      // Try to use a higher quality voice
      const voices = speechSynthesis.getVoices();
      const preferredVoices = voices.filter(voice => 
        voice.name.includes('Google') || 
        voice.name.includes('Microsoft') ||
        voice.name.includes('Alex') ||
        voice.name.includes('Daniel') ||
        voice.name.includes('Samantha')
      );
      
      if (preferredVoices.length > 0) {
        utterance.voice = preferredVoices[0];
      }
      
      setIsPlaying(true);
      utterance.onend = () => {
        setIsPlaying(false);
        setHasPlayedAudio(true);
      };
      
      speechSynthesis.speak(utterance);
    }
  };

  const replayAudio = () => {
    if (currentQuestion?.questionData?.question) {
      speakQuestion(currentQuestion.questionData.question);
    }
  };

  // Generate next question
  const generateQuestionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/assessment/${sessionId}/next-question`);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentQuestion(data.question);
      setUserResponse("");
      setStartTime(new Date());
      setSubmissionTime(null); // Reset submission time for new question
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
        // Auto-generate next question after brief delay
        setTimeout(() => {
          generateQuestionMutation.mutate();
        }, 500);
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
  }, [currentQuestion, sessionData?.session?.isCompleted]);

  const handleSubmitAnswer = () => {
    if (!currentQuestion) return;

    // Enhanced validation for specific subtests
    if (!userResponse.trim() && session.currentSubtest !== "symbol_search" && session.currentSubtest !== "coding") {
      toast({
        title: "Please provide an answer",
        description: "Enter your response before continuing.",
        variant: "destructive",
      });
      return;
    }

    // Capture submission time immediately when button is clicked
    const submissionMoment = new Date();
    setSubmissionTime(submissionMoment);

    // Use more accurate timing that accounts for processing delays
    const timeSpent = actualQuestionStart 
      ? Math.floor((submissionMoment.getTime() - actualQuestionStart.getTime()) / 1000)
      : startTime 
      ? Math.floor((submissionMoment.getTime() - startTime.getTime()) / 1000)
      : 0;
    
    submitAnswerMutation.mutate({
      questionId: currentQuestion.id,
      response: userResponse.trim(), // Remove extra spaces for better validation
      timeSpent,
    });
  };

  const handleSkipQuestion = () => {
    // Capture submission time immediately when skip button is clicked
    const submissionMoment = new Date();
    setSubmissionTime(submissionMoment);
    
    // Use more accurate timing that accounts for processing delays
    const timeSpent = actualQuestionStart 
      ? Math.floor((submissionMoment.getTime() - actualQuestionStart.getTime()) / 1000)
      : startTime 
      ? Math.floor((submissionMoment.getTime() - startTime.getTime()) / 1000)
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
  
  // Get test configuration first to use correct subtest mapping
  const testConfig = session.participantInfo?.testLength || session.participantInfo?.testConfiguration || 'full';
  const { TEST_CONFIGURATIONS } = require('@shared/schema');
  const config = TEST_CONFIGURATIONS[testConfig as keyof typeof TEST_CONFIGURATIONS] || TEST_CONFIGURATIONS.full;
  
  // Calculate current subtest index based on configured subtests, not all subtests
  const currentSubtestIndex = config.subtests.findIndex((subtestName: string) => subtestName === session.currentSubtest);

  
  const questionsPerSubtest = config.questionsPerSubtest;
  const totalQuestions = config.questions;
  const totalSubtests = config.subtests.length;
  
  // Calculate questions completed more accurately
  // Count only subtests that have been completely finished, plus current subtest progress
  const completedSubtests = Math.max(0, currentSubtestIndex); // Complete previous subtests in this config
  const currentSubtestProgress = session.currentQuestionIndex || 0;
  const questionsCompleted = (completedSubtests * questionsPerSubtest) + currentSubtestProgress;
  const progress = Math.min(100, (questionsCompleted / totalQuestions) * 100);
  
  // Debug logging for question counting
  if (process.env.NODE_ENV === 'development') {
    console.log('Question Count Debug:', {
      testConfig,
      totalQuestions,
      questionsPerSubtest,
      totalSubtests: config.subtests.length,
      currentSubtest: session.currentSubtest,
      currentSubtestIndex,
      currentQuestionIndex: session.currentQuestionIndex,
      completedSubtests,
      questionsCompleted,
      progress: Math.round(progress)
    });
  }
  
  // Current subtest progress
  const subtestProgress = ((session.currentQuestionIndex || 0) / questionsPerSubtest) * 100;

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
                Question: <span className="font-medium text-slate-900">{(session.currentQuestionIndex || 0) + 1}</span> of <span className="font-medium text-slate-900">{questionsPerSubtest}</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {currentQuestion && startTime && (
                <Timer 
                  startTime={startTime} 
                  timeLimit={currentSubtest?.timeLimit || 60} 
                  stopTime={submissionTime}
                />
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
              <span>{session.currentQuestionIndex || 0} of {questionsPerSubtest}</span>
            </div>
            <Progress value={subtestProgress} className="w-full h-2" />
          </div>
          
          {/* Subtest Navigation - Only show subtests included in current test configuration */}
          <div className="flex flex-wrap gap-2">
            {config.subtests.map((subtestName: string, index: number) => {
              const subtest = SUBTESTS.find(s => s.name === subtestName);
              if (!subtest) return null;
              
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
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-slate-900">
              {getSubtestInstructions(session.currentSubtest || "")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {/* Audio Controls for Memory Tests */}
            {(session.currentSubtest === "digit_span" || session.currentSubtest === "letter_number_sequencing") && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm font-medium text-blue-900">Audio Question</div>
                  <Button
                    onClick={replayAudio}
                    variant="outline"
                    size="sm"
                    disabled={isPlaying}
                    className="text-blue-700 border-blue-300 hover:bg-blue-100"
                  >
                    {isPlaying ? "Playing..." : "🔊 Replay Audio"}
                  </Button>
                </div>
                <div className="text-sm text-blue-800">
                  Listen carefully to the sequence and enter your response below.
                </div>
                {hasPlayedAudio && (
                  <div className="text-xs text-blue-600 mt-2">✓ Audio played</div>
                )}
              </div>
            )}

            {/* Question Display with Visual Blocking for Audio Tests */}
            <div className="mb-6">
              <div className={`text-lg text-slate-900 ${
                (session.currentSubtest === "digit_span" || session.currentSubtest === "letter_number_sequencing") 
                ? "blur-lg opacity-10 pointer-events-none select-none" 
                : ""
              }`}>
                {currentQuestion.questionData?.question}
              </div>
              
              {/* Special Instructions for Letter-Number Sequencing */}
              {session.currentSubtest === "letter_number_sequencing" && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="text-sm font-medium text-yellow-900 mb-2">Instructions:</div>
                  <div className="text-sm text-yellow-800">
                    1. Listen to the sequence of letters and numbers<br/>
                    2. Say the numbers first in ascending order<br/>
                    3. Then say the letters in alphabetical order<br/>
                    4. Example: If you hear "B-5-A-2", respond with "2-5-A-B"
                  </div>
                </div>
              )}
            </div>

            {/* Response Input */}
            <div className="mb-6">
              {renderResponseInput(session.currentSubtest || "", userResponse, setUserResponse)}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleSubmitAnswer}
                disabled={submitAnswerMutation.isPending}
                className="flex-1 bg-clinical-blue hover:bg-blue-700 text-white"
              >
                {submitAnswerMutation.isPending ? "Submitting..." : "Submit Answer"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              
              <Button
                onClick={handleSkipQuestion}
                disabled={submitAnswerMutation.isPending}
                variant="outline"
                className="text-slate-600 border-slate-300 hover:bg-slate-50"
              >
                Skip Question
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {!currentQuestion && (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-clinical-blue mx-auto mb-4"></div>
            <p className="text-slate-600">Generating your next question...</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function getSubtestInstructions(subtest: string): string {
  switch (subtest) {
    case "vocabulary":
      return "Define the meaning of each word";
    case "similarities":
      return "Explain how these two things are alike";
    case "comprehension":
      return "Answer questions about social situations and common knowledge";
    case "arithmetic":
      return "Solve math problems mentally (no calculator)";
    case "digit_span":
      return "Listen to the number sequence and repeat it backwards";
    case "letter_number_sequencing":
      return "Listen to letters and numbers, then say numbers first (ascending) then letters (alphabetical)";
    case "logic_sequences":
      return "Complete the logical pattern";
    case "pattern_completion":
      return "Identify the missing element in the sequence";
    case "figure_weights":
      return "Determine what's needed to balance the scale";
    case "symbol_search":
      return "Find the target symbols in the search group (15 seconds each)";
    case "coding":
      return "Match symbols to numbers using the key (12 seconds each)";
    case "visual_puzzles":
      return "Identify which pieces combine to form the target shape";
    case "matrix_reasoning":
      return "Complete the pattern matrix";
    default:
      return "Complete the cognitive task";
  }
}

function renderResponseInput(subtest: string, value: string, onChange: (value: string) => void) {
  switch (subtest) {
    case "similarities":
    case "comprehension":
      return (
        <Textarea
          placeholder="Enter your detailed explanation..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-[120px]"
        />
      );
    
    case "logic_sequences":
    case "pattern_completion":
    case "matrix_reasoning":
      return (
        <Input
          placeholder="Describe the pattern or provide your answer..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-lg"
        />
      );
    
    case "symbol_search":
    case "coding":
      return (
        <div className="space-y-3">
          <Input
            placeholder="Enter your answer..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="text-lg"
          />
          <div className="text-sm text-slate-600">
            Quick decision required - trust your first instinct!
          </div>
        </div>
      );
    
    default:
      return (
        <Input
          placeholder="Enter your answer..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-lg"
        />
      );
  }
}