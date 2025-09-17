import { EventCard } from "@/components/EventCard";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { PrayerRequestCard } from "@/components/PrayerRequestCard";
import { LiveStreamContainer } from "@/components/LiveStreamContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, MessageCircle, Plus, ChevronLeft, ChevronRight, Globe, MapPin, DollarSign } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

type Event = {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  ticketPrice?: string;
  imageUrl?: string;
  category: string;
};

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  churchId: string;
};

type Church = {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
};

export default function Home() {
  const [featuredIndex, setFeaturedIndex] = useState(0);
  
  // Fetch user data
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false
  });

  // Fetch all churches and find the user's church
  const { data: churches } = useQuery<Church[]>({
    queryKey: ['/api/churches'],
    retry: false
  });

  // Find the user's church from the list
  const church = churches?.find(c => c.id === user?.churchId);

  // Fetch community events from other churches
  const { data: communityEvents = [], isLoading: communityLoading } = useQuery<Event[]>({
    queryKey: ['/api/events/community'],
    retry: false
  });

  // Fetch featured events for carousel
  const { data: featuredEvents = [], isLoading: featuredLoading } = useQuery<Event[]>({
    queryKey: ['/api/events/featured'],
    retry: false
  });

  // Handle featured events carousel navigation
  const nextFeatured = () => {
    setFeaturedIndex((prev) => (prev + 1) % Math.max(1, featuredEvents.length));
  };

  const prevFeatured = () => {
    setFeaturedIndex((prev) => (prev - 1 + featuredEvents.length) % Math.max(1, featuredEvents.length));
  };

  // todo: remove mock functionality - replace with real API data
  const mockEvents = [
    {
      id: "1",
      title: "Sunday Service",
      date: "Dec 17, 2024",
      time: "10:00 AM - 11:30 AM",
      location: "Main Sanctuary",
      description: "Join us for worship and fellowship in our weekly Sunday service.",
      attendees: 145,
      maxAttendees: 200,
      category: "service" as const
    },
    {
      id: "2", 
      title: "Christmas Outreach",
      date: "Dec 20, 2024",
      time: "9:00 AM - 3:00 PM",
      location: "Community Center",
      description: "Help distribute gifts and meals to families in need this Christmas.",
      attendees: 32,
      maxAttendees: 50,
      category: "outreach" as const
    }
  ];

  const mockAnnouncements = [
    {
      id: "1",
      title: "Christmas Eve Service Schedule",
      content: "Join us for our special Christmas Eve service at 7:00 PM. Childcare will be provided for children under 5.",
      author: "Pastor Michael",
      createdAt: "2 days ago",
      priority: "high" as const,
      category: "Service"
    },
    {
      id: "2",
      title: "Youth Group Winter Camp",
      content: "Registration is now open for our youth winter camp from Jan 15-18. Early bird pricing ends Dec 20th.",
      author: "Sarah Johnson",
      createdAt: "1 week ago", 
      priority: "medium" as const,
      category: "Youth"
    }
  ];

  const mockPrayerRequests = [
    {
      id: "1",
      title: "Healing for my mother",
      description: "Please pray for my mother who is recovering from surgery. Pray for quick healing and strength.",
      author: "Mary K.",
      createdAt: "3 hours ago",
      prayerCount: 24,
      category: "health" as const
    },
    {
      id: "2",
      title: "Job search guidance", 
      description: "I've been searching for work for several months. Praying for God's direction and provision.",
      author: "Anonymous",
      createdAt: "1 day ago",
      prayerCount: 18,
      isAnonymous: true,
      category: "financial" as const
    }
  ];

  return (
    <div className="space-y-8 p-6">
      {/* Welcome Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold font-display mb-2" data-testid="text-welcome">
                Welcome back, John! 
              </h1>
              <p className="text-muted-foreground">
                Stay connected with {church?.name || 'your church'}
              </p>
            </div>
            <div className="flex gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">147</div>
                <div className="text-sm text-muted-foreground">Members</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-chart-3">3</div>
                <div className="text-sm text-muted-foreground">Events</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-view-events">
          <Calendar className="w-6 h-6" />
          <span>View Events</span>
        </Button>
        <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-join-chat">
          <MessageCircle className="w-6 h-6" />
          <span>Join Chat</span>
        </Button>
        <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-prayer-request">
          <Plus className="w-6 h-6" />
          <span>Prayer Request</span>
        </Button>
        <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-view-shop">
          <Users className="w-6 h-6" />
          <span>View Shop</span>
        </Button>
      </div>

      {/* Church Community Ads */}
      {communityLoading ? (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold font-display">Church Community</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-full mb-2"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : communityEvents.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-semibold font-display">Church Community</h2>
              <Badge variant="outline" className="text-xs">
                Events from other churches
              </Badge>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {communityEvents.slice(0, 6).map((event: any) => (
              <Card key={event.id} className="hover-elevate cursor-pointer" data-testid={`card-community-event-${event.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-sm line-clamp-2">{event.title}</h3>
                    <Badge variant="secondary" className="text-xs ml-2">
                      Site-wide
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                    {event.description}
                  </p>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {event.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(event.date).toLocaleDateString()}
                    </div>
                    {event.ticketPrice && (
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-3 h-3" />
                        ${parseFloat(event.ticketPrice).toFixed(2)}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Featured Events Carousel */}
      {featuredLoading ? (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold font-display">Featured Events</h2>
          </div>
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded w-1/2 mb-4"></div>
              <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-muted rounded w-2/3"></div>
            </CardContent>
          </Card>
        </div>
      ) : featuredEvents.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-semibold font-display">Featured Events</h2>
              <Badge variant="outline" className="text-xs">
                Highlighted across churches
              </Badge>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="icon" 
                onClick={prevFeatured}
                disabled={featuredEvents.length <= 1}
                data-testid="button-featured-prev"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={nextFeatured}
                disabled={featuredEvents.length <= 1}
                data-testid="button-featured-next"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="relative overflow-hidden">
            <div 
              className="flex transition-transform duration-300 ease-in-out"
              style={{ transform: `translateX(-${featuredIndex * 100}%)` }}
            >
              {featuredEvents.map((event: any, index: number) => (
                <div key={event.id} className="w-full flex-shrink-0">
                  <Card className="mx-2 hover-elevate cursor-pointer relative overflow-hidden" data-testid={`card-featured-event-${event.id}`}>
                    {/* Background Image */}
                    {event.imageUrl && (
                      <div 
                        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                        style={{ backgroundImage: `url(${event.imageUrl})` }}
                      />
                    )}
                    {/* Dark overlay for text readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
                    
                    {/* Content overlay */}
                    <CardContent className="relative z-10 p-6 text-white min-h-[300px] flex flex-col justify-between">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-2xl font-bold mb-3 text-white">{event.title}</h3>
                          <p className="text-white/90 line-clamp-3 mb-4 text-base">
                            {event.description}
                          </p>
                        </div>
                        <Badge variant="outline" className="ml-4 bg-white/20 text-white border-white/30 backdrop-blur-sm">
                          Featured
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-white/90">
                            <Calendar className="w-4 h-4" />
                            {new Date(event.date).toLocaleDateString()}
                          </div>
                          <div className="flex items-center gap-2 text-white/90">
                            <MapPin className="w-4 h-4" />
                            {event.location}
                          </div>
                        </div>
                        {event.ticketPrice && (
                          <div className="text-right">
                            <div className="text-xl font-bold text-white">
                              ${parseFloat(event.ticketPrice).toFixed(2)}
                            </div>
                            <div className="text-sm text-white/80">per ticket</div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
          {featuredEvents.length > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              {featuredEvents.map((_, index) => (
                <button
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === featuredIndex ? 'bg-primary' : 'bg-muted'
                  }`}
                  onClick={() => setFeaturedIndex(index)}
                  data-testid={`button-carousel-dot-${index}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Streams */}
      <LiveStreamContainer />

      {/* Upcoming Events */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Upcoming Events</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-events">
            View All
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mockEvents.map(event => (
            <EventCard key={event.id} {...event} />
          ))}
        </div>
      </div>

      {/* Recent Announcements */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Announcements</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-announcements">
            View All
          </Button>
        </div>
        <div className="space-y-4">
          {mockAnnouncements.map(announcement => (
            <AnnouncementCard key={announcement.id} {...announcement} />
          ))}
        </div>
      </div>

      {/* Prayer Requests */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Recent Prayer Requests</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-prayers">
            View All
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mockPrayerRequests.map(request => (
            <PrayerRequestCard key={request.id} {...request} />
          ))}
        </div>
      </div>
    </div>
  );
}