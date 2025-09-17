import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Clock, Loader2 } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PrayerRequestCardProps {
  id: string;
  title: string;
  description: string;
  author: string;
  createdAt: string;
  prayerCount: number;
  isAnonymous?: boolean;
  category: "health" | "family" | "spiritual" | "financial" | "other";
  userHasPrayed?: boolean;
}

const categoryColors = {
  health: "bg-chart-3 text-white",
  family: "bg-chart-2 text-white", 
  spiritual: "bg-primary text-primary-foreground",
  financial: "bg-chart-4 text-white",
  other: "bg-muted text-muted-foreground"
};

export function PrayerRequestCard({
  id,
  title,
  description,
  author,
  createdAt,
  prayerCount,
  isAnonymous = false,
  category,
  userHasPrayed = false
}: PrayerRequestCardProps) {
  const [hasPrayed, setHasPrayed] = useState(userHasPrayed);
  const [prayers, setPrayers] = useState(prayerCount);
  const { toast } = useToast();

  // Prayer mutation
  const prayMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/prayer-requests/${id}/pray`, {});
    },
    onSuccess: () => {
      setHasPrayed(true);
      setPrayers(prev => prev + 1);
      // Invalidate prayer requests to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/prayer-requests'] });
      toast({
        title: "Prayer recorded",
        description: "Your prayer has been added. Thank you for praying!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to record prayer. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handlePray = () => {
    if (!hasPrayed && !prayMutation.isPending) {
      prayMutation.mutate();
    }
  };

  return (
    <Card className="hover-elevate" data-testid={`card-prayer-${id}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-semibold text-lg font-display" data-testid={`text-title-${id}`}>
            {title}
          </h3>
          <Badge className={categoryColors[category]} data-testid={`badge-category-${id}`}>
            {category}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-foreground" data-testid={`text-description-${id}`}>
          {description}
        </p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span data-testid={`text-author-${id}`}>
            {isAnonymous ? "Anonymous" : `By ${author}`}
          </span>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span data-testid={`text-date-${id}`}>{createdAt}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Heart className="w-4 h-4" />
            <span data-testid={`text-prayer-count-${id}`}>{prayers} prayers</span>
          </div>
          
          <Button
            variant={hasPrayed ? "secondary" : "default"}
            size="sm"
            onClick={handlePray}
            disabled={hasPrayed || prayMutation.isPending}
            data-testid={`button-pray-${id}`}
          >
            {prayMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
            ) : (
              <Heart className={`w-4 h-4 mr-1 ${hasPrayed ? "fill-current" : ""}`} />
            )}
            {prayMutation.isPending ? "Praying..." : hasPrayed ? "Prayed" : "Pray"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}