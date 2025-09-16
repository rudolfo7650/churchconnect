import { LiveStreamViewer } from "./LiveStreamViewer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Video, Plus, Tv } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { LiveStream } from "@shared/schema";

export function LiveStreamContainer() {
  const { data: streams, isLoading, error } = useQuery<LiveStream[]>({
    queryKey: ['/api/live-streams'],
    retry: false
  });

  const handleJoinStream = (streamId: string) => {
    console.log('Joined stream:', streamId);
  };

  const handleLeaveStream = (streamId: string) => {
    console.log('Left stream:', streamId);
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display flex items-center gap-2">
            <Tv className="w-5 h-5" />
            Live Streams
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

  if (error) {
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold font-display flex items-center gap-2">
            <Tv className="w-5 h-5" />
            Live Streams
          </h2>
        </div>
        <Card>
          <CardContent className="p-8">
            <div className="text-center text-muted-foreground">
              <Video className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>Unable to load live streams</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const liveStreams = streams?.filter(s => s.isLive && s.isActive) || [];
  const upcomingStreams = streams?.filter(s => !s.isLive && s.isActive && s.scheduledAt) || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold font-display flex items-center gap-2">
          <Tv className="w-5 h-5" />
          Live Streams
          {liveStreams.length > 0 && (
            <Badge variant="destructive" className="animate-pulse ml-2">
              {liveStreams.length} LIVE
            </Badge>
          )}
        </h2>
      </div>

      {/* Currently Live */}
      {liveStreams.length > 0 && (
        <div className="space-y-6 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {liveStreams.map(stream => (
              <LiveStreamViewer
                key={stream.id}
                stream={stream}
                onJoin={handleJoinStream}
                onLeave={handleLeaveStream}
              />
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Streams */}
      {upcomingStreams.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-muted-foreground">Upcoming Streams</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {upcomingStreams.map(stream => (
              <LiveStreamViewer
                key={stream.id}
                stream={stream}
                onJoin={handleJoinStream}
                onLeave={handleLeaveStream}
              />
            ))}
          </div>
        </div>
      )}

      {/* No streams */}
      {streams && streams.length === 0 && (
        <Card>
          <CardContent className="p-12">
            <div className="text-center">
              <Video className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Live Streams</h3>
              <p className="text-muted-foreground">
                Check back later for upcoming live streams from your church.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}