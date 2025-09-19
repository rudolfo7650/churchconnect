import { useLocation } from "wouter";
import {
  Home,
  Calendar,
  MessageCircle,
  FileText,
  Mic,
  ShoppingBag,
  BarChart3,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  churchId: string;
};

const items = {
  member: [
    { title: "Home", url: "/", icon: Home, shortTitle: "Home" },
    { title: "Events", url: "/events", icon: Calendar, shortTitle: "Events" },
    { title: "Messages", url: "/messages", icon: MessageCircle, shortTitle: "Chat" },
    { title: "Shop", url: "/shop", icon: ShoppingBag, shortTitle: "Shop" },
  ],
  churchAdmin: [
    { title: "Home", url: "/", icon: Home, shortTitle: "Home" },
    { title: "Admin Dashboard", url: "/admin", icon: BarChart3, shortTitle: "Admin" },
    { title: "Events", url: "/events", icon: Calendar, shortTitle: "Events" },
    { title: "Messages", url: "/messages", icon: MessageCircle, shortTitle: "Chat" },
    { title: "Shop", url: "/shop", icon: ShoppingBag, shortTitle: "Shop" },
  ],
  superAdmin: [
    { title: "Home", url: "/", icon: Home, shortTitle: "Home" },
    { title: "Super Admin Dashboard", url: "/super-admin", icon: Shield, shortTitle: "Admin" },
    { title: "Events", url: "/events", icon: Calendar, shortTitle: "Events" },
    { title: "Messages", url: "/messages", icon: MessageCircle, shortTitle: "Chat" },
    { title: "Shop", url: "/shop", icon: ShoppingBag, shortTitle: "Shop" },
  ]
};

export function BottomNavigation() {
  const [location] = useLocation();
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false
  });

  const { data: platformSettings } = useQuery({
    queryKey: ['/api/platform-settings'],
    retry: false,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  const userRole = user?.role as keyof typeof items;
  let menuItems = items[userRole] || items.member;

  // Filter out Home menu item based on platform settings for admin users
  if (platformSettings) {
    if (user?.role === "churchAdmin" && platformSettings.hideHomepageForChurchAdmins) {
      menuItems = menuItems.filter(item => item.url !== "/");
    } else if (user?.role === "superAdmin" && platformSettings.hideHomepageForSuperAdmins) {
      menuItems = menuItems.filter(item => item.url !== "/");
    }
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
      <div className="flex items-center justify-around py-1 px-2 max-w-lg mx-auto">
        {menuItems.map((item) => {
          const isActive = location === item.url;
          return (
            <Button
              key={item.title}
              variant="ghost"
              size="sm"
              className={`flex-1 flex-col gap-1 h-16 text-xs ${
                isActive 
                  ? 'text-primary bg-primary/10' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              asChild
              data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <a href={item.url}>
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] leading-tight">{item.shortTitle}</span>
              </a>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}