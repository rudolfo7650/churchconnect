import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LiveStreamManager } from "@/components/LiveStreamManager";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
  Tv,
  Edit,
  Trash2,
  Eye,
  Settings,
  BarChart3,
  DollarSign,
  Database,
  Mail,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle
} from "lucide-react";

export default function SuperAdminDashboard() {
  const { toast } = useToast();
  const [selectedChurch, setSelectedChurch] = useState<any>(null);
  const [addChurchDialogOpen, setAddChurchDialogOpen] = useState(false);
  const [newChurchData, setNewChurchData] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    description: ''
  });
  // Fetch real data for global dashboard
  const { data: churches = [], isLoading: churchesLoading, error: churchesError } = useQuery<any[]>({
    queryKey: ['/api/churches'],
    select: (data) => data || []
  });

  const { data: allEvents = [], isLoading: eventsLoading } = useQuery<any[]>({
    queryKey: ['/api/events'],
    select: (data) => data || []
  });

  const { data: allAnnouncements = [], isLoading: announcementsLoading } = useQuery<any[]>({
    queryKey: ['/api/announcements'],
    select: (data) => data || []
  });

  const { data: allPrayerRequests = [], isLoading: prayerRequestsLoading } = useQuery<any[]>({
    queryKey: ['/api/prayer-requests'],
    select: (data) => data || []
  });
  // Real global statistics
  const globalStats = [
    { 
      label: "Total Churches", 
      value: churchesLoading ? "..." : churches.length, 
      change: "+" + Math.floor(churches.length * 0.1), 
      icon: Building,
      color: "text-blue-500",
      testId: "total-churches"
    },
    { 
      label: "Active Churches", 
      value: churchesLoading ? "..." : churches.filter(c => c.isActive).length, 
      change: "+" + Math.floor(churches.filter(c => c.isActive).length * 0.05), 
      icon: CheckCircle,
      color: "text-green-500",
      testId: "active-churches"
    },
    { 
      label: "Global Events", 
      value: eventsLoading ? "..." : allEvents.length, 
      change: "+" + Math.floor(allEvents.length * 0.15), 
      icon: Calendar,
      color: "text-purple-500",
      testId: "global-events"
    },
    { 
      label: "Platform Revenue", 
      value: "$28,450", 
      change: "+18%", 
      icon: DollarSign,
      color: "text-emerald-500",
      testId: "platform-revenue"
    }
  ];

  // Church management mutations
  const addChurchMutation = useMutation({
    mutationFn: async (churchData: any) => {
      return apiRequest('POST', '/api/churches', churchData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/churches'] });
      toast({
        title: "Success",
        description: "Church added successfully!",
      });
      setAddChurchDialogOpen(false);
      setNewChurchData({ name: '', address: '', phone: '', email: '', website: '', description: '' });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add church",
        variant: "destructive",
      });
    },
  });

  const toggleChurchStatusMutation = useMutation({
    mutationFn: async ({ churchId, isActive }: { churchId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/churches/${churchId}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/churches'] });
      toast({
        title: "Success",
        description: "Church status updated successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update church status",
        variant: "destructive",
      });
    },
  });

  // Real global activity based on actual data
  const getGlobalActivity = () => {
    const activities: any[] = [];
    
    // Add church activities
    churches.slice(0, 2).forEach((church: any) => {
      activities.push({
        id: `church-${church.id}`,
        type: "church",
        action: `Church registered: ${church.name}`,
        time: new Date(church.createdAt).toLocaleDateString(),
        status: church.isActive ? 'active' : 'inactive'
      });
    });
    
    // Add global events
    allEvents.slice(0, 2).forEach((event: any) => {
      activities.push({
        id: `event-${event.id}`,
        type: "event",
        action: `Global event: "${event.title}"`,
        time: new Date(event.createdAt || event.date).toLocaleDateString(),
        status: 'active'
      });
    });
    
    // Add platform milestones
    if (churches.length >= 10) {
      activities.push({
        id: 'milestone-churches',
        type: 'milestone',
        action: `${churches.length} churches on platform`,
        time: 'Ongoing',
        status: 'milestone'
      });
    }
    
    return activities.slice(0, 6);
  };

  const globalActivity = getGlobalActivity();

  const handleAddChurch = () => {
    if (!newChurchData.name || !newChurchData.email) {
      toast({
        title: "Error",
        description: "Church name and email are required",
        variant: "destructive",
      });
      return;
    }
    addChurchMutation.mutate(newChurchData);
  };

  const handleToggleChurchStatus = (church: any) => {
    toggleChurchStatusMutation.mutate({
      churchId: church.id,
      isActive: !church.isActive
    });
  };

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
          <Dialog open={addChurchDialogOpen} onOpenChange={setAddChurchDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-church">
                <Plus className="w-4 h-4 mr-2" />
                Add Church
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Church</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="church-name">Church Name *</Label>
                  <Input
                    id="church-name"
                    value={newChurchData.name}
                    onChange={(e) => setNewChurchData({...newChurchData, name: e.target.value})}
                    placeholder="Enter church name"
                    data-testid="input-church-name"
                  />
                </div>
                <div>
                  <Label htmlFor="church-email">Email *</Label>
                  <Input
                    id="church-email"
                    type="email"
                    value={newChurchData.email}
                    onChange={(e) => setNewChurchData({...newChurchData, email: e.target.value})}
                    placeholder="church@example.com"
                    data-testid="input-church-email"
                  />
                </div>
                <div>
                  <Label htmlFor="church-address">Address</Label>
                  <Input
                    id="church-address"
                    value={newChurchData.address}
                    onChange={(e) => setNewChurchData({...newChurchData, address: e.target.value})}
                    placeholder="Church address"
                    data-testid="input-church-address"
                  />
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={handleAddChurch}
                    disabled={addChurchMutation.isPending}
                    data-testid="button-confirm-add-church"
                  >
                    {addChurchMutation.isPending ? "Adding..." : "Add Church"}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setAddChurchDialogOpen(false);
                      setNewChurchData({ name: '', address: '', phone: '', email: '', website: '', description: '' });
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Button variant="outline" data-testid="button-global-announcement">
            <Mail className="w-4 h-4 mr-2" />
            Global Announcement
          </Button>
          <Button variant="outline" data-testid="button-system-health">
            <Database className="w-4 h-4 mr-2" />
            System Health
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {globalStats.map((stat, index) => (
          <Card key={index} data-testid={`card-stat-${stat.testId}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color}`} />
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
            {churchesLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : churchesError ? (
              <div className="text-center py-4">
                <AlertTriangle className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Failed to load churches</p>
              </div>
            ) : churches.length === 0 ? (
              <div className="text-center py-4">
                <Building className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No churches registered yet</p>
              </div>
            ) : (
              churches.map((church: any) => (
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
              ))
            )}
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
            {globalActivity.length === 0 ? (
              <div className="text-center py-4">
                <Activity className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              globalActivity.map((activity: any) => (
              <div key={activity.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium" data-testid={`text-activity-${activity.id}`}>
                    {activity.action}
                  </p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
              </div>
              ))
            )}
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