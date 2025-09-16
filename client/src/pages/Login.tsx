import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export default function Login() {
  const [fullName, setFullName] = useState("");
  const [selectedChurch, setSelectedChurch] = useState("");
  const [pin, setPin] = useState("");
  
  // todo: remove mock functionality - replace with real church list
  const mockChurches = [
    "Grace Community Church",
    "First Baptist Church", 
    "New Life Christian Center",
    "Trinity Methodist Church",
    "Hope Fellowship Church"
  ];

  const handleLogin = () => {
    console.log("Login attempt:", { fullName, selectedChurch, pin });
    // This will be replaced with actual authentication
  };

  const isFormValid = fullName && selectedChurch && pin.length === 4;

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
            Connect with your church community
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
              <Select value={selectedChurch} onValueChange={setSelectedChurch}>
                <SelectTrigger data-testid="select-church">
                  <SelectValue placeholder="Choose your church" />
                </SelectTrigger>
                <SelectContent>
                  {mockChurches.map((church) => (
                    <SelectItem key={church} value={church}>
                      {church}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="pin">4-Digit PIN</Label>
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
          </div>
          
          <Button 
            className="w-full"
            onClick={handleLogin}
            disabled={!isFormValid}
            data-testid="button-login"
          >
            Sign In
          </Button>
          
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              New to Church Connect?
            </p>
            <Button variant="link" data-testid="button-contact-admin">
              Contact your church administrator
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}