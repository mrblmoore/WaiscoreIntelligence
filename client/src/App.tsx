import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Assessment from "@/pages/assessment";
import QuestionReview from "@/pages/question-review";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Assessment} />
      <Route path="/assessment/:sessionId?" component={Assessment} />
      <Route path="/questions/:sessionId" component={QuestionReview} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
