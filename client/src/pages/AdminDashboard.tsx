import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { LiveStreamManager } from "@/components/LiveStreamManager";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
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
  Image as ImageIcon
} from "lucide-react";

export default function AdminDashboard() {
  const { toast } = useToast();
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fetch real events data
  const { data: events = [], isLoading: eventsLoading } = useQuery<any[]>({
    queryKey: ['/api/events'],
    select: (data) => data || []
  });

  // todo: remove mock functionality - replace with real API data
  const mockStats = [
    { label: "Total Members", value: 147, change: "+12", icon: Users },
    { label: "Active Events", value: events.length, change: "+3", icon: Calendar },
    { label: "Prayer Requests", value: 23, change: "+5", icon: MessageSquare },
    { label: "Shop Orders", value: 34, change: "+18", icon: ShoppingBag }
  ];

  const mockRecentActivity = [
    { id: "1", type: "member", action: "Sarah Johnson joined the church", time: "2 hours ago" },
    { id: "2", type: "event", action: "Christmas Outreach event created", time: "4 hours ago" },
    { id: "3", type: "prayer", action: "New prayer request submitted", time: "6 hours ago" },
    { id: "4", type: "shop", action: "5 items sold from church shop", time: "1 day ago" }
  ];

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

        {/* Events Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Events Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {eventsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-4 bg-muted rounded animate-pulse" />
              </div>
            ) : events.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events found</p>
            ) : (
              events.slice(0, 5).map((event: any) => (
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
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.date).toLocaleDateString()} • {event.location}
                    </p>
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