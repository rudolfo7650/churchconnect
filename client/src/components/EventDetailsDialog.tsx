import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  DollarSign, 
  Ticket,
  Share2,
  Heart,
  X
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { Event } from "@shared/schema";

interface EventDetailsDialogProps {
  event: Event | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const categoryColors = {
  service: "bg-primary text-primary-foreground",
  social: "bg-accent text-accent-foreground", 
  outreach: "bg-chart-3 text-white",
  education: "bg-chart-2 text-white"
};

export function EventDetailsDialog({ event, open, onOpenChange }: EventDetailsDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // For free events - direct registration
  const freeRegisterMutation = useMutation({
    mutationFn: async () => {
      if (!event) throw new Error('No event selected');
      return await apiRequest('POST', `/api/events/${event.id}/register`);
    },
    onSuccess: () => {
      if (!event) return;
      toast({
        title: "Registration successful!",
        description: `You have been registered for ${event.title}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // For paid events - create checkout session and redirect
  const paidRegisterMutation = useMutation({
    mutationFn: async () => {
      if (!event) throw new Error('No event selected');
      return await apiRequest('POST', `/api/events/${event.id}/create-checkout`, {
        successUrl: `${window.location.origin}/events?success=true&eventId=${event.id}`,
        cancelUrl: `${window.location.origin}/events?canceled=true&eventId=${event.id}`
      });
    },
    onSuccess: (data: any) => {
      if (data.checkoutUrl) {
        setIsProcessingPayment(true);
        window.location.href = data.checkoutUrl;
      } else {
        toast({
          title: "Payment Error",
          description: "Unable to create payment session. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      setIsProcessingPayment(false);
      toast({
        title: "Registration failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRegister = () => {
    if (!event) return;
    if (event.ticketPrice && parseFloat(event.ticketPrice) > 0) {
      paidRegisterMutation.mutate();
    } else {
      freeRegisterMutation.mutate();
    }
  };

  const isLoading = freeRegisterMutation.isPending || paidRegisterMutation.isPending || isProcessingPayment;
  const isSoldOut = Boolean(event?.maxAttendees && (event?.ticketsSold || 0) >= event.maxAttendees);

  const handleShareEvent = async () => {
    if (!event) return;
    
    const shareData = {
      title: event.title,
      text: `Join me at ${event.title}!`,
      url: window.location.href
    };

    try {
      // Use Web Share API if available (mostly mobile devices)
      if (navigator.share) {
        await navigator.share(shareData);
        toast({
          title: "Event shared!",
          description: "Thank you for sharing this event",
        });
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link copied!",
          description: "Event link has been copied to your clipboard",
        });
      }
    } catch (error) {
      // Handle share cancellation or clipboard errors
      if (error instanceof Error && error.name !== 'AbortError') {
        toast({
          title: "Share failed",
          description: "Unable to share the event. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  if (!event) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-left pr-8">
            {event.title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Event Image */}
          {event.imageUrl && (
            <div className="w-full h-48 rounded-lg overflow-hidden">
              <img 
                src={event.imageUrl} 
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Event Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="font-medium">
                  {new Date(event.date).toLocaleDateString('en-US', { 
                    weekday: 'long',
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
              
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-primary" />
                <span>
                  {new Date(event.startTime).toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit' 
                  })}
                  {event.endTime && ` - ${new Date(event.endTime).toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit' 
                  })}`}
                </span>
              </div>
              
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{event.location}</span>
              </div>
              
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-primary" />
                <span>
                  {event.ticketsSold || 0} attending
                  {event.maxAttendees && ` of ${event.maxAttendees} max`}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge className={categoryColors[event.category as keyof typeof categoryColors]}>
                  {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
                </Badge>
              </div>
              
              {event.ticketPrice && parseFloat(event.ticketPrice) > 0 && (
                <div className="flex items-center gap-2 text-lg font-bold text-primary">
                  <DollarSign className="w-5 h-5" />
                  <span>${parseFloat(event.ticketPrice).toFixed(2)} per ticket</span>
                </div>
              )}

              {event.ticketPrice && parseFloat(event.ticketPrice) === 0 && (
                <div className="flex items-center gap-2 text-lg font-bold text-green-600">
                  <Ticket className="w-5 h-5" />
                  <span>Free Event</span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Event Description */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">About This Event</h3>
            <p className="text-muted-foreground leading-relaxed">
              {event.description || "No additional details available for this event."}
            </p>
          </div>

          <Separator />

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleRegister}
              disabled={isLoading || isSoldOut}
              className="flex-1"
              data-testid={`button-register-${event.id}`}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  {isProcessingPayment ? "Redirecting to payment..." : "Registering..."}
                </>
              ) : isSoldOut ? (
                "Sold Out"
              ) : (
                <>
                  <Ticket className="w-4 h-4 mr-2" />
                  {event.ticketPrice && parseFloat(event.ticketPrice) > 0 
                    ? `Register - $${parseFloat(event.ticketPrice).toFixed(2)}` 
                    : "Register for Free"}
                </>
              )}
            </Button>
            
            <Button 
              variant="outline" 
              className="flex-1 sm:flex-none"
              onClick={handleShareEvent}
              data-testid={`button-share-${event.id}`}
            >
              <Share2 className="w-4 h-4 mr-2" />
              Share Event
            </Button>
            
            <Button variant="outline" size="icon">
              <Heart className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}