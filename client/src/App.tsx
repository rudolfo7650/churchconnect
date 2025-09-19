import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNavigation } from "@/components/BottomNavigation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserProfile } from "@/components/UserProfile";
import { CartButton } from "@/components/CartButton";
import { NotificationBell } from "@/components/NotificationBell";
import { useState, useEffect } from "react";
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

  // Show layout without bottom navigation for unauthenticated users or while loading
  if (isLoading || !user || error) {
    return (
      <div className="min-h-screen">
        <UnauthenticatedRouter />
      </div>
    );
  }

  // Show layout with bottom navigation for authenticated users
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between p-2 border-b bg-gradient-to-r from-purple-600 to-blue-600 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-white">Church Connect</h1>
        </div>
        <div className="flex items-center gap-2">
          {user?.role === "member" && <CartButton />}
          <NotificationBell />
          <ThemeToggle />
          <UserProfile />
        </div>
      </header>
      <main className="pb-20 overflow-auto">
        <AuthenticatedRouter />
      </main>
      <BottomNavigation />
    </div>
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