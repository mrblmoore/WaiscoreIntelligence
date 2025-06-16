import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { RefreshCw } from "lucide-react";

interface SessionRecoveryProps {
  onResumeSession: (sessionId: string) => void;
}

export default function SessionRecovery({ onResumeSession }: SessionRecoveryProps) {
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");

  const resumeMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest('/api/assessment/resume', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response;
    },
    onSuccess: (data) => {
      onResumeSession(data.sessionId);
    },
    onError: (error: any) => {
      setError(error.message || "Failed to resume session. Please check the session ID.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId.trim()) {
      setError("Please enter a session ID");
      return;
    }
    setError("");
    resumeMutation.mutate(sessionId.trim());
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <RefreshCw className="h-5 w-5" />
          Resume Assessment
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sessionId" className="block text-sm font-medium text-slate-700 mb-2">
              Session ID
            </label>
            <Input
              id="sessionId"
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="Enter your session ID"
              disabled={resumeMutation.isPending}
            />
          </div>

          {error && (
            <Alert className="bg-red-50 border-red-200">
              <AlertDescription className="text-red-800">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            type="submit" 
            className="w-full bg-clinical-blue hover:bg-blue-700" 
            disabled={resumeMutation.isPending}
          >
            {resumeMutation.isPending ? "Resuming..." : "Resume Assessment"}
          </Button>
        </form>

        <div className="mt-4 text-xs text-slate-500 text-center">
          <p>Your session ID was provided when you started the assessment.</p>
          <p>If you lost it, you'll need to start a new assessment.</p>
        </div>
      </CardContent>
    </Card>
  );
}