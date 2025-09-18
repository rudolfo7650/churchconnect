import { EventCard } from "@/components/EventCard";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { PrayerRequestCard } from "@/components/PrayerRequestCard";
import { LiveStreamContainer } from "@/components/LiveStreamContainer";
import { BirthdayCard } from "@/components/BirthdayCard";
import { AnniversaryCard } from "@/components/AnniversaryCard";
import { MapsIntegration, QuickDirectionsButton } from "@/components/MapsIntegration";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, MessageCircle, Plus, ChevronLeft, ChevronRight, Globe, MapPin, DollarSign, RefreshCw, Cake, Heart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { EventDetailsDialog } from "@/components/EventDetailsDialog";

type Event = {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime?: string;
  location: string;
  category: string;
  maxAttendees?: number;
  ticketPrice?: string;
  imageUrl?: string;
};

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  churchId: string;
  dateOfBirth?: string;
  anniversaryDate?: string;
  spouse?: string;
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
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  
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

  // Fetch church events
  const { data: events = [], isLoading: eventsLoading, error: eventsError } = useQuery<Event[]>({
    queryKey: ['/api/events'],
    retry: false
  });

  // Fetch community events from other churches
  const { data: communityEvents = [], isLoading: communityLoading, error: communityError } = useQuery<Event[]>({
    queryKey: ['/api/events/community'],
    retry: false
  });

  // Fetch featured events for carousel
  const { data: featuredEvents = [], isLoading: featuredLoading, error: featuredError } = useQuery<Event[]>({
    queryKey: ['/api/events/featured'],
    retry: false
  });

  // Fetch announcements
  const { data: announcements = [], isLoading: announcementsLoading, error: announcementsError } = useQuery<any[]>({
    queryKey: ['/api/announcements'],
    retry: false
  });

  // Fetch prayer requests
  const { data: prayerRequests = [], isLoading: prayerRequestsLoading, error: prayerRequestsError } = useQuery<any[]>({
    queryKey: ['/api/prayer-requests'],
    retry: false
  });

  // Fetch upcoming birthdays
  const { data: birthdays = [], isLoading: birthdaysLoading, error: birthdaysError } = useQuery<User[]>({
    queryKey: ['/api/birthdays'],
    retry: false
  });

  // Fetch upcoming anniversaries  
  const { data: anniversaries = [], isLoading: anniversariesLoading, error: anniversariesError } = useQuery<User[]>({
    queryKey: ['/api/anniversaries'],
    retry: false
  });

  // Handle featured events carousel navigation
  const nextFeatured = () => {
    setFeaturedIndex((prev) => (prev + 1) % Math.max(1, featuredEvents.length));
  };

  const prevFeatured = () => {
    setFeaturedIndex((prev) => (prev - 1 + featuredEvents.length) % Math.max(1, featuredEvents.length));
  };

  // Auto-play functionality for featured events carousel
  useEffect(() => {
    if (featuredEvents.length <= 1) return;

    const interval = setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % featuredEvents.length);
    }, 5000); // Auto-advance every 5 seconds

    return () => clearInterval(interval);
  }, [featuredEvents.length]);

  // Handle clicking on featured event to show details
  const handleFeaturedEventClick = (event: Event) => {
    setSelectedEvent(event);
    setIsDetailsDialogOpen(true);
  };

  // Helper function for safe time formatting
  const formatTime = (timeString: string) => {
    try {
      const date = new Date(timeString);
      return isNaN(date.getTime()) ? 'Time TBA' : date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit' 
      });
    } catch {
      return 'Time TBA';
    }
  };

  // Transform events data for EventCard component
  const upcomingEvents = events.slice(0, 4).map(event => ({
    id: event.id,
    title: event.title,
    date: new Date(event.date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }),
    time: event.startTime && event.endTime ? 
      `${formatTime(event.startTime)} - ${formatTime(event.endTime)}` : 
      event.startTime ? formatTime(event.startTime) : 'Time TBA',
    location: event.location,
    description: event.description,
    attendees: 0, // TODO: Get real attendance data
    maxAttendees: event.maxAttendees || 0,
    category: event.category
  }));

  // Retry functions
  const retryEvents = () => queryClient.invalidateQueries({ queryKey: ['/api/events'] });
  const retryAnnouncements = () => queryClient.invalidateQueries({ queryKey: ['/api/announcements'] });
  const retryPrayerRequests = () => queryClient.invalidateQueries({ queryKey: ['/api/prayer-requests'] });
  const retryCommunity = () => queryClient.invalidateQueries({ queryKey: ['/api/events/community'] });
  const retryFeatured = () => queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });

  return (
    <div className="space-y-6 md:space-y-8 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Welcome Section */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl font-bold font-display mb-2" data-testid="text-welcome">
                Welcome back, {user?.fullName?.split(' ')[0] || 'Friend'}! 
              </h1>
              <p className="text-muted-foreground">
                Stay connected with {church?.name || 'your church'}
              </p>
            </div>
            <div className="flex gap-4 justify-center sm:justify-end">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {eventsLoading ? '...' : eventsError ? '—' : events.length}
                </div>
                <div className="text-sm text-muted-foreground">Upcoming Events</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-chart-3">
                  {announcementsLoading ? '...' : announcementsError ? '—' : announcements.length}
                </div>
                <div className="text-sm text-muted-foreground">Announcements</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-chart-2">
                  {prayerRequestsLoading ? '...' : prayerRequestsError ? '—' : prayerRequests.length}
                </div>
                <div className="text-sm text-muted-foreground">Prayer Requests</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Button variant="outline" className="h-16 md:h-20 flex-col gap-1 md:gap-2 text-xs md:text-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white border-blue-500 hover:from-blue-600 hover:to-blue-700" data-testid="button-view-events" asChild>
          <Link href="/events">
            <Calendar className="w-5 h-5 md:w-6 md:h-6" />
            <span>View Events</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-16 md:h-20 flex-col gap-1 md:gap-2 text-xs md:text-sm bg-gradient-to-br from-green-500 to-green-600 text-white border-green-500 hover:from-green-600 hover:to-green-700" data-testid="button-join-chat" asChild>
          <Link href="/messages">
            <MessageCircle className="w-5 h-5 md:w-6 md:h-6" />
            <span>Join Chat</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-16 md:h-20 flex-col gap-1 md:gap-2 text-xs md:text-sm bg-gradient-to-br from-purple-500 to-purple-600 text-white border-purple-500 hover:from-purple-600 hover:to-purple-700" data-testid="button-prayer-request" asChild>
          <Link href="/prayers">
            <Plus className="w-5 h-5 md:w-6 md:h-6" />
            <span>Create Prayer</span>
          </Link>
        </Button>
        <Button variant="outline" className="h-16 md:h-20 flex-col gap-1 md:gap-2 text-xs md:text-sm bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-500 hover:from-orange-600 hover:to-orange-700" data-testid="button-view-shop" asChild>
          <Link href="/shop">
            <Users className="w-5 h-5 md:w-6 md:h-6" />
            <span>View Shop</span>
          </Link>
        </Button>
      </div>

      {/* Birthday & Anniversary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <BirthdayCard 
          birthdays={birthdays} 
          isLoading={birthdaysLoading} 
          error={birthdaysError}
        />
        <AnniversaryCard 
          anniversaries={anniversaries} 
          isLoading={anniversariesLoading} 
          error={anniversariesError}
        />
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
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {event.location}
                      </div>
                      <QuickDirectionsButton address={event.location} />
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
                  <Card 
                    className="mx-1 sm:mx-2 hover-elevate cursor-pointer relative overflow-hidden" 
                    data-testid={`card-featured-event-${event.id}`}
                    onClick={() => handleFeaturedEventClick(event)}
                  >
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
                    <CardContent className="relative z-10 p-3 sm:p-4 md:p-6 text-white min-h-[240px] sm:min-h-[280px] md:min-h-[300px] flex flex-col justify-between">
                      <div className="flex items-start justify-between mb-3 sm:mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-2 sm:mb-3 text-white">{event.title}</h3>
                          <p className="text-white/90 line-clamp-2 sm:line-clamp-3 mb-3 sm:mb-4 text-sm sm:text-base">
                            {event.description}
                          </p>
                        </div>
                        <Badge variant="outline" className="ml-2 sm:ml-4 bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                          Featured
                        </Badge>
                      </div>
                      <div className="flex items-end justify-between text-xs sm:text-sm">
                        <div className="space-y-1 sm:space-y-2">
                          <div className="flex items-center gap-1 sm:gap-2 text-white/90">
                            <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span className="truncate">{new Date(event.date).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-white/90">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
                              <span className="truncate">{event.location}</span>
                            </div>
                            <MapsIntegration 
                              address={event.location} 
                              variant="link" 
                              title="Directions"
                            />
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {event.ticketPrice && (
                            <div className="text-right">
                              <div className="text-lg sm:text-xl font-bold text-white">
                                ${parseFloat(event.ticketPrice).toFixed(2)}
                              </div>
                              <div className="text-xs sm:text-sm text-white/80">per ticket</div>
                            </div>
                          )}
                          <Button 
                            size="sm" 
                            className="bg-white/20 text-white border-white/30 backdrop-blur-sm hover:bg-white/30 hover:text-white text-xs px-3 py-1"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFeaturedEventClick(event);
                            }}
                            data-testid={`button-featured-action-${event.id}`}
                          >
                            {event.ticketPrice && parseFloat(event.ticketPrice) > 0 ? 'Buy Ticket' : 'Register'}
                          </Button>
                        </div>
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

      {!communityLoading && communityError && (
        <Card>
          <CardContent className="p-6 text-center">
            <Globe className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Unable to load community events</h3>
            <p className="text-muted-foreground mb-4">Please try again later.</p>
            <Button variant="outline" onClick={retryCommunity} className="gap-2" data-testid="button-retry-community">
              <RefreshCw className="w-4 h-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!communityLoading && !communityError && communityEvents.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <Globe className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No community events</h3>
            <p className="text-muted-foreground">Check back later for events from other churches.</p>
          </CardContent>
        </Card>
      )}

      {!featuredLoading && featuredError && (
        <Card>
          <CardContent className="p-6 text-center">
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Unable to load featured events</h3>
            <p className="text-muted-foreground mb-4">Please try again.</p>
            <Button variant="outline" onClick={retryFeatured} className="gap-2" data-testid="button-retry-featured">
              <RefreshCw className="w-4 h-4" />
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {!featuredLoading && !featuredError && featuredEvents.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No featured events</h3>
            <p className="text-muted-foreground">Check back later for highlighted events.</p>
          </CardContent>
        </Card>
      )}

      {/* Live Streams */}
      <LiveStreamContainer />

      {/* Upcoming Events */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Upcoming Events</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-events" asChild>
            <Link href="/events">View All</Link>
          </Button>
        </div>
        {eventsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-muted rounded w-full mb-2"></div>
                <div className="h-4 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
            <Card className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-muted rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-muted rounded w-full mb-2"></div>
                <div className="h-4 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          </div>
        ) : eventsError ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to load events</h3>
              <p className="text-muted-foreground mb-4">Please try again later.</p>
              <Button variant="outline" onClick={retryEvents} className="gap-2" data-testid="button-retry-events">
                <RefreshCw className="w-4 h-4" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : upcomingEvents.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No upcoming events</h3>
              <p className="text-muted-foreground">Check back later for new events from your church.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcomingEvents.map((event: any) => (
              <EventCard key={event.id} {...event} />
            ))}
          </div>
        )}
      </div>

      {/* Recent Announcements */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Announcements</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-announcements" asChild>
            <Link href="/announcements">View All</Link>
          </Button>
        </div>
        {announcementsLoading ? (
          <div className="space-y-4">
            <Card className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full mb-1"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
            <Card className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full mb-1"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          </div>
        ) : announcementsError ? (
          <Card>
            <CardContent className="p-6 text-center">
              <MessageCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to load announcements</h3>
              <p className="text-muted-foreground mb-4">Please try again later.</p>
              <Button variant="outline" onClick={retryAnnouncements} className="gap-2" data-testid="button-retry-announcements">
                <RefreshCw className="w-4 h-4" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : announcements.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <MessageCircle className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No announcements</h3>
              <p className="text-muted-foreground">Check back later for updates from your church.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {announcements.slice(0, 3).map((announcement: any) => (
              <AnnouncementCard key={announcement.id} {...announcement} />
            ))}
          </div>
        )}
      </div>

      {/* Prayer Requests */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display">Recent Prayer Requests</h2>
          <Button variant="outline" size="sm" data-testid="button-view-all-prayers" asChild>
            <Link href="/prayers">View All</Link>
          </Button>
        </div>
        {prayerRequestsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full mb-1"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
            <Card className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full mb-1"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          </div>
        ) : prayerRequestsError ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Plus className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to load prayer requests</h3>
              <p className="text-muted-foreground mb-4">Please try again later.</p>
              <Button variant="outline" onClick={retryPrayerRequests} className="gap-2" data-testid="button-retry-prayer-requests">
                <RefreshCw className="w-4 h-4" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : prayerRequests.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <Plus className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No prayer requests</h3>
              <p className="text-muted-foreground">Be the first to submit a prayer request.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {prayerRequests.slice(0, 4).map((request: any) => (
              <PrayerRequestCard key={request.id} {...request} />
            ))}
          </div>
        )}
      </div>

      {/* Event Details Dialog */}
      <EventDetailsDialog
        event={selectedEvent as any}
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
      />
    </div>
  );
}