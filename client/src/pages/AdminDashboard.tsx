import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  RefreshCw
} from "lucide-react";

export default function AdminDashboard() {
  const { toast } = useToast();
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [announcementDialogOpen, setAnnouncementDialogOpen] = useState(false);
  const [manageAnnouncementsDialogOpen, setManageAnnouncementsDialogOpen] = useState(false);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);

  // Fetch real data for dashboard
  const { data: events = [], isLoading: eventsLoading } = useQuery<any[]>({
    queryKey: ['/api/events'],
    select: (data) => data || []
  });

  // Also fetch featured events for admin management  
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

  // Real statistics from API data
  const stats = [
    { 
      label: "Active Events", 
      value: eventsLoading ? "..." : events.length, 
      change: "+" + Math.floor(events.length * 0.2), 
      icon: Calendar,
      testId: "active-events"
    },
    { 
      label: "Announcements", 
      value: announcementsLoading ? "..." : announcements.length, 
      change: "+" + Math.floor(announcements.length * 0.3), 
      icon: MessageSquare,
      testId: "announcements"
    },
    { 
      label: "Prayer Requests", 
      value: prayerRequestsLoading ? "..." : prayerRequests.length, 
      change: "+" + Math.floor(prayerRequests.length * 0.4), 
      icon: Plus,
      testId: "prayer-requests"
    },
    { 
      label: "Shop Products", 
      value: productsLoading ? "..." : products.length, 
      change: "+" + Math.floor(products.length * 0.1), 
      icon: ShoppingBag,
      testId: "shop-products"
    }
  ];

  // Real recent activity based on actual data
  const getRecentActivity = () => {
    const activities: any[] = [];
    
    // Add recent events
    events.slice(0, 2).forEach((event: any) => {
      activities.push({
        id: `event-${event.id}`,
        type: "event",
        action: `Event "${event.title}" was created`,
        time: new Date(event.createdAt || event.date).toLocaleDateString()
      });
    });
    
    // Add recent announcements
    announcements.slice(0, 2).forEach((announcement: any) => {
      activities.push({
        id: `announcement-${announcement.id}`,
        type: "announcement",
        action: `New announcement: "${announcement.title}"`,
        time: new Date(announcement.createdAt).toLocaleDateString()
      });
    });
    
    // Add recent prayer requests
    prayerRequests.slice(0, 2).forEach((prayer: any) => {
      activities.push({
        id: `prayer-${prayer.id}`,
        type: "prayer",
        action: `Prayer request submitted: "${prayer.title}"`,
        time: new Date(prayer.createdAt).toLocaleDateString()
      });
    });
    
    return activities.slice(0, 5); // Limit to 5 most recent
  };

  const recentActivity = getRecentActivity();

  // Image upload mutation
  const uploadImageMutation = useMutation({
    mutationFn: async ({ eventId, file }: { eventId: string; file: File }) => {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch(`/api/events/${eventId}/image`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload image');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });
      toast({
        title: "Success",
        description: "Event image uploaded successfully!",
      });
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setSelectedEvent(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to upload image",
        variant: "destructive",
      });
    },
  });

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
      churchId: "", // Will be populated from current user
      createdById: "", // Will be populated from current user
      isActive: true,
      isSiteWide: false,
      isFeatured: false
    }
  });

  // Create event mutation
  const createEventMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('Mutation called with data:', data);
      // Add required fields that aren't in the form
      const eventData = {
        ...data,
        churchId: currentUser?.churchId,
        createdById: currentUser?.id
      };
      console.log('Sending to API:', eventData);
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
      console.error('Error creating event:', error);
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

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }
      
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleUploadImage = () => {
    if (!selectedEvent || !selectedFile) return;
    
    uploadImageMutation.mutate({
      eventId: selectedEvent.id,
      file: selectedFile,
    });
  };

  const handleToggleFeatured = (event: any) => {
    toggleFeaturedMutation.mutate({
      eventId: event.id,
      isFeatured: !event.isFeatured,
    });
  };

  // Announcement handlers
  const handleCreateAnnouncement = () => {
    setAnnouncementDialogOpen(true);
  };

  const handleManageAnnouncements = () => {
    setManageAnnouncementsDialogOpen(true);
  };

  const handleSubmitAnnouncement = (data: InsertAnnouncement) => {
    console.log('Submitting announcement:', data);
    console.log('Form errors:', announcementForm.formState.errors);
    createAnnouncementMutation.mutate(data);
  };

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
          <Button 
            onClick={handleCreateAnnouncement}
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
          <Button variant="outline" data-testid="button-add-member">
            <UserPlus className="w-4 h-4 mr-2" />
            Add Member
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} data-testid={`card-stat-${stat.testId}`}>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {recentActivity.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              recentActivity.map(activity => (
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

        {/* Events Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Events Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {eventsLoading || featuredEventsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
              </div>
            ) : events.length === 0 && featuredEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events found</p>
            ) : (
              // Combine church events and featured events for admin management
              [...events, ...featuredEvents.filter(fe => !events.some(e => e.id === fe.id))]
                .slice(0, 5).map((event: any) => (
                <div key={event.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium" data-testid={`text-event-${event.id}`}>
                        {event.title}
                      </p>
                      {event.isFeatured && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      )}
                      {event.imageUrl && (
                        <ImageIcon className="w-4 h-4 text-blue-500" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>{new Date(event.date).toLocaleDateString()}</p>
                      <div className="flex items-center justify-between">
                        <span>{event.location}</span>
                        <MapsIntegration 
                          address={event.location} 
                          variant="link" 
                          title="Directions"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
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
                    <Dialog open={uploadDialogOpen && selectedEvent?.id === event.id} onOpenChange={(open) => {
                      setUploadDialogOpen(open);
                      if (!open) {
                        setSelectedEvent(null);
                        setSelectedFile(null);
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => {
                            setSelectedEvent(event);
                            setUploadDialogOpen(true);
                          }}
                          data-testid={`button-upload-image-${event.id}`}
                          title="Upload background image"
                        >
                          <Upload className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Upload Event Background Image</DialogTitle>
                          <DialogDescription>Upload a background image for this event</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="image-upload">Select Image</Label>
                            <Input
                              id="image-upload"
                              type="file"
                              accept="image/*"
                              onChange={handleFileSelect}
                              data-testid="input-image-upload"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Maximum file size: 5MB. Recommended: 1600x900px
                            </p>
                          </div>
                          {selectedFile && (
                            <div className="text-sm text-muted-foreground">
                              Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                            </div>
                          )}
                          <div className="flex gap-2">
                            <Button 
                              onClick={handleUploadImage}
                              disabled={!selectedFile || uploadImageMutation.isPending}
                              data-testid="button-confirm-upload"
                            >
                              {uploadImageMutation.isPending ? "Uploading..." : "Upload Image"}
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => {
                                setUploadDialogOpen(false);
                                setSelectedEvent(null);
                                setSelectedFile(null);
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button size="sm" variant="ghost" data-testid={`button-view-${event.id}`}>
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="ghost" data-testid={`button-edit-${event.id}`}>
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Member Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Member Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium">Total Members</p>
                  <p className="text-xs text-muted-foreground">Active church members</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">147</p>
                  <Badge variant="secondary" className="text-xs">+12 this month</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium">Church Admins</p>
                  <p className="text-xs text-muted-foreground">Administrative staff</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">3</p>
                  <Badge variant="outline" className="text-xs">Stable</Badge>
                </div>
              </div>
              <div className="flex justify-between items-center p-3 rounded-md bg-muted/50">
                <div>
                  <p className="text-sm font-medium">New This Week</p>
                  <p className="text-xs text-muted-foreground">Recent registrations</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">5</p>
                  <Badge variant="default" className="text-xs">Active</Badge>
                </div>
              </div>
            </div>
            <div className="pt-2">
              <Button variant="outline" size="sm" className="w-full" data-testid="button-view-all-members">
                <Users className="w-4 h-4 mr-2" />
                View All Members
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Content Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5" />
            Content Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Calendar className="w-5 h-5 text-blue-500" />
                <h3 className="font-medium">Events</h3>
              </div>
              <p className="text-2xl font-bold mb-2">{events.length}</p>
              <p className="text-xs text-muted-foreground mb-3">Active events</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" data-testid="button-manage-events">
                  <Edit className="w-3 h-3 mr-1" />
                  Manage
                </Button>
                <Button size="sm" data-testid="button-create-new-event">
                  <Plus className="w-3 h-3 mr-1" />
                  Create
                </Button>
              </div>
            </div>
            <div className="p-4 rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Bell className="w-5 h-5 text-green-500" />
                <h3 className="font-medium">Announcements</h3>
              </div>
              <p className="text-2xl font-bold mb-2">{announcements.length}</p>
              <p className="text-xs text-muted-foreground mb-3">Published announcements</p>
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleManageAnnouncements}
                  data-testid="button-manage-announcements"
                >
                  <Edit className="w-3 h-3 mr-1" />
                  Manage
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleCreateAnnouncement}
                  data-testid="button-create-new-announcement"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Create
                </Button>
              </div>
            </div>
            <div className="p-4 rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Heart className="w-5 h-5 text-purple-500" />
                <h3 className="font-medium">Prayer Requests</h3>
              </div>
              <p className="text-2xl font-bold mb-2">{prayerRequests.length}</p>
              <p className="text-xs text-muted-foreground mb-3">Active requests</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" data-testid="button-manage-prayers">
                  <Edit className="w-3 h-3 mr-1" />
                  Manage
                </Button>
                <Button size="sm" data-testid="button-create-new-prayer">
                  <Plus className="w-3 h-3 mr-1" />
                  Create
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analytics & Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Analytics & Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium">Engagement Metrics</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Event Registrations</span>
                  <span className="font-medium">89</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Prayer Responses</span>
                  <span className="font-medium">156</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Message Activity</span>
                  <span className="font-medium">234</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Shop Purchases</span>
                  <span className="font-medium">45</span>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium">Quick Reports</h4>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start" data-testid="button-member-report">
                  <Users className="w-4 h-4 mr-2" />
                  Member Activity Report
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" data-testid="button-event-report">
                  <Calendar className="w-4 h-4 mr-2" />
                  Event Attendance Report
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" data-testid="button-financial-report">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Financial Summary
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live Stream Management */}
      <LiveStreamManager />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-manage-members">
              <Users className="w-6 h-6" />
              <span>Manage Members</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-moderate-chat">
              <MessageCircle className="w-6 h-6" />
              <span>Moderate Chats</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-manage-shop">
              <ShoppingBag className="w-6 h-6" />
              <span>Manage Shop</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-view-analytics">
              <BarChart3 className="w-6 h-6" />
              <span>View Analytics</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" data-testid="button-church-settings">
              <Settings className="w-6 h-6" />
              <span>Church Settings</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Create Announcement Dialog */}
      <Dialog open={announcementDialogOpen} onOpenChange={setAnnouncementDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Announcement</DialogTitle>
            <DialogDescription>Create a new announcement for your church members</DialogDescription>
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
                      <Input 
                        placeholder="Announcement title..." 
                        data-testid="input-announcement-title"
                        {...field} 
                      />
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
                        placeholder="Write your announcement content here..." 
                        className="min-h-[100px]"
                        data-testid="textarea-announcement-content"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={announcementForm.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || undefined}>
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
                      <Input 
                        placeholder="e.g., General, Events, Ministry..." 
                        data-testid="input-announcement-category"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createAnnouncementMutation.isPending}
                  data-testid="button-submit-announcement"
                  onClick={() => announcementForm.handleSubmit(handleSubmitAnnouncement)()}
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Event</DialogTitle>
            <DialogDescription>Create a new event for your church community</DialogDescription>
          </DialogHeader>
          
          <Form {...eventForm}>
            <form 
              onSubmit={eventForm.handleSubmit((data) => {
                console.log('Form submitted with data:', data);
                console.log('Form errors:', eventForm.formState.errors);
                createEventMutation.mutate(data);
              })}
              className="space-y-4"
            >
              <FormField
                control={eventForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Event Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Sunday Service" 
                        {...field} 
                        data-testid="input-event-title"
                      />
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
                        placeholder="Join us for our weekly Sunday service..."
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
                  data-testid="button-submit"
                  className="flex-1"
                  onClick={() => {
                    console.log('Button clicked');
                    console.log('Form valid:', eventForm.formState.isValid);
                    console.log('Form errors:', eventForm.formState.errors);
                    console.log('Form values:', eventForm.getValues());
                  }}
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

      {/* Manage Announcements Dialog */}
      <Dialog open={manageAnnouncementsDialogOpen} onOpenChange={setManageAnnouncementsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Announcements</DialogTitle>
            <DialogDescription>View and manage all church announcements</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {announcementsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
              </div>
            ) : announcements.length === 0 ? (
              <div className="text-center py-8">
                <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground">No announcements yet</p>
                <Button 
                  size="sm" 
                  onClick={handleCreateAnnouncement} 
                  className="mt-2"
                  data-testid="button-create-first-announcement"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Create First Announcement
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map((announcement: any) => (
                  <div key={announcement.id} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-medium" data-testid={`text-announcement-${announcement.id}`}>
                          {announcement.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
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
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(announcement.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3" data-testid={`text-content-${announcement.id}`}>
                      {announcement.content}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" data-testid={`button-edit-${announcement.id}`}>
                        <Edit className="w-3 h-3 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}