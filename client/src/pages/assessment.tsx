import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Brain, Settings, RefreshCw, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import IntakeWizard from "@/components/intake-wizard";
import TestInterface from "@/components/test-interface";
import ResultsDisplay from "@/components/results-display";
import SessionRecovery from "@/components/session-recovery";
import TutorialModal from "@/components/tutorial-modal";
import UserHeader from "@/components/user-header";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Assessment() {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const [activeTab, setActiveTab] = useState("intake");
  const [showTutorial, setShowTutorial] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() => {
    // Persist session ID across page refreshes
    return sessionId || localStorage.getItem('currentAssessmentSessionId') || null;
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Save session ID to localStorage when it changes
  useEffect(() => {
    if (currentSessionId) {
      localStorage.setItem('currentAssessmentSessionId', currentSessionId);
    } else {
      localStorage.removeItem('currentAssessmentSessionId');
    }
  }, [currentSessionId]);

  // Fetch session data if sessionId exists
  const { data: sessionData, isLoading } = useQuery({
    queryKey: [`/api/assessment/${currentSessionId}`],
    enabled: !!currentSessionId,
  });

  // Create new assessment session
  const createSessionMutation = useMutation({
    mutationFn: async (participantInfo: any) => {
      console.log('Making API request to start assessment...');
      // Check if user is authenticated first
      try {
        const authCheck = await fetch('/api/auth/me', { credentials: 'include' });
        console.log('Auth check response:', authCheck.status, authCheck.statusText);
        if (!authCheck.ok) {
          console.log('User not authenticated, creating guest session...');
          const guestResponse = await fetch('/api/auth/guest', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' }
          });
          if (!guestResponse.ok) {
            throw new Error('Failed to create guest session');
          }
          console.log('Guest session created successfully');
        } else {
          console.log('User already authenticated');
        }
      } catch (authError) {
        console.error('Authentication check failed:', authError);
      }
      
      const response = await apiRequest("POST", "/api/assessment/start", participantInfo);
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentSessionId(data.sessionId);
      setActiveTab("test");
      toast({
        title: "Assessment Started",
        description: "Your cognitive assessment has begun.",
      });
    },
    onError: (error: any) => {
      console.error('Assessment start error:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Determine which tab should be active based on session state
  useEffect(() => {
    if (sessionData && typeof sessionData === 'object' && 'session' in sessionData) {
      const session = (sessionData as any).session;
      if (session?.isCompleted) {
        setActiveTab("results");
        localStorage.setItem('lastActiveTab', 'results');
      } else if (session?.currentSubtest) {
        setActiveTab("test");
        localStorage.setItem('lastActiveTab', 'test');
      } else {
        // Restore last active tab on page refresh
        const lastTab = localStorage.getItem('lastActiveTab');
        if (lastTab && (lastTab === 'test' || lastTab === 'results')) {
          setActiveTab(lastTab);
        }
      }
    }
  }, [sessionData]);

  // Restore tab state on component mount
  useEffect(() => {
    if (currentSessionId && !sessionData) {
      const lastTab = localStorage.getItem('lastActiveTab');
      if (lastTab && (lastTab === 'test' || lastTab === 'results')) {
        setActiveTab(lastTab);
      }
    }
  }, [currentSessionId, sessionData]);

  const handleStartAssessment = (participantInfo: any) => {
    console.log('handleStartAssessment called with:', participantInfo);
    // Show tutorial before starting assessment
    setShowTutorial(true);
    console.log('Tutorial modal should now be visible');
    // Store participant info temporarily
    sessionStorage.setItem('pendingParticipantInfo', JSON.stringify(participantInfo));
  };

  const handleTutorialComplete = () => {
    // Get stored participant info and create session
    const participantInfo = JSON.parse(sessionStorage.getItem('pendingParticipantInfo') || '{}');
    sessionStorage.removeItem('pendingParticipantInfo');
    setShowTutorial(false);
    createSessionMutation.mutate(participantInfo);
  };

  const handleAssessmentComplete = () => {
    setActiveTab("results");
    localStorage.setItem('lastActiveTab', 'results');
    queryClient.invalidateQueries({ queryKey: [`/api/assessment/${currentSessionId}`] });
  };

  // Clean up localStorage when assessment is completed
  const cleanupSession = () => {
    localStorage.removeItem('currentAssessmentSessionId');
    localStorage.removeItem('lastActiveTab');
    setCurrentSessionId(null);
    setActiveTab("intake");
  };

  // Restart assessment - go back to intake
  const handleRestart = () => {
    if (window.confirm('Are you sure you want to restart? This will clear your current progress.')) {
      cleanupSession();
      queryClient.clear(); // Clear all cached data
      toast({
        title: "Assessment Reset",
        description: "You can now start a new assessment.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Brain className="h-8 w-8 animate-spin mx-auto mb-4 text-clinical-blue" />
          <p className="text-slate-600">Loading assessment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* User Header */}
      <UserHeader />

      {/* Assessment Controls */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {currentSessionId && (
                <div className="text-sm text-slate-600">
                  Session #{currentSessionId.slice(-6)}
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {currentSessionId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRestart}
                  className="flex items-center space-x-2 hover:bg-red-50 hover:border-red-300"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Restart</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          {/* Tab Navigation */}
          <TabsList className="grid w-full grid-cols-3 bg-slate-100 p-1">
            <TabsTrigger 
              value="intake" 
              className="flex items-center space-x-2"
              disabled={!!currentSessionId && (sessionData as any)?.session?.currentSubtest}
            >
              <span className="text-sm">👤 Background Intake</span>
            </TabsTrigger>
            <TabsTrigger 
              value="test" 
              className="flex items-center space-x-2"
              disabled={!currentSessionId}
            >
              <span className="text-sm">📋 Assessment</span>
            </TabsTrigger>
            <TabsTrigger 
              value="results" 
              className="flex items-center space-x-2"
              disabled={!currentSessionId || !(sessionData as any)?.session?.isCompleted}
            >
              <span className="text-sm">📊 Results & Interpretation</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab Content */}
          <TabsContent value="intake" className="space-y-6">
            {/* Show session recovery prominently if there's a stored session */}
            {typeof window !== 'undefined' && localStorage.getItem('currentAssessmentSessionId') && !currentSessionId && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-amber-800">
                    <strong>Assessment Found:</strong> It looks like you have an assessment in progress.
                  </span>
                  <Button 
                    onClick={() => {
                      const storedSessionId = localStorage.getItem('currentAssessmentSessionId');
                      if (storedSessionId) {
                        setCurrentSessionId(storedSessionId);
                        setActiveTab('test');
                      }
                    }}
                    className="ml-4 bg-amber-600 hover:bg-amber-700"
                  >
                    Resume Assessment
                  </Button>
                </div>
              </div>
            )}
            
            <IntakeWizard 
              onSubmit={handleStartAssessment}
              isLoading={createSessionMutation.isPending}
            />
          </TabsContent>

          <TabsContent value="resume" className="space-y-6">
            <SessionRecovery 
              onResumeSession={(sessionId) => {
                setCurrentSessionId(sessionId);
                setActiveTab("test");
              }}
            />
          </TabsContent>

          <TabsContent value="test" className="space-y-6">
            {currentSessionId && (
              <TestInterface 
                sessionId={currentSessionId}
                sessionData={sessionData}
                onComplete={handleAssessmentComplete}
              />
            )}
          </TabsContent>

          <TabsContent value="results" className="space-y-6">
            {currentSessionId && (sessionData as any)?.session?.isCompleted && (
              <ResultsDisplay sessionId={currentSessionId} />
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-semibold text-slate-900 mb-3">Assessment Information</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>• Advanced cognitive assessment</li>
                <li>• AI-enhanced evaluation</li>
                <li>• Cultural bias considerations</li>
                <li>• Professional interpretation</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-3">Important Disclaimers</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>• For research and educational purposes</li>
                <li>• Not a substitute for clinical assessment</li>
                <li>• Results are estimates, not diagnoses</li>
                <li>• Consult professionals for clinical needs</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-3">Privacy & Ethics</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>• Data encrypted and secure</li>
                <li>• No personal information stored</li>
                <li>• HIPAA-compliant practices</li>
                <li>• Ethical AI evaluation standards</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 mt-8 pt-8 text-center text-sm text-slate-500">
            <p>© 2024 The Animus Project - Professional Cognitive Assessment Platform. Advanced AI-powered psychometric evaluation system.</p>
          </div>
        </div>
      </footer>

      {/* Tutorial Modal */}
      <TutorialModal 
        isOpen={showTutorial}
        onStartTest={handleTutorialComplete}
      />
    </div>
  );
}
