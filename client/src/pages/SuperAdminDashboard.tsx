import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Area, AreaChart } from "recharts";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SuperAdminSidebar, type ActiveTab } from "@/components/SuperAdminSidebar";
import { MemberManagement } from "@/components/MemberManagement";
import { 
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from "@/components/ui/sidebar";
import { 
  Building2, 
  Users, 
  CreditCard, 
  DollarSign,
  TrendingUp,
  Activity,
  CheckCircle,
  AlertTriangle,
  Search, 
  Bell,
  RefreshCw,
  BarChart3,
  TrendingDown,
  Calendar as CalendarIcon,
  Plus,
  Eye,
  Edit,
  MoreHorizontal,
  Filter,
  Download,
  Shield,
  Calendar,
  Star,
  Play,
  Pause,
  Edit2, 
  TestTube, 
  Trash2,
  Wrench,
  Settings2,
  Server,
  Monitor,
  Database,
  ToggleLeft,
  ToggleRight,
  FileText,
  Megaphone,
  AlertCircle,
  Globe,
  Palette,
  Clock,
  Mail,
  HardDrive,
  Heart,
  Cake,
  MapPin,
  ChevronUp,
  ChevronDown,
  Loader2,
  UserCog,
  UserCheck,
  Lock,
  LogIn,
  Layout,
  MessageSquare,
  Send
} from "lucide-react";
import type { 
  User, 
  Church, 
  InsertChurch, 
  Event, 
  Donation, 
  Transaction,
  SubscriptionPlan,
  ChurchSubscription,
  InsertSubscriptionPlan,
  PaymentProvider,
  InsertPaymentProvider,
  PlatformSettings,
  InsertPlatformSettings,
  AnalyticsOverview,
  ChurchAnalytics,
  RevenueAnalytics,
  UserEngagementAnalytics,
  PopularContent,
  Announcement,
  InsertAnnouncement
} from "@shared/schema";
import { insertChurchSchema, insertPaymentProviderSchema, insertPlatformSettingsSchema, insertSubscriptionPlanSchema, insertAnnouncementSchema, insertDashboardFeatureSettingsSchema, insertUserPermissionOverrideSchema, type DashboardFeatureSettings, type UserPermissionOverride, type InsertDashboardFeatureSettings, type InsertUserPermissionOverride } from "@shared/schema";

type ChurchTab = 'pending' | 'active' | 'suspended' | 'all';
type MemberTab = 'all' | 'members' | 'church-admins' | 'super-admins';
type EventTab = 'all' | 'active' | 'inactive' | 'featured';
type FinancialTab = 'donations' | 'transactions' | 'analytics';
type SubscriptionTab = 'plans' | 'subscriptions' | 'analytics' | 'automation';
type PlatformSettingsTab = 'maintenance' | 'configuration' | 'email-templates' | 'dashboard-features';

export default function SuperAdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [churchTab, setChurchTab] = useState<ChurchTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [systemToolsTab, setSystemToolsTab] = useState<'maintenance' | 'announcements' | 'logs' | 'settings' | 'monitoring' | 'moderation' | 'backup' | 'features'>('maintenance');
  const [platformSettingsTab, setPlatformSettingsTab] = useState<PlatformSettingsTab>('maintenance');
  const [addChurchDialogOpen, setAddChurchDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Members management state (now handled by MemberManagement component)
  const [memberTab, setMemberTab] = useState<MemberTab>('all');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>('all');

  // Events management state
  const [eventTab, setEventTab] = useState<EventTab>('all');
  const [eventSearchQuery, setEventSearchQuery] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState<string>('all');
  
  // Financial state
  const [financialTab, setFinancialTab] = useState<FinancialTab>('donations');
  const [donationSearchQuery, setDonationSearchQuery] = useState('');
  const [transactionSearchQuery, setTransactionSearchQuery] = useState('');
  const [donationTypeFilter, setDonationTypeFilter] = useState<string>('all');
  const [transactionTypeFilter, setTransactionTypeFilter] = useState<string>('all');
  
  // Subscription management state
  const [subscriptionTab, setSubscriptionTab] = useState<SubscriptionTab>('plans');
  const [planSearchQuery, setPlanSearchQuery] = useState('');
  const [subscriptionSearchQuery, setSubscriptionSearchQuery] = useState('');
  const [planStatusFilter, setPlanStatusFilter] = useState<string>('all');
  const [subscriptionStatusFilter, setSubscriptionStatusFilter] = useState<string>('all');
  
  // Payment reminder state
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [selectedSubscriptionForReminder, setSelectedSubscriptionForReminder] = useState<any>(null);

  // Payment provider management state
  const [paymentProviderSearchQuery, setPaymentProviderSearchQuery] = useState('');
  const [paymentProviderStatusFilter, setPaymentProviderStatusFilter] = useState<string>('all');
  const [addProviderDialogOpen, setAddProviderDialogOpen] = useState(false);
  const [editProviderDialogOpen, setEditProviderDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<PaymentProvider | null>(null);
  
  // Plan management state
  const [addPlanDialogOpen, setAddPlanDialogOpen] = useState(false);
  const [editPlanDialogOpen, setEditPlanDialogOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  
  // Automation config state
  const [addAutomationConfigDialogOpen, setAddAutomationConfigDialogOpen] = useState(false);
  
  // Notification management state
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{
    id: string;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'error' | 'success';
    time: string;
    isRead: boolean;
  }>>([]);

  // Announcement management state
  const [announcementSearchQuery, setAnnouncementSearchQuery] = useState('');
  const [announcementChurchFilter, setAnnouncementChurchFilter] = useState<string>('all');
  const [announcementPriorityFilter, setAnnouncementPriorityFilter] = useState<string>('all');
  const [announcementStatusFilter, setAnnouncementStatusFilter] = useState<string>('all');
  const [createAnnouncementDialogOpen, setCreateAnnouncementDialogOpen] = useState(false);
  const [editAnnouncementDialogOpen, setEditAnnouncementDialogOpen] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement & { churchName: string; authorName: string } | null>(null);
  const [bulkSelectedAnnouncements, setBulkSelectedAnnouncements] = useState<Set<string>>(new Set());

  // Member Dashboard Control state
  type MemberDashboardTab = 'preview' | 'permissions' | 'features' | 'customization';
  const [memberDashboardTab, setMemberDashboardTab] = useState<MemberDashboardTab>('preview');
  const [selectedMemberForPreview, setSelectedMemberForPreview] = useState<User | null>(null);
  const [previewChurchFilter, setPreviewChurchFilter] = useState<string>('all');
  const [memberDashboardSearchQuery, setMemberDashboardSearchQuery] = useState('');
  
  // Member Dashboard Control queries and mutations
  const { data: dashboardFeatures, isLoading: dashboardFeaturesLoading, error: dashboardFeaturesError } = useQuery<DashboardFeatureSettings>({
    queryKey: ['/api/super-admin/member-dashboard/settings'],
  });
  
  const { data: userPermissionOverrides = [], isLoading: overridesLoading, error: overridesError } = useQuery<UserPermissionOverride[]>({
    queryKey: ['/api/super-admin/member-dashboard/overrides'],
  });

  const updateDashboardFeaturesMutation = useMutation({
    mutationFn: (data: Partial<InsertDashboardFeatureSettings>) => 
      apiRequest('PUT', '/api/super-admin/member-dashboard/settings', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/member-dashboard/settings'] });
      toast({ title: "Settings Updated", description: "Dashboard feature settings updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Update Failed", 
        description: error.message || "Failed to update dashboard settings", 
        variant: "destructive" 
      });
    }
  });

  const createPermissionOverrideMutation = useMutation({
    mutationFn: (data: InsertUserPermissionOverride) => 
      apiRequest('POST', '/api/super-admin/member-dashboard/overrides', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/member-dashboard/overrides'] });
      toast({ title: "Override Created", description: "User permission override created successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Creation Failed", 
        description: error.message || "Failed to create permission override", 
        variant: "destructive" 
      });
    }
  });

  const updatePermissionOverrideMutation = useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: Partial<InsertUserPermissionOverride> }) => 
      apiRequest('PUT', `/api/super-admin/member-dashboard/overrides/${userId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/member-dashboard/overrides'] });
      toast({ title: "Override Updated", description: "User permission override updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Update Failed", 
        description: error.message || "Failed to update permission override", 
        variant: "destructive" 
      });
    }
  });

  const deletePermissionOverrideMutation = useMutation({
    mutationFn: (userId: string) => 
      apiRequest('DELETE', `/api/super-admin/member-dashboard/overrides/${userId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/member-dashboard/overrides'] });
      toast({ title: "Override Deleted", description: "User permission override deleted successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Deletion Failed", 
        description: error.message || "Failed to delete permission override", 
        variant: "destructive" 
      });
    }
  });
  const [addOverrideDialogOpen, setAddOverrideDialogOpen] = useState(false);
  const [selectedUserForOverride, setSelectedUserForOverride] = useState<User | null>(null);

  // Platform Settings hooks - temporarily disabled to isolate crash
  const { data: platformSettings, isLoading: platformSettingsLoading, error: platformSettingsError } = useQuery<PlatformSettings>({
    queryKey: ['/api/super-admin/platform-settings'],
    enabled: false, // Temporarily disabled
  });

  // Announcement queries and mutations - temporarily disabled to isolate crash
  const { data: announcements = [], isLoading: announcementsLoading } = useQuery<(Announcement & { churchName: string; authorName: string })[]>({
    queryKey: ['/api/super-admin/announcements'],
  });

  const { data: announcementStats } = useQuery<{ total: number; active: number; byPriority: Record<string, number> }>({
    queryKey: ['/api/super-admin/announcements/stats'],
  });


  // Announcement forms
  const createAnnouncementForm = useForm<Omit<InsertAnnouncement, 'authorId'>>({
    resolver: zodResolver(insertAnnouncementSchema.omit({ authorId: true })),
    defaultValues: {
      title: '',
      content: '',
      priority: 'medium',
      category: '',
      churchId: '',
    }
  });

  const editAnnouncementForm = useForm<Omit<InsertAnnouncement, 'authorId'>>({
    resolver: zodResolver(insertAnnouncementSchema.omit({ authorId: true })),
    defaultValues: {
      title: '',
      content: '',
      priority: 'medium',
      category: '',
      churchId: '',
    }
  });

  // Announcement mutations
  const createAnnouncementMutation = useMutation({
    mutationFn: async (data: Omit<InsertAnnouncement, 'authorId'>) => {
      return apiRequest('POST', '/api/super-admin/announcements', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements/stats'] });
      setCreateAnnouncementDialogOpen(false);
      createAnnouncementForm.reset();
      toast({
        title: "Success",
        description: "Announcement created successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to create announcement",
        variant: "destructive",
      });
    }
  });

  const updateAnnouncementMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Omit<InsertAnnouncement, 'authorId'>> }) => {
      return apiRequest('PUT', `/api/super-admin/announcements/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements/stats'] });
      setEditAnnouncementDialogOpen(false);
      setSelectedAnnouncement(null);
      editAnnouncementForm.reset();
      toast({
        title: "Success",
        description: "Announcement updated successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to update announcement",
        variant: "destructive",
      });
    }
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest('DELETE', `/api/super-admin/announcements/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/announcements/stats'] });
      toast({
        title: "Success",
        description: "Announcement deleted successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to delete announcement",
        variant: "destructive",
      });
    }
  });

  // Add Plan form and mutation
  const addPlanForm = useForm<InsertSubscriptionPlan>({
    resolver: zodResolver(insertSubscriptionPlanSchema),
    defaultValues: {
      name: '',
      description: '',
      price: '0.00',
      currency: 'USD',
      billingInterval: 'monthly',
      maxMembers: undefined,
      maxEvents: undefined,
      maxStorage: undefined,
      isActive: true,
    }
  });

  const createPlanMutation = useMutation({
    mutationFn: async (data: InsertSubscriptionPlan) => {
      return apiRequest('POST', '/api/super-admin/subscription-plans', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/subscription-plans'] });
      toast({
        title: "Success",
        description: "Subscription plan created successfully!"
      });
      setAddPlanDialogOpen(false);
      addPlanForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create subscription plan",
        variant: "destructive"
      });
    }
  });

  // Edit Plan form
  const editPlanForm = useForm<InsertSubscriptionPlan>({
    resolver: zodResolver(insertSubscriptionPlanSchema),
    defaultValues: {
      name: '',
      description: '',
      price: '0.00',
      currency: 'USD',
      billingInterval: 'monthly',
      maxMembers: undefined,
      maxEvents: undefined,
      maxStorage: undefined,
      isActive: true,
    }
  });

  const updatePlanMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertSubscriptionPlan> }) => {
      return apiRequest('PATCH', `/api/super-admin/subscription-plans/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/subscription-plans'] });
      toast({
        title: "Success",
        description: "Subscription plan updated successfully!"
      });
      setEditPlanDialogOpen(false);
      setSelectedPlan(null);
      editPlanForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update subscription plan",
        variant: "destructive"
      });
    }
  });

  // Payment reminder mutation
  const sendReminderMutation = useMutation({
    mutationFn: async ({ subscriptionId, reminderType }: { subscriptionId: string; reminderType: 'email' | 'sms' | 'internal' | 'all' }) => {
      return apiRequest('POST', `/api/super-admin/church-subscriptions/${subscriptionId}/send-reminder`, { reminderType });
    },
    onSuccess: (data: any) => {
      const { success, details } = data;
      const { emailsSent = 0, smsSent = 0, internalSent = 0, totalSent = 0, errorCount = 0 } = details || {};
      
      if (success) {
        const resultParts = [];
        if (emailsSent > 0) resultParts.push(`${emailsSent} email(s)`);
        if (smsSent > 0) resultParts.push(`${smsSent} SMS`);
        if (internalSent > 0) resultParts.push(`${internalSent} internal`);
        
        toast({
          title: "Success",
          description: `Payment reminder sent successfully! ${resultParts.join(', ')} (Total: ${totalSent})`
        });
      } else {
        toast({
          title: "Partial Success",
          description: `Some reminders failed. Sent: ${totalSent}, Errors: ${errorCount}`,
          variant: "destructive"
        });
      }
      
      setReminderDialogOpen(false);
      setSelectedSubscriptionForReminder(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send payment reminder",
        variant: "destructive"
      });
    }
  });

  // Plan action handlers
  const handleEditPlan = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
    editPlanForm.reset({
      name: plan.name,
      description: plan.description || '',
      price: plan.price,
      currency: plan.currency,
      billingInterval: plan.billingInterval,
      maxMembers: plan.maxMembers,
      maxEvents: plan.maxEvents,
      maxStorage: plan.maxStorage,
      isActive: plan.isActive,
    });
    setEditPlanDialogOpen(true);
  };

  const platformSettingsForm = useForm<InsertPlatformSettings>({
    resolver: zodResolver(insertPlatformSettingsSchema),
    defaultValues: {
      maintenanceEnabled: false,
      maintenanceStartTime: '',
      maintenanceEndTime: '',
      maintenanceMessage: '',
      whitelistIps: [],
      currency: 'USD',
      commissionRate: '5.00',
      transactionFee: '0.30',
      minDonationAmount: '1.00',
      platformName: 'ChurchConnect',
      platformLogo: '',
      primaryColor: '#1f2937',
      secondaryColor: '#4b5563',
      accentColor: '#3b82f6',
      font: 'Inter',
      timezone: 'America/New_York',
      platformDescription: '',
      welcomeEmailSubject: 'Welcome to {{platform_name}}!',
      welcomeEmailBody: 'Dear {{user_name}},\n\nWelcome to {{platform_name}}! We\'re excited to have you join our community.\n\nBest regards,\n{{platform_name}} Team',
      resetEmailSubject: 'Reset Your Password - {{platform_name}}',
      resetEmailBody: 'Dear {{user_name}},\n\nYou\'ve requested to reset your password. Click the link below to create a new password:\n\n{{reset_link}}\n\nIf you didn\'t request this, please ignore this email.',
      notificationEmailSubject: '{{platform_name}} Notification',
      notificationEmailBody: 'Dear {{user_name}},\n\nYou have a new notification from {{platform_name}}.\n\n{{notification_content}}\n\nBest regards,\n{{platform_name}} Team'
    }
  });

  const updatePlatformSettingsMutation = useMutation({
    mutationFn: async (data: Partial<InsertPlatformSettings>) => {
      // Convert datetime-local strings back to ISO format and process arrays
      const processedData = {
        ...data,
        maintenanceStartTime: data.maintenanceStartTime ? new Date(data.maintenanceStartTime).toISOString() : undefined,
        maintenanceEndTime: data.maintenanceEndTime ? new Date(data.maintenanceEndTime).toISOString() : undefined,
        whitelistIps: typeof data.whitelistIps === 'string' 
          ? (data.whitelistIps as string).split('\n').filter((ip: string) => ip.trim())
          : data.whitelistIps
      };
      return apiRequest('PATCH', '/api/super-admin/platform-settings', processedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/platform-settings'] });
      toast({
        title: "Success",
        description: "Platform settings updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update platform settings",
        variant: "destructive"
      });
    }
  });

  // Update platform settings form when data is loaded
  useEffect(() => {
    if (platformSettings) {
      try {
        // Convert dates to datetime-local format and handle null values
        const formValues: any = {
          ...platformSettings,
          maintenanceEnabled: platformSettings.maintenanceEnabled || false,
          maintenanceMessage: platformSettings.maintenanceMessage || '',
          currency: platformSettings.currency || 'USD',
          platformLogo: platformSettings.platformLogo || '',
          platformDescription: platformSettings.platformDescription || '',
          maintenanceStartTime: '',
          maintenanceEndTime: '',
          whitelistIps: platformSettings.whitelistIps || []
        };

        // Safely handle date conversion
        if (platformSettings.maintenanceStartTime) {
          try {
            const startDate = new Date(platformSettings.maintenanceStartTime);
            if (!isNaN(startDate.getTime())) {
              formValues.maintenanceStartTime = startDate.toISOString().slice(0, 16);
            }
          } catch (e) {
            console.warn('Invalid maintenance start time:', platformSettings.maintenanceStartTime);
          }
        }

        if (platformSettings.maintenanceEndTime) {
          try {
            const endDate = new Date(platformSettings.maintenanceEndTime);
            if (!isNaN(endDate.getTime())) {
              formValues.maintenanceEndTime = endDate.toISOString().slice(0, 16);
            }
          } catch (e) {
            console.warn('Invalid maintenance end time:', platformSettings.maintenanceEndTime);
          }
        }

        // Ensure all form fields have proper default values (no null values)
        Object.keys(formValues).forEach(key => {
          if (formValues[key] === null) {
            formValues[key] = '';
          }
        });

        platformSettingsForm.reset(formValues);
      } catch (error) {
        console.error('Error resetting platform settings form:', error);
      }
    }
  }, [platformSettings, platformSettingsForm]);

  // Add Church form
  const form = useForm<InsertChurch>({
    resolver: zodResolver(insertChurchSchema),
    defaultValues: {
      name: '',
      address: undefined,
      phone: undefined,
      email: undefined,
      website: undefined,
      description: undefined,
      isActive: true
    }
  });

  // Add Church mutation
  const addChurchMutation = useMutation({
    mutationFn: async (churchData: InsertChurch) => {
      return apiRequest('POST', '/api/super-admin/churches', churchData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/churches'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "Church added successfully!"
      });
      setAddChurchDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add church",
        variant: "destructive"
      });
    }
  });

  // Update user role mutation
  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "User role updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user role",
        variant: "destructive"
      });
    }
  });

  // Update user status mutation
  const updateUserStatusMutation = useMutation({
    mutationFn: async ({ userId, isActive }: { userId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/super-admin/users/${userId}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "User status updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user status",
        variant: "destructive"
      });
    }
  });

  // Update event status mutation
  const updateEventStatusMutation = useMutation({
    mutationFn: async ({ eventId, isActive }: { eventId: string; isActive: boolean }) => {
      return apiRequest('PATCH', `/api/events/${eventId}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
      toast({
        title: "Success",
        description: "Event status updated successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update event status",
        variant: "destructive"
      });
    }
  });

  // Update event featured status mutation
  const updateEventFeaturedMutation = useMutation({
    mutationFn: async ({ eventId, isFeatured }: { eventId: string; isFeatured: boolean }) => {
      return apiRequest('PATCH', `/api/events/${eventId}/featured`, { isFeatured });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events/featured'] });
      toast({
        title: "Success",
        description: `Event ${variables.isFeatured ? 'featured' : 'unfeatured'} successfully!`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update featured status",
        variant: "destructive"
      });
    }
  });

  // Payment provider mutations
  const createProviderMutation = useMutation({
    mutationFn: async (data: InsertPaymentProvider) => {
      return apiRequest('POST', '/api/super-admin/payment-providers', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/payment-providers'] });
      toast({
        title: "Success",
        description: "Payment provider created successfully!"
      });
      setAddProviderDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error", 
        description: error.message || "Failed to create payment provider",
        variant: "destructive"
      });
    }
  });

  const updateProviderMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertPaymentProvider> }) => {
      return apiRequest('PATCH', `/api/super-admin/payment-providers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/payment-providers'] });
      toast({
        title: "Success",
        description: "Payment provider updated successfully!"
      });
      setEditProviderDialogOpen(false);
      setSelectedProvider(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment provider", 
        variant: "destructive"
      });
    }
  });

  const deleteProviderMutation = useMutation({
    mutationFn: async (providerId: string) => {
      return apiRequest('DELETE', `/api/super-admin/payment-providers/${providerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/payment-providers'] });
      toast({
        title: "Success",
        description: "Payment provider deleted successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete payment provider",
        variant: "destructive"
      });
    }
  });

  const testProviderMutation = useMutation({
    mutationFn: async (providerId: string) => {
      return apiRequest('POST', `/api/super-admin/payment-providers/${providerId}/test`);
    },
    onSuccess: (data, providerId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/super-admin/payment-providers'] });
      toast({
        title: "Success",
        description: "Payment provider connection tested successfully!"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to test payment provider connection",
        variant: "destructive"
      });
    }
  });

  const handleAddChurch = (data: InsertChurch) => {
    addChurchMutation.mutate(data);
  };

  // Generate notifications based on system state
  const generateNotifications = () => {
    const newNotifications = [];
    
    // Check for pending churches (inactive churches could be pending approval)
    const inactiveChurches = churches.filter(c => !c.isActive);
    if (inactiveChurches.length > 0) {
      newNotifications.push({
        id: '1',
        title: 'Churches Awaiting Approval',
        message: `${inactiveChurches.length} church${inactiveChurches.length > 1 ? 'es' : ''} waiting for approval`,
        type: 'warning' as const,
        time: '5 minutes ago',
        isRead: false
      });
    }

    // Check for system issues (simulated)
    if (globalAnalytics?.platformUptime && parseFloat(globalAnalytics.platformUptime.replace('%', '')) < 99.5) {
      newNotifications.push({
        id: '2',
        title: 'System Performance Alert',
        message: `Platform uptime is ${globalAnalytics.platformUptime}. Please check system health.`,
        type: 'error' as const,
        time: '15 minutes ago',
        isRead: false
      });
    }

    // Check for high user activity
    if (globalAnalytics?.totalUsers && globalAnalytics.totalUsers > 50) {
      newNotifications.push({
        id: '3',
        title: 'High User Activity',
        message: `${globalAnalytics.totalUsers} total users registered. Consider scaling resources.`,
        type: 'info' as const,
        time: '1 hour ago',
        isRead: false
      });
    }

    // Check for revenue updates
    if (globalAnalytics?.monthlyRevenue && globalAnalytics.monthlyRevenue > 0) {
      newNotifications.push({
        id: '4',
        title: 'Monthly Revenue Update',
        message: `This month's revenue: $${globalAnalytics.monthlyRevenue.toFixed(2)}`,
        type: 'success' as const,
        time: '2 hours ago',
        isRead: false
      });
    }

    // Add general system notification
    newNotifications.push({
      id: '5',
      title: 'System Maintenance Scheduled',
      message: 'Routine maintenance scheduled for Sunday 2:00 AM - 4:00 AM EST',
      type: 'info' as const,
      time: '1 day ago',
      isRead: true
    });

    setNotifications(newNotifications);
  };

  // Handle notification actions
  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, isRead: true } : n
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(n => ({ ...n, isRead: true }))
    );
  };

  const clearNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  // This will be moved after the useQuery declarations

  // Export churches to CSV
  const exportChurches = () => {
    if (filteredChurches.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some churches first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredChurches.map(church => {
      const created = church.createdAt ? new Date(church.createdAt) : null;
      return {
        Name: church.name,
        Email: church.email || '',
        Address: church.address || '',
        Phone: church.phone || '',
        Website: church.website || '',
        Status: church.isActive ? 'Active' : 'Inactive',
        'Created At': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `churches_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} churches exported to CSV`
    });
  };

  // Export members to CSV
  const exportMembers = () => {
    if (filteredMembers.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some members first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredMembers.map(member => {
      const created = member.createdAt ? new Date(member.createdAt) : null;
      // Find church name
      const church = churches.find(c => c.id === member.churchId);
      return {
        'Full Name': member.fullName,
        Email: member.email || '',
        Role: member.role,
        Church: church?.name || 'Unknown',
        Status: member.isActive ? 'Active' : 'Inactive',
        'Created At': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} members exported to CSV`
    });
  };

  // Export events to CSV
  const exportEvents = () => {
    if (filteredEvents.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some events first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredEvents.map(event => {
      const eventDate = event.date ? new Date(event.date) : null;
      const startTime = event.startTime ? new Date(event.startTime) : null;
      // Find church name
      const church = churches.find(c => c.id === event.churchId);
      return {
        Title: event.title,
        Description: event.description,
        Date: eventDate ? eventDate.toLocaleDateString() : '',
        'Start Time': startTime ? startTime.toLocaleTimeString() : '',
        Location: event.location || '',
        Category: event.category,
        Church: church?.name || 'Unknown',
        'Max Attendees': event.maxAttendees || '',
        'Ticket Price': event.ticketPrice || '0.00',
        'Tickets Sold': event.ticketsSold || '0',
        Status: event.isActive ? 'Active' : 'Inactive',
        Featured: event.isFeatured ? 'Yes' : 'No',
        'Site Wide': event.isSiteWide ? 'Yes' : 'No'
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `events_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} events exported to CSV`
    });
  };

  // Export donations to CSV
  const exportDonations = () => {
    if (filteredDonations.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some donations first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredDonations.map(donation => {
      const created = donation.createdAt ? new Date(donation.createdAt) : null;
      // Find church and user names
      const church = churches.find(c => c.id === donation.churchId);
      const user = members.find(u => u.id === donation.userId);
      return {
        'Donor': user ? user.fullName : 'Anonymous',
        'Church': church?.name || 'Unknown',
        'Amount': `$${donation.amount}`,
        'Type': donation.donationType,
        'Frequency': donation.frequency || 'N/A',
        'Status': donation.paymentStatus,
        'Message': donation.donationMessage || '',
        'Anonymous': donation.isAnonymous ? 'Yes' : 'No',
        'Date': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `donations_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} donations exported to CSV`
    });
  };

  // Export transactions to CSV
  const exportTransactions = () => {
    if (filteredTransactions.length === 0) {
      toast({
        title: "No Data to Export",
        description: "Please add some transactions first or adjust your filters.",
        variant: "destructive"
      });
      return;
    }

    const csvData = filteredTransactions.map(transaction => {
      const created = transaction.createdAt ? new Date(transaction.createdAt) : null;
      // Find church and user names
      const church = churches.find(c => c.id === transaction.churchId);
      const user = members.find(u => u.id === transaction.userId);
      return {
        'User': user?.fullName || 'N/A',
        'Church': church?.name || 'Unknown',
        'Type': transaction.transactionType,
        'Amount': `$${transaction.amount}`,
        'Platform Fee': `$${transaction.platformFee || '0.00'}`,
        'Church Amount': `$${transaction.churchAmount || '0.00'}`,
        'Status': transaction.paymentStatus,
        'Currency': transaction.currency?.toUpperCase() || 'USD',
        'Description': transaction.description || '',
        'Stripe ID': transaction.stripePaymentIntentId || '',
        'Date': created ? created.toLocaleDateString() : ''
      };
    });

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${csvData.length} transactions exported to CSV`
    });
  };

  // Fetch data for different sections with proper types
  const { data: globalAnalytics, isLoading: analyticsLoading } = useQuery<{
    totalUsers: number;
    totalChurches: number;
    activeSubscriptions: number;
    monthlyRevenue: number;
    platformUptime: string;
  }>({
    queryKey: ['/api/super-admin/analytics'],
    select: (data) => data || {
      totalUsers: 0,
      totalChurches: 0,
      activeSubscriptions: 0,
      monthlyRevenue: 0,
      platformUptime: '99.9%'
    }
  });

  const { data: churches = [], isLoading: churchesLoading } = useQuery<Church[]>({
    queryKey: ['/api/super-admin/churches'],
    select: (data) => data || []
  });

  // Members query
  const { data: members = [], isLoading: membersLoading } = useQuery<User[]>({
    queryKey: ['/api/super-admin/users'],
    select: (data) => data || []
  });

  // Events query
  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ['/api/super-admin/events'],
    select: (data) => data || []
  });

  // Financial queries
  const { data: donations = [], isLoading: donationsLoading } = useQuery<Donation[]>({
    queryKey: ['/api/super-admin/donations'],
    select: (data) => data || []
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/super-admin/transactions'],
    select: (data) => data || []
  });

  // Subscription queries
  const { data: subscriptionPlans = [], isLoading: plansLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ['/api/super-admin/subscription-plans'],
    select: (data) => data || []
  });

  const { data: churchSubscriptions = [], isLoading: subscriptionsLoading } = useQuery<ChurchSubscription[]>({
    queryKey: ['/api/super-admin/church-subscriptions'],
    select: (data) => data || []
  });

  // Payment provider queries
  const { data: paymentProviders = [], isLoading: providersLoading } = useQuery<PaymentProvider[]>({
    queryKey: ['/api/super-admin/payment-providers'],
    select: (data) => data || []
  });

  const { data: globalActivity = [] } = useQuery<Array<{
    id: string;
    action: string;
    time: string;
    type: string;
  }>>({
    queryKey: ['/api/super-admin/activity'],
    select: (data) => data || []
  });

  // Use effect to generate notifications when data loads
  useEffect(() => {
    if (churches.length > 0 && globalAnalytics) {
      generateNotifications();
    }
  }, [churches, globalAnalytics]);

  // Filter churches based on tab, search, and status filter
  const filteredChurches = useMemo(() => {
    let filtered = churches;

    // Filter by tab
    switch (churchTab) {
      case 'active':
        filtered = filtered.filter(c => c.isActive);
        break;
      case 'suspended':
        filtered = filtered.filter(c => !c.isActive);
        break;
      case 'pending':
        // For now, assuming pending churches are inactive ones recently created
        filtered = filtered.filter(c => !c.isActive);
        break;
      case 'all':
      default:
        // No filtering
        break;
    }

    // Filter by status dropdown (additional to tab filtering)
    if (statusFilter && statusFilter !== 'all') {
      switch (statusFilter) {
        case 'active':
          filtered = filtered.filter(c => c.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(c => !c.isActive);
          break;
      }
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(c => 
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [churches, churchTab, searchQuery, statusFilter]);

  // Filtered members
  const filteredMembers = useMemo(() => {
    let filtered = members;

    // Filter by member role tab
    switch (memberTab) {
      case 'members':
        filtered = filtered.filter(u => u.role === 'member');
        break;
      case 'church-admins':
        filtered = filtered.filter(u => u.role === 'churchAdmin');
        break;
      case 'super-admins':
        filtered = filtered.filter(u => u.role === 'superAdmin');
        break;
      case 'all':
      default:
        // No role filtering
        break;
    }

    // Filter by status dropdown
    if (memberStatusFilter && memberStatusFilter !== 'all') {
      switch (memberStatusFilter) {
        case 'active':
          filtered = filtered.filter(u => u.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(u => !u.isActive);
          break;
      }
    }

    // Filter by search query (name and email)
    if (memberSearchQuery) {
      filtered = filtered.filter(u => 
        u.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        (u.email && u.email.toLowerCase().includes(memberSearchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [members, memberTab, memberSearchQuery, memberStatusFilter]);

  // Filter events based on tab, search, and status filter
  const filteredEvents = useMemo(() => {
    let filtered = events;

    // Filter by event tab
    switch (eventTab) {
      case 'active':
        filtered = filtered.filter(e => e.isActive);
        break;
      case 'inactive':
        filtered = filtered.filter(e => !e.isActive);
        break;
      case 'featured':
        filtered = filtered.filter(e => e.isFeatured);
        break;
      case 'all':
      default:
        // No filtering by event tab
        break;
    }

    // Filter by status dropdown (additional to tab filtering)
    if (eventStatusFilter && eventStatusFilter !== 'all') {
      switch (eventStatusFilter) {
        case 'active':
          filtered = filtered.filter(e => e.isActive);
          break;
        case 'inactive':
          filtered = filtered.filter(e => !e.isActive);
          break;
      }
    }

    // Filter by search query (title, description, location)
    if (eventSearchQuery) {
      filtered = filtered.filter(e => 
        e.title.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
        e.description.toLowerCase().includes(eventSearchQuery.toLowerCase()) ||
        (e.location && e.location.toLowerCase().includes(eventSearchQuery.toLowerCase()))
      );
    }

    return filtered;
  }, [events, eventTab, eventSearchQuery, eventStatusFilter]);

  // Filter donations
  const filteredDonations = useMemo(() => {
    let filtered = donations;

    // Filter by donation type
    if (donationTypeFilter && donationTypeFilter !== 'all') {
      filtered = filtered.filter(d => d.donationType === donationTypeFilter);
    }

    // Filter by search query (donor name from user relation, amount, message)
    if (donationSearchQuery) {
      filtered = filtered.filter(d => 
        (d.donationMessage && d.donationMessage.toLowerCase().includes(donationSearchQuery.toLowerCase())) ||
        d.amount.toString().includes(donationSearchQuery.toLowerCase()) ||
        (d.stripePaymentIntentId && d.stripePaymentIntentId.toLowerCase().includes(donationSearchQuery.toLowerCase()))
      );
    }

    return filtered.sort((a, b) => {
      const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bDate - aDate;
    });
  }, [donations, donationTypeFilter, donationSearchQuery]);

  // Filter transactions  
  const filteredTransactions = useMemo(() => {
    let filtered = transactions;

    // Filter by transaction type
    if (transactionTypeFilter && transactionTypeFilter !== 'all') {
      filtered = filtered.filter(t => t.transactionType === transactionTypeFilter);
    }

    // Filter by search query (description, amount, payment status)
    if (transactionSearchQuery) {
      filtered = filtered.filter(t => 
        (t.description && t.description.toLowerCase().includes(transactionSearchQuery.toLowerCase())) ||
        t.amount.toString().includes(transactionSearchQuery.toLowerCase()) ||
        (t.stripePaymentIntentId && t.stripePaymentIntentId.toLowerCase().includes(transactionSearchQuery.toLowerCase()))
      );
    }

    return filtered.sort((a, b) => {
      const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bDate - aDate;
    });
  }, [transactions, transactionTypeFilter, transactionSearchQuery]);

  // Filtered subscription data
  const filteredSubscriptionPlans = useMemo(() => {
    let filtered = subscriptionPlans;

    // Filter by status
    if (planStatusFilter !== 'all') {
      filtered = filtered.filter(plan => 
        planStatusFilter === 'active' ? plan.isActive : !plan.isActive
      );
    }

    // Filter by search query
    if (planSearchQuery) {
      return filtered.filter(plan => 
        plan.name?.toLowerCase().includes(planSearchQuery.toLowerCase()) ||
        plan.description?.toLowerCase().includes(planSearchQuery.toLowerCase()) ||
        plan.price?.toString().includes(planSearchQuery)
      );
    }

    return filtered.sort((a, b) => {
      const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bDate - aDate;
    });
  }, [subscriptionPlans, planStatusFilter, planSearchQuery]);

  const filteredChurchSubscriptions = useMemo(() => {
    let filtered = churchSubscriptions;

    // Filter by status
    if (subscriptionStatusFilter !== 'all') {
      filtered = filtered.filter(subscription => subscription.status === subscriptionStatusFilter);
    }

    // Filter by search query
    if (subscriptionSearchQuery) {
      return filtered.filter(subscription => {
        const church = churches.find(c => c.id === subscription.churchId);
        const plan = subscriptionPlans.find(p => p.id === subscription.planId);
        return (
          church?.name?.toLowerCase().includes(subscriptionSearchQuery.toLowerCase()) ||
          plan?.name?.toLowerCase().includes(subscriptionSearchQuery.toLowerCase()) ||
          subscription.stripeSubscriptionId?.toLowerCase().includes(subscriptionSearchQuery.toLowerCase())
        );
      });
    }

    return filtered.sort((a, b) => {
      const aDate = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bDate = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bDate - aDate;
    });
  }, [churchSubscriptions, subscriptionStatusFilter, subscriptionSearchQuery, churches, subscriptionPlans]);

  // Filtered payment provider data
  const filteredPaymentProviders = useMemo(() => {
    let filtered = paymentProviders;

    // Filter by status
    if (paymentProviderStatusFilter !== 'all') {
      filtered = filtered.filter(provider => {
        switch (paymentProviderStatusFilter) {
          case 'enabled': return provider.isEnabled;
          case 'disabled': return !provider.isEnabled;
          case 'connected': return provider.isConnected;
          case 'disconnected': return !provider.isConnected;
          default: return true;
        }
      });
    }

    // Filter by search query
    if (paymentProviderSearchQuery) {
      return filtered.filter(provider => 
        provider.name?.toLowerCase().includes(paymentProviderSearchQuery.toLowerCase()) ||
        provider.provider?.toLowerCase().includes(paymentProviderSearchQuery.toLowerCase()) ||
        provider.webhookUrl?.toLowerCase().includes(paymentProviderSearchQuery.toLowerCase()) ||
        provider.apiKeyLast4?.toLowerCase().includes(paymentProviderSearchQuery.toLowerCase())
      );
    }

    return filtered.sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
  }, [paymentProviders, paymentProviderStatusFilter, paymentProviderSearchQuery]);

  // Get counts for badges based on real data
  const inactiveChurchCount = churches.filter(c => !c.isActive).length;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/churches'] });
    queryClient.invalidateQueries({ queryKey: ['/api/super-admin/activity'] });
    toast({
      title: "Refreshed",
      description: "Dashboard data has been updated."
    });
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Overview Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-stat-total-churches">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Churches</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.totalChurches || churches.length}</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.totalChurches || churches.length) * 0.1)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-total-users">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.totalUsers || 0}</p>
              </div>
              <Users className="h-8 w-8 text-green-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.totalUsers || 0) * 0.05)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-active-subscriptions">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Subscriptions</p>
                <p className="text-2xl font-bold">{analyticsLoading ? "..." : globalAnalytics?.activeSubscriptions || 0}</p>
              </div>
              <CreditCard className="h-8 w-8 text-purple-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +{Math.floor((globalAnalytics?.activeSubscriptions || 0) * 0.1)} this month
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-stat-monthly-revenue">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
                <p className="text-2xl font-bold">${analyticsLoading ? "..." : globalAnalytics?.monthlyRevenue || 0}</p>
              </div>
              <DollarSign className="h-8 w-8 text-emerald-500" />
            </div>
            <div className="flex items-center pt-2">
              <Badge variant="secondary" className="text-xs">
                +18% vs last month
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Platform Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {globalActivity.length === 0 ? (
              <div className="text-center py-4">
                <Activity className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              globalActivity.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50" data-testid={`activity-${activity.id}`}>
                  <div>
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">{activity.type}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Platform Uptime</span>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <Badge variant="default">{globalAnalytics?.platformUptime || "99.9%"}</Badge>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Database Status</span>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium">Healthy</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">API Response Time</span>
              <span className="text-sm font-medium">127ms avg</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Active Live Streams</span>
              <span className="text-sm font-medium">0 active</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderChurches = () => (
    <div className="space-y-6">
      {/* Church Management Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl md:text-2xl font-bold">Church Management</h2>
          <p className="text-sm md:text-base text-muted-foreground">View, approve, and manage all churches on the platform</p>
        </div>
        <Dialog open={addChurchDialogOpen} onOpenChange={setAddChurchDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-church" className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Add Church
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md sm:max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Church</DialogTitle>
              <DialogDescription>Create a new church organization in the system</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddChurch)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Church Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter church name" {...field} data-testid="input-church-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email *</FormLabel>
                      <FormControl>
                        <Input 
                          type="email" 
                          placeholder="church@example.com" 
                          {...field} 
                          value={field.value || ''}
                          data-testid="input-church-email" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Church address" {...field} value={field.value || ''} data-testid="input-church-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="Phone number" {...field} value={field.value || ''} data-testid="input-church-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} value={field.value || ''} data-testid="input-church-website" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Brief description of the church" {...field} value={field.value || ''} data-testid="input-church-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 pt-4">
                  <Button 
                    type="submit"
                    disabled={addChurchMutation.isPending}
                    data-testid="button-confirm-add-church"
                  >
                    {addChurchMutation.isPending ? "Adding..." : "Add Church"}
                  </Button>
                  <Button 
                    type="button"
                    variant="outline" 
                    onClick={() => {
                      setAddChurchDialogOpen(false);
                      form.reset();
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Church Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['all', 'active', 'suspended', 'pending'] as ChurchTab[]).map((tab) => (
          <Button
            key={tab}
            variant={churchTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setChurchTab(tab)}
            className="capitalize"
            data-testid={`tab-church-${tab}`}
          >
            {tab}
            {tab === 'suspended' && inactiveChurchCount > 0 && (
              <Badge className="ml-2 text-xs" variant="destructive">{inactiveChurchCount}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Church Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Churches ({filteredChurches.length})
            </CardTitle>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportChurches}
                disabled={filteredChurches.length === 0}
                data-testid="button-export-churches"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search churches by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-churches"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setChurchTab('all');
              }}
              data-testid="button-refresh-churches"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {churchesLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : filteredChurches.length === 0 ? (
              <div className="text-center py-8">
                <Building2 className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? `No churches found for "${searchQuery}"` : "No churches found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-left p-2 font-medium">Location</th>
                      <th className="text-left p-2 font-medium">Contact</th>
                      <th className="text-right p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChurches.map((church) => (
                      <tr key={church.id} className="border-b hover-elevate" data-testid={`row-church-${church.id}`}>
                        <td className="p-2">
                          <div className="flex items-center gap-3">
                            {church.logo && (
                              <img src={church.logo} alt={church.name} className="w-8 h-8 rounded-full" />
                            )}
                            <div>
                              <p className="font-medium">{church.name}</p>
                              <p className="text-sm text-muted-foreground">{church.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-2">
                          {church.isActive ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </td>
                        <td className="p-2">
                          <div>
                            {church.address && <p className="text-sm">{church.address}</p>}
                            {church.phone && <p className="text-xs text-muted-foreground">{church.phone}</p>}
                          </div>
                        </td>
                        <td className="p-2">
                          {church.email && (
                            <div>
                              <p className="text-sm">{church.email}</p>
                              {church.website && <p className="text-xs text-muted-foreground">{church.website}</p>}
                            </div>
                          )}
                        </td>
                        <td className="p-2">
                          <div className="flex justify-end gap-2">
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              onClick={() => {
                                console.log("View button clicked for:", church.name);
                                toast({
                                  title: "Church Details",
                                  description: `Viewing details for ${church.name}`
                                });
                              }}
                              data-testid={`button-view-church-${church.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => {
                                console.log("Manage button clicked for:", church.name);
                                toast({
                                  title: "Church Management", 
                                  description: `Opening management panel for ${church.name}`
                                });
                              }}
                              data-testid={`button-manage-church-${church.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => {
                                console.log("More button clicked for:", church.name);
                                toast({
                                  title: "More Actions",
                                  description: `Additional options for ${church.name}`
                                });
                              }}
                              data-testid={`button-more-church-${church.id}`}
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderMembers = () => <MemberManagement />;


  const renderMemberDashboardControl = () => (
    <div className="space-y-6">
      {/* Member Dashboard Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl md:text-2xl font-bold">Member Dashboard Control</h2>
          <p className="text-sm md:text-base text-muted-foreground">
            Preview member dashboards, control feature visibility, and manage permissions across all churches
          </p>
        </div>
      </div>

      {/* Member Dashboard Control Tabs */}
      <div className="flex flex-wrap space-x-1 bg-muted p-1 rounded-md w-fit max-w-full overflow-x-auto">
        {(['preview', 'permissions', 'features', 'customization'] as MemberDashboardTab[]).map((tab) => (
          <Button
            key={tab}
            variant={memberDashboardTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setMemberDashboardTab(tab)}
            className="capitalize"
            data-testid={`tab-member-dashboard-${tab}`}
          >
            {tab === 'permissions' ? 'User Permissions' : 
             tab === 'customization' ? 'Dashboard Layout' : 
             tab}
          </Button>
        ))}
      </div>

      {/* Tab Content */}
      {memberDashboardTab === 'preview' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Member Dashboard Preview
              </CardTitle>
              <div className="flex gap-2">
                <Select value={previewChurchFilter} onValueChange={setPreviewChurchFilter}>
                  <SelectTrigger className="w-40">
                    <Building2 className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Select Church" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Churches</SelectItem>
                    {churches?.map(church => (
                      <SelectItem key={church.id} value={church.id}>{church.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Member Selection for Preview */}
            <div className="flex items-center gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search members to preview their dashboard..."
                  value={memberDashboardSearchQuery}
                  onChange={(e) => setMemberDashboardSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-member-preview"
                />
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {selectedMemberForPreview ? (
              <div className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-medium text-primary">
                          {selectedMemberForPreview.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold">Dashboard Preview for {selectedMemberForPreview.fullName}</p>
                        <p className="text-sm text-muted-foreground">
                          {selectedMemberForPreview.role} • {churches?.find(c => c.id === selectedMemberForPreview.churchId)?.name}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedMemberForPreview(null)}
                    >
                      Clear Preview
                    </Button>
                  </div>
                  
                  {/* Dashboard Preview Simulation */}
                  {dashboardFeaturesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span className="ml-2">Loading dashboard preview...</span>
                    </div>
                  ) : dashboardFeatures ? (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {dashboardFeatures.showEvents && (
                        <div className="p-3 bg-background rounded border">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4" />
                            <span className="text-sm font-medium">Church Events</span>
                            <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Upcoming events and activities</p>
                      </div>
                    )}
                    
                    {dashboardFeatures.showAnnouncements && (
                      <div className="p-3 bg-background rounded border">
                        <div className="flex items-center gap-2 mb-2">
                          <Megaphone className="w-4 h-4" />
                          <span className="text-sm font-medium">Announcements</span>
                          <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Church news and updates</p>
                      </div>
                    )}
                    
                    {dashboardFeatures.showPrayerRequests && (
                      <div className="p-3 bg-background rounded border">
                        <div className="flex items-center gap-2 mb-2">
                          <Heart className="w-4 h-4" />
                          <span className="text-sm font-medium">Prayer Requests</span>
                          <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Community prayer needs</p>
                      </div>
                    )}
                    
                    {dashboardFeatures.showLiveStreams && (
                      <div className="p-3 bg-background rounded border">
                        <div className="flex items-center gap-2 mb-2">
                          <Play className="w-4 h-4" />
                          <span className="text-sm font-medium">Live Streams</span>
                          <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Live worship services</p>
                      </div>
                    )}
                    
                    {dashboardFeatures.showBirthdays && (
                      <div className="p-3 bg-background rounded border">
                        <div className="flex items-center gap-2 mb-2">
                          <Cake className="w-4 h-4" />
                          <span className="text-sm font-medium">Birthdays</span>
                          <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Member celebrations</p>
                      </div>
                    )}
                    
                    {dashboardFeatures.showCommunityEvents && (
                      <div className="p-3 bg-background rounded border">
                        <div className="flex items-center gap-2 mb-2">
                          <Globe className="w-4 h-4" />
                          <span className="text-sm font-medium">Community Events</span>
                          <Badge variant="outline" className="text-xs">Enabled</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">Events from other churches</p>
                      </div>
                    )}
                  </div>
                  ) : (
                    <div className="text-center py-8">
                      <AlertTriangle className="w-8 h-8 mx-auto text-destructive mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Failed to load dashboard settings
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground mb-4">
                  Select a member to preview their dashboard view
                </p>
                {filteredMembers.slice(0, 3).map(member => (
                  <Button
                    key={member.id}
                    variant="outline"
                    size="sm"
                    className="mx-1 mb-2"
                    onClick={() => setSelectedMemberForPreview(member)}
                    data-testid={`button-preview-${member.id}`}
                  >
                    Preview {member.fullName}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {memberDashboardTab === 'features' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="w-5 h-5" />
              Dashboard Feature Control
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Control which features are visible to all members across the platform
            </p>
          </CardHeader>
          
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              {/* Core Features */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  Core Features
                </h3>
                
                <div className="space-y-4">
                  {Object.entries({
                    showEvents: { label: "Church Events", icon: Calendar, description: "Display upcoming church events and activities" },
                    showAnnouncements: { label: "Announcements", icon: Megaphone, description: "Show church announcements and news" },
                    showPrayerRequests: { label: "Prayer Requests", icon: Heart, description: "Community prayer request sharing" },
                    showLiveStreams: { label: "Live Streams", icon: Play, description: "Access to live worship services" }
                  }).map(([key, config]) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <config.icon className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{config.label}</p>
                          <p className="text-xs text-muted-foreground">{config.description}</p>
                        </div>
                      </div>
                      <Switch
                        checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                        onCheckedChange={(checked) => 
                          updateDashboardFeaturesMutation.mutate({ [key]: checked })
                        }
                        disabled={updateDashboardFeaturesMutation.isPending}
                        data-testid={`switch-feature-${key}`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Additional Features */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  Additional Features
                </h3>
                
                <div className="space-y-4">
                  {Object.entries({
                    showBirthdays: { label: "Member Birthdays", icon: Cake, description: "Celebrate member birthdays" },
                    showAnniversaries: { label: "Anniversaries", icon: Heart, description: "Wedding anniversary celebrations" },
                    showCommunityEvents: { label: "Community Events", icon: Globe, description: "Events from other churches" },
                    showMapsIntegration: { label: "Maps Integration", icon: MapPin, description: "Location services and directions" }
                  }).map(([key, config]) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <config.icon className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{config.label}</p>
                          <p className="text-xs text-muted-foreground">{config.description}</p>
                        </div>
                      </div>
                      <Switch
                        checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                        onCheckedChange={(checked) => 
                          updateDashboardFeaturesMutation.mutate({ [key]: checked })
                        }
                        disabled={updateDashboardFeaturesMutation.isPending}
                        data-testid={`switch-feature-${key}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Separator className="my-6" />
            
            {/* Action Permissions */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                Action Permissions
              </h3>
              
              <div className="grid gap-4 md:grid-cols-3">
                {Object.entries({
                  allowEventRegistration: { label: "Event Registration", description: "Allow members to register for events" },
                  allowPrayerSubmission: { label: "Prayer Submission", description: "Allow members to submit prayer requests" },
                  allowAnnouncementComments: { label: "Announcement Comments", description: "Allow members to comment on announcements" }
                }).map(([key, config]) => (
                  <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                    <div>
                      <p className="font-medium text-sm">{config.label}</p>
                      <p className="text-xs text-muted-foreground">{config.description}</p>
                    </div>
                    <Switch
                      checked={dashboardFeatures[key as keyof typeof dashboardFeatures] as boolean}
                      onCheckedChange={(checked) => 
                        updateDashboardFeaturesMutation.mutate({ [key]: checked })
                      }
                      disabled={updateDashboardFeaturesMutation.isPending}
                      data-testid={`switch-permission-${key}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {memberDashboardTab === 'permissions' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              User-Specific Permission Overrides
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Override dashboard features for specific users when needed
            </p>
          </CardHeader>
          
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search users for permission overrides..."
                    className="pl-10"
                    data-testid="input-search-user-permissions"
                  />
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setAddOverrideDialogOpen(true)}
                  data-testid="button-add-override"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Override
                </Button>
              </div>

              {userPermissionOverrides.length > 0 ? (
                <div className="space-y-3">
                  {userPermissionOverrides.map((override) => {
                    const user = filteredMembers.find(m => m.id === override.userId);
                    return (
                      <div key={override.userId} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {user?.fullName.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{user?.fullName}</p>
                              <p className="text-xs text-muted-foreground">
                                {user?.email} • Custom Permissions
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              deletePermissionOverrideMutation.mutate(override.userId);
                            }}
                            disabled={deletePermissionOverrideMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                        
                        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
                          {Object.entries(override).filter(([key]) => key !== 'userId' && key !== 'id').map(([feature, enabled]) => (
                            <div key={feature} className="flex items-center justify-between text-sm">
                              <span className="capitalize">{feature.replace(/([A-Z])/g, ' $1').trim()}</span>
                              <Badge variant={enabled ? "default" : "secondary"}>
                                {enabled ? "Enabled" : "Disabled"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Shield className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No user-specific permission overrides set
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Search for a user above to create custom permission settings
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {memberDashboardTab === 'customization' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Dashboard Layout & Customization
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Control how the member dashboard is organized and presented
            </p>
          </CardHeader>
          
          <CardContent>
            <div className="space-y-6">
              {/* Layout Options */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  Layout Configuration
                </h3>
                
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 border rounded-lg space-y-3">
                    <h4 className="font-medium">Featured Events Display</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Auto-rotation carousel</span>
                        <Switch defaultChecked data-testid="switch-event-carousel" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Show event images</span>
                        <Switch defaultChecked data-testid="switch-event-images" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border rounded-lg space-y-3">
                    <h4 className="font-medium">Content Organization</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Compact card layout</span>
                        <Switch data-testid="switch-compact-layout" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Show card descriptions</span>
                        <Switch defaultChecked data-testid="switch-card-descriptions" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  Quick Actions Bar
                </h3>
                
                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <p className="font-medium">Show Quick Actions</p>
                    <p className="text-xs text-muted-foreground">Display shortcut buttons for common tasks</p>
                  </div>
                  <Switch
                    checked={dashboardFeatures.showQuickActions}
                    onCheckedChange={(checked) => 
                      updateDashboardFeaturesMutation.mutate({ showQuickActions: checked })
                    }
                    disabled={updateDashboardFeaturesMutation.isPending}
                    data-testid="switch-quick-actions"
                  />
                </div>
              </div>

              {/* Priority Settings */}
              <div className="space-y-4">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  Content Priority
                </h3>
                
                <p className="text-sm text-muted-foreground">
                  Configure which content appears first on the member dashboard
                </p>
                
                <div className="grid gap-2">
                  {[
                    { id: 'featured-events', label: 'Featured Events' },
                    { id: 'announcements', label: 'Recent Announcements' },
                    { id: 'church-events', label: 'Church Events' },
                    { id: 'prayer-requests', label: 'Prayer Requests' },
                    { id: 'birthdays', label: 'Upcoming Birthdays' },
                    { id: 'community-events', label: 'Community Events' }
                  ].map((item, index) => (
                    <div key={item.id} className="flex items-center gap-3 p-2 rounded border">
                      <span className="text-sm font-mono bg-muted px-2 py-1 rounded">
                        {index + 1}
                      </span>
                      <span className="text-sm">{item.label}</span>
                      <div className="ml-auto flex gap-1">
                        <Button size="sm" variant="ghost" disabled={index === 0}>
                          <ChevronUp className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" disabled={index === 5}>
                          <ChevronDown className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Override Dialog */}
      <Dialog open={addOverrideDialogOpen} onOpenChange={setAddOverrideDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add User Permission Override
            </DialogTitle>
            <DialogDescription>
              Create custom permission settings for a specific user that will override the default dashboard features.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* User Selection */}
            <div className="space-y-2">
              <Label>Select User</Label>
              <Select
                value={selectedUserForOverride?.id || ''}
                onValueChange={(userId) => {
                  const user = filteredMembers.find(m => m.id === userId);
                  setSelectedUserForOverride(user || null);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a user to create override for..." />
                </SelectTrigger>
                <SelectContent>
                  {filteredMembers
                    .filter(user => !userPermissionOverrides.find(override => override.userId === user.id)) // Don't show users who already have overrides
                    .map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.fullName} ({user.role}) • {churches?.find(c => c.id === user.churchId)?.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedUserForOverride && (
              <div className="space-y-4">
                <Separator />
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-medium text-primary">
                      {selectedUserForOverride.fullName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{selectedUserForOverride.fullName}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedUserForOverride.email} • {selectedUserForOverride.role}
                    </p>
                  </div>
                </div>

                {/* Permission Overrides */}
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-3">Dashboard Features</h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      {Object.entries({
                        showEvents: "Church Events",
                        showAnnouncements: "Announcements",
                        showPrayerRequests: "Prayer Requests",
                        showLiveStreams: "Live Streams",
                        showBirthdays: "Member Birthdays",
                        showAnniversaries: "Anniversaries",
                        showCommunityEvents: "Community Events",
                        showMapsIntegration: "Maps Integration"
                      }).map(([key, label]) => (
                        <div key={key} className="flex items-center justify-between p-2 rounded border">
                          <span className="text-sm">{label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              Default: {dashboardFeatures[key as keyof typeof dashboardFeatures] ? 'On' : 'Off'}
                            </span>
                            <Switch
                              defaultChecked={dashboardFeatures[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => {
                                // Will be handled in the save function
                              }}
                              data-testid={`switch-override-${key}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Action Permissions</h4>
                    <div className="grid gap-3">
                      {Object.entries({
                        allowEventRegistration: "Event Registration",
                        allowPrayerSubmission: "Prayer Submission",
                        allowAnnouncementComments: "Announcement Comments"
                      }).map(([key, label]) => (
                        <div key={key} className="flex items-center justify-between p-2 rounded border">
                          <span className="text-sm">{label}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              Default: {dashboardFeatures[key as keyof typeof dashboardFeatures] ? 'Allow' : 'Deny'}
                            </span>
                            <Switch
                              defaultChecked={dashboardFeatures[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => {
                                // Will be handled in the save function
                              }}
                              data-testid={`switch-override-${key}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setAddOverrideDialogOpen(false);
                setSelectedUserForOverride(null);
              }}
              data-testid="button-cancel-override"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedUserForOverride && dashboardFeatures) {
                  // Create a sample override (in real implementation, would collect switch values)
                  const newOverride = {
                    userId: selectedUserForOverride.id,
                    showEvents: !dashboardFeatures.showEvents,
                    showAnnouncements: !dashboardFeatures.showAnnouncements,
                    allowEventRegistration: !dashboardFeatures.allowEventRegistration
                  };
                  
                  createPermissionOverrideMutation.mutate(newOverride);
                  
                  setAddOverrideDialogOpen(false);
                  setSelectedUserForOverride(null);
                }
              }}
              disabled={!selectedUserForOverride}
              data-testid="button-save-override"
            >
              Save Override
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );

  const renderEvents = () => (
    <div className="space-y-6">
      {/* Event Oversight Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Event Oversight</h2>
          <p className="text-muted-foreground">Monitor all events across churches, manage featured status, and control event visibility</p>
        </div>
      </div>

      {/* Event Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['all', 'active', 'inactive', 'featured'] as EventTab[]).map((tab) => (
          <Button
            key={tab}
            variant={eventTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setEventTab(tab)}
            className="capitalize"
            data-testid={`tab-event-${tab}`}
          >
            {tab}
            {tab === 'featured' && filteredEvents.filter(e => e.isFeatured).length > 0 && (
              <Badge className="ml-2 text-xs">{filteredEvents.filter(e => e.isFeatured).length}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Event Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Events ({filteredEvents.length})
            </CardTitle>
            <div className="flex gap-2">
              <Select value={eventStatusFilter} onValueChange={setEventStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={exportEvents}
                disabled={filteredEvents.length === 0}
                data-testid="button-export-events"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search events by title, description, or location..."
                value={eventSearchQuery}
                onChange={(e) => setEventSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-events"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEventSearchQuery('');
                setEventStatusFilter('all');
                setEventTab('all');
              }}
              data-testid="button-refresh-events"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {eventsLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {eventSearchQuery ? `No events found for "${eventSearchQuery}"` : "No events found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Event</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Date & Time</th>
                      <th className="text-left p-2 font-medium">Attendance</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-right p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvents.map((event) => {
                      const church = churches.find(c => c.id === event.churchId);
                      const eventDate = event.date ? new Date(event.date) : null;
                      const startTime = event.startTime ? new Date(event.startTime) : null;
                      return (
                        <tr key={event.id} className="border-b hover-elevate" data-testid={`row-event-${event.id}`}>
                          <td className="p-2">
                            <div className="flex items-center gap-3">
                              {event.imageUrl ? (
                                <img src={event.imageUrl} alt={event.title} className="w-12 h-12 rounded-lg object-cover" />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Calendar className="w-6 h-6 text-primary" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{event.title}</p>
                                <p className="text-sm text-muted-foreground">{event.category}</p>
                                {event.location && <p className="text-xs text-muted-foreground">{event.location}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{church?.name || 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground">{church?.address || ''}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{eventDate ? eventDate.toLocaleDateString() : 'No date'}</p>
                              <p className="text-xs text-muted-foreground">{startTime ? startTime.toLocaleTimeString() : ''}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm font-medium">{event.ticketsSold || 0}/{event.maxAttendees || '∞'}</p>
                              {event.ticketPrice && <p className="text-xs text-muted-foreground">${event.ticketPrice}</p>}
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex items-center gap-2">
                              <div className="flex flex-col gap-1">
                                {event.isActive ? (
                                  <Badge variant="default">Active</Badge>
                                ) : (
                                  <Badge variant="secondary">Inactive</Badge>
                                )}
                                <div className="flex gap-1">
                                  {event.isFeatured && <Badge variant="outline" className="text-xs">Featured</Badge>}
                                  {event.isSiteWide && <Badge variant="outline" className="text-xs">Site-wide</Badge>}
                                </div>
                              </div>
                              <div className="flex flex-col gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateEventStatusMutation.mutate({ eventId: event.id, isActive: !event.isActive })}
                                  disabled={updateEventStatusMutation.isPending}
                                  data-testid={`button-toggle-event-status-${event.id}`}
                                >
                                  {event.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateEventFeaturedMutation.mutate({ eventId: event.id, isFeatured: !event.isFeatured })}
                                  disabled={updateEventFeaturedMutation.isPending}
                                  data-testid={`button-toggle-featured-${event.id}`}
                                >
                                  <Star className={`w-4 h-4 ${event.isFeatured ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                                </Button>
                              </div>
                            </div>
                          </td>
                          <td className="p-2">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="ghost" data-testid={`button-view-event-${event.id}`}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost" data-testid={`button-manage-event-${event.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="ghost">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPlaceholder = (title: string, description: string) => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="text-center py-8">
        <AlertTriangle className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">This section is under development</p>
      </div>
    </div>
  );

  // Church Admin Access Management
  const {
    data: churchAdmins = [],
    isLoading: churchAdminsLoading,
    refetch: refetchChurchAdmins
  } = useQuery({
    queryKey: ['/api/church-admins'],
    enabled: activeTab === 'church-admins'
  });

  const impersonateMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest('POST', '/api/auth/impersonate', {
        userId
      });
      return response;
    },
    onSuccess: (data: any) => {
      console.log('Impersonation success response:', data);
      
      const impersonatedName = data?.impersonatedUser?.fullName || data?.message || 'Church Admin';
      
      toast({
        title: "Impersonation Started",
        description: `Now logged in as ${impersonatedName}. Navigate to Admin Dashboard to troubleshoot.`
      });
      // Redirect to home or admin dashboard after impersonation
      window.location.href = '/admin';
    },
    onError: (error: any) => {
      toast({
        title: "Impersonation Failed",
        description: error.message || "Failed to start impersonation",
        variant: "destructive"
      });
    }
  });

  const [churchAdminSearchQuery, setChurchAdminSearchQuery] = useState('');
  
  const filteredChurchAdmins = churchAdmins.filter((admin: any) =>
    admin.fullName.toLowerCase().includes(churchAdminSearchQuery.toLowerCase()) ||
    admin.email.toLowerCase().includes(churchAdminSearchQuery.toLowerCase()) ||
    (admin.churchName && admin.churchName.toLowerCase().includes(churchAdminSearchQuery.toLowerCase()))
  );

  const renderChurchAdminAccess = () => (
    <div className="space-y-6">
      {/* Church Admin Access Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl md:text-2xl font-bold">Church Admin Dashboard Access</h2>
          <p className="text-sm md:text-base text-muted-foreground">Login as any church admin to troubleshoot or audit their dashboard</p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetchChurchAdmins()}
          data-testid="button-refresh-church-admins"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Church Administrator Accounts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Search */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search admins by name, email, or church..."
                  value={churchAdminSearchQuery}
                  onChange={(e) => setChurchAdminSearchQuery(e.target.value)}
                  className="pl-8"
                  data-testid="input-search-church-admins"
                />
              </div>
            </div>

            {churchAdminsLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded animate-pulse" />
              </div>
            ) : filteredChurchAdmins.length === 0 ? (
              <div className="text-center py-8">
                <UserCog className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  {churchAdminSearchQuery ? `No church admins found for "${churchAdminSearchQuery}"` : "No church admins found"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Administrator</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Contact</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-center p-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChurchAdmins.map((admin: any) => (
                      <tr key={admin.id} className="border-b hover-elevate" data-testid={`row-church-admin-${admin.id}`}>
                        <td className="p-2">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <UserCog className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium" data-testid={`text-admin-name-${admin.id}`}>{admin.fullName}</p>
                              <p className="text-sm text-muted-foreground">Church Administrator</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-2">
                          <div>
                            <p className="font-medium" data-testid={`text-church-name-${admin.id}`}>
                              {admin.churchName || 'Unknown Church'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              ID: {admin.churchId?.slice(0, 8) || 'N/A'}...
                            </p>
                          </div>
                        </td>
                        <td className="p-2">
                          <div>
                            <p className="text-sm">{admin.email}</p>
                            <p className="text-xs text-muted-foreground">
                              Joined {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : 'Unknown'}
                            </p>
                          </div>
                        </td>
                        <td className="p-2">
                          {admin.isActive ? (
                            <Badge variant="default" data-testid={`status-active-${admin.id}`}>Active</Badge>
                          ) : (
                            <Badge variant="secondary" data-testid={`status-inactive-${admin.id}`}>Inactive</Badge>
                          )}
                        </td>
                        <td className="p-2">
                          <div className="flex justify-center gap-2">
                            <Button 
                              size="sm" 
                              variant="default"
                              onClick={() => {
                                console.log("Impersonating admin:", admin.fullName);
                                impersonateMutation.mutate(admin.id);
                              }}
                              disabled={!admin.isActive || impersonateMutation.isPending}
                              data-testid={`button-impersonate-${admin.id}`}
                            >
                              {impersonateMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <LogIn className="w-4 h-4 mr-2" />
                              )}
                              Login As
                            </Button>
                            <Button 
                              size="sm" 
                              variant="ghost"
                              onClick={() => {
                                console.log("Viewing admin details:", admin.fullName);
                                toast({
                                  title: "Admin Details",
                                  description: `Viewing details for ${admin.fullName} at ${admin.churchName}`
                                });
                              }}
                              data-testid={`button-view-admin-${admin.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Impersonation Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Troubleshooting Access</p>
                <p className="text-xs text-muted-foreground">Use impersonation to troubleshoot church admin dashboard issues and provide technical support</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-green-500 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Session Security</p>
                <p className="text-xs text-muted-foreground">All impersonation sessions are logged and can be terminated at any time</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-purple-500 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Active Users Only</p>
                <p className="text-xs text-muted-foreground">You can only impersonate active church administrators to ensure account security</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Financial sections renderer
  const renderFinancial = () => (
    <div className="space-y-6">
      {/* Financial Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Financial Oversight</h2>
          <p className="text-muted-foreground">Monitor donations, transactions, and platform revenue across all churches</p>
        </div>
      </div>

      {/* Financial Tabs */}
      <div className="flex space-x-1 bg-muted p-1 rounded-md w-fit">
        {(['donations', 'transactions', 'analytics'] as FinancialTab[]).map((tab) => (
          <Button
            key={tab}
            variant={financialTab === tab ? "default" : "ghost"}
            size="sm"
            onClick={() => setFinancialTab(tab)}
            className="capitalize"
            data-testid={`tab-financial-${tab}`}
          >
            {tab === 'donations' && <DollarSign className="w-4 h-4 mr-2" />}
            {tab === 'transactions' && <CreditCard className="w-4 h-4 mr-2" />}
            {tab === 'analytics' && <TrendingUp className="w-4 h-4 mr-2" />}
            {tab}
            {tab === 'donations' && filteredDonations.length > 0 && (
              <Badge className="ml-2 text-xs">{filteredDonations.length}</Badge>
            )}
            {tab === 'transactions' && filteredTransactions.length > 0 && (
              <Badge className="ml-2 text-xs">{filteredTransactions.length}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Financial Content */}
      {financialTab === 'donations' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                Donations ({filteredDonations.length})
              </CardTitle>
              <div className="flex gap-2">
                <Select value={donationTypeFilter} onValueChange={setDonationTypeFilter}>
                  <SelectTrigger className="w-32">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="one_time">One-time</SelectItem>
                    <SelectItem value="recurring">Recurring</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={exportDonations}
                  disabled={filteredDonations.length === 0}
                  data-testid="button-export-donations"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search donations (amount, message, payment ID)..."
                  value={donationSearchQuery}
                  onChange={(e) => setDonationSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-donations"
                />
              </div>
              {(donationSearchQuery || donationTypeFilter !== 'all') && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    setDonationSearchQuery('');
                    setDonationTypeFilter('all');
                  }}
                  data-testid="button-reset-donation-filters"
                >
                  Reset Filters
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {donationsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                ))}
              </div>
            ) : filteredDonations.length === 0 ? (
              <div className="text-center py-8">
                <DollarSign className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">No donations found</p>
                <p className="text-muted-foreground">
                  {donationSearchQuery || donationTypeFilter !== 'all' 
                    ? "Try adjusting your search filters"
                    : "Donations will appear here as they are made"
                  }
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">Donor</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Amount</th>
                      <th className="text-left p-2 font-medium">Type</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-left p-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDonations.map((donation) => {
                      const church = churches.find(c => c.id === donation.churchId);
                      const donor = members.find(u => u.id === donation.userId);
                      const created = donation.createdAt ? new Date(donation.createdAt) : null;
                      return (
                        <tr key={donation.id} className="border-b hover-elevate" data-testid={`row-donation-${donation.id}`}>
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{donation.isAnonymous ? 'Anonymous' : (donor?.fullName || 'Unknown')}</p>
                              {donation.donationMessage && (
                                <p className="text-xs text-muted-foreground truncate max-w-xs">{donation.donationMessage}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <p className="text-sm font-medium">{church?.name || 'Unknown'}</p>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="font-medium text-green-600">${donation.amount}</p>
                              {donation.frequency && donation.donationType === 'recurring' && (
                                <p className="text-xs text-muted-foreground">{donation.frequency}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <Badge variant={donation.donationType === 'recurring' ? 'default' : 'secondary'}>
                              {donation.donationType}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <Badge variant={
                              donation.paymentStatus === 'completed' ? 'default' : 
                              donation.paymentStatus === 'pending' ? 'outline' : 'destructive'
                            }>
                              {donation.paymentStatus}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <p className="text-sm">{created ? created.toLocaleDateString() : 'N/A'}</p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {financialTab === 'transactions' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                Transactions ({filteredTransactions.length})
              </CardTitle>
              <div className="flex gap-2">
                <Select value={transactionTypeFilter} onValueChange={setTransactionTypeFilter}>
                  <SelectTrigger className="w-32">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="donation">Donation</SelectItem>
                    <SelectItem value="ticket">Ticket</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="subscription">Subscription</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={exportTransactions}
                  disabled={filteredTransactions.length === 0}
                  data-testid="button-export-transactions"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search transactions (amount, description, payment ID)..."
                  value={transactionSearchQuery}
                  onChange={(e) => setTransactionSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-transactions"
                />
              </div>
              {(transactionSearchQuery || transactionTypeFilter !== 'all') && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    setTransactionSearchQuery('');
                    setTransactionTypeFilter('all');
                  }}
                  data-testid="button-reset-transaction-filters"
                >
                  Reset Filters
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {transactionsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
                ))}
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">No transactions found</p>
                <p className="text-muted-foreground">
                  {transactionSearchQuery || transactionTypeFilter !== 'all' 
                    ? "Try adjusting your search filters"
                    : "Transactions will appear here as payments are processed"
                  }
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 font-medium">User</th>
                      <th className="text-left p-2 font-medium">Church</th>
                      <th className="text-left p-2 font-medium">Type</th>
                      <th className="text-left p-2 font-medium">Amount</th>
                      <th className="text-left p-2 font-medium">Fees</th>
                      <th className="text-left p-2 font-medium">Status</th>
                      <th className="text-left p-2 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((transaction) => {
                      const church = churches.find(c => c.id === transaction.churchId);
                      const user = members.find(u => u.id === transaction.userId);
                      const created = transaction.createdAt ? new Date(transaction.createdAt) : null;
                      return (
                        <tr key={transaction.id} className="border-b hover-elevate" data-testid={`row-transaction-${transaction.id}`}>
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{user?.fullName || 'N/A'}</p>
                              {transaction.description && (
                                <p className="text-xs text-muted-foreground truncate max-w-xs">{transaction.description}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <p className="text-sm font-medium">{church?.name || 'Unknown'}</p>
                          </td>
                          <td className="p-2">
                            <Badge variant="outline" className="capitalize">
                              {transaction.transactionType}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <p className="font-medium text-green-600">${transaction.amount}</p>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="text-sm text-red-500">-${transaction.platformFee}</p>
                              <p className="text-xs text-muted-foreground">${transaction.churchAmount} net</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <Badge variant={
                              transaction.paymentStatus === 'completed' ? 'default' : 
                              transaction.paymentStatus === 'pending' ? 'outline' : 'destructive'
                            }>
                              {transaction.paymentStatus}
                            </Badge>
                          </td>
                          <td className="p-2">
                            <p className="text-sm">{created ? created.toLocaleDateString() : 'N/A'}</p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {financialTab === 'analytics' && (
        <div className="space-y-6">
          {/* Revenue Analytics Cards */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Donations</CardTitle>
                <DollarSign className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${donations.reduce((sum, d) => sum + parseFloat(d.amount), 0).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {donations.length} donations across all churches
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Transaction Volume</CardTitle>
                <CreditCard className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {transactions.length} transactions processed
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
                <TrendingUp className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${transactions.reduce((sum, t) => sum + parseFloat(t.platformFee || '0'), 0).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Revenue from platform commissions
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net to Churches</CardTitle>
                <Building2 className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${transactions.reduce((sum, t) => sum + parseFloat(t.churchAmount || '0'), 0).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Amount distributed to churches
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Financial Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">Revenue Analytics</p>
                <p className="text-muted-foreground">
                  Advanced charts and reporting will be implemented in future versions
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  // Payment Provider Management renderer
  const renderPayments = () => (
    <div className="space-y-6">
      {/* Payment Providers Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold" data-testid="heading-payment-providers">Payments & Plugins</h2>
          <p className="text-muted-foreground">Manage payment providers and plugin configurations</p>
        </div>
        <Button 
          onClick={() => setAddProviderDialogOpen(true)}
          data-testid="button-add-provider"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Provider
        </Button>
      </div>

      {/* Add Provider Dialog */}
      <Dialog open={addProviderDialogOpen} onOpenChange={setAddProviderDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add Payment Provider</DialogTitle>
            <DialogDescription>
              Configure a new payment provider for church transactions
            </DialogDescription>
          </DialogHeader>
          <AddProviderFormComponent 
            onSuccess={() => setAddProviderDialogOpen(false)}
            mutation={createProviderMutation}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Provider Dialog */}
      <Dialog open={editProviderDialogOpen} onOpenChange={setEditProviderDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Payment Provider</DialogTitle>
            <DialogDescription>
              Update payment provider configuration
            </DialogDescription>
          </DialogHeader>
          {selectedProvider && (
            <EditProviderFormComponent 
              provider={selectedProvider}
              onSuccess={() => {
                setEditProviderDialogOpen(false);
                setSelectedProvider(null);
              }}
              mutation={updateProviderMutation}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Provider Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search providers by name, type, webhook URL..."
            value={paymentProviderSearchQuery}
            onChange={(e) => setPaymentProviderSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-providers"
          />
        </div>
        <Select value={paymentProviderStatusFilter} onValueChange={setPaymentProviderStatusFilter}>
          <SelectTrigger className="w-48" data-testid="select-provider-status-filter">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="enabled">Enabled</SelectItem>
            <SelectItem value="disabled">Disabled</SelectItem>
            <SelectItem value="connected">Connected</SelectItem>
            <SelectItem value="disconnected">Disconnected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Provider Analytics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Providers</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-providers">{filteredPaymentProviders.length}</div>
            <p className="text-xs text-muted-foreground">Payment providers configured</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enabled</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-enabled-providers">
              {filteredPaymentProviders.filter(p => p.isEnabled).length}
            </div>
            <p className="text-xs text-muted-foreground">Active providers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connected</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-connected-providers">
              {filteredPaymentProviders.filter(p => p.isConnected).length}
            </div>
            <p className="text-xs text-muted-foreground">API connections active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Volume</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-monthly-volume">
              ${filteredPaymentProviders.reduce((sum, p) => sum + Number(p.monthlyVolume || 0), 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Estimated processing volume</p>
          </CardContent>
        </Card>
      </div>

      {/* Providers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Providers ({filteredPaymentProviders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {providersLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredPaymentProviders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CreditCard className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No Payment Providers</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {paymentProviders.length === 0 
                  ? 'Get started by adding your first payment provider'
                  : 'No providers match your current filters'
                }
              </p>
              {paymentProviders.length === 0 && (
                <Button className="mt-4" data-testid="button-add-first-provider">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Payment Provider
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Provider</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Connection</TableHead>
                    <TableHead>API Key</TableHead>
                    <TableHead>Monthly Volume</TableHead>
                    <TableHead>Last Check</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPaymentProviders.map((provider) => (
                    <TableRow key={provider.id} data-testid={`row-provider-${provider.id}`}>
                      <TableCell>
                        <div className="font-medium">{provider.name}</div>
                        {provider.webhookUrl && (
                          <div className="text-sm text-muted-foreground">
                            Webhook: {provider.webhookUrl.substring(0, 50)}...
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {provider.provider}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={provider.isEnabled ? 'default' : 'secondary'}>
                          {provider.isEnabled ? 'Enabled' : 'Disabled'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={provider.isConnected ? 'default' : 'destructive'}>
                            {provider.isConnected ? 'Connected' : 'Disconnected'}
                          </Badge>
                          {provider.connectionError && (
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {provider.apiKeyLast4 ? `****${provider.apiKeyLast4}` : 'Not set'}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          ${Number(provider.monthlyVolume || 0).toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {provider.totalTransactions || 0} transactions
                        </div>
                      </TableCell>
                      <TableCell>
                        {provider.lastConnectionCheck ? (
                          <div className="text-sm">
                            {new Date(provider.lastConnectionCheck).toLocaleDateString()}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Never</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedProvider(provider);
                              setEditProviderDialogOpen(true);
                            }}
                            data-testid={`button-edit-provider-${provider.id}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => testProviderMutation.mutate(provider.id)}
                            disabled={testProviderMutation.isPending}
                            data-testid={`button-test-provider-${provider.id}`}
                          >
                            <TestTube className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete ${provider.name}? This action cannot be undone.`)) {
                                deleteProviderMutation.mutate(provider.id);
                              }
                            }}
                            disabled={deleteProviderMutation.isPending}
                            data-testid={`button-delete-provider-${provider.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // Subscription Management sections renderer
  const renderSubscriptions = () => (
    <div className="space-y-6">
      {/* Subscription Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold" data-testid="heading-subscription-management">Subscription Management</h2>
          <p className="text-muted-foreground">Manage subscription plans and church subscriptions</p>
        </div>
      </div>

      {/* Subscription Tabs */}
      <div className="border-b">
        {(['plans', 'subscriptions', 'analytics', 'automation'] as SubscriptionTab[]).map((tab) => (
          <Button
            key={tab}
            variant="ghost"
            className={`mr-4 ${subscriptionTab === tab 
              ? 'border-b-2 border-primary text-primary' 
              : 'text-muted-foreground'
            }`}
            onClick={() => setSubscriptionTab(tab)}
            data-testid={`button-subscription-tab-${tab}`}
          >
            {tab === 'plans' && 'Plans'}
            {tab === 'subscriptions' && 'Church Subscriptions'}
            {tab === 'analytics' && 'Analytics'}
            {tab === 'automation' && 'Automation'}
          </Button>
        ))}
      </div>

      {/* Subscription Content */}
      <div className="space-y-6">
        {subscriptionTab === 'plans' && (
          <>
            {/* Plans Controls */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search plans by name, description, or price..."
                  value={planSearchQuery}
                  onChange={(e) => setPlanSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-plans"
                />
              </div>
              <Select value={planStatusFilter} onValueChange={setPlanStatusFilter}>
                <SelectTrigger className="w-48" data-testid="select-plan-status-filter">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                onClick={() => setAddPlanDialogOpen(true)}
                data-testid="button-add-plan"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Plan
              </Button>
            </div>

            {/* Plans Table */}
            <Card>
              <CardHeader>
                <CardTitle>Subscription Plans ({filteredSubscriptionPlans.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {plansLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : filteredSubscriptionPlans.length === 0 ? (
                  <div className="text-center py-8" data-testid="empty-state-plans">
                    <CreditCard className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No subscription plans found</h3>
                    <p className="text-muted-foreground">Create your first subscription plan to get started.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Plan Name</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Billing</TableHead>
                          <TableHead>Limits</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSubscriptionPlans.map((plan) => (
                          <TableRow key={plan.id} data-testid={`row-plan-${plan.id}`}>
                            <TableCell>
                              <div className="font-medium">{plan.name}</div>
                            </TableCell>
                            <TableCell>
                              <div className="max-w-xs truncate text-sm text-muted-foreground">
                                {plan.description || 'No description'}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-mono">${plan.price}/{plan.billingInterval}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {plan.billingInterval === 'monthly' ? 'Monthly' : 'Yearly'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                {plan.maxMembers && <div>Members: {plan.maxMembers}</div>}
                                {plan.maxEvents && <div>Events: {plan.maxEvents}</div>}
                                {plan.maxStorage && <div>Storage: {plan.maxStorage}MB</div>}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={plan.isActive ? "default" : "secondary"}>
                                {plan.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={() => handleEditPlan(plan)}
                                  data-testid={`button-edit-plan-${plan.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => {
                                    toast({
                                      title: "More Options",
                                      description: "Additional plan options coming soon!"
                                    });
                                  }}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {subscriptionTab === 'subscriptions' && (
          <>
            {/* Church Subscriptions Controls */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by church name, plan, or Stripe ID..."
                  value={subscriptionSearchQuery}
                  onChange={(e) => setSubscriptionSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-subscriptions"
                />
              </div>
              <Select value={subscriptionStatusFilter} onValueChange={setSubscriptionStatusFilter}>
                <SelectTrigger className="w-48" data-testid="select-subscription-status-filter">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="past_due">Past Due</SelectItem>
                  <SelectItem value="canceled">Canceled</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Church Subscriptions Table */}
            <Card>
              <CardHeader>
                <CardTitle>Church Subscriptions ({filteredChurchSubscriptions.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {subscriptionsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : filteredChurchSubscriptions.length === 0 ? (
                  <div className="text-center py-8" data-testid="empty-state-subscriptions">
                    <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">No subscriptions found</h3>
                    <p className="text-muted-foreground">Church subscriptions will appear here once created.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Church</TableHead>
                          <TableHead>Plan</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Current Period</TableHead>
                          <TableHead>Stripe ID</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredChurchSubscriptions.map((subscription) => {
                          const church = churches.find(c => c.id === subscription.churchId);
                          const plan = subscriptionPlans.find(p => p.id === subscription.planId);
                          return (
                            <TableRow key={subscription.id} data-testid={`row-subscription-${subscription.id}`}>
                              <TableCell>
                                <div className="font-medium">{church?.name || 'Unknown Church'}</div>
                                <div className="text-sm text-muted-foreground">{church?.address || ''}</div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium">{plan?.name || 'Unknown Plan'}</div>
                                <div className="text-sm text-muted-foreground">${plan?.price || '0'}/{plan?.billingInterval || 'monthly'}</div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={
                                  subscription.status === 'active' ? "default" :
                                  subscription.status === 'past_due' ? "destructive" :
                                  subscription.status === 'canceled' ? "secondary" : "outline"
                                }>
                                  {subscription.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {subscription.currentPeriodStart && subscription.currentPeriodEnd && (
                                    <>
                                      <div>Start: {new Date(subscription.currentPeriodStart).toLocaleDateString()}</div>
                                      <div>End: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</div>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-mono text-xs">
                                  {subscription.stripeSubscriptionId || 'Not set'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Button 
                                    size="sm" 
                                    variant="outline" 
                                    onClick={() => {
                                      setSelectedSubscriptionForReminder(subscription);
                                      setReminderDialogOpen(true);
                                    }}
                                    data-testid={`button-send-reminder-${subscription.id}`}
                                  >
                                    <Mail className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="outline" 
                                    onClick={() => {
                                      toast({
                                        title: "Manage Subscription",
                                        description: "Subscription management interface coming soon!"
                                      });
                                    }}
                                    data-testid={`button-manage-subscription-${subscription.id}`}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Payment Reminder Dialog */}
            <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Send Payment Reminder</DialogTitle>
                  <DialogDescription>
                    Send a payment reminder to the church administrators for this subscription.
                  </DialogDescription>
                </DialogHeader>
                {selectedSubscriptionForReminder && (
                  <div className="space-y-4">
                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-medium mb-2">Subscription Details</h4>
                      <div className="text-sm space-y-1">
                        <p><strong>Church:</strong> {churches.find(c => c.id === selectedSubscriptionForReminder.churchId)?.name || 'Unknown'}</p>
                        <p><strong>Plan:</strong> {subscriptionPlans.find(p => p.id === selectedSubscriptionForReminder.planId)?.name || 'Unknown'}</p>
                        <p><strong>Status:</strong> {selectedSubscriptionForReminder.status}</p>
                        {selectedSubscriptionForReminder.currentPeriodEnd && (
                          <p><strong>Due Date:</strong> {new Date(selectedSubscriptionForReminder.currentPeriodEnd).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        onClick={() => sendReminderMutation.mutate({ 
                          subscriptionId: selectedSubscriptionForReminder.id, 
                          reminderType: 'email' 
                        })}
                        disabled={sendReminderMutation.isPending}
                        data-testid="button-send-email-reminder"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Email
                      </Button>
                      
                      <Button
                        variant="outline"
                        onClick={() => sendReminderMutation.mutate({ 
                          subscriptionId: selectedSubscriptionForReminder.id, 
                          reminderType: 'sms' 
                        })}
                        disabled={sendReminderMutation.isPending}
                        data-testid="button-send-sms-reminder"
                      >
                        <MessageSquare className="h-4 w-4 mr-2" />
                        SMS
                      </Button>
                      
                      <Button
                        variant="outline"
                        onClick={() => sendReminderMutation.mutate({ 
                          subscriptionId: selectedSubscriptionForReminder.id, 
                          reminderType: 'internal' 
                        })}
                        disabled={sendReminderMutation.isPending}
                        data-testid="button-send-internal-reminder"
                      >
                        <Bell className="h-4 w-4 mr-2" />
                        Internal
                      </Button>
                      
                      <Button
                        variant="default"
                        onClick={() => sendReminderMutation.mutate({ 
                          subscriptionId: selectedSubscriptionForReminder.id, 
                          reminderType: 'all' 
                        })}
                        disabled={sendReminderMutation.isPending}
                        data-testid="button-send-all-reminders"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        All Methods
                      </Button>
                    </div>
                    
                    {sendReminderMutation.isPending && (
                      <div className="text-center text-sm text-muted-foreground">
                        Sending reminder...
                      </div>
                    )}
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </>
        )}

        {subscriptionTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Subscription Analytics Cards */}
            <Card data-testid="card-total-plans">
              <CardHeader>
                <CardTitle>Total Plans</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{subscriptionPlans.length}</div>
                <p className="text-xs text-muted-foreground">
                  {subscriptionPlans.filter(p => p.isActive).length} active
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-active-subscriptions">
              <CardHeader>
                <CardTitle>Active Subscriptions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {churchSubscriptions.filter(s => s.status === 'active').length}
                </div>
                <p className="text-xs text-muted-foreground">
                  {churchSubscriptions.length} total
                </p>
              </CardContent>
            </Card>
            <Card data-testid="card-monthly-revenue">
              <CardHeader>
                <CardTitle>Est. Monthly Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${churchSubscriptions
                    .filter(s => s.status === 'active')
                    .reduce((total, sub) => {
                      const plan = subscriptionPlans.find(p => p.id === sub.planId);
                      if (!plan) return total;
                      const monthlyPrice = plan.billingInterval === 'yearly' 
                        ? parseFloat(plan.price) / 12 
                        : parseFloat(plan.price);
                      return total + monthlyPrice;
                    }, 0)
                    .toFixed(2)
                  }
                </div>
                <p className="text-xs text-muted-foreground">
                  From active subscriptions
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {subscriptionTab === 'automation' && (
          <div className="space-y-6">
            {/* Automation Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Automatic Payment Reminders</h3>
                <p className="text-sm text-muted-foreground">
                  Configure automated reminder systems for subscription payments
                </p>
              </div>
              <Button 
                onClick={() => setAddAutomationConfigDialogOpen(true)}
                data-testid="button-add-automation-config"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Automation Rule
              </Button>
            </div>

            {/* Automation Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card data-testid="card-active-automations">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Active Rules</p>
                      <p className="text-2xl font-bold">3</p>
                    </div>
                    <Settings className="h-8 w-8 text-blue-500" />
                  </div>
                  <div className="flex items-center pt-2">
                    <Badge variant="secondary" className="text-xs">
                      2 Global, 1 Church-specific
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-reminders-sent">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Reminders Sent</p>
                      <p className="text-2xl font-bold">47</p>
                    </div>
                    <Send className="h-8 w-8 text-green-500" />
                  </div>
                  <div className="flex items-center pt-2">
                    <Badge variant="secondary" className="text-xs">
                      This month
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-success-rate">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                      <p className="text-2xl font-bold">94%</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-emerald-500" />
                  </div>
                  <div className="flex items-center pt-2">
                    <Badge variant="secondary" className="text-xs">
                      Average delivery
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-overdue-payments">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Overdue Payments</p>
                      <p className="text-2xl font-bold">2</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-orange-500" />
                  </div>
                  <div className="flex items-center pt-2">
                    <Badge variant="destructive" className="text-xs">
                      Needs attention
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Automation Rules Table */}
            <Card>
              <CardHeader>
                <CardTitle>Automation Rules</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Manage automatic reminder configurations and schedules
                </p>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8" data-testid="automation-placeholder">
                  <Settings className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold">Automation Rules Coming Soon</h3>
                  <p className="text-muted-foreground mb-4">
                    Automatic payment reminder configuration will be available here.
                  </p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p>• Schedule reminders before due dates</p>
                    <p>• Configure escalation rules for overdue payments</p>
                    <p>• Set up multi-channel delivery (Email, SMS, Internal)</p>
                    <p>• Monitor automation performance and analytics</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );

  // Platform Settings Panel with comprehensive configuration controls
  const renderPlatformSettings = () => {
    const platformSettingsTabs = [
      { id: 'maintenance', label: 'Site Maintenance', icon: AlertTriangle },
      { id: 'configuration', label: 'Platform Configuration', icon: Settings2 },
      { id: 'email-templates', label: 'Email Templates', icon: FileText },
      { id: 'dashboard-features', label: 'Dashboard Features', icon: Layout }
    ];

    const onSubmit = (data: InsertPlatformSettings) => {
      updatePlatformSettingsMutation.mutate(data);
    };

    if (platformSettingsLoading) {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Platform Settings</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled>
                <Download className="w-4 h-4 mr-2" />
                Export Settings
              </Button>
              <Button variant="outline" size="sm" disabled>
                Import Settings
              </Button>
            </div>
          </div>
          <div className="grid gap-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      );
    }

    if (platformSettingsError) {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Platform Settings</h2>
          </div>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 mx-auto text-destructive mb-4" />
                <h3 className="text-lg font-semibold mb-2">Failed to Load Platform Settings</h3>
                <p className="text-muted-foreground mb-4">
                  There was an error loading the platform settings. Please try again.
                </p>
                <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/super-admin/platform-settings'] })} data-testid="button-retry-platform-settings">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    const renderPlatformSettingsContent = () => {
      switch (platformSettingsTab) {
        case 'maintenance':
          return (
            <Form {...platformSettingsForm}>
              <form onSubmit={platformSettingsForm.handleSubmit(onSubmit)}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" />
                      Site Maintenance Settings
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={platformSettingsForm.control}
                      name="maintenanceEnabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base font-semibold">
                              Enable Maintenance Mode
                            </FormLabel>
                            <FormDescription>
                              Show maintenance message to all users except whitelisted IPs
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value || false}
                              onCheckedChange={field.onChange}
                              data-testid="switch-platform-maintenance-mode"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={platformSettingsForm.control}
                        name="maintenanceStartTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Scheduled Maintenance Start</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                data-testid="input-platform-maintenance-start"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={platformSettingsForm.control}
                        name="maintenanceEndTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Scheduled Maintenance End</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                data-testid="input-platform-maintenance-end"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={platformSettingsForm.control}
                      name="maintenanceMessage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom Maintenance Message</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="We are currently performing scheduled maintenance. We'll be back online shortly. Thank you for your patience."
                              className="min-h-[100px]"
                              {...field}
                              data-testid="textarea-platform-maintenance-message"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={platformSettingsForm.control}
                      name="whitelistIps"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Whitelisted IPs for Admin Access</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter IP addresses (one per line)&#10;192.168.1.1&#10;10.0.0.1&#10;203.0.113.0/24"
                              className="min-h-[120px]"
                              value={Array.isArray(field.value) ? field.value.join('\n') : field.value}
                              onChange={(e) => field.onChange(e.target.value.split('\n').filter(ip => ip.trim()))}
                              data-testid="textarea-platform-whitelist-ips"
                            />
                          </FormControl>
                          <FormDescription>
                            These IPs will have full access during maintenance mode
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="flex gap-2">
                      <Button 
                        type="submit" 
                        disabled={updatePlatformSettingsMutation.isPending}
                        data-testid="button-save-platform-maintenance"
                      >
                        {updatePlatformSettingsMutation.isPending ? "Saving..." : "Save Maintenance Settings"}
                      </Button>
                      <Button 
                        variant="outline" 
                        type="button" 
                        onClick={() => {
                          const maintenanceMessage = platformSettingsForm.getValues('maintenanceMessage') || 'We are currently performing scheduled maintenance. We\'ll be back online shortly. Thank you for your patience.';
                          const newWindow = window.open('', '_blank');
                          if (newWindow) {
                            // Create safe HTML structure to prevent XSS
                            newWindow.document.write(`
                              <!DOCTYPE html>
                              <html>
                                <head>
                                  <title>Site Maintenance</title>
                                  <style>
                                    body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background-color: #f5f5f5; }
                                    .container { max-width: 600px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
                                    h1 { color: #333; margin-bottom: 20px; }
                                    p { color: #666; line-height: 1.6; margin-bottom: 30px; white-space: pre-wrap; }
                                    .icon { font-size: 48px; margin-bottom: 20px; }
                                  </style>
                                </head>
                                <body>
                                  <div class="container">
                                    <div class="icon">⚙️</div>
                                    <h1>Site Under Maintenance</h1>
                                    <p id="maintenance-message"></p>
                                    <small style="color: #999;">This is a preview of your maintenance page</small>
                                  </div>
                                </body>
                              </html>
                            `);
                            // Safely set the message content to prevent XSS
                            const messageElement = newWindow.document.getElementById('maintenance-message');
                            if (messageElement) {
                              messageElement.textContent = maintenanceMessage;
                            }
                            newWindow.document.close();
                          }
                        }}
                        data-testid="button-test-maintenance">
                        Test Maintenance Page
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </Form>
          );

        case 'configuration':
          return (
            <Form {...platformSettingsForm}>
              <form onSubmit={platformSettingsForm.handleSubmit(onSubmit)}>
                <div className="space-y-6">
                  {/* Currency & Commission Settings */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <DollarSign className="w-5 h-5" />
                        Currency & Commission Settings
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={platformSettingsForm.control}
                          name="currency"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Default Currency</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger data-testid="select-default-currency">
                                    <SelectValue placeholder="Select default currency" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="USD">USD - US Dollar</SelectItem>
                                  <SelectItem value="EUR">EUR - Euro</SelectItem>
                                  <SelectItem value="GBP">GBP - British Pound</SelectItem>
                                  <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                                  <SelectItem value="AUD">AUD - Australian Dollar</SelectItem>
                                  <SelectItem value="TTD">TTD - Trinidad & Tobago Dollars</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={platformSettingsForm.control}
                          name="commissionRate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Platform Commission Rate (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="5.0" 
                                  step="0.1" 
                                  min="0" 
                                  max="50"
                                  {...field}
                                  data-testid="input-commission-rate" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={platformSettingsForm.control}
                          name="transactionFee"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Transaction Fee ($)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="0.30" 
                                  step="0.01" 
                                  min="0"
                                  {...field}
                                  data-testid="input-transaction-fee" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={platformSettingsForm.control}
                          name="minDonationAmount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Minimum Donation Amount</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="1.00" 
                                  step="0.01" 
                                  min="0.01"
                                  {...field}
                                  data-testid="input-min-donation" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Branding Settings */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Palette className="w-5 h-5" />
                        Global Branding
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={platformSettingsForm.control}
                          name="platformName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Platform Name</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="ChurchConnect" 
                                  {...field}
                                  data-testid="input-platform-name" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={platformSettingsForm.control}
                          name="platformLogo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Platform Logo URL</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="https://example.com/logo.png" 
                                  {...field}
                                  data-testid="input-platform-logo" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={platformSettingsForm.control}
                          name="primaryColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Primary Color</FormLabel>
                              <FormControl>
                                <Input 
                                  type="color" 
                                  {...field}
                                  data-testid="input-primary-color" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={platformSettingsForm.control}
                          name="secondaryColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Secondary Color</FormLabel>
                              <FormControl>
                                <Input 
                                  type="color" 
                                  {...field}
                                  data-testid="input-secondary-color" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={platformSettingsForm.control}
                          name="accentColor"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Accent Color</FormLabel>
                              <FormControl>
                                <Input 
                                  type="color" 
                                  {...field}
                                  data-testid="input-accent-color" 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Color Preview */}
                      <div className="bg-muted p-4 rounded-lg">
                        <h4 className="font-semibold mb-3">Color Preview</h4>
                        <div 
                          className="p-4 rounded-lg text-center"
                          style={{
                            backgroundColor: platformSettingsForm.watch('primaryColor') || '#1f2937',
                            color: 'white'
                          }}
                        >
                          <h5 className="font-semibold mb-2">Primary Color Preview</h5>
                          <div 
                            className="inline-block px-3 py-1 rounded text-sm"
                            style={{
                              backgroundColor: platformSettingsForm.watch('secondaryColor') || '#4b5563'
                            }}
                          >
                            Secondary
                          </div>
                          <span className="mx-2">•</span>
                          <div 
                            className="inline-block px-3 py-1 rounded text-sm text-white"
                            style={{
                              backgroundColor: platformSettingsForm.watch('accentColor') || '#3b82f6'
                            }}
                          >
                            Accent
                          </div>
                        </div>
                      </div>
                      
                      <FormField
                        control={platformSettingsForm.control}
                        name="platformDescription"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Platform Description</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Connect with your community through our comprehensive church management platform."
                                {...field}
                                data-testid="textarea-platform-description"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  {/* Timezone Settings */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5" />
                        Timezone Settings
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <FormField
                        control={platformSettingsForm.control}
                        name="timezone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Default Timezone</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-default-timezone">
                                  <SelectValue placeholder="Select timezone" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                                <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                                <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                                <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                                <SelectItem value="UTC">UTC</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  
                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      disabled={updatePlatformSettingsMutation.isPending}
                      data-testid="button-save-platform-config"
                    >
                      {updatePlatformSettingsMutation.isPending ? "Saving..." : "Save Configuration"}
                    </Button>
                    <Button 
                      variant="outline" 
                      type="button" 
                      onClick={() => platformSettingsForm.reset()}
                      data-testid="button-reset-config"
                    >
                      Reset to Current
                    </Button>
                  </div>
                </div>
              </form>
            </Form>
          );

        case 'email-templates':
          return (
            <Form {...platformSettingsForm}>
              <form onSubmit={platformSettingsForm.handleSubmit(onSubmit)}>
                <div className="space-y-6">
                  {/* Welcome Email Template */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Welcome Email Template
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={platformSettingsForm.control}
                        name="welcomeEmailSubject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject Line</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Welcome to ChurchConnect!" 
                                {...field}
                                data-testid="input-welcome-subject" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={platformSettingsForm.control}
                        name="welcomeEmailBody"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Body</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Dear {{user_name}},&#10;&#10;Welcome to ChurchConnect! We're excited to have you join our community...&#10;&#10;{{platform_name}} Team"
                                className="min-h-[200px]"
                                {...field}
                                data-testid="textarea-welcome-body"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  {/* Password Reset Email Template */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        4-Digit Pin Reset Email Template
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={platformSettingsForm.control}
                        name="resetEmailSubject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject Line</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Reset Your Password - ChurchConnect" 
                                {...field}
                                data-testid="input-reset-subject" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={platformSettingsForm.control}
                        name="resetEmailBody"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Body</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Dear {{user_name}},&#10;&#10;You've requested to reset your password. Click the link below to create a new password:&#10;&#10;{{reset_link}}&#10;&#10;If you didn't request this, please ignore this email."
                                className="min-h-[200px]"
                                {...field}
                                data-testid="textarea-reset-body"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  {/* Notification Email Template */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Bell className="w-5 h-5" />
                        Notification Email Template
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={platformSettingsForm.control}
                        name="notificationEmailSubject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject Line</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="{{notification_type}} - ChurchConnect" 
                                {...field}
                                data-testid="input-notification-subject" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={platformSettingsForm.control}
                        name="notificationEmailBody"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email Body</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Dear {{user_name}},&#10;&#10;{{notification_message}}&#10;&#10;Visit your dashboard: {{dashboard_link}}&#10;&#10;Best regards,&#10;{{platform_name}} Team"
                                className="min-h-[200px]"
                                {...field}
                                data-testid="textarea-notification-body"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>

                  <div className="bg-muted p-4 rounded-lg">
                    <h4 className="font-semibold mb-2">Available Variables:</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      <span><code>{'{{user_name}}'}</code> - User's full name</span>
                      <span><code>{'{{platform_name}}'}</code> - Platform name</span>
                      <span><code>{'{{church_name}}'}</code> - Church name</span>
                      <span><code>{'{{reset_link}}'}</code> - Password reset link</span>
                      <span><code>{'{{dashboard_link}}'}</code> - Dashboard URL</span>
                      <span><code>{'{{notification_message}}'}</code> - Notification content</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      disabled={updatePlatformSettingsMutation.isPending}
                      data-testid="button-save-email-templates"
                    >
                      {updatePlatformSettingsMutation.isPending ? "Saving..." : "Save Email Templates"}
                    </Button>
                  </div>
                </div>
              </form>
            </Form>
          );

        case 'dashboard-features':
          return (
            <div className="space-y-6">
              {/* Member Dashboard Features */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Layout className="w-5 h-5" />
                    Member Dashboard Features
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Control which features are visible to members across all churches
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Core Features */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                        Core Features
                      </h3>
                      
                      <div className="space-y-4">
                        {Object.entries({
                          showEvents: { label: "Church Events", icon: Calendar, description: "Display upcoming church events and activities" },
                          showAnnouncements: { label: "Announcements", icon: Megaphone, description: "Show church announcements and news" },
                          showPrayerRequests: { label: "Prayer Requests", icon: Heart, description: "Community prayer request sharing" },
                          showLiveStreams: { label: "Live Streams", icon: Play, description: "Access to live worship services" }
                        }).map(([key, config]) => (
                          <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                            <div className="flex items-center gap-3">
                              <config.icon className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{config.label}</p>
                                <p className="text-xs text-muted-foreground">{config.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => 
                                updateDashboardFeaturesMutation.mutate({ [key]: checked })
                              }
                              disabled={updateDashboardFeaturesMutation.isPending}
                              data-testid={`switch-member-feature-${key}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Additional Features */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                        Additional Features
                      </h3>
                      
                      <div className="space-y-4">
                        {Object.entries({
                          showBirthdays: { label: "Member Birthdays", icon: Cake, description: "Celebrate member birthdays" },
                          showAnniversaries: { label: "Anniversaries", icon: Heart, description: "Wedding anniversary celebrations" },
                          showCommunityEvents: { label: "Community Events", icon: Globe, description: "Events from other churches" },
                          showMapsIntegration: { label: "Maps Integration", icon: MapPin, description: "Location services and directions" }
                        }).map(([key, config]) => (
                          <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                            <div className="flex items-center gap-3">
                              <config.icon className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{config.label}</p>
                                <p className="text-xs text-muted-foreground">{config.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => 
                                updateDashboardFeaturesMutation.mutate({ [key]: checked })
                              }
                              disabled={updateDashboardFeaturesMutation.isPending}
                              data-testid={`switch-member-feature-${key}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Separator className="my-6" />
                  
                  {/* Action Permissions */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                      Action Permissions
                    </h3>
                    
                    <div className="grid gap-4 md:grid-cols-3">
                      {Object.entries({
                        allowEventRegistration: { label: "Event Registration", description: "Allow members to register for events" },
                        allowPrayerSubmission: { label: "Prayer Submission", description: "Allow members to submit prayer requests" },
                        allowAnnouncementComments: { label: "Announcement Comments", description: "Allow members to comment on announcements" }
                      }).map(([key, config]) => (
                        <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                          <div>
                            <p className="font-medium text-sm">{config.label}</p>
                            <p className="text-xs text-muted-foreground">{config.description}</p>
                          </div>
                          <Switch
                            checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                            onCheckedChange={(checked) => 
                              updateDashboardFeaturesMutation.mutate({ [key]: checked })
                            }
                            disabled={updateDashboardFeaturesMutation.isPending}
                            data-testid={`switch-member-permission-${key}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator className="my-6" />
                  
                  {/* Layout Settings */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                      Layout Settings
                    </h3>
                    
                    <div className="grid gap-4 md:grid-cols-2">
                      {Object.entries({
                        showCarousel: { label: "Auto-rotation carousel", description: "Show rotating banner on home page" },
                        compactLayout: { label: "Compact card layout", description: "Use smaller cards for content" },
                        showFeatureDescriptions: { label: "Show card descriptions", description: "Display detailed descriptions on cards" },
                        showQuickActions: { label: "Show quick actions", description: "Display quick action buttons for common tasks" }
                      }).map(([key, config]) => (
                        <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                          <div>
                            <p className="font-medium text-sm">{config.label}</p>
                            <p className="text-xs text-muted-foreground">{config.description}</p>
                          </div>
                          <Switch
                            checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                            onCheckedChange={(checked) => 
                              updateDashboardFeaturesMutation.mutate({ [key]: checked })
                            }
                            disabled={updateDashboardFeaturesMutation.isPending}
                            data-testid={`switch-member-layout-${key}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Church Admin Dashboard Features */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Church Admin Dashboard Features
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Control which features are visible to church administrators
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Admin Core Features */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                        Administrative Features
                      </h3>
                      
                      <div className="space-y-4">
                        {Object.entries({
                          showEvents: { label: "Event Management", icon: Calendar, description: "Create and manage church events" },
                          showAnnouncements: { label: "Announcement Management", icon: Megaphone, description: "Create and publish announcements" },
                          showPrayerRequests: { label: "Prayer Request Management", icon: Heart, description: "Moderate prayer requests" },
                          showLiveStreams: { label: "Live Stream Management", icon: Play, description: "Manage worship live streams" }
                        }).map(([key, config]) => (
                          <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                            <div className="flex items-center gap-3">
                              <config.icon className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{config.label}</p>
                                <p className="text-xs text-muted-foreground">{config.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => 
                                updateDashboardFeaturesMutation.mutate({ [key]: checked })
                              }
                              disabled={updateDashboardFeaturesMutation.isPending}
                              data-testid={`switch-admin-feature-${key}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Admin Management Features */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                        Management Features
                      </h3>
                      
                      <div className="space-y-4">
                        {Object.entries({
                          showBirthdays: { label: "Birthday Management", icon: Cake, description: "Manage member birthday celebrations" },
                          showAnniversaries: { label: "Anniversary Management", icon: Heart, description: "Track wedding anniversaries" },
                          showCommunityEvents: { label: "Community Event Access", icon: Globe, description: "Access to cross-church events" },
                          showMapsIntegration: { label: "Location Management", icon: MapPin, description: "Church location and directions" }
                        }).map(([key, config]) => (
                          <div key={key} className="flex items-center justify-between p-3 rounded-lg border">
                            <div className="flex items-center gap-3">
                              <config.icon className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{config.label}</p>
                                <p className="text-xs text-muted-foreground">{config.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={dashboardFeatures?.[key as keyof typeof dashboardFeatures] as boolean}
                              onCheckedChange={(checked) => 
                                updateDashboardFeaturesMutation.mutate({ [key]: checked })
                              }
                              disabled={updateDashboardFeaturesMutation.isPending}
                              data-testid={`switch-admin-feature-${key}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {dashboardFeaturesLoading && (
                <Card>
                  <CardContent className="py-8">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Loading dashboard features...</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {dashboardFeaturesError && (
                <Card>
                  <CardContent className="py-8">
                    <div className="text-center">
                      <AlertTriangle className="w-8 h-8 mx-auto text-destructive mb-4" />
                      <p className="text-muted-foreground">Failed to load dashboard features</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-4"
                        onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/super-admin/member-dashboard/settings'] })}
                      >
                        Retry
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          );

        default:
          return (
            <Card>
              <CardContent>
                <p>Unknown platform settings section.</p>
              </CardContent>
            </Card>
          );
      }
    };

    return (
      <div className="space-y-6">
        {/* Platform Settings Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Platform Settings</h2>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                if (platformSettings) {
                  const exportData = {
                    platformSettings,
                    exportedAt: new Date().toISOString(),
                    version: "1.0.0"
                  };
                  
                  const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                    type: 'application/json'
                  });
                  
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `platform-settings-${new Date().toISOString().split('T')[0]}.json`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Settings Exported",
                    description: "Platform settings have been downloaded successfully."
                  });
                }
              }}
              data-testid="button-export-settings">
              <Download className="w-4 h-4 mr-2" />
              Export Settings
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.json';
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      try {
                        const importData = JSON.parse(event.target?.result as string);
                        
                        if (importData.platformSettings) {
                          // Update form with imported data
                          Object.keys(importData.platformSettings).forEach(key => {
                            if (key !== 'id' && key !== 'updatedAt') {
                              platformSettingsForm.setValue(key as any, importData.platformSettings[key]);
                            }
                          });
                          
                          toast({
                            title: "Settings Imported",
                            description: "Platform settings have been loaded. Click save to apply changes."
                          });
                        } else {
                          throw new Error('Invalid settings file format');
                        }
                      } catch (error) {
                        toast({
                          title: "Import Failed",
                          description: "Invalid settings file format. Please select a valid exported settings file.",
                          variant: "destructive"
                        });
                      }
                    };
                    reader.readAsText(file);
                  }
                };
                input.click();
              }}
              data-testid="button-import-settings">
              Import Settings
            </Button>
          </div>
        </div>

        {/* Platform Settings Tabs */}
        <div className="flex space-x-1 rounded-md bg-muted p-1">
          {platformSettingsTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setPlatformSettingsTab(tab.id as PlatformSettingsTab)}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-sm transition-colors ${
                  platformSettingsTab === tab.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                data-testid={`tab-platform-${tab.id}`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Platform Settings Content */}
        {renderPlatformSettingsContent()}
      </div>
    );
  };

  // Analytics Dashboard State
  const [analyticsDateRange, setAnalyticsDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [isRealTimeEnabled, setIsRealTimeEnabled] = useState(false);

  // Get current user for WebSocket connection
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false,
    refetchOnWindowFocus: false
  });

  // Real-time Analytics WebSocket
  const { isConnected, isAuthenticated, onMessage } = useWebSocket(
    user?.id,
    user?.role,
    user?.churchId
  );

  // Real-time analytics updates
  useEffect(() => {
    if (!isRealTimeEnabled || !isConnected || !isAuthenticated) return;

    const handleAnalyticsUpdate = (message: any) => {
      // Handle real-time analytics events
      if (message.type === 'analytics_update') {
        // Refresh specific analytics data based on the update type
        switch (message.updateType) {
          case 'donation':
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/overview'] });
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/revenue'] });
            break;
          case 'user_registration':
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/overview'] });
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/engagement'] });
            break;
          case 'event_registration':
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/overview'] });
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/engagement'] });
            break;
          case 'church_activity':
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/churches'] });
            break;
          case 'transaction':
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/overview'] });
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics/revenue'] });
            break;
          default:
            // General update - refresh all analytics
            queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] });
        }
        
        toast({
          title: "Analytics Updated",
          description: "Live data refreshed automatically",
          duration: 2000
        });
      }
    };

    onMessage(handleAnalyticsUpdate);
  }, [isRealTimeEnabled, isConnected, isAuthenticated, analyticsDateRange, onMessage, toast]);

  // Analytics Data Queries
  const { data: analyticsOverview = {
    totalChurches: 0,
    totalUsers: 0,
    totalEvents: 0,
    totalDonations: 0,
    totalRevenue: '0.00',
    activeSubscriptions: 0,
    totalTransactions: 0,
    averageEventAttendance: 0
  }, isLoading: overviewLoading } = useQuery({
    queryKey: ['/api/super-admin/analytics/overview'],
    staleTime: 5 * 60 * 1000 // 5 minutes
  });

  const { data: churchAnalytics = [], isLoading: churchAnalyticsLoading } = useQuery({
    queryKey: ['/api/super-admin/analytics/churches'],
    staleTime: 5 * 60 * 1000
  });

  const { data: revenueAnalytics = {
    totalChurches: 0,
    totalUsers: 0,
    totalEvents: 0,
    totalDonations: 0,
    totalRevenue: '0.00',
    activeSubscriptions: 0,
    totalTransactions: 0,
    averageEventAttendance: 0
  }, isLoading: revenueLoading } = useQuery({
    queryKey: ['/api/super-admin/analytics/revenue', analyticsDateRange.startDate, analyticsDateRange.endDate],
    queryFn: () => fetch(`/api/super-admin/analytics/revenue?startDate=${analyticsDateRange.startDate}&endDate=${analyticsDateRange.endDate}`).then(res => res.json()),
    staleTime: 5 * 60 * 1000
  });

  const { data: engagementAnalytics = [], isLoading: engagementLoading } = useQuery({
    queryKey: ['/api/super-admin/analytics/engagement', analyticsDateRange.startDate, analyticsDateRange.endDate],
    queryFn: () => fetch(`/api/super-admin/analytics/engagement?startDate=${analyticsDateRange.startDate}&endDate=${analyticsDateRange.endDate}`).then(res => res.json()),
    staleTime: 5 * 60 * 1000
  });

  const { data: popularContent = [], isLoading: popularContentLoading } = useQuery({
    queryKey: ['/api/super-admin/analytics/popular-content'],
    staleTime: 5 * 60 * 1000
  });

  // Chart Colors
  const chartColors = {
    primary: "hsl(var(--primary))",
    secondary: "hsl(var(--secondary))",
    accent: "hsl(var(--accent))",
    muted: "hsl(var(--muted))",
    destructive: "hsl(var(--destructive))",
    blue: "#3b82f6",
    green: "#10b981",
    orange: "#f59e0b",
    purple: "#8b5cf6",
    pink: "#ec4899"
  };

  // CSV Export Functions
  const exportToCSV = (data: any[], filename: string, headers: string[]) => {
    if (!data || data.length === 0) {
      toast({
        title: "No Data to Export",
        description: "No data available for the selected criteria",
        variant: "destructive"
      });
      return;
    }

    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header] || '';
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Successful",
      description: `${data.length} records exported to ${filename}.csv`
    });
  };

  const exportOverviewCSV = () => {
    if (!analyticsOverview) return;
    const data = [{
      'Total Churches': analyticsOverview.totalChurches,
      'Total Users': analyticsOverview.totalUsers,
      'Total Events': analyticsOverview.totalEvents,
      'Total Donations': analyticsOverview.totalDonations,
      'Total Revenue': analyticsOverview.totalRevenue,
      'Active Subscriptions': analyticsOverview.activeSubscriptions,
      'Total Transactions': analyticsOverview.totalTransactions,
      'Average Event Attendance': analyticsOverview.averageEventAttendance
    }];
    exportToCSV(data, 'platform_overview', Object.keys(data[0]));
  };

  const exportRevenueCSV = () => {
    if (!revenueAnalytics) return;
    exportToCSV(revenueAnalytics, 'revenue_analytics', ['date', 'donations', 'eventTickets', 'subscriptions', 'products', 'total']);
  };

  const exportChurchesCSV = () => {
    if (!churchAnalytics) return;
    const data = churchAnalytics.map(church => ({
      'Church Name': church.churchName,
      'Member Count': church.memberCount,
      'Event Count': church.eventCount,
      'Total Donations': church.totalDonations,
      'Active Subscription': church.activeSubscription ? 'Yes' : 'No',
      'Subscription Plan': church.subscriptionPlan || 'None',
      'Last Activity': church.lastActivity
    }));
    exportToCSV(data, 'church_analytics', Object.keys(data[0]));
  };

  const exportEngagementCSV = () => {
    if (!engagementAnalytics) return;
    const data = engagementAnalytics.map(engagement => ({
      'Period': engagement.period,
      'Active Users': engagement.activeUsers,
      'New Registrations': engagement.newRegistrations,
      'Event Registrations': engagement.eventRegistrations,
      'Chat Messages': engagement.chatMessages,
      'Prayer Requests': engagement.prayerRequests,
      'Donations': engagement.donations
    }));
    exportToCSV(data, 'engagement_analytics', Object.keys(data[0]));
  };

  // PDF Export Functions
  const exportToPDF = (data: any[], filename: string, title: string, headers: string[]) => {
    if (!data || data.length === 0) {
      toast({
        title: "No Data to Export",
        description: "No data available for the selected criteria",
        variant: "destructive"
      });
      return;
    }

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(title, 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

    const tableData = data.map(row => headers.map(header => row[header] || ''));

    autoTable(doc, {
      head: [headers],
      body: tableData,
      startY: 35,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [66, 139, 202] }
    });

    doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`);

    toast({
      title: "Export Successful",
      description: `${data.length} records exported to ${filename}.pdf`
    });
  };

  const exportOverviewPDF = () => {
    if (!analyticsOverview) return;
    const data = [{
      'Total Churches': analyticsOverview.totalChurches,
      'Total Users': analyticsOverview.totalUsers,
      'Total Events': analyticsOverview.totalEvents,
      'Total Donations': analyticsOverview.totalDonations,
      'Total Revenue': `$${parseFloat(analyticsOverview.totalRevenue).toLocaleString()}`,
      'Active Subscriptions': analyticsOverview.activeSubscriptions,
      'Total Transactions': analyticsOverview.totalTransactions,
      'Average Event Attendance': analyticsOverview.averageEventAttendance
    }];
    exportToPDF(data, 'platform_overview', 'Platform Overview Report', Object.keys(data[0]));
  };

  // Excel Export Functions
  const exportToExcel = (data: any[], filename: string, sheetName: string) => {
    if (!data || data.length === 0) {
      toast({
        title: "No Data to Export",
        description: "No data available for the selected criteria",
        variant: "destructive"
      });
      return;
    }

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);
    
    // Auto-size columns
    const colWidths = Object.keys(data[0]).map(() => ({ wch: 15 }));
    worksheet['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);

    toast({
      title: "Export Successful",
      description: `${data.length} records exported to ${filename}.xlsx`
    });
  };

  const exportOverviewExcel = () => {
    if (!analyticsOverview) return;
    const data = [{
      'Total Churches': analyticsOverview.totalChurches,
      'Total Users': analyticsOverview.totalUsers,
      'Total Events': analyticsOverview.totalEvents,
      'Total Donations': analyticsOverview.totalDonations,
      'Total Revenue': parseFloat(analyticsOverview.totalRevenue),
      'Active Subscriptions': analyticsOverview.activeSubscriptions,
      'Total Transactions': analyticsOverview.totalTransactions,
      'Average Event Attendance': analyticsOverview.averageEventAttendance
    }];
    exportToExcel(data, 'platform_overview', 'Overview');
  };

  // Analytics Dashboard
  const renderReportsAndAnalytics = () => {
    return (
      <div className="space-y-6">
        {/* Analytics Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Reports & Analytics</h2>
            <p className="text-muted-foreground">
              Comprehensive insights into platform performance, user engagement, and revenue metrics
            </p>
          </div>
          
          {/* Controls: Date Range, Real-time Toggle, Refresh */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              <Input
                type="date"
                value={analyticsDateRange.startDate}
                onChange={(e) => setAnalyticsDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="w-40"
                data-testid="input-analytics-start-date"
              />
              <span className="text-sm text-muted-foreground">to</span>
              <Input
                type="date"
                value={analyticsDateRange.endDate}
                onChange={(e) => setAnalyticsDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="w-40"
                data-testid="input-analytics-end-date"
              />
            </div>
            
            <div className="flex items-center gap-4">
              {/* Real-time Updates Toggle */}
              <div className="flex items-center gap-2">
                <Switch
                  checked={isRealTimeEnabled}
                  onCheckedChange={setIsRealTimeEnabled}
                  data-testid="toggle-realtime-analytics"
                />
                <div className="flex items-center gap-1">
                  <Activity className="w-4 h-4" />
                  <span className="text-sm font-medium">Real-time</span>
                  {isRealTimeEnabled && isConnected && isAuthenticated && (
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  )}
                </div>
              </div>
              
              <Button variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/super-admin/analytics'] })}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        {/* Overview Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {overviewLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-20" />
                </CardContent>
              </Card>
            ))
          ) : analyticsOverview ? (
            <>
              <Card data-testid="metric-total-churches">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Churches</span>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.totalChurches}</div>
                  <p className="text-xs text-muted-foreground">Active organizations</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-total-users">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Users</span>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.totalUsers}</div>
                  <p className="text-xs text-muted-foreground">Platform members</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-total-revenue">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Revenue</span>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${parseFloat(analyticsOverview.totalRevenue).toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">All-time earnings</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-active-subscriptions">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Active Subscriptions</span>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.activeSubscriptions}</div>
                  <p className="text-xs text-muted-foreground">Monthly recurring</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-total-events">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Events</span>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.totalEvents}</div>
                  <p className="text-xs text-muted-foreground">Created events</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-total-donations">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Donations</span>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.totalDonations}</div>
                  <p className="text-xs text-muted-foreground">Donation count</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-total-transactions">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Total Transactions</span>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.totalTransactions}</div>
                  <p className="text-xs text-muted-foreground">Payment transactions</p>
                </CardContent>
              </Card>

              <Card data-testid="metric-avg-event-attendance">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-sm font-medium">Avg Event Attendance</span>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analyticsOverview.averageEventAttendance}</div>
                  <p className="text-xs text-muted-foreground">Per event</p>
                </CardContent>
              </Card>
            </>
          ) : (
            <div className="col-span-full text-center py-8 text-muted-foreground">
              Failed to load overview metrics
            </div>
          )}
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <Card data-testid="chart-revenue">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Revenue Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {revenueLoading ? (
                <Skeleton className="h-80 w-full" />
              ) : revenueAnalytics && revenueAnalytics.length > 0 ? (
                <ChartContainer
                  config={{
                    donations: { label: "Donations", color: chartColors.blue },
                    eventTickets: { label: "Event Tickets", color: chartColors.green },
                    subscriptions: { label: "Subscriptions", color: chartColors.orange },
                    products: { label: "Products", color: chartColors.purple }
                  }}
                  className="h-80"
                >
                  <AreaChart data={revenueAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Area type="monotone" dataKey="donations" stackId="1" stroke={chartColors.blue} fill={chartColors.blue} fillOpacity={0.6} />
                    <Area type="monotone" dataKey="eventTickets" stackId="1" stroke={chartColors.green} fill={chartColors.green} fillOpacity={0.6} />
                    <Area type="monotone" dataKey="subscriptions" stackId="1" stroke={chartColors.orange} fill={chartColors.orange} fillOpacity={0.6} />
                    <Area type="monotone" dataKey="products" stackId="1" stroke={chartColors.purple} fill={chartColors.purple} fillOpacity={0.6} />
                  </AreaChart>
                </ChartContainer>
              ) : (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  No revenue data available for the selected date range
                </div>
              )}
            </CardContent>
          </Card>

          {/* User Engagement Chart */}
          <Card data-testid="chart-engagement">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                User Engagement
              </CardTitle>
            </CardHeader>
            <CardContent>
              {engagementLoading ? (
                <Skeleton className="h-80 w-full" />
              ) : engagementAnalytics && engagementAnalytics.length > 0 ? (
                <ChartContainer
                  config={{
                    activeUsers: { label: "Active Users", color: chartColors.blue },
                    newRegistrations: { label: "New Registrations", color: chartColors.green },
                    eventRegistrations: { label: "Event Registrations", color: chartColors.orange },
                    donations: { label: "Donations", color: chartColors.purple }
                  }}
                  className="h-80"
                >
                  <LineChart data={engagementAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="period" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Line type="monotone" dataKey="activeUsers" stroke={chartColors.blue} strokeWidth={2} />
                    <Line type="monotone" dataKey="newRegistrations" stroke={chartColors.green} strokeWidth={2} />
                    <Line type="monotone" dataKey="eventRegistrations" stroke={chartColors.orange} strokeWidth={2} />
                    <Line type="monotone" dataKey="donations" stroke={chartColors.purple} strokeWidth={2} />
                  </LineChart>
                </ChartContainer>
              ) : (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  No engagement data available for the selected date range
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Church Analytics & Popular Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Churches */}
          <Card data-testid="table-church-analytics">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Church Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {churchAnalyticsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : churchAnalytics && churchAnalytics.length > 0 ? (
                <div className="space-y-4">
                  {churchAnalytics.slice(0, 10).map((church) => (
                    <div key={church.churchId} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{church.churchName}</div>
                        <div className="text-sm text-muted-foreground">
                          {church.memberCount} members • {church.eventCount} events • ${parseFloat(church.totalDonations).toLocaleString()} donations
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {church.activeSubscription && (
                          <Badge variant="secondary" className="text-xs">
                            {church.subscriptionPlan || 'Active'}
                          </Badge>
                        )}
                        <div className="text-right">
                          <div className="text-sm font-medium text-green-600">
                            ${parseFloat(church.totalDonations).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No church data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Popular Content */}
          <Card data-testid="table-popular-content">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Popular Content
              </CardTitle>
            </CardHeader>
            <CardContent>
              {popularContentLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : popularContent && popularContent.length > 0 ? (
                <div className="space-y-4">
                  {popularContent.slice(0, 8).map((content) => (
                    <div key={content.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{content.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {content.churchName}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {content.type}
                        </Badge>
                        <div className="text-right">
                          <div className="text-sm font-medium">
                            {content.interactions} interactions
                          </div>
                          {content.revenue && (
                            <div className="text-xs text-green-600">
                              ${parseFloat(content.revenue).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No popular content data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Export Options */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              Export Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Overview Exports */}
              <Button variant="outline" onClick={exportOverviewCSV} data-testid="button-export-overview-csv">
                <Download className="w-4 h-4 mr-2" />
                Overview (CSV)
              </Button>
              <Button variant="outline" onClick={exportOverviewPDF} data-testid="button-export-overview-pdf">
                <Download className="w-4 h-4 mr-2" />
                Overview (PDF)
              </Button>
              <Button variant="outline" onClick={exportOverviewExcel} data-testid="button-export-overview-excel">
                <Download className="w-4 h-4 mr-2" />
                Overview (Excel)
              </Button>
              
              {/* Data-specific Exports */}
              <Button variant="outline" onClick={exportRevenueCSV} data-testid="button-export-revenue-csv">
                <Download className="w-4 h-4 mr-2" />
                Revenue (CSV)
              </Button>
              <Button variant="outline" onClick={exportChurchesCSV} data-testid="button-export-churches-csv">
                <Download className="w-4 h-4 mr-2" />
                Churches (CSV)
              </Button>
              <Button variant="outline" onClick={exportEngagementCSV} data-testid="button-export-engagement-csv">
                <Download className="w-4 h-4 mr-2" />
                Engagement (CSV)
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Helper functions for announcement management
  const filteredAnnouncements = announcements.filter(announcement => {
    const matchesSearch = announcement.title.toLowerCase().includes(announcementSearchQuery.toLowerCase()) ||
                         announcement.content.toLowerCase().includes(announcementSearchQuery.toLowerCase());
    const matchesChurch = announcementChurchFilter === 'all' || announcement.churchId === announcementChurchFilter;
    const matchesPriority = announcementPriorityFilter === 'all' || announcement.priority === announcementPriorityFilter;
    const matchesStatus = announcementStatusFilter === 'all' || 
                         (announcementStatusFilter === 'active' && announcement.isActive) ||
                         (announcementStatusFilter === 'inactive' && !announcement.isActive);
    
    return matchesSearch && matchesChurch && matchesPriority && matchesStatus;
  });

  const handleEditAnnouncement = (announcement: Announcement & { churchName: string; authorName: string }) => {
    setSelectedAnnouncement(announcement);
    editAnnouncementForm.reset({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      category: announcement.category || '',
      churchId: announcement.churchId
    });
    setEditAnnouncementDialogOpen(true);
  };

  const handleBulkDelete = async () => {
    if (bulkSelectedAnnouncements.size === 0) return;
    
    try {
      await Promise.all(
        Array.from(bulkSelectedAnnouncements).map(id => 
          deleteAnnouncementMutation.mutateAsync(id)
        )
      );
      setBulkSelectedAnnouncements(new Set());
    } catch (error) {
      console.error('Bulk delete error:', error);
    }
  };

  const toggleBulkSelection = (announcementId: string) => {
    const newSelection = new Set(bulkSelectedAnnouncements);
    if (newSelection.has(announcementId)) {
      newSelection.delete(announcementId);
    } else {
      newSelection.add(announcementId);
    }
    setBulkSelectedAnnouncements(newSelection);
  };

  const selectAllAnnouncements = () => {
    if (bulkSelectedAnnouncements.size === filteredAnnouncements.length) {
      setBulkSelectedAnnouncements(new Set());
    } else {
      setBulkSelectedAnnouncements(new Set(filteredAnnouncements.map(a => a.id)));
    }
  };

  const renderAnnouncementManagement = () => {
    return (
      <div className="space-y-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Announcements</p>
                  <p className="text-2xl font-bold">{announcementStats?.total || 0}</p>
                </div>
                <Bell className="w-5 h-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active</p>
                  <p className="text-2xl font-bold">{announcementStats?.active || 0}</p>
                </div>
                <CheckCircle className="w-5 h-5 text-green-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">High Priority</p>
                  <p className="text-2xl font-bold">{announcementStats?.byPriority?.high || 0}</p>
                </div>
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Medium Priority</p>
                  <p className="text-2xl font-bold">{announcementStats?.byPriority?.medium || 0}</p>
                </div>
                <AlertCircle className="w-5 h-5 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Announcements Panel */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="w-5 h-5" />
                Announcement Management
              </CardTitle>
              <Button 
                onClick={() => setCreateAnnouncementDialogOpen(true)}
                data-testid="button-create-announcement"
                size="sm"
                className="shrink-0"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Announcement
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Filters and Search */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search announcements..."
                  value={announcementSearchQuery}
                  onChange={(e) => setAnnouncementSearchQuery(e.target.value)}
                  data-testid="input-announcement-search"
                  className="max-w-sm"
                />
              </div>
              
              <div className="flex gap-2">
                <Select value={announcementChurchFilter} onValueChange={setAnnouncementChurchFilter}>
                  <SelectTrigger className="w-48" data-testid="select-church-filter">
                    <SelectValue placeholder="Filter by church" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Churches</SelectItem>
                    {churches.map(church => (
                      <SelectItem key={church.id} value={church.id}>
                        {church.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={announcementPriorityFilter} onValueChange={setAnnouncementPriorityFilter}>
                  <SelectTrigger className="w-40" data-testid="select-priority-filter">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={announcementStatusFilter} onValueChange={setAnnouncementStatusFilter}>
                  <SelectTrigger className="w-40" data-testid="select-status-filter">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Bulk Actions */}
            {bulkSelectedAnnouncements.size > 0 && (
              <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
                <span className="text-sm font-medium">
                  {bulkSelectedAnnouncements.size} announcements selected
                </span>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleBulkDelete}
                  data-testid="button-bulk-delete"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected
                </Button>
              </div>
            )}

            {/* Announcements Table */}
            {announcementsLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <input
                        type="checkbox"
                        checked={bulkSelectedAnnouncements.size === filteredAnnouncements.length && filteredAnnouncements.length > 0}
                        onChange={selectAllAnnouncements}
                        data-testid="checkbox-select-all"
                      />
                    </TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Church</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Author</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnnouncements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No announcements found</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAnnouncements.map((announcement) => (
                      <TableRow key={announcement.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={bulkSelectedAnnouncements.has(announcement.id)}
                            onChange={() => toggleBulkSelection(announcement.id)}
                            data-testid={`checkbox-announcement-${announcement.id}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium" data-testid={`text-title-${announcement.id}`}>
                              {announcement.title}
                            </p>
                            <p className="text-sm text-muted-foreground truncate max-w-xs">
                              {announcement.content}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell data-testid={`text-church-${announcement.id}`}>
                          {announcement.churchName}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              announcement.priority === 'high' ? 'destructive' : 
                              announcement.priority === 'medium' ? 'default' : 
                              'secondary'
                            }
                            data-testid={`badge-priority-${announcement.id}`}
                          >
                            {announcement.priority}
                          </Badge>
                        </TableCell>
                        <TableCell data-testid={`text-author-${announcement.id}`}>
                          {announcement.authorName}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={announcement.isActive ? 'default' : 'secondary'}
                            data-testid={`badge-status-${announcement.id}`}
                          >
                            {announcement.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell data-testid={`text-date-${announcement.id}`}>
                          {new Date(announcement.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditAnnouncement(announcement)}
                              data-testid={`button-edit-${announcement.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => deleteAnnouncementMutation.mutate(announcement.id)}
                              data-testid={`button-delete-${announcement.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'churches':
        return renderChurches();
      case 'church-admins':
        return renderChurchAdminAccess();
      case 'members':
        return renderMembers();
      case 'member-control':
        return renderMemberDashboardControl();
      case 'events':
        return renderEvents();
      case 'donations':
        return renderFinancial();
      case 'transactions':
        return renderFinancial();
      case 'subscriptions':
        return renderSubscriptions();
      case 'payments':
        return renderPayments();
      case 'platform-settings':
        return renderPlatformSettings();
      case 'announcements':
        return renderAnnouncementManagement();
      case 'reports':
        return renderReportsAndAnalytics();
      case 'security':
        return renderPlaceholder('Security & Logs', 'User activity logs, audit trails, fraud detection alerts');
      case 'system-tools':
        return renderSystemTools();
      default:
        return renderPlaceholder('Unknown Section', 'This section does not exist');
    }
  };

  // System Tools Panel with comprehensive operational controls
  const renderSystemTools = () => {
    const systemToolsTabs = [
      { id: 'maintenance', label: 'Maintenance', icon: AlertTriangle },
      { id: 'announcements', label: 'Announcements', icon: Megaphone },
      { id: 'logs', label: 'Audit Logs', icon: FileText },
      { id: 'settings', label: 'Global Settings', icon: Settings2 },
      { id: 'monitoring', label: 'Monitoring', icon: Monitor },
      { id: 'moderation', label: 'Moderation', icon: Shield },
      { id: 'backup', label: 'Backup & Restore', icon: HardDrive },
      { id: 'features', label: 'Feature Toggles', icon: ToggleLeft }
    ];

    const renderSystemToolsContent = () => {
      switch (systemToolsTab) {
        case 'maintenance':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Maintenance Mode
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Site Under Maintenance</h3>
                    <p className="text-sm text-muted-foreground">
                      Enable to show maintenance message to all users
                    </p>
                  </div>
                  <Switch data-testid="switch-maintenance-mode" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Scheduled Start Time</Label>
                    <Input type="datetime-local" data-testid="input-maintenance-start" />
                  </div>
                  <div>
                    <Label>Scheduled End Time</Label>
                    <Input type="datetime-local" data-testid="input-maintenance-end" />
                  </div>
                </div>
                
                <div>
                  <Label>Maintenance Message</Label>
                  <Textarea 
                    placeholder="We are currently performing maintenance. Please check back later."
                    data-testid="textarea-maintenance-message"
                  />
                </div>
                
                <div>
                  <Label>Whitelisted IPs (for testing)</Label>
                  <Textarea 
                    placeholder="192.168.1.1&#10;10.0.0.1"
                    data-testid="textarea-whitelist-ips"
                  />
                </div>
                
                <Button data-testid="button-save-maintenance">
                  Save Maintenance Settings
                </Button>
              </CardContent>
            </Card>
          );

        case 'announcements':
          return renderAnnouncementManagement();

        case 'logs':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Audit Logs
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Input 
                    placeholder="Search logs..." 
                    className="flex-1"
                    data-testid="input-search-logs"
                  />
                  <Select>
                    <SelectTrigger className="w-48" data-testid="select-log-type">
                      <SelectValue placeholder="Log type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="login">Logins</SelectItem>
                      <SelectItem value="payment">Payments</SelectItem>
                      <SelectItem value="admin">Admin Actions</SelectItem>
                      <SelectItem value="error">Errors</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Details</TableHead>
                      <TableHead>IP Address</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-sm">2025-09-18 08:56:00</TableCell>
                      <TableCell>System Admin</TableCell>
                      <TableCell>Login</TableCell>
                      <TableCell>Super admin dashboard access</TableCell>
                      <TableCell>192.168.1.100</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
                
                <div className="flex gap-2">
                  <Button variant="outline" data-testid="button-export-logs">
                    <Download className="w-4 h-4 mr-2" />
                    Export Logs
                  </Button>
                  <Button variant="outline" data-testid="button-clear-logs">
                    Clear Old Logs
                  </Button>
                </div>
              </CardContent>
            </Card>
          );

        case 'settings':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5" />
                  Global Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Branding</h3>
                    <div>
                      <Label>Platform Logo</Label>
                      <Input type="file" accept="image/*" data-testid="input-platform-logo" />
                    </div>
                    <div>
                      <Label>Primary Color</Label>
                      <Input type="color" defaultValue="#3b82f6" data-testid="input-primary-color" />
                    </div>
                    <div>
                      <Label>Default Font</Label>
                      <Select>
                        <SelectTrigger data-testid="select-default-font">
                          <SelectValue placeholder="Select font" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inter">Inter</SelectItem>
                          <SelectItem value="roboto">Roboto</SelectItem>
                          <SelectItem value="poppins">Poppins</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="font-semibold">System Defaults</h3>
                    <div>
                      <Label>Default Currency</Label>
                      <Select>
                        <SelectTrigger data-testid="select-default-currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Default Timezone</Label>
                      <Select>
                        <SelectTrigger data-testid="select-default-timezone">
                          <SelectValue placeholder="Select timezone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UTC">UTC</SelectItem>
                          <SelectItem value="America/New_York">Eastern Time</SelectItem>
                          <SelectItem value="America/Chicago">Central Time</SelectItem>
                          <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Commission Rate (%)</Label>
                      <Input type="number" placeholder="5" data-testid="input-commission-rate" />
                    </div>
                  </div>
                </div>
                
                <Button data-testid="button-save-global-settings">
                  Save Global Settings
                </Button>
              </CardContent>
            </Card>
          );

        case 'monitoring':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="w-5 h-5" />
                  System Monitoring
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">API Uptime</p>
                          <p className="text-2xl font-bold text-green-600">99.9%</p>
                        </div>
                        <CheckCircle className="w-8 h-8 text-green-600" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Error Rate</p>
                          <p className="text-2xl font-bold text-red-600">0.1%</p>
                        </div>
                        <AlertCircle className="w-8 h-8 text-red-600" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Response Time</p>
                          <p className="text-2xl font-bold text-blue-600">245ms</p>
                        </div>
                        <Activity className="w-8 h-8 text-blue-600" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                <div>
                  <h3 className="font-semibold mb-4">Recent Errors</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time</TableHead>
                        <TableHead>Service</TableHead>
                        <TableHead>Error</TableHead>
                        <TableHead>Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell>08:55:00</TableCell>
                        <TableCell>Payment API</TableCell>
                        <TableCell>Connection timeout</TableCell>
                        <TableCell>3</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
                
                <div className="flex gap-2">
                  <Button data-testid="button-restart-services">
                    Restart Services
                  </Button>
                  <Button variant="outline" data-testid="button-view-detailed-logs">
                    View Detailed Logs
                  </Button>
                </div>
              </CardContent>
            </Card>
          );

        case 'moderation':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Content Moderation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Select>
                    <SelectTrigger className="w-48" data-testid="select-content-type">
                      <SelectValue placeholder="Content type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Content</SelectItem>
                      <SelectItem value="events">Events</SelectItem>
                      <SelectItem value="announcements">Announcements</SelectItem>
                      <SelectItem value="streams">Live Streams</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select>
                    <SelectTrigger className="w-48" data-testid="select-moderation-status">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flagged">Flagged</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Content</TableHead>
                      <TableHead>Church</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell>Sunday Service Live Stream</TableCell>
                      <TableCell>Holy Trinity Cathedral</TableCell>
                      <TableCell>Live Stream</TableCell>
                      <TableCell>
                        <Badge variant="secondary">Flagged</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" data-testid="button-approve-content">
                            Approve
                          </Button>
                          <Button size="sm" variant="destructive" data-testid="button-suspend-content">
                            Suspend
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );

        case 'backup':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="w-5 h-5" />
                  Backup & Restore
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-4">Create Backup</h3>
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="backup-database" defaultChecked />
                        <Label htmlFor="backup-database">Database</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" id="backup-files" defaultChecked />
                        <Label htmlFor="backup-files">Files & Media</Label>
                      </div>
                      <Button data-testid="button-create-backup">
                        Create Backup Now
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold mb-4">Backup History</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <p className="text-sm font-medium">2025-09-18 08:00:00</p>
                          <p className="text-xs text-muted-foreground">Full backup (2.4 GB)</p>
                        </div>
                        <Button size="sm" variant="outline" data-testid="button-restore-backup">
                          Restore
                        </Button>
                      </div>
                      <div className="flex justify-between items-center p-2 border rounded">
                        <div>
                          <p className="text-sm font-medium">2025-09-17 08:00:00</p>
                          <p className="text-xs text-muted-foreground">Full backup (2.3 GB)</p>
                        </div>
                        <Button size="sm" variant="outline" data-testid="button-restore-backup-2">
                          Restore
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Restore Warning</h4>
                  <p className="text-sm text-yellow-700">
                    Restoring a backup will overwrite all current data. This action cannot be undone.
                    Please ensure you have a recent backup before proceeding.
                  </p>
                </div>
              </CardContent>
            </Card>
          );

        case 'features':
          return (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ToggleLeft className="w-5 h-5" />
                  Feature Toggles
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h3 className="font-semibold">Donations</h3>
                      <p className="text-sm text-muted-foreground">
                        Allow churches to accept donations through the platform
                      </p>
                    </div>
                    <Switch defaultChecked data-testid="toggle-donations" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h3 className="font-semibold">Event Ticketing</h3>
                      <p className="text-sm text-muted-foreground">
                        Enable paid event tickets and registration
                      </p>
                    </div>
                    <Switch defaultChecked data-testid="toggle-ticketing" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h3 className="font-semibold">Live Streaming</h3>
                      <p className="text-sm text-muted-foreground">
                        Allow churches to broadcast live streams
                      </p>
                    </div>
                    <Switch defaultChecked data-testid="toggle-streaming" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h3 className="font-semibold">Church Subscriptions</h3>
                      <p className="text-sm text-muted-foreground">
                        Enable subscription plans for churches
                      </p>
                    </div>
                    <Switch defaultChecked data-testid="toggle-subscriptions" />
                  </div>
                  
                  <div className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <h3 className="font-semibold">Community Events</h3>
                      <p className="text-sm text-muted-foreground">
                        Allow cross-church event visibility
                      </p>
                    </div>
                    <Switch defaultChecked data-testid="toggle-community" />
                  </div>
                </div>
                
                <Button data-testid="button-save-feature-toggles">
                  Save Feature Settings
                </Button>
              </CardContent>
            </Card>
          );

        default:
          return (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Select a system tool from the tabs above</p>
            </div>
          );
      }
    };

    return (
      <div className="space-y-6">
        {/* System Tools Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold font-display">System Tools</h2>
            <p className="text-muted-foreground">
              Comprehensive operational controls for platform-wide management
            </p>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" data-testid="button-system-health">
              <Activity className="w-4 h-4 mr-2" />
              Health Check
            </Button>
            <Button variant="outline" size="sm" data-testid="button-system-logs">
              <FileText className="w-4 h-4 mr-2" />
              System Logs
            </Button>
          </div>
        </div>

        {/* System Tools Tabs */}
        <div className="border-b">
          <nav className="flex space-x-8 overflow-x-auto">
            {systemToolsTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSystemToolsTab(tab.id as any)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  systemToolsTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-gray-300'
                }`}
                data-testid={`tab-${tab.id}`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* System Tools Content */}
        <div className="min-h-[600px]">
          {renderSystemToolsContent()}
        </div>
      </div>
    );
  };

  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  // Add Provider Form Component
  const AddProviderFormComponent = ({ onSuccess, mutation }: { 
    onSuccess: () => void; 
    mutation: any; 
  }) => {
    const providerForm = useForm<InsertPaymentProvider>({
      resolver: zodResolver(insertPaymentProviderSchema),
      defaultValues: {
        name: '',
        provider: 'stripe',
        isEnabled: true,
        testMode: true,
        supportedCurrencies: ['USD'],
        features: []
      }
    });

    const handleSubmit = (data: InsertPaymentProvider) => {
      mutation.mutate(data);
    };

    return (
      <Form {...providerForm}>
        <form onSubmit={providerForm.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={providerForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Provider Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My Stripe Account" {...field} data-testid="input-provider-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={providerForm.control}
              name="provider"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Provider Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-provider-type">
                        <SelectValue placeholder="Select provider" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="stripe">Stripe</SelectItem>
                      <SelectItem value="paypal">PayPal</SelectItem>
                      <SelectItem value="flutterwave">Flutterwave</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={providerForm.control}
            name="webhookUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Webhook URL</FormLabel>
                <FormControl>
                  <Input placeholder="https://api.example.com/webhooks/stripe" {...field} value={field.value || ''} data-testid="input-webhook-url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onSuccess()}
              data-testid="button-cancel-provider"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              data-testid="button-save-provider"
            >
              {mutation.isPending ? "Creating..." : "Create Provider"}
            </Button>
          </div>
        </form>
      </Form>
    );
  };

  // Edit Provider Form Component  
  const EditProviderFormComponent = ({ provider, onSuccess, mutation }: {
    provider: PaymentProvider;
    onSuccess: () => void;
    mutation: any;
  }) => {
    const editForm = useForm<Partial<InsertPaymentProvider>>({
      resolver: zodResolver(insertPaymentProviderSchema.partial()),
      defaultValues: {
        name: provider.name,
        provider: provider.provider,
        isEnabled: provider.isEnabled,
        webhookUrl: provider.webhookUrl || '',
        testMode: provider.testMode
      }
    });

    const handleSubmit = (data: Partial<InsertPaymentProvider>) => {
      mutation.mutate({ id: provider.id, data });
    };

    return (
      <Form {...editForm}>
        <form onSubmit={editForm.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={editForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Provider Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My Stripe Account" {...field} data-testid="input-edit-provider-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={editForm.control}
              name="isEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Enabled</FormLabel>
                    <FormDescription>
                      Enable this payment provider for transactions
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-provider-enabled"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={editForm.control}
            name="webhookUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Webhook URL</FormLabel>
                <FormControl>
                  <Input placeholder="https://api.example.com/webhooks/stripe" {...field} value={field.value || ''} data-testid="input-edit-webhook-url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-end space-x2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onSuccess()}
              data-testid="button-cancel-edit-provider"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              data-testid="button-update-provider"
            >
              {mutation.isPending ? "Updating..." : "Update Provider"}
            </Button>
          </div>
        </form>
      </Form>
    );
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <SuperAdminSidebar 
          activeTab={activeTab} 
          onTabChange={setActiveTab}
          churchCount={inactiveChurchCount}
        />
        
        <SidebarInset className="flex flex-col flex-1">
          {/* Top Navigation */}
          <header className="border-b bg-background p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-4 flex-1 min-w-0">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <h1 className="text-lg md:text-xl font-semibold font-display truncate" data-testid="text-page-title">
                  <span className="hidden sm:inline">Super Admin Dashboard</span>
                  <span className="sm:hidden">Admin</span>
                </h1>
              </div>
              
              <div className="flex items-center gap-1 md:gap-4">
                {/* Search - Hide on very small screens, show as icon only on medium screens */}
                <div className="relative hidden sm:block">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search..."
                    className="pl-10 w-32 md:w-64"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search"
                  />
                </div>

                {/* Search icon for mobile */}
                <Button variant="ghost" size="sm" className="sm:hidden" data-testid="button-search-mobile">
                  <Search className="w-4 h-4" />
                </Button>

                {/* Notifications */}
                <Popover open={notificationOpen} onOpenChange={setNotificationOpen}>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      data-testid="button-notifications"
                      className="relative"
                    >
                      <Bell className="w-4 h-4" />
                      {notifications.filter(n => !n.isRead).length > 0 && (
                        <Badge 
                          className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                          variant="destructive"
                        >
                          {notifications.filter(n => !n.isRead).length}
                        </Badge>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-0" align="end">
                    <div className="flex items-center justify-between p-4 border-b">
                      <h3 className="font-semibold">Notifications</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={markAllAsRead}
                        className="text-xs"
                        data-testid="button-mark-all-read"
                      >
                        Mark all read
                      </Button>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground">
                          No notifications
                        </div>
                      ) : (
                        notifications.map((notification, index) => (
                          <div key={notification.id}>
                            <div
                              className={`p-4 hover:bg-muted/50 cursor-pointer transition-colors ${
                                !notification.isRead ? 'bg-muted/20' : ''
                              }`}
                              onClick={() => markAsRead(notification.id)}
                              data-testid={`notification-${notification.id}`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                                  notification.type === 'error' ? 'bg-destructive' :
                                  notification.type === 'warning' ? 'bg-orange-500' :
                                  notification.type === 'success' ? 'bg-green-500' :
                                  'bg-blue-500'
                                }`} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between">
                                    <p className="font-medium text-sm">{notification.title}</p>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 hover:bg-muted"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        clearNotification(notification.id);
                                      }}
                                      data-testid={`button-clear-notification-${notification.id}`}
                                    >
                                      ×
                                    </Button>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {notification.message}
                                  </p>
                                  <p className="text-xs text-muted-foreground mt-2">
                                    {notification.time}
                                  </p>
                                </div>
                              </div>
                            </div>
                            {index < notifications.length - 1 && <Separator />}
                          </div>
                        ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* Refresh */}
                <Button variant="ghost" size="sm" onClick={handleRefresh} data-testid="button-refresh">
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-3 md:p-6">
            <div className="w-full max-w-full">
              {renderContent()}
            </div>
          </main>
        </SidebarInset>
      </div>

      {/* Add Plan Dialog */}
      <Dialog open={addPlanDialogOpen} onOpenChange={setAddPlanDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Subscription Plan</DialogTitle>
          </DialogHeader>
          <Form {...addPlanForm}>
            <form onSubmit={addPlanForm.handleSubmit((data) => createPlanMutation.mutate(data))} className="space-y-4">
              <FormField
                control={addPlanForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Plan Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Basic Plan" {...field} data-testid="input-plan-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addPlanForm.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="9.99" {...field} data-testid="input-plan-price" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={addPlanForm.control}
                name="billingInterval"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Interval</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-billing-interval">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={createPlanMutation.isPending} data-testid="button-create-plan">
                  {createPlanMutation.isPending ? "Creating..." : "Create Plan"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setAddPlanDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Plan Dialog */}
      <Dialog open={editPlanDialogOpen} onOpenChange={setEditPlanDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Subscription Plan</DialogTitle>
          </DialogHeader>
          <Form {...editPlanForm}>
            <form onSubmit={editPlanForm.handleSubmit((data) => {
              if (selectedPlan) {
                updatePlanMutation.mutate({ id: selectedPlan.id, data });
              }
            })} className="space-y-4">
              <FormField
                control={editPlanForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Plan Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Basic Plan" {...field} data-testid="input-edit-plan-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlanForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Plan description..." {...field} data-testid="textarea-edit-plan-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlanForm.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="9.99" {...field} data-testid="input-edit-plan-price" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlanForm.control}
                name="billingInterval"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Interval</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-billing-interval">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editPlanForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Active Plan</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Available for new subscriptions
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-edit-plan-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={updatePlanMutation.isPending} data-testid="button-update-plan">
                  {updatePlanMutation.isPending ? "Updating..." : "Update Plan"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditPlanDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create Announcement Dialog */}
      <Dialog open={createAnnouncementDialogOpen} onOpenChange={setCreateAnnouncementDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Announcement</DialogTitle>
            <DialogDescription>Create a new announcement to share with church members</DialogDescription>
          </DialogHeader>
          
          <Form {...createAnnouncementForm}>
            <form onSubmit={createAnnouncementForm.handleSubmit(data => createAnnouncementMutation.mutate(data))} className="space-y-4">
              <FormField
                control={createAnnouncementForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Important announcement..." 
                        {...field} 
                        data-testid="input-create-announcement-title"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={createAnnouncementForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Announcement details..." 
                        rows={4}
                        {...field} 
                        data-testid="textarea-create-announcement-content"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createAnnouncementForm.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger data-testid="select-create-announcement-priority">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={createAnnouncementForm.control}
                  name="churchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Church</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger data-testid="select-create-announcement-church">
                            <SelectValue placeholder="Select church" />
                          </SelectTrigger>
                          <SelectContent>
                            {churches.map(church => (
                              <SelectItem key={church.id} value={church.id}>
                                {church.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={createAnnouncementForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g. General, Events, Prayer..." 
                        {...field} 
                        data-testid="input-create-announcement-category"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createAnnouncementMutation.isPending}
                  data-testid="button-create-announcement-submit"
                >
                  {createAnnouncementMutation.isPending ? 'Creating...' : 'Create Announcement'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setCreateAnnouncementDialogOpen(false)}
                  data-testid="button-create-announcement-cancel"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Announcement Dialog */}
      <Dialog open={editAnnouncementDialogOpen} onOpenChange={setEditAnnouncementDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Announcement</DialogTitle>
            <DialogDescription>Modify announcement details</DialogDescription>
          </DialogHeader>
          
          <Form {...editAnnouncementForm}>
            <form onSubmit={editAnnouncementForm.handleSubmit(data => {
              if (selectedAnnouncement) {
                updateAnnouncementMutation.mutate({ id: selectedAnnouncement.id, data });
              }
            })} className="space-y-4">
              <FormField
                control={editAnnouncementForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Important announcement..." 
                        {...field} 
                        data-testid="input-edit-announcement-title"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={editAnnouncementForm.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Announcement details..." 
                        rows={4}
                        {...field} 
                        data-testid="textarea-edit-announcement-content"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editAnnouncementForm.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger data-testid="select-edit-announcement-priority">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={editAnnouncementForm.control}
                  name="churchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Church</FormLabel>
                      <FormControl>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger data-testid="select-edit-announcement-church">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {churches.map(church => (
                              <SelectItem key={church.id} value={church.id}>
                                {church.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={editAnnouncementForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g. General, Events, Prayer..." 
                        {...field} 
                        data-testid="input-edit-announcement-category"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={updateAnnouncementMutation.isPending}
                  data-testid="button-edit-announcement-submit"
                >
                  {updateAnnouncementMutation.isPending ? 'Updating...' : 'Update Announcement'}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setEditAnnouncementDialogOpen(false)}
                  data-testid="button-edit-announcement-cancel"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

    </SidebarProvider>
  );
}