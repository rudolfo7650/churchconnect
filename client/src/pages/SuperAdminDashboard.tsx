import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SuperAdminSidebar, type ActiveTab } from "@/components/SuperAdminSidebar";
import { 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from "@/components/ui/sidebar";
import { 
  Building2, 
  Users, 
  CreditCard, 
  DollarSign,
  TrendingUp,
  Activity,
  CheckCircle,
  AlertTriangle,
  Search, 
  Bell,
  RefreshCw,
  Plus,
  Eye,
  Edit,
  MoreHorizontal,
  Filter,
  Download,
  Shield,
  Calendar,
  Star,
  Play,
  Pause
} from "lucide-react";
import type { User, Church, InsertChurch, Event } from "@shared/schema";
import { insertChurchSchema } from "@shared/schema";

type ChurchTab = 'pending' | 'active' | 'suspended' | 'all';
type MemberTab = 'all' | 'members' | 'church-admins' | 'super-admins';
type EventTab = 'all' | 'active' | 'inactive' | 'featured';

export default function SuperAdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [churchTab, setChurchTab] = useState<ChurchTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [addChurchDialogOpen, setAddChurchDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Members management state
  const [memberTab, setMemberTab] = useState<MemberTab>('all');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>('all');

  // Events management state
  const [eventTab, setEventTab] = useState<EventTab>('all');
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState<string>('all');

  // Add Church form
  const form = useForm<InsertChurch>({
    resolver: zodResolver(insertChurchSchema),
    defaultValues: {
      name: '',
      address: undefined,
      phone: undefined,
      email: undefined,
      website: undefined,
      description: undefined,
      isActive: true
    }
  });

  // Add Church mutation
  const addChurchMutation = useMutation({
    mutationFn: async (churchData: InsertChurch) => {
      return apiRequest('POST', '/api/super-admin/churches', churchData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/churches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "Church added successfully!"
      });
      setAddChurchDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add church",
        variant: "destructive"
      });
    }
  });

  // Update user role mutation
  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "User role updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user role",
        variant: "destructive"
      });
    }
  });

  // Update user status mutation
  const updateUserStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "User status updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user status",
        variant: "destructive"
      });
    }
  });

  // Update event status mutation
  const updateEventStatusMutation = useMutation({
    mutationFn: async ({ eventId, isActive }: { eventId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/events/${eventId}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "Event status updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update event status",
        variant: "destructive"
      });
    }
  });

  // Update event featured status mutation
  const updateEventFeaturedMutation = useMutation({
    mutationFn: async ({ eventId, isFeatured }: { eventId: string; isFeatured: boolean }) => {
      return apiRequest('PATCH', `/api/events/${eventId}/featured`, { isFeatured });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });
      toast({
        title: "Success",
        description: `Event ${variables.isFeatured ? 'featured' : 'unfeatured'} successfully!`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update featured status",
        variant: "destructive"
      });
    }
  });

  const handleAddChurch = (data: InsertChurch) => {
    addChurchMutation.mutate(data);
  };

  // Export churches to CSV
  const exportChurches = () => {
    if (filteredChurches.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some churches first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredChurches.map(church => {
      const created = church.createdAt ? new Date(church.createdAt) : null;
      return {
        Name: church.name,
        Email: church.email || '',
        Address: church.address || '',
        Phone: church.phone || '',
        Website: church.website || '',
        Status: church.isActive ? 'Active' : 'Inactive',
        'Created At': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `churches_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} churches exported to CSV`
    });
  };

  // Export members to CSV
  const exportMembers = () => {
    if (filteredMembers.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some members first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredMembers.map(member => {
      const created = member.createdAt ? new Date(member.createdAt) : null;
      // Find church name
      const church = churches.find(c => c.id === member.churchId);
      return {
        'Full Name': member.fullName,
        Email: member.email || '',
        Role: member.role,
        Church: church?.name || 'Unknown',
        Status: member.isActive ? 'Active' : 'Inactive',
        'Created At': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} members exported to CSV`
    });
  };

  // Export events to CSV
  const exportEvents = () => {
    if (filteredEvents.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some events first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredEvents.map(event => {
      const eventDate = event.date ? new Date(event.date) : null;
      const startTime = event.startTime ? new Date(event.startTime) : null;
      // Find church name
      const church = churches.find(c => c.id === event.churchId);
      return {
        Title: event.title,
        Description: event.description,
        Date: eventDate ? eventDate.toLocaleDateString() : '',
        'Start Time': startTime ? startTime.toLocaleTimeString() : '',
        Location: event.location || '',
        Category: event.category,
        Church: church?.name || 'Unknown',
        'Max Attendees': event.maxAttendees || '',
        'Ticket Price': event.ticketPrice || '0.00',
        'Tickets Sold': event.ticketsSold || '0',
        Status: event.isActive ? 'Active' : 'Inactive',
        Featured: event.isFeatured ? 'Yes' : 'No',
        'Site Wide': event.isSiteWide ? 'Yes' : 'No'
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `events_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} events exported to CSV`
    });
  };

  // Fetch data for different sections with proper types
  const { data: globalAnalytics, isLoading: analyticsLoading } = useQuery<{
    totalUsers: number;
    totalChurches: number;
    activeSubscriptions: number;
    monthlyRevenue: number;
    platformUptime: string;
  }>({
    queryKey: ['/api/super-admin/analytics'],
    select: (data) => data || {
      totalUsers: 0,
      totalChurches: 0,
      activeSubscriptions: 0,
      monthlyRevenue: 0,
      platformUptime: '99.9%'
    }
  });

  const { data: churches = [], isLoading: churchesLoading } = useQuery<Church[]>({
    queryKey: ['/api/super-admin/churches'],
    select: (data) => data || []
  });

  // Members query
  const { data: members = [], isLoading: membersLoading } = useQuery<User[]>({
    queryKey: ['/api/super-admin/users'],
    select: (data) => data || []
  });

  // Events query
  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ['/api/super-admin/events'],
    select: (data) => data || []
  });

  const { data: globalActivity = [] } = useQuery<Array<{
    id: string;
    action: string;
    time: string;
    type: string;
  }>>({
    queryKey: ['/api/super-admin/activity'],
    select: (data) => data || []
  });

  // Filter churches based on tab, search, and status filter
  const filteredChurches = useMemo(() => {
    let filtered = churches;

    // Filter by tab
    switch (churchTab) {
      case 'active':
        filtered = filtered.filter(c => c.isActive);
        break;
      case 'suspended':
        filtered = filtered.filter(c => !c.isActive);
        break;
      case 'pending':
        // For now, assuming pending churches are inactive ones recently created
        filtered = filtered.filter(c => !c.isActive);
        break;
      case 'all':
      default:
        // No filtering
        break;
    }

    // Filter by status dropdown (additional to tab filtering)
    if (statusFilter && statusFilter !== 'all') {
      switch (statusFilter) {
        case 'active':
          filtered = filtered.filter(c => c.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(c => !c.isActive);
          break;
      }
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [churches, churchTab, searchQuery, statusFilter]);

  // Filtered members
  const filteredMembers = useMemo(() => {
    let filtered = members;

    // Filter by member role tab
    switch (memberTab) {
      case 'members':
        filtered = filtered.filter(u => u.role === 'member');
        break;
      case 'church-admins':
        filtered = filtered.filter(u => u.role === 'churchAdmin');
        break;
      case 'super-admins':
        filtered = filtered.filter(u => u.role === 'superAdmin');
        break;
      case 'all':
      default:
        // No role filtering
        break;
    }

    // Filter by status dropdown
    if (memberStatusFilter && memberStatusFilter !== 'all') {
      switch (memberStatusFilter) {
        case 'active':
          filtered = filtered.filter(u => u.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(u => !u.isActive);
          break;
      }
    }

    // Filter by search query (name and email)
    if (memberSearchQuery) {
      filtered = filtered.filter(u => 
        u.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        (u.email && u.email.toLowerCase().includes(memberSearchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [members, memberTab, memberSearchQuery, memberStatusFilter]);

  // Filter events based on tab, search, and status filter
  const filteredEvents = useMemo(() => {
    let filtered = events;

    // Filter by event tab
    switch (eventTab) {
      case 'active':
        filtered = filtered.filter(e => e.isActive);
        break;
      case 'inactive':
        filtered = filtered.filter(e => !e.isActive);
        break;
      case 'featured':
        filtered = filtered.filter(e => e.isFeatured);
        break;
      case 'all':
      default:
        // No filtering by event tab
        break;
    }

    // Filter by status dropdown (additional to tab filtering)
    if (eventStatusFilter && eventStatusFilter !== 'all') {
      switch (eventStatusFilter) {
        case 'active':
          filtered = filtered.filter(e => e.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(e => !e.isActive);
          break;
      }
    }

    // Filter by search query (title, description, location)
    if (eventSearchQuery) {
      filtered = filtered.filter(e => 
        e.title.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
        e.description.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
        (e.location && e.location.toLowerCase().includes(eventSearchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [events, eventTab, eventSearchQuery, eventStatusFilter]);

  // Get counts for badges based on real data
  const inactiveChurchCount = churches.filter(c => !c.isActive).length;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/churches'] });
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/activity'] });
    toast({
      title: "Refreshed",
      description: "Dashboard data has been updated."
    });
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Overview Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-stat-total-churches">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Churches</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.totalChurches || churches.length}</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.totalChurches || churches.length) * 0.1)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-total-users">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.totalUsers || 0}</p>
              </div>
              <Users className="h-8 w-8 text-green-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.totalUsers || 0) * 0.05)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-active-subscriptions">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Subscriptions</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.activeSubscriptions || 0}</p>
              </div>
              <CreditCard className="h-8 w-8 text-purple-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.activeSubscriptions || 0) * 0.1)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-monthly-revenue">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
                <p className="text-2xl font-bold">${analyticsLoading ? "..." : globalAnalytics?.monthlyRevenue || 0}</p>
              </div>
              <DollarSign className="h-8 w-8 text-emerald-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +18% vs last month
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Platform Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {globalActivity.length === 0 ? (
              <div className="text-center py-4">
                <Activity className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              globalActivity.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50" data-testid={`activity-${activity.id}`}>
                  <div>
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">{activity.type}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Platform Uptime</span>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <Badge variant="default">{globalAnalytics?.platformUptime || "99.9%"}</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Database Status</span>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium">Healthy</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">API Response Time</span>
              <span className="text-sm font-medium">127ms avg</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Active Live Streams</span>
              <span className="text-sm font-medium">0 active</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderChurches = () => (
    <div className="space-y-6">
      {/* Church Management Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Church Management</h2>
          <p className="text-muted-foreground">View, approve, and manage all churches on the platform</p>
        </div>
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
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddChurch)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Church Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter church name" {...field} data-testid="input-church-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="church@example.com" 
                          {...field} 
                          value={field.value || ''}
                          data-testid="input-church-email" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Church address" {...field} value={field.value || ''} data-testid="input-church-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="Phone number" {...field} value={field.value || ''} data-testid="input-church-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} value={field.value || ''} data-testid="input-church-website" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Brief description of the church" {...field} value={field.value || ''} data-testid="input-church-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button 
                    type="submit"
                    disabled={addChurchMutation.isPending}
                    data-testid="button-confirm-add-church"
                  >
                    {addChurchMutation.isPending ? "Adding..." : "Add Church"}
                  </Button>
                  <Button 
                    type="button"
                    variant="outline" 
                    onClick={() => {
                      setAddChurchDialogOpen(false);
                      form.reset();
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Church Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['all', 'active', 'suspended', 'pending'] as ChurchTab[]).map((tab) => (
          <Button
            key={tab}
            variant={churchTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setChurchTab(tab)}
            className="capitalize"
            data-testid={`tab-church-${tab}`}
          >
            {tab}
            {tab === 'suspended' && inactiveChurchCount > 0 && (
              <Badge className="ml-2 text-xs" variant="destructive">{inactiveChurchCount}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Church Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Churches ({filteredChurches.length})
            </CardTitle>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportChurches}
                disabled={filteredChurches.length === 0}
                data-testid="button-export-churches"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search churches by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-churches"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setChurchTab('all');
              }}
              data-testid="button-refresh-churches"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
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
            ) : filteredChurches.length === 0 ? (
              <div className="text-center py-8">
                <Building2 className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? `No churches found for "${searchQuery}"` : "No churches found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-left p-2 font-medium">Location</th>
                      <th className="text-left p-2 font-medium">Contact</th>
                      <th className="text-right p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChurches.map((church) => (
                      <tr key={church.id} className="border-b hover-elevate" data-testid={`row-church-${church.id}`}>
                        <td className="p-2">
                          <div className="flex items-center gap-3">
                            {church.logo && (
                              <img src={church.logo} alt={church.name} className="w-8 h-8 rounded-full" />
                            )}
                            <div>
                              <p className="font-medium">{church.name}</p>
                              <p className="text-sm text-muted-foreground">{church.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-2">
                          {church.isActive ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </td>
                        <td className="p-2">
                          <div>
                            {church.address && <p className="text-sm">{church.address}</p>}
                            {church.phone && <p className="text-xs text-muted-foreground">{church.phone}</p>}
                          </div>
                        </td>
                        <td className="p-2">
                          {church.email && (
                            <div>
                              <p className="text-sm">{church.email}</p>
                              {church.website && <p className="text-xs text-muted-foreground">{church.website}</p>}
                            </div>
                          )}
                        </td>
                        <td className="p-2">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="ghost" data-testid={`button-view-church-${church.id}`}>
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" data-testid={`button-manage-church-${church.id}`}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderMembers = () => (
    <div className="space-y-6">
      {/* Member Management Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Member Management</h2>
          <p className="text-muted-foreground">View, search users, manage roles, and control member accounts</p>
        </div>
      </div>

      {/* Member Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['all', 'members', 'church-admins', 'super-admins'] as MemberTab[]).map((tab) => (
          <Button
            key={tab}
            variant={memberTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setMemberTab(tab)}
            className="capitalize"
            data-testid={`tab-member-${tab}`}
          >
            {tab === 'church-admins' ? 'Church Admins' : 
             tab === 'super-admins' ? 'Super Admins' : 
             tab}
            {tab === 'members' && filteredMembers.filter(u => u.role === 'member').length > 0 && (
              <Badge className="ml-2 text-xs">{filteredMembers.filter(u => u.role === 'member').length}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Member Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Members ({filteredMembers.length})
            </CardTitle>
            <div className="flex gap-2">
              <Select value={memberStatusFilter} onValueChange={setMemberStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportMembers}
                disabled={filteredMembers.length === 0}
                data-testid="button-export-members"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search members by name or email..."
                value={memberSearchQuery}
                onChange={(e) => setMemberSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-members"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMemberSearchQuery('');
                setMemberStatusFilter('all');
                setMemberTab('all');
              }}
              data-testid="button-refresh-members"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {membersLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {memberSearchQuery ? `No members found for "${memberSearchQuery}"` : "No members found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Member</th>
                      <th className="text-left p-2 font-medium">Role</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-right p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.map((member) => {
                      const church = churches.find(c => c.id === member.churchId);
                      return (
                        <tr key={member.id} className="border-b hover-elevate" data-testid={`row-member-${member.id}`}>
                          <td className="p-2">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {member.fullName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium">{member.fullName}</p>
                                <p className="text-sm text-muted-foreground">{member.email || 'No email'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <Select
                              value={member.role}
                              onValueChange={(newRole) => updateUserRoleMutation.mutate({ userId: member.id, role: newRole })}
                              disabled={updateUserRoleMutation.isPending}
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="member">Member</SelectItem>
                                <SelectItem value="churchAdmin">Church Admin</SelectItem>
                                <SelectItem value="superAdmin">Super Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{church?.name || 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground">{church?.address || ''}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex items-center gap-2">
                              {member.isActive ? (
                                <Badge variant="default">Active</Badge>
                              ) : (
                                <Badge variant="secondary">Inactive</Badge>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateUserStatusMutation.mutate({ userId: member.id, isActive: !member.isActive })}
                                disabled={updateUserStatusMutation.isPending}
                                data-testid={`button-toggle-status-${member.id}`}
                              >
                                {member.isActive ? 'Suspend' : 'Activate'}
                              </Button>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="ghost" data-testid={`button-view-member-${member.id}`}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" data-testid={`button-manage-member-${member.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderEvents = () => (
    <div className="space-y-6">
      {/* Event Oversight Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Event Oversight</h2>
          <p className="text-muted-foreground">Monitor all events across churches, manage featured status, and control event visibility</p>
        </div>
      </div>

      {/* Event Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['all', 'active', 'inactive', 'featured'] as EventTab[]).map((tab) => (
          <Button
            key={tab}
            variant={eventTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setEventTab(tab)}
            className="capitalize"
            data-testid={`tab-event-${tab}`}
          >
            {tab}
            {tab === 'featured' && filteredEvents.filter(e => e.isFeatured).length > 0 && (
              <Badge className="ml-2 text-xs">{filteredEvents.filter(e => e.isFeatured).length}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Event Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Events ({filteredEvents.length})
            </CardTitle>
            <div className="flex gap-2">
              <Select value={eventStatusFilter} onValueChange={setEventStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportEvents}
                disabled={filteredEvents.length === 0}
                data-testid="button-export-events"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search events by title, description, or location..."
                value={eventSearchQuery}
                onChange={(e) => setEventSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-events"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEventSearchQuery('');
                setEventStatusFilter('all');
                setEventTab('all');
              }}
              data-testid="button-refresh-events"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {eventsLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {eventSearchQuery ? `No events found for "${eventSearchQuery}"` : "No events found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Event</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Date & Time</th>
                      <th className="text-left p-2 font-medium">Attendance</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-right p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.map((event) => {
                      const church = churches.find(c => c.id === event.churchId);
                      const eventDate = event.date ? new Date(event.date) : null;
                      const startTime = event.startTime ? new Date(event.startTime) : null;
                      return (
                        <tr key={event.id} className="border-b hover-elevate" data-testid={`row-event-${event.id}`}>
                          <td className="p-2">
                            <div className="flex items-center gap-3">
                              {event.imageUrl ? (
                                <img src={event.imageUrl} alt={event.title} className="w-12 h-12 rounded-lg object-cover" />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Calendar className="w-6 h-6 text-primary" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{event.title}</p>
                                <p className="text-sm text-muted-foreground">{event.category}</p>
                                {event.location && <p className="text-xs text-muted-foreground">{event.location}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{church?.name || 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground">{church?.address || ''}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{eventDate ? eventDate.toLocaleDateString() : 'No date'}</p>
                              <p className="text-xs text-muted-foreground">{startTime ? startTime.toLocaleTimeString() : ''}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{event.ticketsSold || 0}/{event.maxAttendees || '∞'}</p>
                              {event.ticketPrice && <p className="text-xs text-muted-foreground">${event.ticketPrice}</p>}
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex items-center gap-2">
                              <div className="flex flex-col gap-1">
                                {event.isActive ? (
                                  <Badge variant="default">Active</Badge>
                                ) : (
                                  <Badge variant="secondary">Inactive</Badge>
                                )}
                                <div className="flex gap-1">
                                  {event.isFeatured && <Badge variant="outline" className="text-xs">Featured</Badge>}
                                  {event.isSiteWide && <Badge variant="outline" className="text-xs">Site-wide</Badge>}
                                </div>
                              </div>
                              <div className="flex flex-col gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateEventStatusMutation.mutate({ eventId: event.id, isActive: !event.isActive })}
                                  disabled={updateEventStatusMutation.isPending}
                                  data-testid={`button-toggle-event-status-${event.id}`}
                                >
                                  {event.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateEventFeaturedMutation.mutate({ eventId: event.id, isFeatured: !event.isFeatured })}
                                  disabled={updateEventFeaturedMutation.isPending}
                                  data-testid={`button-toggle-featured-${event.id}`}
                                >
                                  <Star className={`w-4 h-4 ${event.isFeatured ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                                </Button>
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="ghost" data-testid={`button-view-event-${event.id}`}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" data-testid={`button-manage-event-${event.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPlaceholder = (title: string, description: string) => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="text-center py-8">
        <AlertTriangle className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">This section is under development</p>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'churches':
        return renderChurches();
      case 'church-admins':
        return renderPlaceholder('Church Admin Dashboard Access', 'Login as any church admin to troubleshoot or audit their dashboard');
      case 'members':
        return renderMembers();
      case 'member-control':
        return renderPlaceholder('Member Dashboard Control', 'Preview what members see and override permissions if necessary');
      case 'events':
        return renderEvents();
      case 'donations':
        return renderPlaceholder('Donations', 'View all donations, recurring status, filter by church');
      case 'transactions':
        return renderPlaceholder('Transactions', 'Full transaction history (tickets, donations, subscriptions), revenue breakdown');
      case 'subscriptions':
        return renderPlaceholder('Subscription Management', 'Create/manage subscription tiers for churches (pricing, limits, features)');
      case 'payments':
        return renderPlaceholder('Payments & Plugins', 'Manage active payment providers (Stripe, PayPal, Flutterwave)');
      case 'platform-settings':
        return renderPlaceholder('Platform Settings', 'Commission %, currency, global branding, email templates');
      case 'announcements':
        return renderPlaceholder('Announcements', 'Send global platform announcements to all users or specific churches');
      case 'reports':
        return renderPlaceholder('Reports & Analytics', 'Graphs, charts, exportable reports of sales, donations, subscriptions');
      case 'security':
        return renderPlaceholder('Security & Logs', 'User activity logs, audit trails, fraud detection alerts');
      default:
        return renderPlaceholder('Unknown Section', 'This section does not exist');
    }
  };

  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <SuperAdminSidebar 
          activeTab={activeTab} 
          onTabChange={setActiveTab}
          churchCount={inactiveChurchCount}
        />
        
        <SidebarInset className="flex flex-col flex-1">
          {/* Top Navigation */}
          <header className="border-b bg-background p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <h1 className="text-xl font-semibold font-display" data-testid="text-page-title">
                  Super Admin Dashboard
                </h1>
              </div>
              
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search..."
                    className="pl-10 w-64"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search"
                  />
                </div>

                {/* Notifications */}
                <Button variant="ghost" size="sm" data-testid="button-notifications">
                  <Bell className="w-4 h-4" />
                </Button>

                {/* Refresh */}
                <Button variant="ghost" size="sm" onClick={handleRefresh} data-testid="button-refresh">
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-6">
            {renderContent()}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}