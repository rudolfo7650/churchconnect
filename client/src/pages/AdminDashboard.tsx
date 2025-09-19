import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { LiveStreamManager } from "@/components/LiveStreamManager";
import { MapsIntegration } from "@/components/MapsIntegration";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { InsertAnnouncement, InsertEvent } from "@shared/schema";
import { insertAnnouncementSchema, insertEventSchema } from "@shared/schema";
import { 
  Users, 
  Calendar, 
  MessageSquare, 
  ShoppingBag, 
  TrendingUp,
  Plus,
  Eye,
  Edit,
  Trash2,
  Upload,
  Star,
  Image as ImageIcon,
  Settings,
  BarChart3,
  UserPlus,
  Bell,
  Heart,
  MessageCircle,
  RefreshCw,
  Activity,
  ChevronRight,
  PieChart,
  DollarSign,
  FileText,
  UserCheck,
  Video,
  BookOpen,
  Crown,
  Home,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Shield,
  MoreHorizontal
} from "lucide-react";

export default function AdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [announcementDialogOpen, setAnnouncementDialogOpen] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);

  // Fetch church-specific data
  const { data: events = [], isLoading: eventsLoading } = useQuery<any[]>({
    queryKey: ['/api/events'],
    select: (data) => data || []
  });

  const { data: featuredEvents = [], isLoading: featuredEventsLoading } = useQuery<any[]>({
    queryKey: ['/api/events/featured'],
    select: (data) => data || []
  });

  const { data: announcements = [], isLoading: announcementsLoading } = useQuery<any[]>({
    queryKey: ['/api/announcements'],
    select: (data) => data || []
  });

  const { data: prayerRequests = [], isLoading: prayerRequestsLoading } = useQuery<any[]>({
    queryKey: ['/api/prayer-requests'],
    select: (data) => data || []
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<any[]>({
    queryKey: ['/api/products'],
    select: (data) => data || []
  });

  const { data: currentUser } = useQuery<any>({
    queryKey: ['/api/auth/user']
  });

  const { data: liveStreams = [] } = useQuery<any[]>({
    queryKey: ['/api/live-streams'],
    select: (data) => data || []
  });

  // Church analytics queries
  const { data: churchAnalytics = {}, isLoading: analyticsLoading } = useQuery<any>({
    queryKey: ['/api/analytics/church'],
    select: (data) => data || {}
  });

  const { data: activityTimeline = [], isLoading: timelineLoading } = useQuery<any[]>({
    queryKey: ['/api/analytics/church/timeline'],
    select: (data) => data || []
  });

  const { data: memberGrowth = [], isLoading: growthLoading } = useQuery<any[]>({
    queryKey: ['/api/analytics/church/growth'],
    select: (data) => data || []
  });

  const { data: eventAnalytics = [], isLoading: eventAnalyticsLoading } = useQuery<any[]>({
    queryKey: ['/api/analytics/church/events'],
    select: (data) => data || []
  });

  // Church analytics and statistics
  const stats = [
    { 
      label: "Active Events", 
      value: eventsLoading ? "..." : events.length, 
      change: `+${Math.floor(events.length * 0.2)}`, 
      icon: Calendar,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      testId: "active-events"
    },
    { 
      label: "Announcements", 
      value: announcementsLoading ? "..." : announcements.length, 
      change: `+${Math.floor(announcements.length * 0.3)}`, 
      icon: Bell,
      color: "text-green-600",
      bgColor: "bg-green-50",
      testId: "announcements"
    },
    { 
      label: "Prayer Requests", 
      value: prayerRequestsLoading ? "..." : prayerRequests.length, 
      change: `+${Math.floor(prayerRequests.length * 0.4)}`, 
      icon: Heart,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      testId: "prayer-requests"
    },
    { 
      label: "Shop Products", 
      value: productsLoading ? "..." : products.length, 
      change: `+${Math.floor(products.length * 0.1)}`, 
      icon: ShoppingBag,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      testId: "shop-products"
    }
  ];

  // Create announcement form
  const announcementForm = useForm<InsertAnnouncement>({
    resolver: zodResolver(insertAnnouncementSchema),
    defaultValues: {
      title: "",
      content: "",
      priority: "medium",
      category: ""
    }
  });

  // Create announcement mutation
  const createAnnouncementMutation = useMutation({
    mutationFn: async (data: InsertAnnouncement) => {
      return apiRequest('POST', '/api/announcements', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/announcements'] });
      setAnnouncementDialogOpen(false);
      announcementForm.reset();
      toast({
        title: "Success",
        description: "Announcement created successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to create announcement",
        variant: "destructive",
      });
    }
  });

  // Create event form
  const eventForm = useForm({
    resolver: zodResolver(insertEventSchema),
    defaultValues: {
      title: "",
      description: "",
      date: new Date(),
      startTime: new Date(),
      endTime: null,
      location: "",
      category: "service" as const,
      maxAttendees: null,
      ticketPrice: null,
      ticketsAvailable: null,
      ticketsSold: 0,
      requiresPayment: false,
      imageUrl: null,
      churchId: "",
      createdById: "",
      isActive: true,
      isSiteWide: false,
      isFeatured: false
    }
  });

  // Create event mutation
  const createEventMutation = useMutation({
    mutationFn: async (data: any) => {
      const eventData = {
        ...data,
        churchId: currentUser?.churchId,
        createdById: currentUser?.id
      };
      return apiRequest('POST', '/api/events', eventData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });
      setEventDialogOpen(false);
      eventForm.reset();
      toast({
        title: "Success",
        description: "Event created successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create event. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Featured toggle mutation
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ eventId, isFeatured }: { eventId: string; isFeatured: boolean }) => {
      return apiRequest('PATCH', `/api/events/${eventId}/featured`, { isFeatured });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });
      toast({
        title: "Success",
        description: "Event featured status updated successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to update featured status",
        variant: "destructive",
      });
    },
  });

  const handleToggleFeatured = (event: any) => {
    toggleFeaturedMutation.mutate({
      eventId: event.id,
      isFeatured: !event.isFeatured,
    });
  };

  const handleSubmitAnnouncement = (data: InsertAnnouncement) => {
    createAnnouncementMutation.mutate(data);
  };

  const handleSubmitEvent = (data: any) => {
    if (!currentUser?.churchId || !currentUser?.id) {
      toast({
        title: "Error",
        description: "User information not available. Please refresh and try again.",
        variant: "destructive"
      });
      return;
    }
    createEventMutation.mutate(data);
  };

  // Overview Tab Content
  const OverviewTab = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold font-display" data-testid="text-overview-title">
            Church Overview
          </h2>
          <p className="text-sm text-muted-foreground">
            Welcome back, {currentUser?.fullName || 'Administrator'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setAnnouncementDialogOpen(true)}
            data-testid="button-create-announcement"
          >
            <Bell className="w-4 h-4 mr-2" />
            New Announcement
          </Button>
          <Button 
            variant="outline" 
            data-testid="button-create-event"
            onClick={() => setEventDialogOpen(true)}
          >
            <Calendar className="w-4 h-4 mr-2" />
            New Event
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} data-testid={`card-stat-${stat.testId}`} className="hover-elevate">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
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
              <Activity className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {events.slice(0, 3).map((event: any) => (
              <div key={event.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50">
                    <Calendar className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Event Created</p>
                    <p className="text-xs text-muted-foreground">{event.title}</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {new Date(event.createdAt || event.date).toLocaleDateString()}
                </Badge>
              </div>
            ))}
            {announcements.slice(0, 2).map((announcement: any) => (
              <div key={announcement.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-50">
                    <Bell className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Announcement Posted</p>
                    <p className="text-xs text-muted-foreground">{announcement.title}</p>
                  </div>
                </div>
                <Badge 
                  variant={announcement.priority === 'high' ? 'destructive' : 'secondary'} 
                  className="text-xs"
                >
                  {announcement.priority}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Church Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
              <div>
                <p className="text-sm font-medium">Live Streams</p>
                <p className="text-xs text-muted-foreground">Active streams</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{liveStreams.filter((s: any) => s.isLive).length}</p>
                <Badge variant="outline" className="text-xs">
                  {liveStreams.length} total
                </Badge>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
              <div>
                <p className="text-sm font-medium">Featured Events</p>
                <p className="text-xs text-muted-foreground">Highlighted events</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{events.filter((e: any) => e.isFeatured).length}</p>
                <Badge variant="secondary" className="text-xs">
                  Featured
                </Badge>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
              <div>
                <p className="text-sm font-medium">Prayer Requests</p>
                <p className="text-xs text-muted-foreground">Community prayers</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">{prayerRequests.length}</p>
                <Badge variant="outline" className="text-xs">
                  Active
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Events Tab Content
  const EventsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold font-display">Event Management</h2>
          <p className="text-sm text-muted-foreground">Manage church events and schedules</p>
        </div>
        <Button onClick={() => setEventDialogOpen(true)} data-testid="button-create-event-tab">
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {eventsLoading ? (
          <div className="space-y-2">
            <div className="h-20 bg-muted rounded animate-pulse" />
            <div className="h-20 bg-muted rounded animate-pulse" />
            <div className="h-20 bg-muted rounded animate-pulse" />
          </div>
        ) : events.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">No events found</p>
              <Button 
                size="sm" 
                onClick={() => setEventDialogOpen(true)} 
                className="mt-2"
                data-testid="button-create-first-event"
              >
                <Plus className="w-3 h-3 mr-1" />
                Create First Event
              </Button>
            </CardContent>
          </Card>
        ) : (
          events.map((event: any) => (
            <Card key={event.id} className="hover-elevate">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg" data-testid={`text-event-${event.id}`}>
                        {event.title}
                      </h3>
                      {event.isFeatured && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      )}
                      {event.imageUrl && (
                        <ImageIcon className="w-4 h-4 text-blue-500" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{event.description}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(event.date).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {event.location}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => handleToggleFeatured(event)}
                      disabled={toggleFeaturedMutation.isPending}
                      data-testid={`button-toggle-featured-${event.id}`}
                      title={event.isFeatured ? "Remove from featured" : "Mark as featured"}
                    >
                      <Star className={`w-4 h-4 ${event.isFeatured ? 'text-yellow-500 fill-current' : 'text-muted-foreground'}`} />
                    </Button>
                    <Button size="sm" variant="ghost" data-testid={`button-edit-event-${event.id}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );

  // Announcements Tab Content
  const AnnouncementsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold font-display">Announcement Management</h2>
          <p className="text-sm text-muted-foreground">Create and manage church announcements</p>
        </div>
        <Button onClick={() => setAnnouncementDialogOpen(true)} data-testid="button-create-announcement-tab">
          <Plus className="w-4 h-4 mr-2" />
          Create Announcement
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {announcementsLoading ? (
          <div className="space-y-2">
            <div className="h-16 bg-muted rounded animate-pulse" />
            <div className="h-16 bg-muted rounded animate-pulse" />
            <div className="h-16 bg-muted rounded animate-pulse" />
          </div>
        ) : announcements.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">No announcements yet</p>
              <Button 
                size="sm" 
                onClick={() => setAnnouncementDialogOpen(true)} 
                className="mt-2"
                data-testid="button-create-first-announcement"
              >
                <Plus className="w-3 h-3 mr-1" />
                Create First Announcement
              </Button>
            </CardContent>
          </Card>
        ) : (
          announcements.map((announcement: any) => (
            <Card key={announcement.id} className="hover-elevate">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg" data-testid={`text-announcement-${announcement.id}`}>
                        {announcement.title}
                      </h3>
                      <Badge 
                        variant={announcement.priority === 'high' ? 'destructive' : announcement.priority === 'medium' ? 'default' : 'secondary'}
                        data-testid={`badge-priority-${announcement.id}`}
                      >
                        {announcement.priority}
                      </Badge>
                      {announcement.category && (
                        <Badge variant="outline" data-testid={`badge-category-${announcement.id}`}>
                          {announcement.category}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3" data-testid={`text-content-${announcement.id}`}>
                      {announcement.content}
                    </p>
                    <div className="text-xs text-muted-foreground">
                      Created {new Date(announcement.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" data-testid={`button-edit-announcement-${announcement.id}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );

  // Members Tab Content
  const MembersTab = () => {
    const [memberDialogOpen, setMemberDialogOpen] = useState(false);
    const [editingMember, setEditingMember] = useState<any>(null);
    const [memberForm, setMemberForm] = useState({
      fullName: '',
      email: '',
      phone: '',
      role: 'member',
      dateOfBirth: '',
      pin: ''
    });

    // Fetch church members
    const { data: members = [], isLoading: membersLoading, refetch: refetchMembers } = useQuery({
      queryKey: ['/api/church/members'],
    });

    const createMemberMutation = useMutation({
      mutationFn: (newMember: any) => apiRequest('POST', '/api/church/members', newMember),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/church/members'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/growth'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/timeline'] });
        setMemberDialogOpen(false);
        setMemberForm({ fullName: '', email: '', phone: '', role: 'member', dateOfBirth: '', pin: '' });
        toast({ title: "Success", description: "Member added successfully." });
      },
      onError: (error: any) => {
        toast({ title: "Error", description: error.message || "Failed to add member.", variant: "destructive" });
      },
    });

    const updateMemberRoleMutation = useMutation({
      mutationFn: ({ userId, role }: { userId: string; role: string }) => 
        apiRequest('PUT', `/api/church/members/${userId}/role`, { role }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/church/members'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/growth'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/timeline'] });
        toast({ title: "Success", description: "Member role updated successfully." });
      },
      onError: (error: any) => {
        toast({ title: "Error", description: error.message || "Failed to update member role.", variant: "destructive" });
      },
    });

    const updateMemberStatusMutation = useMutation({
      mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) => 
        apiRequest('PUT', `/api/church/members/${userId}/status`, { isActive }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/church/members'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/growth'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/timeline'] });
        toast({ title: "Success", description: "Member status updated successfully." });
      },
      onError: (error: any) => {
        toast({ title: "Error", description: error.message || "Failed to update member status.", variant: "destructive" });
      },
    });

    const deleteMemberMutation = useMutation({
      mutationFn: (userId: string) => apiRequest('DELETE', `/api/church/members/${userId}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/church/members'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/growth'] });
        queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/timeline'] });
        toast({ title: "Success", description: "Member deleted successfully." });
      },
      onError: (error: any) => {
        toast({ title: "Error", description: error.message || "Failed to delete member.", variant: "destructive" });
      },
    });

    const handleCreateMember = (e: React.FormEvent) => {
      e.preventDefault();
      createMemberMutation.mutate(memberForm);
    };

    const handleRoleChange = (userId: string, newRole: string) => {
      updateMemberRoleMutation.mutate({ userId, role: newRole });
    };

    const handleStatusToggle = (userId: string, currentStatus: boolean) => {
      updateMemberStatusMutation.mutate({ userId, isActive: !currentStatus });
    };

    const handleDeleteMember = (userId: string) => {
      if (confirm('Are you sure you want to delete this member? This action cannot be undone.')) {
        deleteMemberMutation.mutate(userId);
      }
    };

    const openEditDialog = (member: any) => {
      setEditingMember(member);
      setMemberForm({
        fullName: member.fullName || '',
        email: member.email || '',
        phone: member.phone || '',
        role: member.role || 'member',
        dateOfBirth: member.dateOfBirth ? new Date(member.dateOfBirth).toISOString().split('T')[0] : '',
        pin: ''
      });
      setMemberDialogOpen(true);
    };

    const totalMembers = members.length;
    const activeMembers = members.filter((m: any) => m.isActive).length;
    const churchAdmins = members.filter((m: any) => m.role === 'churchAdmin').length;
    const recentMembers = members.filter((m: any) => {
      const createdAt = new Date(m.createdAt);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return createdAt >= weekAgo;
    }).length;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold font-display">Member Management</h2>
            <p className="text-sm text-muted-foreground">Manage church members and administrators</p>
          </div>
          <Button onClick={() => {
            setEditingMember(null);
            setMemberForm({ fullName: '', email: '', phone: '', role: 'member', dateOfBirth: '', pin: '' });
            setMemberDialogOpen(true);
          }} data-testid="button-add-member">
            <UserPlus className="w-4 h-4 mr-2" />
            Add Member
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Total Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalMembers}</div>
              <p className="text-xs text-muted-foreground">All church members</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5" />
                Active Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeMembers}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Church Admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{churchAdmins}</div>
              <p className="text-xs text-muted-foreground">Administrative staff</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                New This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{recentMembers}</div>
              <p className="text-xs text-muted-foreground">Recent registrations</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Church Members</CardTitle>
              <Button variant="outline" onClick={() => refetchMembers()}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {membersLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium">No members found</p>
                <p className="text-sm text-muted-foreground">Add your first church member to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member: any) => (
                  <div key={member.id} className="flex items-center justify-between p-4 rounded-md bg-muted/50">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{member.fullName?.split(' ').map((n: string) => n[0]).join('') || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium" data-testid={`text-member-name-${member.id}`}>{member.fullName || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">
                          {member.role === 'churchAdmin' ? 'Church Admin' : 'Member'} • 
                          Joined {new Date(member.createdAt).toLocaleDateString()}
                        </p>
                        {member.email && (
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant={member.isActive ? 'default' : 'secondary'}
                        className="text-xs"
                        data-testid={`badge-member-status-${member.id}`}
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="sm" variant="ghost" data-testid={`button-member-menu-${member.id}`}>
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openEditDialog(member)}>
                            <Edit className="w-4 h-4 mr-2" />
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleRoleChange(member.id, member.role === 'churchAdmin' ? 'member' : 'churchAdmin')}>
                            <Shield className="w-4 h-4 mr-2" />
                            {member.role === 'churchAdmin' ? 'Remove Admin' : 'Make Admin'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleStatusToggle(member.id, member.isActive)}>
                            <UserCheck className="w-4 h-4 mr-2" />
                            {member.isActive ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => handleDeleteMember(member.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Member Dialog */}
        <Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingMember ? 'Edit Member' : 'Add New Member'}</DialogTitle>
              <DialogDescription>
                {editingMember ? 'Update member information.' : 'Add a new member to your church.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateMember} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    required
                    value={memberForm.fullName}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, fullName: e.target.value }))}
                    data-testid="input-member-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select value={memberForm.role} onValueChange={(value) => setMemberForm(prev => ({ ...prev, role: value }))}>
                    <SelectTrigger data-testid="select-member-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Member</SelectItem>
                      <SelectItem value="churchAdmin">Church Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, email: e.target.value }))}
                    data-testid="input-member-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={memberForm.phone}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, phone: e.target.value }))}
                    data-testid="input-member-phone"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={memberForm.dateOfBirth}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                    data-testid="input-member-dob"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pin">PIN *</Label>
                  <Input
                    id="pin"
                    required
                    maxLength={4}
                    placeholder="4-digit PIN"
                    value={memberForm.pin}
                    onChange={(e) => setMemberForm(prev => ({ ...prev, pin: e.target.value }))}
                    data-testid="input-member-pin"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setMemberDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMemberMutation.isPending} data-testid="button-save-member">
                  {createMemberMutation.isPending ? 'Saving...' : editingMember ? 'Update' : 'Add Member'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  // Analytics Tab Content
  const AnalyticsTab = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold font-display">Church Analytics & Insights</h2>
          <p className="text-sm text-muted-foreground">Analyze your church's growth and engagement metrics</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => {
            queryClient.invalidateQueries({ queryKey: ['/api/analytics/church'] });
            queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/timeline'] });
            queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/growth'] });
            queryClient.invalidateQueries({ queryKey: ['/api/analytics/church/events'] });
            toast({
              title: "Analytics Refreshed",
              description: "Church analytics data has been updated successfully.",
            });
          }}
          data-testid="button-refresh-analytics"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh Data
        </Button>
      </div>

      {/* Analytics Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {analyticsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-muted rounded mb-2" />
                  <div className="h-8 bg-muted rounded mb-2" />
                  <div className="h-3 bg-muted rounded w-20" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          [
            { 
              label: "Total Members", 
              value: churchAnalytics.totalMembers || 0, 
              change: `+${churchAnalytics.recentMembersThisMonth || 0} this month`,
              icon: Users,
              color: "text-blue-600",
              bgColor: "bg-blue-50"
            },
            { 
              label: "Total Events", 
              value: churchAnalytics.totalEvents || 0, 
              change: `${churchAnalytics.upcomingEvents || 0} upcoming`,
              icon: Calendar,
              color: "text-green-600",
              bgColor: "bg-green-50"
            },
            { 
              label: "Prayer Requests", 
              value: churchAnalytics.totalPrayerRequests || 0, 
              change: "Community support",
              icon: Heart,
              color: "text-purple-600",
              bgColor: "bg-purple-50"
            },
            { 
              label: "Total Donations", 
              value: `$${parseFloat(churchAnalytics.totalDonationAmount || '0').toLocaleString()}`,
              change: `${churchAnalytics.totalDonations || 0} contributions`,
              icon: DollarSign,
              color: "text-orange-600",
              bgColor: "bg-orange-50"
            }
          ].map((stat, index) => (
            <Card key={index} className="hover-elevate">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                    <stat.icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
                <div className="flex items-center pt-2">
                  <Badge variant="secondary" className="text-xs">
                    {stat.change}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Activity (Last 30 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timelineLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-muted rounded mb-2" />
                    <div className="h-3 bg-muted rounded w-24" />
                  </div>
                ))}
              </div>
            ) : activityTimeline.length === 0 ? (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground">No recent activity data available</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activityTimeline.slice(0, 8).map((activity: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        activity.type === 'events' ? 'bg-blue-50' :
                        activity.type === 'announcements' ? 'bg-green-50' : 'bg-purple-50'
                      }`}>
                        {activity.type === 'events' ? (
                          <Calendar className={`w-4 h-4 ${activity.type === 'events' ? 'text-blue-600' : ''}`} />
                        ) : activity.type === 'announcements' ? (
                          <Bell className="w-4 h-4 text-green-600" />
                        ) : (
                          <Users className="w-4 h-4 text-purple-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {activity.count} {activity.type}
                        </p>
                        <p className="text-xs text-muted-foreground">{activity.date}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {activity.type}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Popular Events Analytics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Most Popular Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            {eventAnalyticsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-muted rounded mb-2" />
                    <div className="h-3 bg-muted rounded w-24" />
                  </div>
                ))}
              </div>
            ) : eventAnalytics.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground">No event data available yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {eventAnalytics.slice(0, 5).map((event: any, index: number) => (
                  <div key={event.eventId} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{event.eventTitle}</p>
                        {event.isFeatured && (
                          <Star className="w-3 h-3 text-yellow-500 fill-current" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <span>{new Date(event.eventDate).toLocaleDateString()}</span>
                        <span>•</span>
                        <Badge variant="outline" className="text-xs">
                          {event.category}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{event.registrations}</p>
                      <p className="text-xs text-muted-foreground">registrations</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Member Growth Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Member Growth (Last 6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {growthLoading ? (
            <div className="h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : memberGrowth.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">No growth data available yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-sm text-muted-foreground mb-4">
                Monthly member registration trends for your church
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {memberGrowth.slice(-3).map((month: any, index: number) => (
                  <div key={month.month} className="p-4 rounded-lg bg-muted/50">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-lg font-bold">{month.newMembers}</p>
                        <p className="text-sm text-muted-foreground">New Members</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{month.month}</p>
                        <Badge variant="secondary" className="text-xs">
                          {month.total} total
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // Live Streams Tab Content
  const LiveStreamsTab = () => (
    <div className="space-y-6">
      <LiveStreamManager />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-display" data-testid="text-page-title">
            Church Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your church community and activities
          </p>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6" data-testid="tabs-admin-navigation">
            <TabsTrigger value="overview" className="flex items-center gap-2" data-testid="tab-overview">
              <Home className="w-4 h-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2" data-testid="tab-analytics">
              <BarChart3 className="w-4 h-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="events" className="flex items-center gap-2" data-testid="tab-events">
              <Calendar className="w-4 h-4" />
              Events
            </TabsTrigger>
            <TabsTrigger value="announcements" className="flex items-center gap-2" data-testid="tab-announcements">
              <Bell className="w-4 h-4" />
              Announcements
            </TabsTrigger>
            <TabsTrigger value="members" className="flex items-center gap-2" data-testid="tab-members">
              <Users className="w-4 h-4" />
              Members
            </TabsTrigger>
            <TabsTrigger value="streams" className="flex items-center gap-2" data-testid="tab-streams">
              <Video className="w-4 h-4" />
              Live Streams
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <OverviewTab />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsTab />
          </TabsContent>

          <TabsContent value="events" className="space-y-6">
            <EventsTab />
          </TabsContent>

          <TabsContent value="announcements" className="space-y-6">
            <AnnouncementsTab />
          </TabsContent>

          <TabsContent value="members" className="space-y-6">
            <MembersTab />
          </TabsContent>

          <TabsContent value="streams" className="space-y-6">
            <LiveStreamsTab />
          </TabsContent>
        </Tabs>

        {/* Create Announcement Dialog */}
        <Dialog open={announcementDialogOpen} onOpenChange={setAnnouncementDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Announcement</DialogTitle>
              <DialogDescription>Share important information with your church community</DialogDescription>
            </DialogHeader>
            <Form {...announcementForm}>
              <form onSubmit={announcementForm.handleSubmit(handleSubmitAnnouncement)} className="space-y-4">
                <FormField
                  control={announcementForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Announcement title" {...field} data-testid="input-announcement-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={announcementForm.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Announcement content" 
                          className="min-h-[100px]" 
                          {...field} 
                          data-testid="textarea-announcement-content"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={announcementForm.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Priority</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-announcement-priority">
                              <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={announcementForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Service, Event" {...field} data-testid="input-announcement-category" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="flex gap-2 pt-4">
                  <Button 
                    type="submit" 
                    disabled={createAnnouncementMutation.isPending}
                    data-testid="button-submit-announcement"
                    className="flex-1"
                  >
                    {createAnnouncementMutation.isPending ? "Creating..." : "Create Announcement"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setAnnouncementDialogOpen(false)}
                    data-testid="button-cancel-announcement"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Create Event Dialog */}
        <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Event</DialogTitle>
              <DialogDescription>Add a new event to your church calendar</DialogDescription>
            </DialogHeader>
            <Form {...eventForm}>
              <form onSubmit={eventForm.handleSubmit(handleSubmitEvent)} className="space-y-4">
                <FormField
                  control={eventForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Event Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Event title" {...field} data-testid="input-event-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={eventForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Event description" 
                          className="min-h-[80px]" 
                          {...field} 
                          data-testid="textarea-event-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={eventForm.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <Input 
                            type="date" 
                            value={field.value instanceof Date && !isNaN(field.value.getTime()) ? field.value.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
                            onChange={(e) => field.onChange(new Date(e.target.value))}
                            data-testid="input-event-date"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={eventForm.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Time</FormLabel>
                        <FormControl>
                          <Input 
                            type="time" 
                            value={field.value instanceof Date && !isNaN(field.value.getTime()) ? field.value.toTimeString().split(' ')[0].slice(0, 5) : "18:00"}
                            onChange={(e) => {
                              const date = eventForm.getValues('date') || new Date();
                              const [hours, minutes] = e.target.value.split(':');
                              const newDateTime = new Date(date);
                              newDateTime.setHours(parseInt(hours), parseInt(minutes));
                              field.onChange(newDateTime);
                            }}
                            data-testid="input-event-time"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={eventForm.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="123 Main St, City, State" 
                          {...field} 
                          data-testid="input-event-location"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={eventForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-event-category">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="service">Service</SelectItem>
                          <SelectItem value="social">Social</SelectItem>
                          <SelectItem value="outreach">Outreach</SelectItem>
                          <SelectItem value="education">Education</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={eventForm.control}
                  name="isFeatured"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Featured Event</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Mark this event as featured for carousel display
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value || false}
                          onCheckedChange={field.onChange}
                          data-testid="switch-event-featured"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <div className="flex gap-2 pt-4">
                  <Button 
                    type="submit" 
                    disabled={createEventMutation.isPending}
                    data-testid="button-submit-event"
                    className="flex-1"
                  >
                    {createEventMutation.isPending ? "Creating..." : "Create Event"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setEventDialogOpen(false)}
                    data-testid="button-cancel-event"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}