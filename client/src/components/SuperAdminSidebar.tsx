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
  // Organized sidebar menu sections
  const dashboardSection = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview', badge: null }
  ];

  const churchManagementSection = [
    { id: 'churches', icon: Building2, label: 'Churches', badge: churchCount > 0 ? churchCount.toString() : null },
    { id: 'church-admins', icon: Shield, label: 'Church Admin Dashboards', badge: null }
  ];

  const userManagementSection = [
    { id: 'members', icon: Users, label: 'Members', badge: null },
    { id: 'member-control', icon: Users, label: 'Member Dashboard Control', badge: null },
    { id: 'events', icon: Calendar, label: 'Events', badge: null }
  ];

  const financialSection = [
    { id: 'donations', icon: Heart, label: 'Donations', badge: null },
    { id: 'transactions', icon: Receipt, label: 'Transactions', badge: null },
    { id: 'subscriptions', icon: CreditCard, label: 'Subscriptions', badge: null },
    { id: 'payments', icon: DollarSign, label: 'Payments & Plugins', badge: null }
  ];

  const systemSection = [
    { id: 'platform-settings', icon: Settings, label: 'Platform Settings', badge: null },
    { id: 'announcements', icon: Megaphone, label: 'Announcements', badge: null },
    { id: 'reports', icon: BarChart3, label: 'Reports & Analytics', badge: null },
    { id: 'security', icon: Shield, label: 'Security & Logs', badge: null },
    { id: 'system-tools', icon: Wrench, label: 'System Tools', badge: null }
  ];

  const renderMenuSection = (items: Array<{ id: string; icon: any; label: string; badge: string | null }>, gradient: string) => (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={item.id}>
          <SidebarMenuButton
            asChild
            isActive={activeTab === item.id}
            data-testid={`button-nav-${item.id}`}
            className={`${activeTab === item.id ? gradient : ''} hover:bg-gradient-to-r hover:from-opacity-10 hover:to-opacity-20`}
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
  );

  return (
    <Sidebar>
      <SidebarContent className="p-2">
        {/* Dashboard Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Dashboard
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {renderMenuSection(dashboardSection, 'bg-gradient-to-r from-violet-500 to-purple-600 text-white')}
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Church Management Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-6">
            Church Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {renderMenuSection(churchManagementSection, 'bg-gradient-to-r from-blue-500 to-cyan-600 text-white')}
          </SidebarGroupContent>
        </SidebarGroup>

        {/* User Management Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-6">
            User Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {renderMenuSection(userManagementSection, 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white')}
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Financial Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-6">
            Financial Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {renderMenuSection(financialSection, 'bg-gradient-to-r from-orange-500 to-red-600 text-white')}
          </SidebarGroupContent>
        </SidebarGroup>

        {/* System Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-6">
            System Management
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {renderMenuSection(systemSection, 'bg-gradient-to-r from-slate-500 to-gray-600 text-white')}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}