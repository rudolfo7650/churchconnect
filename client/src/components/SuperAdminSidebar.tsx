import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  Calendar, 
  Heart, 
  DollarSign, 
  Receipt, 
  CreditCard, 
  Settings, 
  Megaphone, 
  BarChart3, 
  Shield,
  Wrench
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge
} from "@/components/ui/sidebar";

// Tab types for different sections
export type ActiveTab = 'overview' | 'churches' | 'church-admins' | 'members' | 'member-control' | 'events' | 'donations' | 'transactions' | 'subscriptions' | 'payments' | 'platform-settings' | 'announcements' | 'reports' | 'security' | 'system-tools';

interface SuperAdminSidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  churchCount?: number;
}

export function SuperAdminSidebar({ activeTab, onTabChange, churchCount = 0 }: SuperAdminSidebarProps) {
  // Sidebar menu items
  const menuItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview', badge: null },
    { id: 'churches', icon: Building2, label: 'Churches', badge: churchCount > 0 ? churchCount.toString() : null },
    { id: 'church-admins', icon: Shield, label: 'Church Admin Dashboards', badge: null },
    { id: 'members', icon: Users, label: 'Members', badge: null },
    { id: 'member-control', icon: Users, label: 'Member Dashboard Control', badge: null },
    { id: 'events', icon: Calendar, label: 'Events', badge: null },
    { id: 'donations', icon: Heart, label: 'Donations', badge: null },
    { id: 'transactions', icon: Receipt, label: 'Transactions', badge: null },
    { id: 'subscriptions', icon: CreditCard, label: 'Subscriptions', badge: null },
    { id: 'payments', icon: DollarSign, label: 'Payments & Plugins', badge: null },
    { id: 'platform-settings', icon: Settings, label: 'Platform Settings', badge: null },
    { id: 'announcements', icon: Megaphone, label: 'Announcements', badge: null },
    { id: 'reports', icon: BarChart3, label: 'Reports & Analytics', badge: null },
    { id: 'security', icon: Shield, label: 'Security & Logs', badge: null },
    { id: 'system-tools', icon: Wrench, label: 'System Tools', badge: null }
  ];

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Super Admin Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={activeTab === item.id}
                    data-testid={`button-nav-${item.id}`}
                  >
                    <button onClick={() => onTabChange(item.id as ActiveTab)}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                      {item.badge && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
                    </button>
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