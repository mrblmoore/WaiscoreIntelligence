import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Brain, User, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: string | number;
  username: string;
  email?: string;
  isGuest: boolean;
  lastTestDate?: string;
}

export default function UserHeader() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: user } = useQuery({
    queryKey: ['/api/auth/me'],
  }) as { data: User };

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Logout failed');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.removeQueries();
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been logged out successfully",
      });
      setLocation('/auth');
      // Force refresh to clear any cached data
      window.location.reload();
    },
    onError: (error: any) => {
      toast({
        title: "Logout failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const canRetakeTest = () => {
    if (!user?.lastTestDate || user.isGuest) return true;
    
    const lastTest = new Date(user.lastTestDate);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    return lastTest <= thirtyDaysAgo;
  };

  const getNextTestDate = () => {
    if (!user?.lastTestDate) return null;
    
    const nextTest = new Date(user.lastTestDate);
    nextTest.setDate(nextTest.getDate() + 30);
    return nextTest;
  };

  return (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <Brain className="text-clinical-blue text-2xl" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">The Animus Project</h1>
              <p className="text-xs text-slate-500 hidden sm:block">Professional Cognitive Assessment</p>
            </div>
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {/* Test Status */}
            {!canRetakeTest() && (
              <div className="hidden sm:flex flex-col items-end text-xs">
                <Badge variant="outline" className="text-amber-600 border-amber-200">
                  Next test available: {getNextTestDate()?.toLocaleDateString()}
                </Badge>
                <span className="text-slate-500 mt-1">30-day limit for accurate results</span>
              </div>
            )}

            {/* Account Type Badge */}
            {user?.isGuest && (
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Guest User
              </Badge>
            )}

            {/* User Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback>
                      {user?.username?.charAt(0)?.toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-80" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium leading-none">{user?.username}</p>
                      {user?.isGuest && (
                        <Badge variant="outline" className="text-xs">Guest</Badge>
                      )}
                    </div>
                    {user?.email && (
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                {/* Account Status */}
                <div className="px-2 py-2 text-xs text-slate-600">
                  {user?.isGuest ? (
                    <div className="space-y-1">
                      <p className="font-medium">Guest Account</p>
                      <p>• Test results won't be saved</p>
                      <p>• Can't track progress over time</p>
                      <p>• No 30-day testing limits</p>
                      <div className="pt-2">
                        <Button size="sm" variant="outline" className="w-full text-xs">
                          Create Account to Save Results
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="font-medium">Premium Account</p>
                      <p>• Results saved & tracked</p>
                      <p>• Progress comparison over time</p>
                      <p>• Personalized recommendations</p>
                      {user?.lastTestDate && (
                        <p>• Last test: {new Date(user.lastTestDate).toLocaleDateString()}</p>
                      )}
                    </div>
                  )}
                </div>

                <DropdownMenuSeparator />
                
                {/* Menu Items */}
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{logoutMutation.isPending ? 'Logging out...' : 'Log out'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}