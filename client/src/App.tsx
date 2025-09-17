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
import Announcements from "@/pages/Announcements";
import Prayers from "@/pages/Prayers";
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


function UnauthenticatedRouter() {
  const [showInitialSplash, setShowInitialSplash] = useState(true);

  // Show initial splash screen for 10 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInitialSplash(false);
    }, 10000); // 10 seconds

    return () => clearTimeout(timer);
  }, []);

  // Show splash screen on initial load
  if (showInitialSplash) {
    return (
      <SplashScreen 
        userFullName="Welcome"
        onContinue={() => setShowInitialSplash(false)}
      />
    );
  }

  // Show login/signup after splash screen
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route component={Login} />
    </Switch>
  );
}

function AuthenticatedRouter() {
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false
  });

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/events" component={Events} />
      <Route path="/messages" component={Messages} />
      <Route path="/shop" component={Shop} />
      <Route path="/announcements" component={Announcements} />
      <Route path="/prayers" component={Prayers} />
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

function AppContent() {
  const { data: user, isLoading, error } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false
  });

  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  // Show layout without sidebar for unauthenticated users or while loading
  if (isLoading || !user || error) {
    return (
      <div className="min-h-screen">
        <UnauthenticatedRouter />
      </div>
    );
  }

  // Show layout with sidebar for authenticated users
  return (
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
            <AuthenticatedRouter />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}