import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import logoUrl from "@assets/churchconnect-logo_1758098485595.png";
import { ThemeToggle } from "@/components/ThemeToggle";

type Church = {
  id: string;
  name: string;
};

export default function Signup() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedChurch, setSelectedChurch] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isSigningUp, setIsSigningUp] = useState(false);
  const { toast } = useToast();
  
  // Load churches from API
  const { data: churches = [], isLoading: churchesLoading } = useQuery<Church[]>({
    queryKey: ['/api/churches'],
    retry: false
  });

  const handleSignup = async () => {
    if (!isFormValid) {
      return;
    }
    
    setIsSigningUp(true);
    try {
      const response = await apiRequest('POST', '/api/auth/register', {
        fullName,
        email,
        churchId: selectedChurch,
        pin
      });
      
      toast({
        title: "Welcome to Church Connect!",
        description: "Your account has been created successfully."
      });
      
      // Refresh the page to show the authenticated app
      window.location.reload();
      
    } catch (error: any) {
      console.error('Registration failed:', error);
      
      // Check if it's a "user already exists" error
      if (error.message && error.message.includes('already exists')) {
        toast({
          title: "Account Already Exists",
          description: "This name is already registered with this church. Please try logging in instead.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Sign Up Failed",
          description: error.message || "Please check your information and try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsSigningUp(false);
    }
  };

  const isValidEmail = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isFormValid = fullName && isValidEmail && selectedChurch && pin.length === 4 && pin === confirmPin;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="w-20 h-20 mx-auto mb-4 bg-white dark:bg-white rounded-lg p-2 shadow-sm border border-border">
            <img 
              src={logoUrl} 
              alt="Church Connect Logo" 
              className="w-full h-full object-contain rounded-md"
              data-testid="img-logo-signup"
            />
          </div>
          <CardTitle className="text-2xl font-display" data-testid="text-app-title">
            Church Connect
          </CardTitle>
          <p className="text-muted-foreground">
            Create your account to connect with your church community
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
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-email"
              />
              <p className="text-xs text-muted-foreground">
                Used for notifications and password recovery
              </p>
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
              <Label htmlFor="pin">Enter 4-Digit PIN</Label>
              <Input
                id="pin"
                type="password"
                placeholder="Create your 4-digit PIN"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                data-testid="input-pin"
              />
              <p className="text-xs text-muted-foreground">
                This PIN will be used to securely access your account
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="confirmPin">Confirm 4-Digit PIN</Label>
              <Input
                id="confirmPin"
                type="password"
                placeholder="Re-enter your 4-digit PIN"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                data-testid="input-confirm-pin"
              />
              {pin && confirmPin && pin !== confirmPin && (
                <p className="text-sm text-destructive">PINs do not match</p>
              )}
              {pin && confirmPin && pin === confirmPin && (
                <p className="text-sm text-green-600">PINs match!</p>
              )}
            </div>
          </div>
          
          <Button 
            className="w-full"
            onClick={handleSignup}
            disabled={!isFormValid || isSigningUp || churchesLoading}
            data-testid="button-signup-submit"
          >
            {isSigningUp ? "Creating Account..." : "Create Account"}
          </Button>
          
          <div className="text-center space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Demo Credentials (for testing)
              </p>
              <div className="text-xs space-y-1 text-muted-foreground">
                <div className="p-2 bg-muted/50 rounded-md">
                  <div className="font-medium text-foreground mb-1">Grace Community Church</div>
                  <div>John Smith (Member) - PIN: 9999</div>
                  <div>Mary Thompson (Member) - PIN: 7777</div>
                  <div>Pastor Michael Johnson (Admin) - PIN: 1234</div>
                  <div>Sarah Williams (Admin) - PIN: 5678</div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Already have an account?
              </p>
              <Link href="/">
                <Button variant="ghost" data-testid="link-login" className="w-full">
                  Sign in to your account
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