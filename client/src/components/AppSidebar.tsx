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
    { title: "Announcements", url: "/announcements", icon: FileText },
    { title: "Prayer Requests", url: "/prayers", icon: Mic },
    { title: "Shop", url: "/shop", icon: ShoppingBag },
  ],
  churchAdmin: [
    { title: "Home", url: "/", icon: Home },
    { title: "Admin Dashboard", url: "/admin", icon: BarChart3 },
    { title: "Events", url: "/events", icon: Calendar },
    { title: "Messages", url: "/messages", icon: MessageCircle },
    { title: "Announcements", url: "/announcements", icon: FileText },
    { title: "Prayer Requests", url: "/prayers", icon: Mic },
    { title: "Shop", url: "/shop", icon: ShoppingBag },
  ],
  superAdmin: [
    { title: "Home", url: "/", icon: Home },
    { title: "Super Admin Dashboard", url: "/super-admin", icon: Shield },
    { title: "Events", url: "/events", icon: Calendar },
    { title: "Messages", url: "/messages", icon: MessageCircle },
    { title: "Announcements", url: "/announcements", icon: FileText },
    { title: "Prayer Requests", url: "/prayers", icon: Mic },
    { title: "Shop", url: "/shop", icon: ShoppingBag },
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