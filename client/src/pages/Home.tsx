import { EventCard } from "@/components/EventCard";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { PrayerRequestCard } from "@/components/PrayerRequestCard";
import { LiveStreamContainer } from "@/components/LiveStreamContainer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, MessageCircle, Plus } from "lucide-react";

export default function Home() {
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
                Stay connected with Grace Community Church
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