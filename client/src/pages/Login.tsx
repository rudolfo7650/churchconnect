import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import logoUrl from "@assets/churchconnect-logo_1758098485595.png";
import { ThemeToggle } from "@/components/ThemeToggle";

type Church = {
  id: string;
  name: string;
};

export default function Login() {
  const [fullName, setFullName] = useState("");
  const [selectedChurch, setSelectedChurch] = useState("");
  const [pin, setPin] = useState("");
  const [showForgotPin, setShowForgotPin] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Load churches from API
  const { data: churches = [], isLoading: churchesLoading } = useQuery<Church[]>({
    queryKey: ['/api/churches'],
    retry: false
  });

  const handleLogin = async () => {
    if (!isFormValid) {
      return;
    }
    
    setIsLogging(true);
    try {
      const response = await apiRequest('POST', '/api/auth/demo-login', {
        fullName,
        churchId: selectedChurch,
        pin
      });
      
      toast({
        title: "Welcome back!",
        description: "You've been logged in successfully."
      });
      
      // Invalidate auth query to refetch user data and trigger re-render
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      
      // Smooth navigation to home page
      setLocation('/');
      
    } catch (error: any) {
      console.error('Login failed:', error);
      toast({
        title: "Login Failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive"
      });
    } finally {
      setIsLogging(false);
    }
  };

  const handleForgotPin = async () => {
    if (!fullName || !selectedChurch) {
      toast({
        title: "Missing Information",
        description: "Please enter your full name and select your church first.",
        variant: "destructive"
      });
      return;
    }

    try {
      await apiRequest('POST', '/api/auth/forgot-pin', {
        fullName,
        churchId: selectedChurch
      });
      
      toast({
        title: "PIN Reset Request Sent",
        description: "Please contact your church administrator to reset your PIN."
      });
      
      setShowForgotPin(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to process PIN reset request.",
        variant: "destructive"
      });
    }
  };

  const isFormValid = fullName && selectedChurch && pin.length === 4;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="w-20 h-20 mx-auto mb-4 bg-white dark:bg-white rounded-lg p-2 shadow-sm border border-border">
            <img 
              src={logoUrl} 
              alt="Church Connect Logo" 
              className="w-full h-full object-contain rounded-md"
              data-testid="img-logo-login"
            />
          </div>
          <CardTitle className="text-2xl font-display" data-testid="text-app-title">
            Church Connect
          </CardTitle>
          <p className="text-muted-foreground">
            Welcome back! Please sign in to your account
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                data-testid="input-full-name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="church">Select Your Church</Label>
              <Select value={selectedChurch} onValueChange={setSelectedChurch} disabled={churchesLoading}>
                <SelectTrigger data-testid="select-church">
                  <SelectValue placeholder={churchesLoading ? "Loading churches..." : "Choose your church"} />
                </SelectTrigger>
                <SelectContent>
                  {churches.map((church) => (
                    <SelectItem key={church.id} value={church.id}>
                      {church.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="pin">Enter 4-Digit PIN</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowForgotPin(!showForgotPin)}
                  data-testid="button-forgot-pin"
                  className="text-xs p-0 h-auto"
                >
                  Forgot PIN?
                </Button>
              </div>
              <Input
                id="pin"
                type="password"
                placeholder="Enter your 4-digit PIN"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                data-testid="input-pin"
              />
              {showForgotPin && (
                <div className="p-3 bg-muted/50 rounded-md space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Please contact your church administrator to reset your PIN.
                  </p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={handleForgotPin}
                    data-testid="button-request-pin-reset"
                  >
                    Request PIN Reset
                  </Button>
                </div>
              )}
            </div>
          </div>
          
          <Button 
            className="w-full"
            onClick={handleLogin}
            disabled={!isFormValid || isLogging || churchesLoading}
            data-testid="button-login-submit"
          >
            {isLogging ? "Signing In..." : "Sign In"}
          </Button>
          
          <div className="text-center space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Demo Credentials
              </p>
              <div className="text-xs space-y-1 text-muted-foreground">
                <div className="p-2 bg-muted/50 rounded-md">
                  <div className="font-medium text-foreground mb-1">Church: Holy Trinity Cathedral</div>
                  <div>John Smith (Member) - PIN: 9999</div>
                  <div>Mary Thompson (Member) - PIN: 7777</div>
                  <div>Pastor Michael Johnson (Admin) - PIN: 1234</div>
                  <div>Sarah Williams (Admin) - PIN: 5678</div>
                  <div className="font-semibold text-primary">System Administrator (Super Admin) - PIN: 0000</div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                New to Church Connect?
              </p>
              <Link href="/signup">
                <Button variant="ghost" data-testid="link-signup" className="w-full">
                  Create an account
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="flex justify-center pt-4 border-t border-border">
            <ThemeToggle />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}