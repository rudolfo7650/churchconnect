import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveStreamManager } from "@/components/LiveStreamManager";
import { 
  Users, 
  Calendar, 
  MessageSquare, 
  ShoppingBag, 
  TrendingUp,
  Plus,
  Eye,
  Edit,
  Trash2
} from "lucide-react";

export default function AdminDashboard() {
  // todo: remove mock functionality - replace with real API data
  const mockStats = [
    { label: "Total Members", value: 147, change: "+12", icon: Users },
    { label: "Active Events", value: 8, change: "+3", icon: Calendar },
    { label: "Prayer Requests", value: 23, change: "+5", icon: MessageSquare },
    { label: "Shop Orders", value: 34, change: "+18", icon: ShoppingBag }
  ];

  const mockRecentActivity = [
    { id: "1", type: "member", action: "Sarah Johnson joined the church", time: "2 hours ago" },
    { id: "2", type: "event", action: "Christmas Outreach event created", time: "4 hours ago" },
    { id: "3", type: "prayer", action: "New prayer request submitted", time: "6 hours ago" },
    { id: "4", type: "shop", action: "5 items sold from church shop", time: "1 day ago" }
  ];

  const mockUpcomingEvents = [
    { id: "1", title: "Christmas Eve Service", date: "Dec 24", attendees: 156 },
    { id: "2", title: "Youth Winter Camp", date: "Jan 15", attendees: 24 },
    { id: "3", title: "Bible Study", date: "Dec 19", attendees: 18 }
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display" data-testid="text-page-title">
            Church Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage your church community and activities
          </p>
        </div>
        <div className="flex gap-2">
          <Button data-testid="button-create-announcement">
            <Plus className="w-4 h-4 mr-2" />
            New Announcement
          </Button>
          <Button variant="outline" data-testid="button-create-event">
            <Plus className="w-4 h-4 mr-2" />
            New Event
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mockStats.map((stat, index) => (
          <Card key={index} data-testid={`card-stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="flex items-center pt-2">
                <Badge variant="secondary" className="text-xs">
                  {stat.change} this week
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockRecentActivity.map(activity => (
              <div key={activity.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium" data-testid={`text-activity-${activity.id}`}>
                    {activity.action}
                  </p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Upcoming Events Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Upcoming Events
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mockUpcomingEvents.map(event => (
              <div key={event.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium" data-testid={`text-event-${event.id}`}>
                    {event.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {event.date} • {event.attendees} registered
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" data-testid={`button-view-${event.id}`}>
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" data-testid={`button-edit-${event.id}`}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" data-testid={`button-delete-${event.id}`}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Live Stream Management */}
      <LiveStreamManager />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-manage-members">
              <Users className="w-6 h-6" />
              <span>Manage Members</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-moderate-chat">
              <MessageSquare className="w-6 h-6" />
              <span>Moderate Chats</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-manage-shop">
              <ShoppingBag className="w-6 h-6" />
              <span>Manage Shop</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-view-analytics">
              <TrendingUp className="w-6 h-6" />
              <span>View Analytics</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}