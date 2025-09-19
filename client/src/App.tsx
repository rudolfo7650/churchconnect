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
import PaymentProviders from "@/pages/PaymentProviders";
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

  const { data: platformSettings } = useQuery({
    queryKey: ['/api/platform-settings'],
    retry: false,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Check if homepage should be hidden for admins
  const shouldHideHomepage = 
    (user?.role === "churchAdmin" && platformSettings?.hideHomepageForChurchAdmins) ||
    (user?.role === "superAdmin" && platformSettings?.hideHomepageForSuperAdmins);

  return (
    <Switch>
      {!shouldHideHomepage && <Route path="/" component={Home} />}
      <Route path="/events" component={Events} />
      <Route path="/messages" component={Messages} />
      <Route path="/shop" component={Shop} />
      <Route path="/announcements" component={Announcements} />
      <Route path="/prayers" component={Prayers} />
      {user?.role === "churchAdmin" && (
        <Route path="/admin" component={AdminDashboard} />
      )}
      {user?.role === "superAdmin" && (
        <>
          <Route path="/super-admin" component={SuperAdminDashboard} />
          <Route path="/payment-providers" component={PaymentProviders} />
        </>
      )}
      {/* Redirect admins to their dashboard if homepage is hidden */}
      {shouldHideHomepage && user?.role === "churchAdmin" && (
        <Route path="/" component={() => { window.location.href = '/admin'; return null; }} />
      )}
      {shouldHideHomepage && user?.role === "superAdmin" && (
        <Route path="/" component={() => { window.location.href = '/super-admin'; return null; }} />
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [hasInitialized, setHasInitialized] = useState(false);
  const { data: user, isLoading, error, isFetching } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000, // 5 minutes - keep user data fresh longer
    gcTime: 10 * 60 * 1000, // 10 minutes - keep in cache longer
  });

  // Mark as initialized after first load attempt
  useEffect(() => {
    if (!isLoading) {
      setHasInitialized(true);
    }
  }, [isLoading]);

  // Show loading spinner during initial load only
  if (!hasInitialized && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login only when we're certain user is not authenticated (not during navigation loading)
  if (hasInitialized && (!user || (error && !isFetching))) {
    return (
      <div className="min-h-screen">
        <UnauthenticatedRouter />
      </div>
    );
  }

  // If we have user data or we're just refetching, show authenticated app
  if (user) {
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

  // Fallback: if we reach here, something unexpected happened, show loading
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
        <p className="text-muted-foreground">Loading...</p>
      </div>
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