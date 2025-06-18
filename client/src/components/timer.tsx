import { useState, useEffect } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TimerProps {
  startTime: Date;
  timeLimit: number; // in seconds
  stopTime?: Date | null; // When timer should stop (submission time)
  onTimeUp?: () => void;
}

export default function Timer({ startTime, timeLimit, stopTime, onTimeUp }: TimerProps) {
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isWarning, setIsWarning] = useState(false);
  const [isStopped, setIsStopped] = useState(false);

  useEffect(() => {
    if (stopTime) {
      // Timer stopped - calculate final elapsed time
      const finalElapsed = Math.floor((stopTime.getTime() - startTime.getTime()) / 1000);
      setTimeElapsed(finalElapsed);
      setIsStopped(true);
      return;
    }

    setIsStopped(false);
    const interval = setInterval(() => {
      const elapsed = Math.floor((new Date().getTime() - startTime.getTime()) / 1000);
      setTimeElapsed(elapsed);

      // Warning when 80% of time is used
      if (elapsed >= timeLimit * 0.8) {
        setIsWarning(true);
      }

      // Time up
      if (elapsed >= timeLimit) {
        clearInterval(interval);
        onTimeUp?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, timeLimit, onTimeUp]);

  const timeRemaining = Math.max(0, timeLimit - timeElapsed);
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;

  const formatTime = (time: number) => time.toString().padStart(2, '0');

  if (isStopped) {
    // Show final time when stopped
    const finalMinutes = Math.floor(timeElapsed / 60);
    const finalSeconds = timeElapsed % 60;
    
    return (
      <div className="flex items-center space-x-2">
        <Clock className="h-4 w-4 text-green-600" />
        <span className="text-sm text-slate-600">Final Time:</span>
        <Badge variant="outline" className="font-mono bg-green-50 text-green-700 border-green-200">
          {formatTime(finalMinutes)}:{formatTime(finalSeconds)} ⏸
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      <Clock className={`h-4 w-4 ${isWarning ? 'text-orange-500' : 'text-slate-500'}`} />
      <span className="text-sm text-slate-600">Time Remaining:</span>
      <Badge 
        variant={isWarning ? "destructive" : "secondary"}
        className={`font-mono ${isWarning ? 'animate-pulse' : ''}`}
      >
        {isWarning && <AlertTriangle className="h-3 w-3 mr-1" />}
        {formatTime(minutes)}:{formatTime(seconds)}
      </Badge>
    </div>
  );
}
