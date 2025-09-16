import { EventCard } from "@/components/EventCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar, Search, Filter, Plus } from "lucide-react";
import { useState } from "react";

export default function Events() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  
  // todo: remove mock functionality - replace with real API data
  const mockEvents = [
    {
      id: "1",
      title: "Sunday Service", 
      date: "Dec 17, 2024",
      time: "10:00 AM - 11:30 AM",
      location: "Main Sanctuary",
      description: "Join us for worship and fellowship in our weekly Sunday service with communion.",
      attendees: 145,
      maxAttendees: 200,
      category: "service" as const,
      imageUrl: ""
    },
    {
      id: "2",
      title: "Christmas Outreach",
      date: "Dec 20, 2024", 
      time: "9:00 AM - 3:00 PM",
      location: "Community Center",
      description: "Help distribute gifts and meals to families in need this Christmas season.",
      attendees: 32,
      maxAttendees: 50,
      category: "outreach" as const
    },
    {
      id: "3",
      title: "Youth Group Meeting",
      date: "Dec 18, 2024",
      time: "7:00 PM - 8:30 PM", 
      location: "Youth Room",
      description: "Weekly youth group meeting with games, discussion, and prayer.",
      attendees: 24,
      maxAttendees: 40,
      category: "social" as const
    },
    {
      id: "4",
      title: "Bible Study Workshop",
      date: "Dec 19, 2024",
      time: "6:30 PM - 8:00 PM",
      location: "Conference Room A",
      description: "Deep dive into the Book of James with Pastor Michael. Workbooks provided.",
      attendees: 18,
      maxAttendees: 25,
      category: "education" as const,
      ticketPrice: 15
    }
  ];

  const categories = [
    { value: "all", label: "All Events" },
    { value: "service", label: "Services" },
    { value: "social", label: "Social" },
    { value: "outreach", label: "Outreach" },
    { value: "education", label: "Education" }
  ];

  const filteredEvents = mockEvents.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || event.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display" data-testid="text-page-title">
            Church Events
          </h1>
          <p className="text-muted-foreground">
            Discover and join upcoming church activities
          </p>
        </div>
        <Button data-testid="button-create-event">
          <Plus className="w-4 h-4 mr-2" />
          Request Event
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <div className="flex gap-2">
              {categories.map(category => (
                <Button
                  key={category.value}
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category.value)}
                  data-testid={`button-filter-${category.value}`}
                >
                  {category.label}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map(event => (
          <EventCard key={event.id} {...event} />
        ))}
      </div>

      {filteredEvents.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No events found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or filters
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}