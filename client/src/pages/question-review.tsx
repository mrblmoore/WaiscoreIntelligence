import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { ArrowLeft, CheckCircle, XCircle, Clock, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function QuestionReview() {
  const [match, params] = useRoute("/questions/:sessionId");
  const sessionId = params?.sessionId;

  const { data, isLoading, error } = useQuery({
    queryKey: [`/api/assessment/${sessionId}/questions`],
    enabled: !!sessionId,
  });



  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-clinical-blue mx-auto"></div>
          <p className="mt-2 text-slate-600">Loading question review...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Unable to Load Questions</h2>
            <p className="text-slate-600 mb-4">
              Error: {error ? JSON.stringify(error) : 'No data received'}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              SessionId: {sessionId || 'Missing'}, Data: {data ? 'Received' : 'None'}
            </p>
            <Button onClick={() => window.close()} variant="outline">
              Close Window
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { questions, totalQuestions } = data as { questions: any[], totalQuestions: number };

  // Group questions by subtest
  const questionsBySubtest = questions.reduce((acc: any, q: any) => {
    if (!acc[q.subtest]) {
      acc[q.subtest] = [];
    }
    acc[q.subtest].push(q);
    return acc;
  }, {});

  const correctAnswers = questions.filter((q: any) => q.isCorrect).length;
  const accuracyRate = Math.round((correctAnswers / totalQuestions) * 100);

  const subtestNames: Record<string, string> = {
    vocabulary: 'Vocabulary',
    similarities: 'Similarities',
    comprehension: 'Comprehension',
    arithmetic: 'Arithmetic',
    digit_span: 'Digit Span',
    letter_number_sequencing: 'Letter-Number Sequencing',
    logic_sequences: 'Logic Sequences',
    pattern_completion: 'Pattern Completion',
    figure_weights: 'Figure Weights',
    symbol_search: 'Symbol Search',
    coding: 'Coding',
    visual_puzzles: 'Visual Puzzles',
    matrix_reasoning: 'Matrix Reasoning'
  };

  return (
    <div className="min-h-screen bg-slate-50 py-4 sm:py-8">
      <div className="max-w-4xl mx-auto px-3 sm:px-4">
        {/* Header */}
        <div className="mb-8">
          <Button 
            onClick={() => window.close()} 
            variant="ghost" 
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Close Review
          </Button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Question Review</h1>
              <p className="text-slate-600 mt-1">Detailed analysis of your assessment responses</p>
            </div>
            
            {/* Summary Stats */}
            <div className="text-left sm:text-right">
              <div className="text-xl sm:text-2xl font-bold text-slate-900">{correctAnswers}/{totalQuestions}</div>
              <div className="text-sm text-slate-600">Correct ({accuracyRate}%)</div>
            </div>
          </div>
        </div>

        {/* Questions by Subtest */}
        <div className="space-y-6">
          {Object.entries(questionsBySubtest).map(([subtest, subtestQuestions]: [string, any]) => (
            <Card key={subtest} className="shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl text-slate-900">
                  {subtestNames[subtest] || subtest}
                  <Badge variant="secondary" className="ml-3">
                    {(subtestQuestions as any[]).length} questions
                  </Badge>
                </CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {(subtestQuestions as any[]).map((question: any, index: number) => (
                  <div key={question.id}>
                    {index > 0 && <Separator className="mb-6" />}
                    
                    <div className="space-y-4">
                      {/* Question Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          {question.isCorrect ? (
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                          )}
                          <div>
                            <Badge variant={question.isCorrect ? "default" : "destructive"}>
                              Score: {question.score}/4
                            </Badge>
                            {question.timeLimit > 0 && (
                              <Badge variant="outline" className="ml-2">
                                <Clock className="h-3 w-3 mr-1" />
                                {question.timeSpent}s / {question.timeLimit}s
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Question Content */}
                      <div className="bg-slate-50 rounded-lg p-4">
                        <div className="font-medium text-slate-900 mb-2">Question:</div>
                        <div className="text-slate-700 mb-4">{question.question}</div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className="font-medium text-slate-900 mb-1">Your Answer:</div>
                            <div className={`p-3 rounded border text-sm ${question.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                              {question.userResponse}
                            </div>
                          </div>
                          
                          <div>
                            <div className="font-medium text-slate-900 mb-1">Expected Answer:</div>
                            <div className="p-3 rounded border bg-blue-50 border-blue-200 text-sm">
                              {question.expectedAnswer}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Analysis */}
                      {question.analysis && (
                        <div className="bg-blue-50 rounded-lg p-4">
                          <div className="font-medium text-blue-900 mb-2">
                            <Target className="h-4 w-4 inline mr-2" />
                            Analysis:
                          </div>
                          <div className="text-blue-800 text-sm">{question.analysis}</div>
                          
                          {((Array.isArray(question.strengths) && question.strengths.length > 0) || (Array.isArray(question.weaknesses) && question.weaknesses.length > 0)) && (
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {Array.isArray(question.strengths) && question.strengths.length > 0 && (
                                <div>
                                  <div className="font-medium text-green-700 text-sm mb-1">Strengths:</div>
                                  <ul className="text-green-600 text-xs space-y-1">
                                    {question.strengths.map((strength: string, i: number) => (
                                      <li key={i}>• {strength}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              
                              {Array.isArray(question.weaknesses) && question.weaknesses.length > 0 && (
                                <div>
                                  <div className="font-medium text-amber-700 text-sm mb-1">Areas for Growth:</div>
                                  <ul className="text-amber-600 text-xs space-y-1">
                                    {question.weaknesses.map((weakness: string, i: number) => (
                                      <li key={i}>• {weakness}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <Button onClick={() => window.close()} variant="outline">
            Close Review
          </Button>
        </div>
      </div>
    </div>
  );
}