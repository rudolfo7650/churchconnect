import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

type Notification = {
  id: string;
  message: string;
  read: boolean;
  userId: string;
  createdAt: string;
};

export function NotificationBell() {
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    refetchOnWindowFocus: false
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Button 
      variant="ghost" 
      size="icon"
      data-testid="button-notifications"
      className="relative text-white"
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <Badge 
          variant="destructive" 
          className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
          data-testid="status-notification-count"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
    </Button>
  );
}