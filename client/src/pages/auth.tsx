import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";
import AuthForm from "@/components/auth-form";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: string | number;
  username: string;
  email?: string;
  isGuest: boolean;
  lastTestDate?: string;
}

export default function AuthPage() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Login failed');
      }
      return response.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(['/api/auth/me'], user);
      toast({
        title: "Welcome back!",
        description: `Logged in as ${user.username}`,
      });
      setLocation('/');
    },
    onError: (error: any) => {
      setError(error.message || "Login failed");
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async ({ username, email, password }: { username: string; email: string; password: string }) => {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Registration failed');
      }
      return response.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(['/api/auth/me'], user);
      toast({
        title: "Account created!",
        description: `Welcome to The Animus Project, ${user.username}`,
      });
      setLocation('/');
    },
    onError: (error: any) => {
      setError(error.message || "Registration failed");
      toast({
        title: "Registration failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const guestMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Guest access failed');
      }
      return response.json();
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(['/api/auth/me'], user);
      toast({
        title: "Continue as guest",
        description: "You can create an account later to save your results",
      });
      setLocation('/');
    },
    onError: (error: any) => {
      setError(error.message || "Guest access failed");
      toast({
        title: "Guest access failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleLogin = (email: string, password: string) => {
    setError(undefined);
    setIsLoading(true);
    loginMutation.mutate({ email, password }, {
      onSettled: () => setIsLoading(false),
    });
  };

  const handleRegister = (username: string, email: string, password: string) => {
    setError(undefined);
    setIsLoading(true);
    registerMutation.mutate({ username, email, password }, {
      onSettled: () => setIsLoading(false),
    });
  };

  const handleGuestAccess = () => {
    setError(undefined);
    setIsLoading(true);
    guestMutation.mutate(undefined, {
      onSettled: () => setIsLoading(false),
    });
  };

  return (
    <AuthForm
      onLogin={handleLogin}
      onRegister={handleRegister}
      onGuestAccess={handleGuestAccess}
      isLoading={isLoading}
      error={error}
    />
  );
}