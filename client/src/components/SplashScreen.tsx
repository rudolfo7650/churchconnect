import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronRight, Users, Calendar, MessageCircle, ShoppingBag } from "lucide-react";
import logoUrl from "@assets/churchconnect-logo_1758098485595.png";

interface SplashScreenProps {
  userFullName?: string;
  churchName?: string;
  onContinue: () => void;
}

export default function SplashScreen({ userFullName, churchName, onContinue }: SplashScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const slides = [
    {
      icon: Users,
      title: "Welcome to Church Connect",
      description: userFullName && userFullName !== "Welcome" 
        ? `Hi ${userFullName}! Connect with your church community like never before.`
        : `Connect with your church community like never before.`,
      color: "text-blue-600"
    },
    {
      icon: Calendar,
      title: "Stay Updated",
      description: "Never miss an event, service, or important announcement from your church.",
      color: "text-green-600"
    },
    {
      icon: MessageCircle,
      title: "Connect & Communicate",
      description: "Send prayer requests, join group conversations, and stay connected with fellow members.",
      color: "text-purple-600"
    },
    {
      icon: ShoppingBag,
      title: "Church Shop",
      description: "Browse and purchase church merchandise, books, and event tickets all in one place.",
      color: "text-orange-600"
    }
  ];

  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isAutoPlaying, slides.length]);

  const handleSlideChange = (index: number) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
  };

  const currentSlideData = slides[currentSlide];
  const IconComponent = currentSlideData.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-primary/10 p-4">
      <Card className="w-full max-w-lg">
        <CardContent className="p-8">
          {/* Church Logo/Icon */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-4 bg-white dark:bg-white rounded-lg p-2 shadow-sm border border-border">
              <img 
                src={logoUrl} 
                alt="Church Connect Logo" 
                className="w-full h-full object-contain rounded-md"
                data-testid="img-logo-splash"
              />
            </div>
            {churchName && (
              <p className="text-sm text-muted-foreground">{churchName}</p>
            )}
          </div>

          {/* Current Slide Content */}
          <div className="text-center mb-8">
            <div className={`w-16 h-16 rounded-full bg-background border-2 border-current ${currentSlideData.color} flex items-center justify-center mx-auto mb-4`}>
              <IconComponent size={32} />
            </div>
            
            <h2 className="text-2xl font-bold mb-3" data-testid="text-splash-title">
              {currentSlideData.title}
            </h2>
            
            <p className="text-muted-foreground text-lg leading-relaxed" data-testid="text-splash-description">
              {currentSlideData.description}
            </p>
          </div>

          {/* Slide Indicators */}
          <div className="flex justify-center space-x-2 mb-8">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => handleSlideChange(index)}
                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                  index === currentSlide 
                    ? 'bg-primary' 
                    : 'bg-muted-foreground/30 hover:bg-muted-foreground/50'
                }`}
                data-testid={`button-slide-${index}`}
              />
            ))}
          </div>

          {/* Continue Button */}
          <Button 
            className="w-full gap-2"
            onClick={onContinue}
            size="lg"
            data-testid="button-continue"
          >
            Get Started
            <ChevronRight size={20} />
          </Button>

          {/* Skip Option */}
          <div className="text-center mt-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={onContinue}
              data-testid="button-skip"
            >
              Skip intro
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}