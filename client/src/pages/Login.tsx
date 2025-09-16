import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

type Church = {
  id: string;
  name: string;
};

export default function Login() {
  const [fullName, setFullName] = useState("");
  const [selectedChurch, setSelectedChurch] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isLogging, setIsLogging] = useState(false);
  const { toast } = useToast();
  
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
      const response = await apiRequest('POST', '/api/auth/register', {
        fullName,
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
        // Try to log in instead
        try {
          const loginResponse = await apiRequest('POST', '/api/auth/demo-login', {
            fullName,
            churchId: selectedChurch,
            pin
          });
          
          toast({
            title: "Welcome back!",
            description: "You've been logged in successfully."
          });
          
          window.location.reload();
        } catch (loginError: any) {
          toast({
            title: "Sign Up Failed",
            description: "This account may already exist. Please try the demo credentials below.",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Sign Up Failed",
          description: error.message || "Please check your information and try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsLogging(false);
    }
  };

  const isFormValid = fullName && selectedChurch && pin.length === 4 && pin === confirmPin;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto">
            <div className="text-2xl font-bold text-primary-foreground">CC</div>
          </div>
          <CardTitle className="text-2xl font-display" data-testid="text-app-title">
            Church Connect
          </CardTitle>
          <p className="text-muted-foreground">
            Sign up to connect with your church community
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
              <Label htmlFor="pin">Enter 4-Digit PIN</Label>
              <Input
                id="pin"
                type="password"
                placeholder="Enter your 4-digit PIN"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                data-testid="input-pin"
              />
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
            </div>
          </div>
          
          <Button 
            className="w-full"
            onClick={handleLogin}
            disabled={!isFormValid || isLogging || churchesLoading}
            data-testid="button-signup"
          >
            {isLogging ? "Signing Up..." : "Sign Up"}
          </Button>
          
          <div className="text-center space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Demo Credentials
              </p>
              <div className="text-xs space-y-1 text-muted-foreground">
                <div className="p-2 bg-muted/50 rounded-md">
                  <div className="font-medium text-foreground mb-1">Church: Grace Community Church</div>
                  <div>John Smith (Member) - PIN: 9999</div>
                  <div>Mary Thompson (Member) - PIN: 7777</div>
                  <div>Pastor Michael Johnson (Admin) - PIN: 1234</div>
                  <div>Sarah Williams (Admin) - PIN: 5678</div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                New to Church Connect?
              </p>
              <Button variant="ghost" data-testid="button-contact-admin">
                Contact your church administrator
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}