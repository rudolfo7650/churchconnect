import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";

interface AnnouncementCardProps {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  priority: "high" | "medium" | "low";
  category?: string;
}

const priorityColors = {
  high: "bg-destructive text-destructive-foreground",
  medium: "bg-chart-4 text-white",
  low: "bg-muted text-muted-foreground"
};

export function AnnouncementCard({
  id,
  title,
  content,
  author,
  createdAt,
  priority,
  category
}: AnnouncementCardProps) {
  return (
    <Card className="hover-elevate" data-testid={`card-announcement-${id}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-semibold text-lg font-display" data-testid={`text-title-${id}`}>
            {title}
          </h3>
          <div className="flex gap-1">
            <Badge className={priorityColors[priority]} data-testid={`badge-priority-${id}`}>
              {priority}
            </Badge>
            {category && (
              <Badge variant="outline" data-testid={`badge-category-${id}`}>
                {category}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-foreground" data-testid={`text-content-${id}`}>
          {content}
        </p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span data-testid={`text-author-${id}`}>By {author}</span>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span data-testid={`text-date-${id}`}>{createdAt}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}