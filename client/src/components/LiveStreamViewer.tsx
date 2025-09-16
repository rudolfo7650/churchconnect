import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Video, Users, Calendar, Clock, Play, Pause } from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { LiveStream } from "@shared/schema";

interface LiveStreamViewerProps {
  stream: LiveStream;
  onJoin: (streamId: string) => void;
  onLeave: (streamId: string) => void;
}

export function LiveStreamViewer({ stream, onJoin, onLeave }: LiveStreamViewerProps) {
  const [isWatching, setIsWatching] = useState(false);
  const [viewerCount, setViewerCount] = useState(stream.viewerCount || 0);

  const joinStreamMutation = useMutation<{ message: string; viewerCount: number }, unknown, string>({
    mutationFn: async (streamId: string) => {
      return await apiRequest('POST', `/api/live-streams/${streamId}/join`);
    },
    onSuccess: (data) => {
      setViewerCount(data.viewerCount);
      setIsWatching(true);
      onJoin(stream.id);
    }
  });

  const leaveStreamMutation = useMutation<{ message: string; viewerCount: number }, unknown, string>({
    mutationFn: async (streamId: string) => {
      return await apiRequest('POST', `/api/live-streams/${streamId}/leave`);
    },
    onSuccess: (data) => {
      setViewerCount(data.viewerCount);
      setIsWatching(false);
      onLeave(stream.id);
    }
  });

  const handleWatchToggle = () => {
    if (isWatching) {
      leaveStreamMutation.mutate(stream.id);
    } else {
      joinStreamMutation.mutate(stream.id);
    }
  };

  // Format date for scheduled streams
  const formatScheduledDate = (date: string | Date | null) => {
    if (!date) return null;
    const scheduledDate = new Date(date);
    return scheduledDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card data-testid={`card-stream-${stream.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{stream.title}</CardTitle>
            {stream.description && (
              <p className="text-sm text-muted-foreground">{stream.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {stream.isLive ? (
              <Badge variant="destructive" className="animate-pulse">
                <div className="w-2 h-2 bg-white rounded-full mr-1"></div>
                LIVE
              </Badge>
            ) : (
              stream.scheduledAt && (
                <Badge variant="outline">
                  <Clock className="w-3 h-3 mr-1" />
                  {formatScheduledDate(stream.scheduledAt)}
                </Badge>
              )
            )}
            <Badge variant="secondary">
              <Users className="w-3 h-3 mr-1" />
              {viewerCount} watching
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Video container */}
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
            {stream.thumbnailUrl ? (
              <img 
                src={stream.thumbnailUrl} 
                alt={stream.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Video className="w-16 h-16 text-muted-foreground" />
              </div>
            )}
            
            {stream.isLive && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                {isWatching ? (
                  <div className="text-center text-white">
                    <div className="mb-4">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 backdrop-blur">
                        <Video className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <p className="text-sm mb-2">Stream is playing</p>
                    <p className="text-xs text-white/80">
                      Actual video playback would be integrated here
                    </p>
                  </div>
                ) : (
                  <Button
                    size="lg"
                    className="gap-2"
                    onClick={handleWatchToggle}
                    data-testid={`button-join-stream-${stream.id}`}
                  >
                    <Play className="w-5 h-5" />
                    Join Stream
                  </Button>
                )}
              </div>
            )}
            
            {!stream.isLive && stream.scheduledAt && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="text-center text-white">
                  <Calendar className="w-12 h-12 mx-auto mb-2" />
                  <p className="text-sm">Scheduled for</p>
                  <p className="font-semibold">{formatScheduledDate(stream.scheduledAt)}</p>
                </div>
              </div>
            )}
          </div>

          {/* Controls */}
          {stream.isLive && (
            <div className="flex justify-between items-center">
              <Button
                variant={isWatching ? "destructive" : "default"}
                onClick={handleWatchToggle}
                disabled={joinStreamMutation.isPending || leaveStreamMutation.isPending}
                data-testid={`button-toggle-stream-${stream.id}`}
              >
                {isWatching ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Leave Stream
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Watch Stream
                  </>
                )}
              </Button>
              
              {isWatching && stream.streamUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(stream.streamUrl, '_blank')}
                  data-testid={`button-external-stream-${stream.id}`}
                >
                  Open in New Tab
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}