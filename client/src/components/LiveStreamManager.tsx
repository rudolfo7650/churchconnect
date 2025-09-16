import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Video, 
  Plus, 
  Edit, 
  Trash2, 
  Tv, 
  Users, 
  Calendar, 
  Link,
  Play,
  Square
} from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { LiveStream } from "@shared/schema";

export function LiveStreamManager() {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStream, setEditingStream] = useState<LiveStream | null>(null);
  
  // Form state for create/edit
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    streamUrl: "",
    thumbnailUrl: "",
    scheduledAt: ""
  });

  const { data: streams, isLoading } = useQuery<LiveStream[]>({
    queryKey: ['/api/live-streams'],
    retry: false
  });

  const createStreamMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest('POST', '/api/live-streams', data);
    },
    onSuccess: () => {
      toast({
        title: "Stream Created",
        description: "Live stream has been created successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/live-streams'] });
      setIsCreateOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create stream",
        variant: "destructive"
      });
    }
  });

  const updateStreamMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<LiveStream> }) => {
      return await apiRequest('PATCH', `/api/live-streams/${id}`, updates);
    },
    onSuccess: () => {
      toast({
        title: "Stream Updated",
        description: "Live stream has been updated successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/live-streams'] });
      setEditingStream(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update stream",
        variant: "destructive"
      });
    }
  });

  const deleteStreamMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/live-streams/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Stream Deleted",
        description: "Live stream has been deleted successfully."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/live-streams'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete stream",
        variant: "destructive"
      });
    }
  });

  const toggleLiveMutation = useMutation({
    mutationFn: async ({ id, isLive }: { id: string; isLive: boolean }) => {
      return await apiRequest('PATCH', `/api/live-streams/${id}/toggle-live`, { isLive });
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.isLive ? "Stream Started" : "Stream Ended",
        description: variables.isLive 
          ? "The stream is now live." 
          : "The stream has been ended."
      });
      queryClient.invalidateQueries({ queryKey: ['/api/live-streams'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to toggle stream status",
        variant: "destructive"
      });
    }
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      streamUrl: "",
      thumbnailUrl: "",
      scheduledAt: ""
    });
  };

  const handleCreate = () => {
    createStreamMutation.mutate(formData);
  };

  const handleUpdate = () => {
    if (!editingStream) return;
    updateStreamMutation.mutate({
      id: editingStream.id,
      updates: {
        ...formData,
        scheduledAt: formData.scheduledAt ? new Date(formData.scheduledAt) : null
      }
    });
  };

  const handleEdit = (stream: LiveStream) => {
    setEditingStream(stream);
    setFormData({
      title: stream.title,
      description: stream.description || "",
      streamUrl: stream.streamUrl,
      thumbnailUrl: stream.thumbnailUrl || "",
      scheduledAt: stream.scheduledAt 
        ? new Date(stream.scheduledAt).toISOString().slice(0, 16)
        : ""
    });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this stream?")) {
      deleteStreamMutation.mutate(id);
    }
  };

  const handleToggleLive = (stream: LiveStream) => {
    toggleLiveMutation.mutate({
      id: stream.id,
      isLive: !stream.isLive
    });
  };

  const formatDate = (date: string | Date | null) => {
    if (!date) return "Not scheduled";
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold font-display flex items-center gap-2">
            <Tv className="w-5 h-5" />
            Live Stream Management
          </h2>
        </div>
        <Card>
          <CardContent className="p-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading streams...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold font-display flex items-center gap-2">
          <Tv className="w-5 h-5" />
          Live Stream Management
        </h2>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-stream">
              <Plus className="w-4 h-4 mr-2" />
              New Stream
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Live Stream</DialogTitle>
              <DialogDescription>
                Set up a new live stream for your church members.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title*</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Sunday Service"
                  data-testid="input-stream-title"
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Join us for our weekly service..."
                  data-testid="input-stream-description"
                />
              </div>
              <div>
                <Label htmlFor="streamUrl">Stream URL*</Label>
                <Input
                  id="streamUrl"
                  value={formData.streamUrl}
                  onChange={(e) => setFormData({ ...formData, streamUrl: e.target.value })}
                  placeholder="https://youtube.com/live/..."
                  data-testid="input-stream-url"
                />
              </div>
              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
                <Input
                  id="thumbnailUrl"
                  value={formData.thumbnailUrl}
                  onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                  placeholder="https://example.com/thumbnail.jpg"
                  data-testid="input-stream-thumbnail"
                />
              </div>
              <div>
                <Label htmlFor="scheduledAt">Schedule For</Label>
                <Input
                  id="scheduledAt"
                  type="datetime-local"
                  value={formData.scheduledAt}
                  onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
                  data-testid="input-stream-schedule"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleCreate}
                disabled={!formData.title || !formData.streamUrl || createStreamMutation.isPending}
                data-testid="button-save-stream"
              >
                Create Stream
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Active Streams */}
      <div className="grid gap-4">
        {streams?.map(stream => (
          <Card key={stream.id} data-testid={`card-stream-manage-${stream.id}`}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {stream.title}
                    {stream.isLive && (
                      <Badge variant="destructive" className="animate-pulse">
                        LIVE
                      </Badge>
                    )}
                  </CardTitle>
                  {stream.description && (
                    <p className="text-sm text-muted-foreground">{stream.description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={stream.isLive ? "destructive" : "default"}
                    size="sm"
                    onClick={() => handleToggleLive(stream)}
                    disabled={toggleLiveMutation.isPending}
                    data-testid={`button-toggle-live-${stream.id}`}
                  >
                    {stream.isLive ? (
                      <>
                        <Square className="w-3 h-3 mr-1" />
                        End
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 mr-1" />
                        Go Live
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(stream)}
                    data-testid={`button-edit-stream-${stream.id}`}
                  >
                    <Edit className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(stream.id)}
                    data-testid={`button-delete-stream-${stream.id}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Link className="w-4 h-4" />
                  <a 
                    href={stream.streamUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {stream.streamUrl.substring(0, 50)}...
                  </a>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Users className="w-4 h-4" />
                  {stream.viewerCount} viewers
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  {formatDate(stream.scheduledAt)}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty state */}
      {(!streams || streams.length === 0) && (
        <Card>
          <CardContent className="p-12">
            <div className="text-center">
              <Video className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Live Streams</h3>
              <p className="text-muted-foreground mb-4">
                Create your first live stream to start broadcasting to your church members.
              </p>
              <Button onClick={() => setIsCreateOpen(true)} data-testid="button-first-stream">
                <Plus className="w-4 h-4 mr-2" />
                Create First Stream
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingStream} onOpenChange={() => setEditingStream(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Live Stream</DialogTitle>
            <DialogDescription>
              Update the live stream details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Title*</Label>
              <Input
                id="edit-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Sunday Service"
                data-testid="input-edit-title"
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Join us for our weekly service..."
                data-testid="input-edit-description"
              />
            </div>
            <div>
              <Label htmlFor="edit-streamUrl">Stream URL*</Label>
              <Input
                id="edit-streamUrl"
                value={formData.streamUrl}
                onChange={(e) => setFormData({ ...formData, streamUrl: e.target.value })}
                placeholder="https://youtube.com/live/..."
                data-testid="input-edit-url"
              />
            </div>
            <div>
              <Label htmlFor="edit-thumbnailUrl">Thumbnail URL</Label>
              <Input
                id="edit-thumbnailUrl"
                value={formData.thumbnailUrl}
                onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                placeholder="https://example.com/thumbnail.jpg"
                data-testid="input-edit-thumbnail"
              />
            </div>
            <div>
              <Label htmlFor="edit-scheduledAt">Schedule For</Label>
              <Input
                id="edit-scheduledAt"
                type="datetime-local"
                value={formData.scheduledAt}
                onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
                data-testid="input-edit-schedule"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleUpdate}
              disabled={!formData.title || !formData.streamUrl || updateStreamMutation.isPending}
              data-testid="button-update-stream"
            >
              Update Stream
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}