import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, ExternalLink, Navigation } from "lucide-react";
import { useState, useEffect } from "react";

// Google Maps type declarations
declare global {
  interface Window {
    google?: {
      maps: {
        Map: any;
        Marker: any;
        Geocoder: any;
        MapTypeId: {
          ROADMAP: string;
        };
      };
    };
  }
}

interface MapsIntegrationProps {
  address: string;
  title?: string;
  showButton?: boolean;
  variant?: "button" | "icon" | "link";
  size?: "default" | "sm" | "lg";
}

export function MapsIntegration({ 
  address, 
  title = "Get Directions", 
  showButton = true, 
  variant = "button",
  size = "default" 
}: MapsIntegrationProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google Maps API key from environment
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  // Encode address for URLs
  const encodedAddress = encodeURIComponent(address);

  // Google Maps URLs
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
  const appleMapsUrl = `https://maps.apple.com/?q=${encodedAddress}`;
  const wazeUrl = `https://www.waze.com/ul?q=${encodedAddress}`;

  // Load Google Maps script
  useEffect(() => {
    if (!mapsApiKey) {
      setError("Maps API key not configured");
      return;
    }

    if (window.google?.maps) {
      setMapLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setMapLoaded(true);
    script.onerror = () => setError("Failed to load Google Maps");
    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [mapsApiKey]);

  // Initialize map when dialog opens
  useEffect(() => {
    if (isDialogOpen && mapLoaded && mapsApiKey) {
      const timer = setTimeout(() => {
        const mapElement = document.getElementById('google-map');
        if (mapElement && window.google?.maps) {
          const maps = window.google.maps;
          const geocoder = new maps.Geocoder();
          
          geocoder.geocode({ address }, (results: any, status: any) => {
            if (status === 'OK' && results?.[0]) {
              const map = new maps.Map(mapElement, {
                zoom: 15,
                center: results[0].geometry.location,
                mapTypeId: maps.MapTypeId.ROADMAP,
              });

              new maps.Marker({
                position: results[0].geometry.location,
                map: map,
                title: address,
              });
            }
          });
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isDialogOpen, mapLoaded, address, mapsApiKey]);

  // Render different variants
  const renderTrigger = () => {
    if (variant === "icon") {
      return (
        <Button
          variant="ghost"
          size="icon"
          data-testid="button-directions-icon"
        >
          <MapPin className="w-4 h-4" />
        </Button>
      );
    }

    if (variant === "link") {
      return (
        <button
          className="text-primary hover:text-primary/80 inline-flex items-center gap-1 text-sm"
          data-testid="button-directions-link"
        >
          <MapPin className="w-3 h-3" />
          <span>Directions</span>
        </button>
      );
    }

    return (
      <Button
        variant="outline"
        size={size}
        className="gap-2"
        data-testid="button-get-directions"
      >
        <Navigation className="w-4 h-4" />
        {title}
      </Button>
    );
  };

  if (!showButton) return null;

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        {renderTrigger()}
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Directions to {address}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => window.open(googleMapsUrl, '_blank')}
              className="gap-2"
              data-testid="button-open-google-maps"
            >
              <ExternalLink className="w-4 h-4" />
              Google Maps
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(appleMapsUrl, '_blank')}
              className="gap-2"
              data-testid="button-open-apple-maps"
            >
              <ExternalLink className="w-4 h-4" />
              Apple Maps
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(wazeUrl, '_blank')}
              className="gap-2"
              data-testid="button-open-waze"
            >
              <ExternalLink className="w-4 h-4" />
              Waze
            </Button>
          </div>

          {/* Embedded Map */}
          {error ? (
            <div className="bg-muted rounded-lg p-8 text-center">
              <MapPin className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">Map Not Available</h3>
              <p className="text-muted-foreground mb-4">{error}</p>
              <p className="text-sm text-muted-foreground">
                Use the buttons above to open in your preferred maps app.
              </p>
            </div>
          ) : mapsApiKey && mapLoaded ? (
            <div className="border rounded-lg overflow-hidden">
              <div
                id="google-map"
                className="w-full h-96"
                data-testid="google-map-container"
              />
            </div>
          ) : (
            <div className="bg-muted rounded-lg p-8 text-center animate-pulse">
              <div className="w-12 h-12 bg-muted-foreground/20 rounded mx-auto mb-4"></div>
              <div className="h-4 bg-muted-foreground/20 rounded w-32 mx-auto mb-2"></div>
              <div className="h-3 bg-muted-foreground/20 rounded w-48 mx-auto"></div>
            </div>
          )}

          {/* Address Info */}
          <div className="bg-muted/50 rounded-lg p-4">
            <h4 className="font-semibold mb-2">Address</h4>
            <p className="text-sm text-muted-foreground">{address}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Quick direction button for inline use
export function QuickDirectionsButton({ address, className = "" }: { address: string; className?: string }) {
  const encodedAddress = encodeURIComponent(address);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;

  return (
    <button
      onClick={() => window.open(googleMapsUrl, '_blank')}
      className={`inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 ${className}`}
      data-testid="button-quick-directions"
    >
      <Navigation className="w-3 h-3" />
      <span>Directions</span>
    </button>
  );
}