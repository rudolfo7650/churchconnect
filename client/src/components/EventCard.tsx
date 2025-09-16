import { Calendar, Clock, MapPin, Users } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface EventCardProps {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  attendees: number;
  maxAttendees?: number;
  ticketPrice?: number;
  imageUrl?: string;
  category: "service" | "social" | "outreach" | "education";
}

const categoryColors = {
  service: "bg-primary text-primary-foreground",
  social: "bg-accent text-accent-foreground", 
  outreach: "bg-chart-3 text-white",
  education: "bg-chart-2 text-white"
};

export function EventCard({
  id,
  title,
  date,
  time,
  location,
  description,
  attendees,
  maxAttendees,
  ticketPrice,
  imageUrl,
  category
}: EventCardProps) {
  const handleRegister = () => {
    console.log(`Registering for event ${id}`);
  };

  const isFullyBooked = maxAttendees && attendees >= maxAttendees;

  return (
    <Card className="hover-elevate" data-testid={`card-event-${id}`}>
      {imageUrl && (
        <div className="relative h-48 bg-muted rounded-t-md overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <Badge className={`absolute top-3 left-3 ${categoryColors[category]}`}>
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </Badge>
        </div>
      )}
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-semibold text-lg font-display" data-testid={`text-event-title-${id}`}>
            {title}
          </h3>
          {ticketPrice && (
            <Badge variant="outline" data-testid={`text-price-${id}`}>
              ${ticketPrice}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {description}
        </p>
        
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span data-testid={`text-date-${id}`}>{date}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span data-testid={`text-time-${id}`}>{time}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <span data-testid={`text-location-${id}`}>{location}</span>
          </div>
          
          {maxAttendees && (
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-muted-foreground" />
              <span data-testid={`text-attendees-${id}`}>
                {attendees} / {maxAttendees} attending
              </span>
            </div>
          )}
        </div>
        
        <Button 
          className="w-full" 
          onClick={handleRegister}
          disabled={isFullyBooked}
          data-testid={`button-register-${id}`}
        >
          {isFullyBooked ? "Fully Booked" : ticketPrice ? `Register - $${ticketPrice}` : "Register"}
        </Button>
      </CardContent>
    </Card>
  );
}