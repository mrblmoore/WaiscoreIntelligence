import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Brain, Clock, Target, Users, BookOpen, Zap, Eye, Calculator } from "lucide-react";

interface TutorialModalProps {
  isOpen: boolean;
  onStartTest: () => void;
}

export default function TutorialModal({ isOpen, onStartTest }: TutorialModalProps) {
  const [hasReadTutorial, setHasReadTutorial] = useState(false);

  const handleStartTest = () => {
    console.log('Start test clicked, hasReadTutorial:', hasReadTutorial);
    console.log('onStartTest available:', !!onStartTest);
    if (hasReadTutorial && onStartTest) {
      console.log('Calling onStartTest');
      onStartTest();
    } else {
      console.log('Cannot start test - either tutorial not read or onStartTest not available');
    }
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            <Brain className="h-6 w-6 text-clinical-blue" />
            Welcome to Your Cognitive Assessment
          </DialogTitle>
          <DialogDescription className="text-center text-lg">
            This assessment is based on professional psychological testing standards. It's designed to explore your reasoning, memory, problem-solving, and processing skills.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="px-6 pb-6 max-h-[60vh]">
          <div className="space-y-6">
            {/* What This Test Measures */}
            <section>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-clinical-blue" />
                What This Test Measures
              </h3>
              <p className="text-slate-600 mb-4">
                You'll work through several sections, each targeting a different type of cognitive ability:
              </p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="h-4 w-4 text-blue-600" />
                    <h4 className="font-medium text-blue-900">Verbal Comprehension</h4>
                  </div>
                  <p className="text-sm text-blue-800">Understanding language, word meanings, and abstract relationships between concepts.</p>
                </div>
                
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="h-4 w-4 text-green-600" />
                    <h4 className="font-medium text-green-900">Perceptual Reasoning</h4>
                  </div>
                  <p className="text-sm text-green-800">Identifying patterns, solving visual puzzles, and reasoning with symbols and shapes.</p>
                </div>
                
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="h-4 w-4 text-purple-600" />
                    <h4 className="font-medium text-purple-900">Working Memory</h4>
                  </div>
                  <p className="text-sm text-purple-800">Recalling and manipulating short-term information while performing mental tasks.</p>
                </div>
                
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="h-4 w-4 text-orange-600" />
                    <h4 className="font-medium text-orange-900">Processing Speed</h4>
                  </div>
                  <p className="text-sm text-orange-800">How quickly and accurately you interpret simple visual information under time pressure.</p>
                </div>
              </div>
              
              <p className="text-slate-600 mt-4 font-medium">
                There's no need to prepare. This isn't a knowledge test — it's about how you think.
              </p>
            </section>

            <Separator />

            {/* General Rules */}
            <section>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-clinical-blue" />
                General Rules
              </h3>
              <ul className="space-y-2 text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="text-clinical-blue font-bold">•</span>
                  Answer every question, even if you're unsure. Guessing is okay and sometimes reveals thinking patterns.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-clinical-blue font-bold">•</span>
                  Work within the time limits when provided — but don't rush unless specifically told to prioritize speed.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-clinical-blue font-bold">•</span>
                  Don't use calculators, note-taking, or any outside help. This ensures fair and accurate results.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-clinical-blue font-bold">•</span>
                  You'll receive your results at the end, with insights into your cognitive profile and suggestions for development.
                </li>
              </ul>
            </section>

            <Separator />

            {/* Timing and Pace */}
            <section>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-clinical-blue" />
                Timing and Pace
              </h3>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <ul className="space-y-2 text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="text-yellow-600 font-bold">⚡</span>
                    Some tasks prioritize speed and quick decision-making (like Processing Speed subtests)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-yellow-600 font-bold">🎯</span>
                    Others value deep thinking and reasoning quality over speed
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-yellow-600 font-bold">⏱️</span>
                    You'll see a countdown timer when time matters most
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-yellow-600 font-bold">✅</span>
                    If you finish early, you can submit and move on
                  </li>
                </ul>
              </div>
            </section>

            <Separator />

            {/* What to Expect By Section */}
            <section>
              <h3 className="text-xl font-semibold mb-4">What to Expect By Section</h3>
              
              <div className="space-y-4">
                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-2">Verbal Comprehension Tasks</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• <strong>Vocabulary:</strong> Define words and explain their meanings</li>
                    <li>• <strong>Similarities:</strong> Explain how two concepts are alike</li>
                    <li>• <strong>Comprehension:</strong> Answer questions about social situations and ethics</li>
                  </ul>
                </div>
                
                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-green-900 mb-2">Perceptual Reasoning Tasks</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• <strong>Logic Sequences:</strong> Complete patterns and logical progressions</li>
                    <li>• <strong>Matrix Reasoning:</strong> Find the missing piece in visual patterns</li>
                    <li>• <strong>Visual Puzzles:</strong> Identify which pieces combine to form shapes</li>
                    <li>• <strong>Figure Weights:</strong> Balance scale problems with symbolic reasoning</li>
                  </ul>
                </div>
                
                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-purple-900 mb-2">Working Memory Tasks</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• <strong>Arithmetic:</strong> Mental math problems without calculators</li>
                    <li>• <strong>Digit Span:</strong> Listen to number sequences and repeat them backwards</li>
                    <li>• <strong>Letter-Number Sequencing:</strong> Organize mixed sequences mentally</li>
                  </ul>
                </div>
                
                <div className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-orange-900 mb-2">Processing Speed Tasks</h4>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• <strong>Symbol Search:</strong> Quickly find target symbols in arrays (speed matters!)</li>
                    <li>• <strong>Coding:</strong> Match symbols to numbers using a key as fast as possible</li>
                  </ul>
                </div>
              </div>
            </section>

            <Separator />

            {/* Accessibility and Fairness */}
            <section>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-clinical-blue" />
                Accessibility and Fairness
              </h3>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-green-800 mb-3">
                  We know people come from different backgrounds. This test is designed to be as fair as possible — if something feels unfamiliar, just do your best. Responses are evaluated holistically, not punitively.
                </p>
                <p className="text-green-800">
                  If you experience ADHD, learning differences, or anxiety, don't worry — the system accounts for timing and reasoning quality, not just speed or perfection. The AI scoring considers cultural context and educational background.
                </p>
              </div>
            </section>

            <Separator />

            {/* What You'll Receive */}
            <section>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Calculator className="h-5 w-5 text-clinical-blue" />
                What You'll Receive Afterward
              </h3>
              <p className="text-slate-600 mb-3">After the test, you'll get a personalized report including:</p>
              
              <div className="grid md:grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded border">
                  <h4 className="font-medium text-slate-900">Cognitive Profile</h4>
                  <p className="text-sm text-slate-600">Your estimated Full-Scale IQ and domain strengths</p>
                </div>
                <div className="bg-slate-50 p-3 rounded border">
                  <h4 className="font-medium text-slate-900">Learning Style</h4>
                  <p className="text-sm text-slate-600">Personalized learning approaches that suit you</p>
                </div>
                <div className="bg-slate-50 p-3 rounded border">
                  <h4 className="font-medium text-slate-900">Growth Areas</h4>
                  <p className="text-sm text-slate-600">Specific activities for cognitive development</p>
                </div>
                <div className="bg-slate-50 p-3 rounded border">
                  <h4 className="font-medium text-slate-900">Career Insights</h4>
                  <p className="text-sm text-slate-600">Career paths that align with your cognitive profile</p>
                </div>
              </div>
            </section>
          </div>
        </ScrollArea>

        {/* Ready to Begin */}
        <div className="p-6 pt-4 border-t bg-slate-50">
          <div className="flex items-center space-x-2 mb-4">
            <Checkbox 
              id="tutorial-read" 
              checked={hasReadTutorial}
              onCheckedChange={(checked) => setHasReadTutorial(checked === true)}
            />
            <label 
              htmlFor="tutorial-read" 
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              I've read the tutorial and I'm ready to begin the assessment
            </label>
          </div>
          
          <Button 
            onClick={handleStartTest}
            disabled={!hasReadTutorial}
            className="w-full bg-clinical-blue hover:bg-blue-700 text-white py-3 text-lg font-semibold"
          >
            Start Test
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}