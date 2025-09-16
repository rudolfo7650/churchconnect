import { 
  Calendar,
  Home, 
  MessageCircle, 
  ShoppingBag,
  User,
  Users,
  Settings,
  FileText,
  Mic,
  BarChart3,
  Shield,
  Building,
  Video
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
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
    { title: "Home", url: "/", icon: Home },
    { title: "Events", url: "/events", icon: Calendar },
    { title: "Messages", url: "/messages", icon: MessageCircle },
    { title: "Prayer Requests", url: "/prayers", icon: Mic },
    { title: "Live Streams", url: "/live-streams", icon: Video },
    { title: "Shop", url: "/shop", icon: ShoppingBag },
    { title: "Profile", url: "/profile", icon: User },
  ],
  churchAdmin: [
    { title: "Dashboard", url: "/admin", icon: BarChart3 },
    { title: "Events", url: "/admin/events", icon: Calendar },
    { title: "Announcements", url: "/admin/announcements", icon: FileText },
    { title: "Prayer Requests", url: "/admin/prayers", icon: Mic },
    { title: "Members", url: "/admin/members", icon: Users },
    { title: "Shop", url: "/admin/shop", icon: ShoppingBag },
    { title: "Settings", url: "/admin/settings", icon: Settings },
  ],
  superAdmin: [
    { title: "Super Dashboard", url: "/super-admin", icon: Shield },
    { title: "Churches", url: "/super-admin/churches", icon: Building },
    { title: "Global Analytics", url: "/super-admin/analytics", icon: BarChart3 },
    { title: "Global Shop", url: "/super-admin/shop", icon: ShoppingBag },
    { title: "Settings", url: "/super-admin/settings", icon: Settings },
  ]
};

export function AppSidebar() {
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false
  });
  
  const userRole = user?.role as keyof typeof items;
  const menuItems = items[userRole] || items.member;

  return (
    <Sidebar data-testid="sidebar-main">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Church Connect</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <a href={item.url} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <item.icon />
                      <span>{item.title}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}