import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Plus, Loader2 } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PrayerRequestCard } from "@/components/PrayerRequestCard";
import { PrayerRequestForm } from "@/components/PrayerRequestForm";
import type { PrayerRequest } from "@shared/schema";

export default function Prayers() {
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Fetch prayer requests
  const { data: prayerRequests = [], isLoading, error } = useQuery<(PrayerRequest & { userHasPrayed: boolean })[]>({
    queryKey: ['/api/prayer-requests'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Heart className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold font-display">Prayer Requests</h1>
        </div>
        <Button 
          onClick={() => setShowCreateForm(true)}
          data-testid="button-create-prayer"
        >
          <Plus className="w-4 h-4 mr-2" />
          Submit Prayer Request
        </Button>
      </div>
      
      {error ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-destructive">Failed to load prayer requests. Please try again.</p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : prayerRequests.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Community Prayer Requests</CardTitle>
          </CardHeader>
          <CardContent className="text-center py-12">
            <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground mb-2">No prayer requests yet</p>
            <p className="text-sm text-muted-foreground">Be the first to share a prayer request with the community</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Community Prayer Requests ({prayerRequests.length})</CardTitle>
            </CardHeader>
          </Card>
          
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {prayerRequests.map(prayer => (
              <PrayerRequestCard
                key={prayer.id}
                id={prayer.id}
                title={prayer.title}
                description={prayer.description}
                author={prayer.userId} // TODO: Map to actual user name
                createdAt={prayer.createdAt ? new Date(prayer.createdAt).toLocaleDateString() : 'Unknown date'}
                prayerCount={prayer.prayerCount || 0}
                isAnonymous={prayer.isAnonymous || false}
                category={prayer.category}
                userHasPrayed={prayer.userHasPrayed}
              />
            ))}
          </div>
        </div>
      )}

      {/* Prayer Request Form Dialog */}
      <PrayerRequestForm 
        open={showCreateForm} 
        onOpenChange={setShowCreateForm} 
      />
    </div>
  );
}