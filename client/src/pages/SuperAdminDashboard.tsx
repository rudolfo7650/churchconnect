import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveStreamManager } from "@/components/LiveStreamManager";
import { 
  Building, 
  Users, 
  Calendar, 
  ShoppingBag, 
  TrendingUp,
  Plus,
  Shield,
  Globe,
  Activity,
  Tv
} from "lucide-react";

export default function SuperAdminDashboard() {
  // todo: remove mock functionality - replace with real API data
  const mockStats = [
    { label: "Total Churches", value: 12, change: "+2", icon: Building },
    { label: "Total Members", value: 1847, change: "+156", icon: Users },
    { label: "Active Events", value: 43, change: "+7", icon: Calendar },
    { label: "Total Shop Revenue", value: "$12,450", change: "+23%", icon: ShoppingBag }
  ];

  const mockChurches = [
    { 
      id: "1", 
      name: "Grace Community Church", 
      members: 147, 
      events: 8,
      location: "New York, NY",
      isActive: true
    },
    { 
      id: "2", 
      name: "Faith Baptist Church", 
      members: 256, 
      events: 5,
      location: "Los Angeles, CA",
      isActive: true
    },
    { 
      id: "3", 
      name: "Hope Presbyterian", 
      members: 89, 
      events: 3,
      location: "Chicago, IL",
      isActive: true
    },
    {
      id: "4",
      name: "Love Fellowship",
      members: 178,
      events: 6,
      location: "Houston, TX",
      isActive: false
    }
  ];

  const mockRecentActivity = [
    { id: "1", type: "church", action: "New church registered: Faith Baptist Church", time: "2 hours ago" },
    { id: "2", type: "member", action: "500th member milestone reached", time: "4 hours ago" },
    { id: "3", type: "event", action: "Global event created: Easter Celebration", time: "6 hours ago" },
    { id: "4", type: "shop", action: "New product category added: Digital Resources", time: "1 day ago" },
    { id: "5", type: "stream", action: "10 churches streaming simultaneously", time: "2 days ago" }
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display flex items-center gap-2" data-testid="text-page-title">
            <Shield className="w-6 h-6" />
            App Manager Dashboard
          </h1>
          <p className="text-muted-foreground">
            Global overview and management of all churches
          </p>
        </div>
        <div className="flex gap-2">
          <Button data-testid="button-add-church">
            <Plus className="w-4 h-4 mr-2" />
            Add Church
          </Button>
          <Button variant="outline" data-testid="button-global-announcement">
            <Globe className="w-4 h-4 mr-2" />
            Global Announcement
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
                  {stat.change} this month
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Churches Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Building className="w-5 h-5" />
              Churches Overview
            </CardTitle>
            <Button variant="outline" size="sm" data-testid="button-view-all-churches">
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockChurches.map(church => (
              <div 
                key={church.id} 
                className="flex items-center justify-between p-4 rounded-lg border"
                data-testid={`card-church-${church.id}`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{church.name}</h3>
                    {church.isActive ? (
                      <Badge variant="default" className="text-xs">Active</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">Inactive</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {church.location} • {church.members} members • {church.events} active events
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" data-testid={`button-view-church-${church.id}`}>
                    View
                  </Button>
                  <Button size="sm" variant="outline" data-testid={`button-manage-church-${church.id}`}>
                    Manage
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Live Streams Section */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-4">
          <Tv className="w-6 h-6" />
          <h2 className="text-xl font-semibold">Global Live Streams</h2>
          <Badge variant="outline">All Churches</Badge>
        </div>
        <LiveStreamManager />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Global Activity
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

        {/* Global Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Platform Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Platform Uptime</span>
                <Badge variant="default">99.9%</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Active Users Today</span>
                <span className="font-medium">1,234</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Messages Sent</span>
                <span className="font-medium">8,456</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Shop Orders</span>
                <span className="font-medium">156</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Live Streams Active</span>
                <Badge variant="destructive" className="animate-pulse">3 LIVE</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Global Management Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-manage-churches">
              <Building className="w-6 h-6" />
              <span>Manage Churches</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-global-users">
              <Users className="w-6 h-6" />
              <span>All Users</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-platform-analytics">
              <TrendingUp className="w-6 h-6" />
              <span>Analytics</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-system-settings">
              <Shield className="w-6 h-6" />
              <span>System Settings</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}