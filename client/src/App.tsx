import { Switch, Route } from "wouter";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, type CSSProperties } from "react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Events from "@/pages/Events";
import Messages from "@/pages/Messages";
import Shop from "@/pages/Shop";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import AdminDashboard from "@/pages/AdminDashboard";
import SuperAdminDashboard from "@/pages/SuperAdminDashboard";
import SplashScreen from "@/components/SplashScreen";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  churchId: string;
};

function LogoutButton() {
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await apiRequest('POST', '/api/auth/logout');
      
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out."
      });
      
      // Clear React Query cache and refresh page
      queryClient.clear();
      window.location.reload();
    } catch (error: any) {
      console.error('Logout failed:', error);
      toast({
        title: "Logout Failed",
        description: error.message || "Failed to logout. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <Button 
      variant="ghost" 
      size="sm"
      onClick={handleLogout}
      data-testid="button-logout"
      className="gap-2"
    >
      <LogOut size={16} />
      Logout
    </Button>
  );
}

function Router() {
  const [showInitialSplash, setShowInitialSplash] = useState(true);
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false
  });

  // Show initial splash screen for 10 seconds only if user is not authenticated
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInitialSplash(false);
    }, 10000); // 10 seconds

    return () => clearTimeout(timer);
  }, []);

  // Hide splash screen immediately if user is authenticated
  useEffect(() => {
    if (user && !error) {
      setShowInitialSplash(false);
    }
  }, [user, error]);

  // Show splash screen on initial load (only for unauthenticated users)
  if (showInitialSplash && (!user || isLoading)) {
    return (
      <SplashScreen 
        userFullName="Welcome"
        onContinue={() => setShowInitialSplash(false)}
      />
    );
  }

  // After splash screen, show login/signup for unauthenticated users
  if (!isLoading && (!user || error)) {
    return (
      <Switch>
        <Route path="/" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route component={Login} />
      </Switch>
    );
  }

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show authenticated app
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/events" component={Events} />
      <Route path="/messages" component={Messages} />
      <Route path="/shop" component={Shop} />
      {user?.role === "churchAdmin" && (
        <Route path="/admin" component={AdminDashboard} />
      )}
      {user?.role === "superAdmin" && (
        <Route path="/super-admin" component={SuperAdminDashboard} />
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1">
              <header className="flex items-center justify-between p-2 border-b bg-background">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <div className="flex items-center gap-2">
                  <LogoutButton />
                  <ThemeToggle />
                </div>
              </header>
              <main className="flex-1 overflow-auto">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}