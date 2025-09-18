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
  Mail,
  MessageSquare,
  Copy,
  QrCode,
  ChevronDown,
  Link
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { DialogDescription } from "@/components/ui/dialog";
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
  const [isShareDropdownOpen, setIsShareDropdownOpen] = useState(false);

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

  // Favorites functionality
  const favoritesQuery = useQuery({
    queryKey: ['/api/favorites'],
    enabled: open && !!event, // Only fetch when dialog is open and event exists
  });

  const favorites = Array.isArray(favoritesQuery.data) ? favoritesQuery.data : [];
  const isFavorited = event ? favorites.some((fav: any) => fav.eventId === event.id) : false;

  const addFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (!event) throw new Error('No event selected');
      return await apiRequest('POST', '/api/favorites', { eventId: event.id });
    },
    onSuccess: () => {
      if (!event) return;
      toast({
        title: "Added to favorites!",
        description: `${event.title} has been added to your favorites`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/favorites'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add favorite",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (!event) throw new Error('No event selected');
      return await apiRequest('DELETE', `/api/favorites/${event.id}`);
    },
    onSuccess: () => {
      if (!event) return;
      toast({
        title: "Removed from favorites",
        description: `${event.title} has been removed from your favorites`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/favorites'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to remove favorite",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleToggleFavorite = () => {
    if (!event) return;
    if (isFavorited) {
      removeFavoriteMutation.mutate();
    } else {
      addFavoriteMutation.mutate();
    }
  };

  const isFavoriteLoading = addFavoriteMutation.isPending || removeFavoriteMutation.isPending;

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

  const getEventShareUrl = () => {
    return window.location.href;
  };

  const getEventText = () => {
    const eventDate = new Date(event!.date).toLocaleDateString('en-US', { 
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' 
    });
    const eventTime = new Date(event!.startTime).toLocaleTimeString('en-US', { 
      hour: 'numeric', minute: '2-digit' 
    });
    
    return `Join me at ${event!.title}!\n\nDate: ${eventDate}\nTime: ${eventTime}\nLocation: ${event!.location}\n\n${event!.description || 'Looking forward to seeing you there!'}\n\nRegister here: ${getEventShareUrl()}`;
  };

  const handleSharePlatform = async (platform: string) => {
    if (!event) return;
    
    const eventUrl = encodeURIComponent(getEventShareUrl());
    const eventTitle = encodeURIComponent(event.title);
    const eventText = encodeURIComponent(`Join me at ${event.title}!`);
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${eventUrl}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${eventText}&url=${eventUrl}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${eventUrl}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(getEventText())}`;
        break;
      case 'email':
        const subject = encodeURIComponent(`Invitation: ${event.title}`);
        const body = encodeURIComponent(getEventText());
        shareUrl = `mailto:?subject=${subject}&body=${body}`;
        break;
      case 'sms':
        const smsText = encodeURIComponent(getEventText());
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
        shareUrl = isIOS ? `sms:&body=${smsText}` : `sms:?body=${smsText}`;
        break;
      default:
        return;
    }
    
    window.open(shareUrl, '_blank');
    setIsShareDropdownOpen(false);
    
    toast({
      title: "Sharing opened!",
      description: `Opened ${platform} to share the event`,
    });
  };

  const handleCopyEventDetails = async () => {
    if (!event) return;
    
    try {
      await navigator.clipboard.writeText(getEventText());
      setIsShareDropdownOpen(false);
      toast({
        title: "Event details copied!",
        description: "Full event details have been copied to your clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Unable to copy event details. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCopyLink = async () => {
    if (!event) return;
    
    try {
      await navigator.clipboard.writeText(getEventShareUrl());
      setIsShareDropdownOpen(false);
      toast({
        title: "Link copied!",
        description: "Event link has been copied to your clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Unable to copy link. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleNativeShare = async () => {
    if (!event) return;
    
    const shareData = {
      title: event.title,
      text: `Join me at ${event.title}!`,
      url: getEventShareUrl()
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setIsShareDropdownOpen(false);
        toast({
          title: "Event shared!",
          description: "Thank you for sharing this event",
        });
      } else {
        // Fallback to copy link
        await handleCopyLink();
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        toast({
          title: "Share failed",
          description: "Unable to share the event. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const generateQRCode = () => {
    if (!event) return;
    
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(getEventShareUrl())}`;
    window.open(qrCodeUrl, '_blank');
    setIsShareDropdownOpen(false);
    
    toast({
      title: "QR Code generated!",
      description: "QR code opened in new tab",
    });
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
          <DialogDescription>
            View event details and register for this upcoming church event
          </DialogDescription>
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
            
            <DropdownMenu open={isShareDropdownOpen} onOpenChange={setIsShareDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  className="flex-1 sm:flex-none"
                  data-testid={`button-share-${event.id}`}
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Event
                  <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={handleNativeShare} className="cursor-pointer" data-testid={`share-quick-${event.id}`}>
                  <Share2 className="w-4 h-4 mr-2" />
                  Quick Share
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem onClick={() => handleSharePlatform('facebook')} className="cursor-pointer" data-testid={`share-facebook-${event.id}`}>
                  <div className="w-4 h-4 mr-2 bg-blue-600 rounded-sm flex items-center justify-center text-white text-xs font-bold">f</div>
                  Share on Facebook
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={() => handleSharePlatform('twitter')} className="cursor-pointer" data-testid={`share-twitter-${event.id}`}>
                  <div className="w-4 h-4 mr-2 bg-blue-400 rounded-sm flex items-center justify-center text-white text-xs font-bold">X</div>
                  Share on X (Twitter)
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={() => handleSharePlatform('linkedin')} className="cursor-pointer" data-testid={`share-linkedin-${event.id}`}>
                  <div className="w-4 h-4 mr-2 bg-blue-700 rounded-sm flex items-center justify-center text-white text-xs font-bold">in</div>
                  Share on LinkedIn
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={() => handleSharePlatform('whatsapp')} className="cursor-pointer" data-testid={`share-whatsapp-${event.id}`}>
                  <MessageSquare className="w-4 h-4 mr-2 text-green-600" />
                  Share on WhatsApp
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem onClick={() => handleSharePlatform('email')} className="cursor-pointer" data-testid={`share-email-${event.id}`}>
                  <Mail className="w-4 h-4 mr-2" />
                  Share via Email
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={() => handleSharePlatform('sms')} className="cursor-pointer" data-testid={`share-sms-${event.id}`}>
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Share via SMS
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem onClick={handleCopyEventDetails} className="cursor-pointer" data-testid={`share-copy-details-${event.id}`}>
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Event Details
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={handleCopyLink} className="cursor-pointer" data-testid={`share-copy-link-${event.id}`}>
                  <Link className="w-4 h-4 mr-2" />
                  Copy Event Link
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={generateQRCode} className="cursor-pointer" data-testid={`share-qr-code-${event.id}`}>
                  <QrCode className="w-4 h-4 mr-2" />
                  Generate QR Code
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            <Button 
              variant="outline" 
              size="icon" 
              onClick={handleToggleFavorite}
              disabled={isFavoriteLoading}
              data-testid={`button-favorite-${event.id}`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}