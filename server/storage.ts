import {
  users,
  churches,
  events,
  eventRequests,
  prayerRequests,
  prayers,
  announcements,
  products,
  cartItems,
  chatRooms,
  chatMessages,
  chatRoomMembers,
  userPresence,
  eventRegistrations,
  donations,
  transactions,
  subscriptionPlans,
  churchSubscriptions,
  liveStreams,
  liveStreamViewers,
  milestones,
  tickets,
  accessLogs,
  userFavorites,
  type User,
  type UpsertUser,
  type Church,
  type InsertChurch,
  type Event,
  type InsertEvent,
  type EventRequest,
  type InsertEventRequest,
  type PrayerRequest,
  type InsertPrayerRequest,
  type Announcement,
  type InsertAnnouncement,
  type Product,
  type InsertProduct,
  type EventRegistration,
  type ChatRoom,
  type ChatMessage,
  type EnhancedChatRoom,
  type EnhancedChatMessage,
  type InsertChatRoom,
  type InsertChatMessage,
  type ChatRoomMember,
  type UserPresence,
  type CartItem,
  type LiveStream,
  type InsertLiveStream,
  type LiveStreamViewer,
  type Donation,
  type Transaction,
  type SubscriptionPlan,
  type ChurchSubscription,
  type InsertSubscriptionPlan,
  type InsertChurchSubscription,
  paymentProviders,
  type PaymentProvider,
  type InsertPaymentProvider,
  paymentReminders,
  type PaymentReminder,
  type InsertPaymentReminder,
  type Milestone,
  type InsertMilestone,
  type Ticket,
  type InsertTicket,
  type AccessLog,
  type InsertAccessLog,
  type UserFavorite,
  type InsertUserFavorite,
  platformSettings,
  type PlatformSettings,
  type InsertPlatformSettings,
  dashboardFeatureSettings,
  type DashboardFeatureSettings,
  type InsertDashboardFeatureSettings,
  userPermissionOverrides,
  type UserPermissionOverride,
  type InsertUserPermissionOverride,
  automaticReminderConfigs,
  automaticReminderExecutions,
  type AutomaticReminderConfig,
  type InsertAutomaticReminderConfig,
  type AutomaticReminderExecution,
  type InsertAutomaticReminderExecution,
  type AnalyticsOverview,
  type ChurchAnalytics,
  type RevenueAnalytics,
  type UserEngagementAnalytics,
  type PopularContent
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, count, sql, gte } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByFullNameAndChurch(fullName: string, churchId: string): Promise<User | undefined>;
  getUserByFullName(fullName: string): Promise<User | undefined>;
  updateUserPin(id: string, pin: string): Promise<User>;
  verifyUserPin(user: User, pin: string): Promise<boolean>;
  isUserChurchAdmin(userId: string): Promise<boolean>;
  isUserSuperAdmin(userId: string): Promise<boolean>;
  getAllUsers(): Promise<User[]>;
  getUsersByChurch(churchId: string): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserRole(userId: string, role: string): Promise<User | undefined>;
  updateUserStatus(userId: string, isActive: boolean): Promise<User | undefined>;
  deleteUser(userId: string): Promise<void>;

  // User favorites operations
  getUserFavorites(userId: string): Promise<UserFavorite[]>;
  getUserFavorite(userId: string, eventId: string): Promise<UserFavorite | undefined>;
  addUserFavorite(favorite: InsertUserFavorite): Promise<UserFavorite>;
  removeUserFavorite(userId: string, eventId: string): Promise<void>;

  // Church operations
  getAllChurches(): Promise<Church[]>;
  getAllChurchesAdmin(includeInactive: boolean): Promise<Church[]>;
  getChurch(id: string): Promise<Church | undefined>;
  createChurch(church: InsertChurch): Promise<Church>;
  updateChurchStatus(churchId: string, isActive: boolean): Promise<Church | undefined>;
  
  // Event operations
  getEventsByChurch(churchId: string): Promise<Event[]>;
  getAllEventsAdmin(): Promise<Event[]>; // Super Admin: Get all events across all churches
  getEvent(id: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, updates: Partial<Event>): Promise<Event>;
  getCommunityEvents(excludeChurchId: string): Promise<Event[]>;
  getFeaturedEvents(): Promise<Event[]>;
  registerForEvent(eventId: string, userId: string): Promise<EventRegistration>;
  registerForEventWithPayment(eventId: string, userId: string, paymentIntentId?: string, amountPaid?: number): Promise<EventRegistration>;
  getEventRegistrations(eventId: string): Promise<number>;
  getUserEventRegistration(eventId: string, userId: string): Promise<EventRegistration | undefined>;
  updateEventRegistrationPayment(registrationId: string, paymentIntentId: string, paymentStatus: 'pending' | 'completed' | 'failed', amountPaid?: number): Promise<EventRegistration>;
  confirmEventPayment(eventId: string, userId: string, paymentIntentId?: string): Promise<EventRegistration>;

  // Event request operations
  createEventRequest(eventRequest: InsertEventRequest): Promise<EventRequest>;
  getEventRequestsByChurch(churchId: string): Promise<EventRequest[]>;
  getEventRequest(id: string): Promise<EventRequest | undefined>;
  updateEventRequestStatus(id: string, status: string, reviewedBy: string, reviewNotes?: string): Promise<EventRequest>;

  // Prayer request operations
  getPrayerRequestsByChurch(churchId: string): Promise<PrayerRequest[]>;
  createPrayerRequest(prayerRequest: InsertPrayerRequest): Promise<PrayerRequest>;
  prayForRequest(prayerRequestId: string, userId: string): Promise<void>;
  getUserPrayerForRequest(prayerRequestId: string, userId: string): Promise<boolean>;

  // Announcement operations
  getAnnouncementsByChurch(churchId: string): Promise<Announcement[]>;
  createAnnouncement(announcement: InsertAnnouncement): Promise<Announcement>;
  
  // Super admin announcement operations
  getAllAnnouncements(): Promise<(Announcement & { churchName: string; authorName: string })[]>;
  updateAnnouncement(id: string, updates: Partial<InsertAnnouncement>): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;
  getAnnouncementStats(): Promise<{ total: number; active: number; byPriority: Record<string, number> }>;

  // Product operations
  getProductsByChurch(churchId: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  
  // Cart operations
  getCartItems(userId: string): Promise<CartItem[]>;
  addToCart(userId: string, productId: string, quantity?: number): Promise<CartItem>;
  removeFromCart(userId: string, productId: string): Promise<void>;

  // Enhanced Chat operations with role-based access
  getChatRoomsByChurch(churchId: string): Promise<ChatRoom[]>;
  getChatRoomsByRole(userId: string, userRole: string, churchId?: string): Promise<EnhancedChatRoom[]>;
  getChatMessages(chatRoomId: string): Promise<ChatMessage[]>;
  getEnhancedChatMessages(chatRoomId: string): Promise<EnhancedChatMessage[]>;
  createChatMessage(userId: string, chatRoomId: string, content: string): Promise<ChatMessage>;
  createEnhancedChatMessage(messageData: InsertChatMessage): Promise<EnhancedChatMessage>;
  
  // Chat room management
  createEnhancedChatRoom(roomData: InsertChatRoom): Promise<EnhancedChatRoom>;
  joinChatRoom(userId: string, chatRoomId: string): Promise<ChatRoomMember>;
  leaveChatRoom(userId: string, chatRoomId: string): Promise<void>;
  
  // User presence and typing indicators
  updateUserPresence(userId: string, chatRoomId: string, isOnline: boolean, isTyping?: boolean): Promise<UserPresence>;
  getChatRoomPresence(chatRoomId: string): Promise<UserPresence[]>;
  getTypingUsers(chatRoomId: string): Promise<UserPresence[]>;

  // Live stream operations
  getLiveStreamsByChurch(churchId: string): Promise<LiveStream[]>;
  getAllLiveStreams(): Promise<LiveStream[]>;
  getLiveStream(id: string): Promise<LiveStream | undefined>;
  createLiveStream(liveStream: InsertLiveStream): Promise<LiveStream>;
  updateLiveStream(id: string, updates: Partial<LiveStream>): Promise<LiveStream>;
  deleteLiveStream(id: string): Promise<void>;
  joinLiveStream(streamId: string, userId: string): Promise<void>;
  leaveLiveStream(streamId: string, userId: string): Promise<void>;
  getStreamViewerCount(streamId: string): Promise<number>;

  // Financial operations
  getAllDonations(): Promise<Donation[]>;
  getAllTransactions(): Promise<Transaction[]>;
  getDonationsByChurch(churchId: string): Promise<Donation[]>;
  getTransactionsByChurch(churchId: string): Promise<Transaction[]>;
  
  // Subscription management operations
  getAllSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlan(planId: string): Promise<SubscriptionPlan | undefined>;
  getAllChurchSubscriptions(): Promise<ChurchSubscription[]>;
  getChurchSubscription(subscriptionId: string): Promise<ChurchSubscription | undefined>;
  getChurchAdmins(churchId: string): Promise<User[]>;
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  updateSubscriptionPlan(planId: string, updates: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan>;
  deleteSubscriptionPlan(planId: string): Promise<void>;
  updateChurchSubscription(subscriptionId: string, updates: Partial<InsertChurchSubscription>): Promise<ChurchSubscription>;

  // Payment provider operations
  getAllPaymentProviders(): Promise<PaymentProvider[]>;
  getPaymentProvider(id: string): Promise<PaymentProvider | undefined>;
  createPaymentProvider(provider: InsertPaymentProvider): Promise<PaymentProvider>;
  updatePaymentProvider(id: string, updates: Partial<InsertPaymentProvider>): Promise<PaymentProvider>;
  deletePaymentProvider(id: string): Promise<void>;
  testPaymentProviderConnection(id: string): Promise<boolean>;

  // Payment reminder operations
  getAllPaymentReminders(): Promise<PaymentReminder[]>;
  getPaymentRemindersByChurch(churchId: string): Promise<PaymentReminder[]>;
  getPaymentReminder(id: string): Promise<PaymentReminder | undefined>;
  createPaymentReminder(reminder: InsertPaymentReminder): Promise<PaymentReminder>;
  updatePaymentReminder(id: string, updates: Partial<InsertPaymentReminder>): Promise<PaymentReminder>;
  deletePaymentReminder(id: string): Promise<void>;
  markReminderSent(id: string, type: 'email' | 'sms'): Promise<PaymentReminder>;
  getOverduePaymentReminders(churchId?: string): Promise<PaymentReminder[]>;

  // Automatic reminder configuration operations
  getAllAutomaticReminderConfigs(): Promise<AutomaticReminderConfig[]>;
  getAutomaticReminderConfigsByChurch(churchId: string): Promise<AutomaticReminderConfig[]>;
  getAutomaticReminderConfig(id: string): Promise<AutomaticReminderConfig | undefined>;
  createAutomaticReminderConfig(config: InsertAutomaticReminderConfig): Promise<AutomaticReminderConfig>;
  updateAutomaticReminderConfig(id: string, updates: Partial<InsertAutomaticReminderConfig>): Promise<AutomaticReminderConfig>;
  deleteAutomaticReminderConfig(id: string): Promise<void>;
  toggleAutomaticReminderConfig(id: string, isEnabled: boolean): Promise<AutomaticReminderConfig>;

  // Automatic reminder execution operations
  getAllAutomaticReminderExecutions(): Promise<AutomaticReminderExecution[]>;
  getAutomaticReminderExecutionsByConfig(configId: string): Promise<AutomaticReminderExecution[]>;
  getAutomaticReminderExecution(id: string): Promise<AutomaticReminderExecution | undefined>;
  createAutomaticReminderExecution(execution: InsertAutomaticReminderExecution): Promise<AutomaticReminderExecution>;
  updateAutomaticReminderExecution(id: string, updates: Partial<InsertAutomaticReminderExecution>): Promise<AutomaticReminderExecution>;

  // Analytics operations (Super Admin)
  getAnalyticsOverview(): Promise<AnalyticsOverview>;
  getGlobalAnalytics(): Promise<any>;
  getGlobalActivity(): Promise<any>;
  getChurchAnalytics(): Promise<ChurchAnalytics[]>;
  getRevenueAnalytics(startDate: string, endDate: string): Promise<RevenueAnalytics[]>;
  getUserEngagementAnalytics(startDate: string, endDate: string): Promise<UserEngagementAnalytics[]>;
  getPopularContent(): Promise<PopularContent[]>;

  // Church-specific analytics (Church Admin)
  getChurchSpecificAnalytics(churchId: string): Promise<any>;
  getChurchActivityTimeline(churchId: string, days?: number): Promise<any[]>;
  getChurchMemberGrowth(churchId: string, months?: number): Promise<any[]>;
  getChurchEventAnalytics(churchId: string): Promise<any[]>;

  // Birthday & Anniversary Management
  getMilestonesByChurch(churchId: string): Promise<Milestone[]>;
  createMilestone(milestone: InsertMilestone): Promise<Milestone>;
  updateMilestone(id: string, milestone: Partial<InsertMilestone>): Promise<Milestone | undefined>;
  deleteMilestone(id: string): Promise<boolean>;
  getUpcomingBirthdays(churchId: string, days: number): Promise<User[]>;
  getUpcomingAnniversaries(churchId: string, days: number): Promise<User[]>;
  updateUserProfile(id: string, updates: { dateOfBirth?: Date; anniversaryDate?: Date; spouse?: string }): Promise<User | undefined>;
  updateUserSettings(id: string, settings: { 
    emailNotifications?: boolean; 
    pushNotifications?: boolean; 
    eventNotifications?: boolean; 
    birthdayNotifications?: boolean; 
    anniversaryNotifications?: boolean; 
    theme?: string; 
    calendarSyncEnabled?: boolean; 
  }): Promise<User | undefined>;

  // Ticket Management
  getAllTickets(): Promise<Ticket[]>;
  getTicketsByChurch(churchId: string): Promise<Ticket[]>;
  getTicketsByUser(userId: string): Promise<Ticket[]>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: string, ticket: Partial<InsertTicket>): Promise<Ticket | undefined>;
  deleteTicket(id: string): Promise<boolean>;

  // Access Management & Admin Dashboard Access
  logAdminAccess(log: InsertAccessLog): Promise<AccessLog>;
  getAccessLogs(adminUserId?: string, churchId?: string): Promise<AccessLog[]>;
  canAccessChurch(adminUserId: string, targetChurchId: string): Promise<boolean>;

  // Platform Settings operations
  getPlatformSettings(): Promise<PlatformSettings>;
  updatePlatformSettings(settings: Partial<InsertPlatformSettings>): Promise<PlatformSettings>;

  // Dashboard feature settings operations
  getDashboardFeatureSettings(): Promise<DashboardFeatureSettings>;
  updateDashboardFeatureSettings(settings: Partial<InsertDashboardFeatureSettings>): Promise<DashboardFeatureSettings>;

  // User permission override operations
  getUserPermissionOverride(userId: string): Promise<UserPermissionOverride | undefined>;
  getAllUserPermissionOverrides(): Promise<UserPermissionOverride[]>;
  createUserPermissionOverride(override: InsertUserPermissionOverride): Promise<UserPermissionOverride>;
  updateUserPermissionOverride(userId: string, override: Partial<InsertUserPermissionOverride>): Promise<UserPermissionOverride>;
  deleteUserPermissionOverride(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Hash PIN if provided
    if (userData.pin) {
      userData.pin = await bcrypt.hash(userData.pin, 10);
    }
    
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByFullNameAndChurch(fullName: string, churchId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.fullName, fullName), eq(users.churchId, churchId)));
    return user;
  }

  async getUserByFullName(fullName: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.fullName, fullName));
    return user;
  }

  async getAllChurchAdmins(): Promise<(User & { churchName?: string })[]> {
    const churchAdmins = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        fullName: users.fullName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        churchId: users.churchId,
        pin: users.pin,
        stripeCustomerId: users.stripeCustomerId,
        stripeSubscriptionId: users.stripeSubscriptionId,
        dateOfBirth: users.dateOfBirth,
        anniversaryDate: users.anniversaryDate,
        spouse: users.spouse,
        emailNotifications: users.emailNotifications,
        pushNotifications: users.pushNotifications,
        eventNotifications: users.eventNotifications,
        birthdayNotifications: users.birthdayNotifications,
        anniversaryNotifications: users.anniversaryNotifications,
        theme: users.theme,
        calendarSyncEnabled: users.calendarSyncEnabled,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        churchName: churches.name
      })
      .from(users)
      .leftJoin(churches, eq(users.churchId, churches.id))
      .where(eq(users.role, 'churchAdmin'))
      .orderBy(users.createdAt);
    return churchAdmins;
  }

  async updateUserPin(id: string, pin: string): Promise<User> {
    const hashedPin = await bcrypt.hash(pin, 10);
    const [user] = await db
      .update(users)
      .set({ pin: hashedPin, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async verifyUserPin(user: User, pin: string): Promise<boolean> {
    if (!user.pin) return false;
    return await bcrypt.compare(pin, user.pin);
  }

  async isUserChurchAdmin(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    return user?.role === 'churchAdmin' || user?.role === 'superAdmin' || false;
  }

  async isUserSuperAdmin(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    return user?.role === 'superAdmin' || false;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, role: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ role: role as any, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserStatus(userId: string, isActive: boolean): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getUsersByChurch(churchId: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.churchId, churchId))
      .orderBy(desc(users.createdAt));
  }

  async createUser(user: InsertUser): Promise<User> {
    const hashedPin = user.pin ? await bcrypt.hash(user.pin, 10) : null;
    const [newUser] = await db
      .insert(users)
      .values({
        ...user,
        pin: hashedPin,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return newUser;
  }

  async deleteUser(userId: string): Promise<void> {
    await db.delete(users).where(eq(users.id, userId));
  }

  // User favorites operations
  async getUserFavorites(userId: string): Promise<UserFavorite[]> {
    return await db
      .select()
      .from(userFavorites)
      .where(eq(userFavorites.userId, userId))
      .orderBy(desc(userFavorites.createdAt));
  }

  async getUserFavorite(userId: string, eventId: string): Promise<UserFavorite | undefined> {
    const [favorite] = await db
      .select()
      .from(userFavorites)
      .where(and(eq(userFavorites.userId, userId), eq(userFavorites.eventId, eventId)));
    return favorite;
  }

  async addUserFavorite(favoriteData: InsertUserFavorite): Promise<UserFavorite> {
    const [favorite] = await db
      .insert(userFavorites)
      .values(favoriteData)
      .returning();
    return favorite;
  }

  async removeUserFavorite(userId: string, eventId: string): Promise<void> {
    await db
      .delete(userFavorites)
      .where(and(eq(userFavorites.userId, userId), eq(userFavorites.eventId, eventId)));
  }

  // Church operations
  async getAllChurches(): Promise<Church[]> {
    return await db.select().from(churches).where(eq(churches.isActive, true));
  }

  async getAllChurchesAdmin(includeInactive: boolean): Promise<Church[]> {
    if (includeInactive) {
      return await db.select().from(churches).orderBy(desc(churches.createdAt));
    } else {
      return await db.select().from(churches).where(eq(churches.isActive, true)).orderBy(desc(churches.createdAt));
    }
  }

  async getChurch(id: string): Promise<Church | undefined> {
    const [church] = await db.select().from(churches).where(eq(churches.id, id));
    return church;
  }

  async createChurch(churchData: InsertChurch): Promise<Church> {
    const [church] = await db.insert(churches).values(churchData).returning();
    return church;
  }

  async updateChurchStatus(churchId: string, isActive: boolean): Promise<Church | undefined> {
    const [church] = await db
      .update(churches)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(churches.id, churchId))
      .returning();
    return church;
  }

  // Event operations
  async getEventsByChurch(churchId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(eq(events.churchId, churchId), eq(events.isActive, true)))
      .orderBy(desc(events.startTime));
  }

  async getAllEventsAdmin(): Promise<Event[]> {
    // Super Admin: Get all events across all churches (including inactive)
    return await db
      .select()
      .from(events)
      .orderBy(desc(events.startTime));
  }

  async getEvent(id: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async createEvent(eventData: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(eventData).returning();
    return event;
  }

  async updateEvent(id: string, updates: Partial<Event>): Promise<Event> {
    const [event] = await db
      .update(events)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return event;
  }

  async getCommunityEvents(excludeChurchId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(
        eq(events.isActive, true),
        eq(events.isSiteWide, true),
        sql`${events.churchId} != ${excludeChurchId}` // Exclude user's own church
      ))
      .orderBy(desc(events.startTime))
      .limit(10); // Limit to prevent overwhelming display
  }

  async getFeaturedEvents(): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(
        eq(events.isActive, true),
        eq(events.isFeatured, true)
      ))
      .orderBy(desc(events.startTime))
      .limit(8); // Limit for carousel display
  }

  async registerForEvent(eventId: string, userId: string): Promise<EventRegistration> {
    const [registration] = await db
      .insert(eventRegistrations)
      .values({ eventId, userId })
      .returning();
    return registration;
  }

  async registerForEventWithPayment(eventId: string, userId: string, paymentIntentId?: string, amountPaid?: number): Promise<EventRegistration> {
    return await db.transaction(async (tx) => {
      // First, get the event with row-level locking to prevent concurrent modifications
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .for('update');
      
      if (!event) {
        throw new Error('Event not found');
      }

      // Check if user is already registered (with lock to prevent duplicates)
      const [existing] = await tx
        .select()
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.userId, userId)))
        .for('update');
      
      if (existing) {
        throw new Error('User already registered for this event');
      }

      // Determine payment status - only 'completed' for free events
      const paymentStatus = event.requiresPayment ? 'pending' : 'completed';

      // Create registration
      const [registration] = await tx
        .insert(eventRegistrations)
        .values({ 
          eventId, 
          userId,
          paymentStatus,
          stripePaymentIntentId: paymentIntentId,
          amountPaid: amountPaid ? amountPaid.toString() : event.ticketPrice
        })
        .returning();

      // Only increment tickets sold for completed registrations (free events)
      // For paid events, increment only happens after payment confirmation
      if (paymentStatus === 'completed') {
        // Use atomic update with capacity check to prevent overselling
        const updateResult = await tx
          .update(events)
          .set({ 
            ticketsSold: sql`${events.ticketsSold} + 1`,
            updatedAt: new Date()
          })
          .where(and(
            eq(events.id, eventId),
            // Ensure we don't oversell by checking capacity during increment
            sql`(tickets_available IS NULL OR tickets_sold < tickets_available)`
          ))
          .returning();

        if (updateResult.length === 0) {
          // This means the capacity check failed
          throw new Error('Event is sold out');
        }
      }

      return registration;
    });
  }

  async updateEventRegistrationPayment(registrationId: string, paymentIntentId: string, paymentStatus: 'pending' | 'completed' | 'failed', amountPaid?: number): Promise<EventRegistration> {
    const [registration] = await db
      .update(eventRegistrations)
      .set({ 
        stripePaymentIntentId: paymentIntentId,
        paymentStatus,
        amountPaid: amountPaid?.toString()
      })
      .where(eq(eventRegistrations.id, registrationId))
      .returning();
    
    return registration;
  }

  // Confirm payment and atomically increment ticket count
  async confirmEventPayment(eventId: string, userId: string, paymentIntentId?: string): Promise<EventRegistration> {
    return await db.transaction(async (tx) => {
      // Find the registration with row-level locking to prevent concurrent updates
      const [registration] = await tx
        .select()
        .from(eventRegistrations)
        .where(and(
          eq(eventRegistrations.eventId, eventId),
          eq(eventRegistrations.userId, userId)
        ))
        .for('update');

      if (!registration) {
        throw new Error('Registration not found');
      }

      if (registration.paymentStatus === 'completed') {
        // Already confirmed, return existing registration (idempotent operation)
        return registration;
      }

      // Lock the event row to prevent concurrent ticket count modifications
      const [event] = await tx
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .for('update');

      if (!event) {
        throw new Error('Event not found');
      }

      // Update registration status to completed
      const [updatedRegistration] = await tx
        .update(eventRegistrations)
        .set({ 
          paymentStatus: 'completed',
          stripePaymentIntentId: paymentIntentId || registration.stripePaymentIntentId
        })
        .where(eq(eventRegistrations.id, registration.id))
        .returning();

      // Atomically increment tickets sold with capacity check
      const updateResult = await tx
        .update(events)
        .set({ 
          ticketsSold: sql`${events.ticketsSold} + 1`,
          updatedAt: new Date()
        })
        .where(and(
          eq(events.id, eventId),
          // Ensure we don't oversell by checking capacity during increment
          sql`(tickets_available IS NULL OR tickets_sold < tickets_available)`
        ))
        .returning();

      if (updateResult.length === 0) {
        // This means the capacity check failed
        throw new Error('Event is sold out');
      }

      return updatedRegistration;
    });
  }

  // Event request operations
  async createEventRequest(eventRequestData: InsertEventRequest): Promise<EventRequest> {
    const [eventRequest] = await db.insert(eventRequests).values(eventRequestData).returning();
    return eventRequest;
  }

  async getEventRequestsByChurch(churchId: string): Promise<EventRequest[]> {
    return await db
      .select()
      .from(eventRequests)
      .where(eq(eventRequests.churchId, churchId))
      .orderBy(desc(eventRequests.createdAt));
  }

  async getEventRequest(id: string): Promise<EventRequest | undefined> {
    const [eventRequest] = await db.select().from(eventRequests).where(eq(eventRequests.id, id));
    return eventRequest;
  }

  async updateEventRequestStatus(id: string, status: string, reviewedBy: string, reviewNotes?: string): Promise<EventRequest> {
    const [eventRequest] = await db
      .update(eventRequests)
      .set({ 
        status,
        reviewedBy,
        reviewNotes,
        reviewedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(eventRequests.id, id))
      .returning();
    return eventRequest;
  }

  async getEventRegistrations(eventId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, eventId));
    return result.count;
  }

  async getUserEventRegistration(eventId: string, userId: string): Promise<EventRegistration | undefined> {
    const [registration] = await db
      .select()
      .from(eventRegistrations)
      .where(and(
        eq(eventRegistrations.eventId, eventId),
        eq(eventRegistrations.userId, userId)
      ));
    return registration;
  }

  // Prayer request operations
  async getPrayerRequestsByChurch(churchId: string): Promise<PrayerRequest[]> {
    return await db
      .select()
      .from(prayerRequests)
      .where(and(eq(prayerRequests.churchId, churchId), eq(prayerRequests.isActive, true)))
      .orderBy(desc(prayerRequests.createdAt));
  }

  async createPrayerRequest(prayerData: InsertPrayerRequest): Promise<PrayerRequest> {
    const [request] = await db.insert(prayerRequests).values(prayerData).returning();
    return request;
  }

  async prayForRequest(prayerRequestId: string, userId: string): Promise<void> {
    await db.insert(prayers).values({ prayerRequestId, userId });
    // Update prayer count
    await db
      .update(prayerRequests)
      .set({ 
        prayerCount: sql`${prayerRequests.prayerCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(prayerRequests.id, prayerRequestId));
  }

  async getUserPrayerForRequest(prayerRequestId: string, userId: string): Promise<boolean> {
    const [prayer] = await db
      .select()
      .from(prayers)
      .where(and(
        eq(prayers.prayerRequestId, prayerRequestId),
        eq(prayers.userId, userId)
      ));
    return !!prayer;
  }

  // Announcement operations
  async getAnnouncementsByChurch(churchId: string): Promise<Announcement[]> {
    return await db
      .select()
      .from(announcements)
      .where(and(eq(announcements.churchId, churchId), eq(announcements.isActive, true)))
      .orderBy(desc(announcements.createdAt));
  }

  async createAnnouncement(announcementData: InsertAnnouncement): Promise<Announcement> {
    const [announcement] = await db.insert(announcements).values(announcementData).returning();
    return announcement;
  }

  // Super admin announcement operations
  async getAllAnnouncements(): Promise<(Announcement & { churchName: string; authorName: string })[]> {
    return await db.select({
      id: announcements.id,
      title: announcements.title,
      content: announcements.content,
      priority: announcements.priority,
      category: announcements.category,
      authorId: announcements.authorId,
      churchId: announcements.churchId,
      isActive: announcements.isActive,
      createdAt: announcements.createdAt,
      updatedAt: announcements.updatedAt,
      churchName: churches.name,
      authorName: users.fullName
    })
    .from(announcements)
    .leftJoin(churches, eq(announcements.churchId, churches.id))
    .leftJoin(users, eq(announcements.authorId, users.id))
    .orderBy(desc(announcements.createdAt));
  }

  async updateAnnouncement(id: string, updates: Partial<InsertAnnouncement>): Promise<Announcement> {
    const [announcement] = await db
      .update(announcements)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(announcements.id, id))
      .returning();
    
    if (!announcement) {
      throw new Error('Announcement not found');
    }
    
    return announcement;
  }

  async deleteAnnouncement(id: string): Promise<void> {
    const result = await db
      .update(announcements)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(announcements.id, id))
      .returning();
      
    if (result.length === 0) {
      throw new Error('Announcement not found');
    }
  }

  async getAnnouncementStats(): Promise<{ total: number; active: number; byPriority: Record<string, number> }> {
    const stats = await db.select({
      total: sql<number>`count(*)::integer`,
      active: sql<number>`sum(case when is_active = true then 1 else 0 end)::integer`,
      high: sql<number>`sum(case when priority = 'high' and is_active = true then 1 else 0 end)::integer`,
      medium: sql<number>`sum(case when priority = 'medium' and is_active = true then 1 else 0 end)::integer`,
      low: sql<number>`sum(case when priority = 'low' and is_active = true then 1 else 0 end)::integer`
    })
    .from(announcements);

    const result = stats[0];
    return {
      total: result.total,
      active: result.active,
      byPriority: {
        high: result.high,
        medium: result.medium,
        low: result.low
      }
    };
  }

  // Product operations
  async getProductsByChurch(churchId: string): Promise<Product[]> {
    return await db
      .select()
      .from(products)
      .where(and(eq(products.churchId, churchId), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(productData: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(productData).returning();
    return product;
  }

  // Cart operations
  async getCartItems(userId: string): Promise<CartItem[]> {
    return await db
      .select({
        id: cartItems.id,
        userId: cartItems.userId,
        productId: cartItems.productId,
        quantity: cartItems.quantity,
        addedAt: cartItems.addedAt,
        product: products
      })
      .from(cartItems)
      .leftJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.userId, userId));
  }

  async addToCart(userId: string, productId: string, quantity = 1): Promise<CartItem> {
    const [cartItem] = await db
      .insert(cartItems)
      .values({ userId, productId, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: { quantity: sql`${cartItems.quantity} + ${quantity}` }
      })
      .returning();
    return cartItem;
  }

  async removeFromCart(userId: string, productId: string): Promise<void> {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  }

  // Enhanced Chat operations with role-based access
  async getChatRoomsByRole(userId: string, userRole: string, churchId?: string): Promise<EnhancedChatRoom[]> {
    if (userRole === 'superAdmin') {
      // Super Admins see all chat rooms across all churches
      return await db
        .select()
        .from(chatRooms)
        .where(eq(chatRooms.isActive, true))
        .orderBy(chatRooms.updatedAt);
    } else if (userRole === 'churchAdmin') {
      // Church Admins see their church rooms + admin-only rooms
      return await db
        .select()
        .from(chatRooms)
        .where(
          and(
            eq(chatRooms.isActive, true),
            or(
              eq(chatRooms.churchId, churchId!),
              eq(chatRooms.roomType, 'admin_only'),
              eq(chatRooms.roomType, 'global_admin')
            )
          )
        )
        .orderBy(chatRooms.updatedAt);
    } else {
      // Members see only their church rooms (non-admin)
      return await db
        .select()
        .from(chatRooms)
        .where(
          and(
            eq(chatRooms.churchId, churchId!),
            eq(chatRooms.isActive, true),
            or(
              eq(chatRooms.roomType, 'church'),
              eq(chatRooms.roomType, 'general')
            )
          )
        )
        .orderBy(chatRooms.updatedAt);
    }
  }

  async getChatRoomsByChurch(churchId: string): Promise<ChatRoom[]> {
    return await db
      .select()
      .from(chatRooms)
      .where(and(eq(chatRooms.churchId, churchId), eq(chatRooms.isActive, true)));
  }

  async getEnhancedChatMessages(chatRoomId: string): Promise<EnhancedChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.chatRoomId, chatRoomId))
      .orderBy(chatMessages.createdAt);
  }

  async getChatMessages(chatRoomId: string): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.chatRoomId, chatRoomId))
      .orderBy(chatMessages.createdAt);
  }

  async createEnhancedChatMessage(messageData: InsertChatMessage): Promise<EnhancedChatMessage> {
    const [message] = await db
      .insert(chatMessages)
      .values(messageData)
      .returning();
    return message;
  }

  async createChatMessage(userId: string, chatRoomId: string, content: string): Promise<ChatMessage> {
    const [message] = await db
      .insert(chatMessages)
      .values({ userId, chatRoomId, content })
      .returning();
    return message;
  }

  async updateChatMessage(messageId: string, content: string, userId: string): Promise<EnhancedChatMessage | null> {
    // First check if message exists and belongs to user
    const existingMessage = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.id, messageId), eq(chatMessages.userId, userId)))
      .limit(1);
    
    if (existingMessage.length === 0) {
      return null;
    }

    const [updatedMessage] = await db
      .update(chatMessages)
      .set({ 
        content, 
        isEdited: true, 
        editedAt: new Date() 
      })
      .where(eq(chatMessages.id, messageId))
      .returning();
    
    return updatedMessage;
  }

  async deleteChatMessage(messageId: string, userId: string): Promise<boolean> {
    // First check if message exists and belongs to user
    const existingMessage = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.id, messageId), eq(chatMessages.userId, userId)))
      .limit(1);
    
    if (existingMessage.length === 0) {
      return false;
    }

    await db
      .delete(chatMessages)
      .where(eq(chatMessages.id, messageId));
    
    return true;
  }

  async getChatMessage(messageId: string): Promise<EnhancedChatMessage | null> {
    const [message] = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.id, messageId))
      .limit(1);
    
    return message || null;
  }

  // Enhanced chat room management
  async createEnhancedChatRoom(roomData: InsertChatRoom): Promise<EnhancedChatRoom> {
    const [room] = await db.insert(chatRooms).values(roomData).returning();
    return room;
  }

  async joinChatRoom(userId: string, chatRoomId: string): Promise<ChatRoomMember> {
    const [member] = await db
      .insert(chatRoomMembers)
      .values({ userId, chatRoomId })
      .onConflictDoNothing()
      .returning();
    return member;
  }

  async leaveChatRoom(userId: string, chatRoomId: string): Promise<void> {
    await db
      .delete(chatRoomMembers)
      .where(and(eq(chatRoomMembers.userId, userId), eq(chatRoomMembers.chatRoomId, chatRoomId)));
  }

  // User presence and typing indicators
  async updateUserPresence(userId: string, chatRoomId: string, isOnline: boolean, isTyping = false): Promise<UserPresence> {
    const [presence] = await db
      .insert(userPresence)
      .values({
        userId,
        chatRoomId,
        isOnline,
        isTyping,
        typingStartedAt: isTyping ? new Date() : null,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: [userPresence.userId],
        set: {
          chatRoomId,
          isOnline,
          isTyping,
          typingStartedAt: isTyping ? new Date() : null,
          updatedAt: new Date(),
          lastSeen: new Date()
        }
      })
      .returning();
    return presence;
  }

  async getChatRoomPresence(chatRoomId: string): Promise<UserPresence[]> {
    return await db
      .select()
      .from(userPresence)
      .where(eq(userPresence.chatRoomId, chatRoomId));
  }

  async getTypingUsers(chatRoomId: string): Promise<UserPresence[]> {
    return await db
      .select()
      .from(userPresence)
      .where(
        and(
          eq(userPresence.chatRoomId, chatRoomId),
          eq(userPresence.isTyping, true)
        )
      );
  }

  // Live stream operations
  async getLiveStreamsByChurch(churchId: string): Promise<LiveStream[]> {
    return await db
      .select()
      .from(liveStreams)
      .where(and(eq(liveStreams.churchId, churchId), eq(liveStreams.isActive, true)))
      .orderBy(desc(liveStreams.createdAt));
  }

  async getAllLiveStreams(): Promise<LiveStream[]> {
    return await db
      .select()
      .from(liveStreams)
      .where(eq(liveStreams.isActive, true))
      .orderBy(desc(liveStreams.createdAt));
  }

  async getLiveStream(id: string): Promise<LiveStream | undefined> {
    const [stream] = await db.select().from(liveStreams).where(eq(liveStreams.id, id));
    return stream;
  }

  async createLiveStream(streamData: InsertLiveStream): Promise<LiveStream> {
    const [stream] = await db.insert(liveStreams).values(streamData).returning();
    return stream;
  }

  async updateLiveStream(id: string, updates: Partial<LiveStream>): Promise<LiveStream> {
    const [stream] = await db
      .update(liveStreams)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(liveStreams.id, id))
      .returning();
    return stream;
  }

  async deleteLiveStream(id: string): Promise<void> {
    await db
      .update(liveStreams)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(liveStreams.id, id));
  }

  async joinLiveStream(streamId: string, userId: string): Promise<void> {
    await db
      .insert(liveStreamViewers)
      .values({ streamId, userId })
      .onConflictDoUpdate({
        target: [liveStreamViewers.streamId, liveStreamViewers.userId],
        set: { joinedAt: new Date() }
      });
    
    // Update viewer count
    await db
      .update(liveStreams)
      .set({ 
        viewerCount: sql`${liveStreams.viewerCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(liveStreams.id, streamId));
  }

  async leaveLiveStream(streamId: string, userId: string): Promise<void> {
    await db
      .update(liveStreamViewers)
      .set({ leftAt: new Date() })
      .where(and(
        eq(liveStreamViewers.streamId, streamId),
        eq(liveStreamViewers.userId, userId)
      ));
    
    // Update viewer count
    await db
      .update(liveStreams)
      .set({ 
        viewerCount: sql`GREATEST(${liveStreams.viewerCount} - 1, 0)`,
        updatedAt: new Date()
      })
      .where(eq(liveStreams.id, streamId));
  }

  async getStreamViewerCount(streamId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(liveStreamViewers)
      .where(and(
        eq(liveStreamViewers.streamId, streamId),
        sql`${liveStreamViewers.leftAt} IS NULL`
      ));
    return result.count;
  }

  // Analytics operations (Super Admin)
  async getAnalyticsOverview(): Promise<AnalyticsOverview> {
    // Get comprehensive platform statistics
    const [userCount] = await db.select({ count: count() }).from(users);
    const [churchCount] = await db.select({ count: count() }).from(churches);
    const [eventCount] = await db.select({ count: count() }).from(events);
    const [donationCount] = await db.select({ count: count() }).from(donations);
    const [transactionCount] = await db.select({ count: count() }).from(transactions);
    
    // Get total revenue
    const [revenueResult] = await db.select({ 
      total: sql<string>`COALESCE(SUM(${transactions.amount}), 0)::text`
    }).from(transactions).where(eq(transactions.paymentStatus, 'completed'));
    
    // Get active subscriptions
    const [activeSubsResult] = await db.select({ count: count() }).from(churchSubscriptions)
      .where(eq(churchSubscriptions.status, 'active'));
    
    // Calculate average event attendance (simplified query)
    const [avgAttendanceResult] = await db.select({
      avg: sql<number>`COALESCE(AVG(event_counts.registration_count), 0)`
    }).from(
      sql`(
        SELECT event_id, COUNT(*) as registration_count 
        FROM ${eventRegistrations} 
        GROUP BY event_id
      ) as event_counts`
    );
    
    return {
      totalChurches: churchCount.count,
      totalUsers: userCount.count,
      totalEvents: eventCount.count,
      totalDonations: donationCount.count,
      totalRevenue: revenueResult?.total || '0',
      activeSubscriptions: activeSubsResult.count,
      totalTransactions: transactionCount.count,
      averageEventAttendance: Math.round(avgAttendanceResult?.avg || 0)
    };
  }

  // Church-specific analytics (Church Admin)
  async getChurchSpecificAnalytics(churchId: string): Promise<any> {
    // Get church-specific event statistics
    const [churchEventCount] = await db.select({ count: count() }).from(events)
      .where(eq(events.churchId, churchId));

    const [churchMemberCount] = await db.select({ count: count() }).from(users)
      .where(and(eq(users.churchId, churchId), eq(users.isActive, true)));

    const [churchAnnouncementCount] = await db.select({ count: count() }).from(announcements)
      .where(eq(announcements.churchId, churchId));

    const [churchPrayerRequestCount] = await db.select({ count: count() }).from(prayerRequests)
      .where(eq(prayerRequests.churchId, churchId));

    const [churchDonationCount] = await db.select({ count: count() }).from(donations)
      .where(eq(donations.churchId, churchId));

    // Get church donation total
    const [churchDonationTotal] = await db.select({ 
      total: sql<string>`COALESCE(SUM(${donations.amount}), 0)::text`
    }).from(donations).where(eq(donations.churchId, churchId));

    // Get recent registrations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const [recentMembersCount] = await db.select({ count: count() }).from(users)
      .where(and(
        eq(users.churchId, churchId),
        gte(users.createdAt, thirtyDaysAgo)
      ));

    // Get upcoming events count
    const today = new Date();
    const [upcomingEventsCount] = await db.select({ count: count() }).from(events)
      .where(and(
        eq(events.churchId, churchId),
        gte(events.date, today),
        eq(events.isActive, true)
      ));

    return {
      totalEvents: churchEventCount.count,
      totalMembers: churchMemberCount.count,
      totalAnnouncements: churchAnnouncementCount.count,
      totalPrayerRequests: churchPrayerRequestCount.count,
      totalDonations: churchDonationCount.count,
      totalDonationAmount: churchDonationTotal?.total || '0',
      recentMembersThisMonth: recentMembersCount.count,
      upcomingEvents: upcomingEventsCount.count
    };
  }

  // Church activity over time
  async getChurchActivityTimeline(churchId: string, days: number = 30): Promise<any[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get daily event counts
    const dailyEvents = await db.select({
      date: sql<string>`DATE(${events.createdAt})`,
      count: count(),
      type: sql<string>`'events'`
    }).from(events)
      .where(and(
        eq(events.churchId, churchId),
        gte(events.createdAt, startDate)
      ))
      .groupBy(sql`DATE(${events.createdAt})`)
      .orderBy(sql`DATE(${events.createdAt})`);

    // Get daily announcement counts
    const dailyAnnouncements = await db.select({
      date: sql<string>`DATE(${announcements.createdAt})`,
      count: count(),
      type: sql<string>`'announcements'`
    }).from(announcements)
      .where(and(
        eq(announcements.churchId, churchId),
        gte(announcements.createdAt, startDate)
      ))
      .groupBy(sql`DATE(${announcements.createdAt})`)
      .orderBy(sql`DATE(${announcements.createdAt})`);

    // Get daily member registrations
    const dailyMembers = await db.select({
      date: sql<string>`DATE(${users.createdAt})`,
      count: count(),
      type: sql<string>`'members'`
    }).from(users)
      .where(and(
        eq(users.churchId, churchId),
        gte(users.createdAt, startDate)
      ))
      .groupBy(sql`DATE(${users.createdAt})`)
      .orderBy(sql`DATE(${users.createdAt})`);

    // Combine all activities
    return [...dailyEvents, ...dailyAnnouncements, ...dailyMembers];
  }

  // Church member growth analytics
  async getChurchMemberGrowth(churchId: string, months: number = 6): Promise<any[]> {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const monthlyGrowth = await db.select({
      month: sql<string>`TO_CHAR(${users.createdAt}, 'YYYY-MM')`,
      newMembers: count(),
      total: sql<number>`COUNT(*) OVER (ORDER BY TO_CHAR(${users.createdAt}, 'YYYY-MM') ROWS UNBOUNDED PRECEDING)`
    }).from(users)
      .where(and(
        eq(users.churchId, churchId),
        gte(users.createdAt, startDate),
        eq(users.isActive, true)
      ))
      .groupBy(sql`TO_CHAR(${users.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${users.createdAt}, 'YYYY-MM')`);

    return monthlyGrowth;
  }

  // Church event popularity analytics
  async getChurchEventAnalytics(churchId: string): Promise<any[]> {
    const eventAnalytics = await db.select({
      eventId: events.id,
      eventTitle: events.title,
      eventDate: events.date,
      category: events.category,
      registrations: sql<number>`COUNT(${eventRegistrations.id})`,
      isFeatured: events.isFeatured
    }).from(events)
      .leftJoin(eventRegistrations, eq(events.id, eventRegistrations.eventId))
      .where(eq(events.churchId, churchId))
      .groupBy(events.id, events.title, events.date, events.category, events.isFeatured)
      .orderBy(desc(sql`COUNT(${eventRegistrations.id})`))
      .limit(10);

    return eventAnalytics;
  }

  async getGlobalAnalytics(): Promise<any> {
    // Return platform-wide analytics data
    return await this.getAnalyticsOverview();
  }

  async getGlobalActivity(): Promise<any> {
    // Get recent global activity across all churches
    const recentEvents = await db.select({
      id: events.id,
      title: events.title,
      churchId: events.churchId,
      createdAt: events.createdAt,
      type: sql<string>`'event'`
    }).from(events)
      .orderBy(desc(events.createdAt))
      .limit(10);

    const recentAnnouncements = await db.select({
      id: announcements.id,
      title: announcements.title,
      churchId: announcements.churchId,
      createdAt: announcements.createdAt,
      type: sql<string>`'announcement'`
    }).from(announcements)
      .orderBy(desc(announcements.createdAt))
      .limit(10);

    const recentUsers = await db.select({
      id: users.id,
      fullName: users.fullName,
      churchId: users.churchId,
      createdAt: users.createdAt,
      type: sql<string>`'user_registration'`
    }).from(users)
      .where(eq(users.isActive, true))
      .orderBy(desc(users.createdAt))
      .limit(10);

    // Combine and sort all activities
    const allActivities = [
      ...recentEvents.map(e => ({ ...e, description: `New event: ${e.title}` })),
      ...recentAnnouncements.map(a => ({ ...a, description: `New announcement: ${a.title}` })),
      ...recentUsers.map(u => ({ ...u, description: `New user registered: ${u.fullName}` }))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
     .slice(0, 20);

    return allActivities;
  }

  async getChurchAnalytics(): Promise<ChurchAnalytics[]> {
    // Get analytics for all churches with aggregated data
    const churchData = await db.select({
      churchId: churches.id,
      churchName: churches.name,
      lastActivity: churches.updatedAt
    }).from(churches).where(eq(churches.isActive, true));

    const analytics: ChurchAnalytics[] = [];

    for (const church of churchData) {
      // Get member count
      const [memberCount] = await db.select({ count: count() })
        .from(users)
        .where(and(eq(users.churchId, church.churchId), eq(users.isActive, true)));

      // Get event count
      const [eventCount] = await db.select({ count: count() })
        .from(events)
        .where(and(eq(events.churchId, church.churchId), eq(events.isActive, true)));

      // Get total donations
      const [donationTotal] = await db.select({ 
        total: sql<string>`COALESCE(SUM(${donations.amount}), 0)::text`
      }).from(donations).where(eq(donations.churchId, church.churchId));

      // Check if church has active subscription
      const [subscription] = await db.select({
        planName: subscriptionPlans.name,
        status: churchSubscriptions.status
      })
      .from(churchSubscriptions)
      .leftJoin(subscriptionPlans, eq(churchSubscriptions.planId, subscriptionPlans.id))
      .where(eq(churchSubscriptions.churchId, church.churchId))
      .orderBy(desc(churchSubscriptions.createdAt))
      .limit(1);

      analytics.push({
        churchId: church.churchId,
        churchName: church.churchName,
        memberCount: memberCount.count,
        eventCount: eventCount.count,
        totalDonations: donationTotal?.total || '0',
        activeSubscription: subscription?.status === 'active',
        lastActivity: church.lastActivity?.toISOString() || '',
        subscriptionPlan: subscription?.planName || undefined
      });
    }

    return analytics;
  }

  async getRevenueAnalytics(startDate: string, endDate: string): Promise<RevenueAnalytics[]> {
    // Get daily revenue breakdown by type
    const revenueData = await db.select({
      date: sql<string>`DATE(${transactions.createdAt})`,
      transactionType: transactions.transactionType,
      total: sql<string>`SUM(${transactions.amount})::text`
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.paymentStatus, 'completed'),
        sql`${transactions.createdAt} >= ${startDate}`,
        sql`${transactions.createdAt} <= ${endDate}`
      )
    )
    .groupBy(sql`DATE(${transactions.createdAt})`, transactions.transactionType)
    .orderBy(sql`DATE(${transactions.createdAt})`);

    // Group by date and aggregate by transaction type
    const revenueMap = new Map<string, RevenueAnalytics>();

    for (const row of revenueData) {
      if (!revenueMap.has(row.date)) {
        revenueMap.set(row.date, {
          date: row.date,
          donations: '0',
          eventTickets: '0',
          subscriptions: '0',
          products: '0',
          total: '0'
        });
      }

      const dayData = revenueMap.get(row.date)!;
      const amount = row.total;

      switch (row.transactionType) {
        case 'donation':
          dayData.donations = amount;
          break;
        case 'ticket':
          dayData.eventTickets = amount;
          break;
        case 'subscription':
          dayData.subscriptions = amount;
          break;
        case 'product':
          dayData.products = amount;
          break;
      }

      // Calculate total
      const total = [dayData.donations, dayData.eventTickets, dayData.subscriptions, dayData.products]
        .reduce((sum, val) => sum + parseFloat(val), 0);
      dayData.total = total.toString();
    }

    return Array.from(revenueMap.values());
  }

  async getUserEngagementAnalytics(startDate: string, endDate: string): Promise<UserEngagementAnalytics[]> {
    // Get weekly engagement metrics
    const weeklyData = await db.select({
      week: sql<string>`DATE_TRUNC('week', ${users.createdAt})`,
      newUsers: count(users.id)
    })
    .from(users)
    .where(
      and(
        sql`${users.createdAt} >= ${startDate}`,
        sql`${users.createdAt} <= ${endDate}`
      )
    )
    .groupBy(sql`DATE_TRUNC('week', ${users.createdAt})`)
    .orderBy(sql`DATE_TRUNC('week', ${users.createdAt})`);

    const engagementData: UserEngagementAnalytics[] = [];

    for (const week of weeklyData) {
      // Get active users (those who logged in during the week)
      const [activeUsersCount] = await db.select({ count: count() })
        .from(users)
        .where(
          and(
            sql`${users.updatedAt} >= ${week.week}`,
            sql`${users.updatedAt} < ${week.week}::date + interval '7 days'`
          )
        );

      // Get event registrations for the week
      const [eventRegsCount] = await db.select({ count: count() })
        .from(eventRegistrations)
        .where(
          and(
            sql`${eventRegistrations.registeredAt} >= ${week.week}`,
            sql`${eventRegistrations.registeredAt} < ${week.week}::date + interval '7 days'`
          )
        );

      // Get chat messages for the week
      const [chatMsgsCount] = await db.select({ count: count() })
        .from(chatMessages)
        .where(
          and(
            sql`${chatMessages.createdAt} >= ${week.week}`,
            sql`${chatMessages.createdAt} < ${week.week}::date + interval '7 days'`
          )
        );

      // Get prayer requests for the week
      const [prayerReqsCount] = await db.select({ count: count() })
        .from(prayerRequests)
        .where(
          and(
            sql`${prayerRequests.createdAt} >= ${week.week}`,
            sql`${prayerRequests.createdAt} < ${week.week}::date + interval '7 days'`
          )
        );

      // Get donations for the week
      const [donationsCount] = await db.select({ count: count() })
        .from(donations)
        .where(
          and(
            sql`${donations.createdAt} >= ${week.week}`,
            sql`${donations.createdAt} < ${week.week}::date + interval '7 days'`
          )
        );

      engagementData.push({
        period: week.week,
        activeUsers: activeUsersCount.count,
        newRegistrations: week.newUsers,
        eventRegistrations: eventRegsCount.count,
        chatMessages: chatMsgsCount.count,
        prayerRequests: prayerReqsCount.count,
        donations: donationsCount.count
      });
    }

    return engagementData;
  }

  async getPopularContent(): Promise<PopularContent[]> {
    const popularContent: PopularContent[] = [];

    // Get popular events (by registration count)
    const popularEvents = await db.select({
      id: events.id,
      title: events.title,
      churchName: churches.name,
      registrations: sql<number>`COUNT(${eventRegistrations.id})`,
      revenue: sql<string>`COALESCE(SUM(${eventRegistrations.amountPaid}), 0)::text`
    })
    .from(events)
    .leftJoin(eventRegistrations, eq(events.id, eventRegistrations.eventId))
    .leftJoin(churches, eq(events.churchId, churches.id))
    .where(eq(events.isActive, true))
    .groupBy(events.id, events.title, churches.name)
    .orderBy(desc(sql<number>`COUNT(${eventRegistrations.id})`))
    .limit(5);

    for (const event of popularEvents) {
      popularContent.push({
        type: 'event',
        id: event.id,
        title: event.title,
        interactions: event.registrations,
        revenue: event.revenue,
        churchName: event.churchName
      });
    }

    // Get popular announcements (by view count - simulated for now)
    const popularAnnouncements = await db.select({
      id: announcements.id,
      title: announcements.title,
      churchName: churches.name
    })
    .from(announcements)
    .leftJoin(churches, eq(announcements.churchId, churches.id))
    .where(eq(announcements.isActive, true))
    .orderBy(desc(announcements.createdAt))
    .limit(3);

    for (const announcement of popularAnnouncements) {
      popularContent.push({
        type: 'announcement',
        id: announcement.id,
        title: announcement.title,
        interactions: Math.floor(Math.random() * 100) + 10, // Simulated views
        churchName: announcement.churchName
      });
    }

    return popularContent.sort((a, b) => b.interactions - a.interactions);
  }

  // Financial operations
  async getAllDonations(): Promise<Donation[]> {
    return await db
      .select()
      .from(donations)
      .orderBy(desc(donations.createdAt));
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt));
  }

  async getDonationsByChurch(churchId: string): Promise<Donation[]> {
    return await db
      .select()
      .from(donations)
      .where(eq(donations.churchId, churchId))
      .orderBy(desc(donations.createdAt));
  }

  async getTransactionsByChurch(churchId: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.churchId, churchId))
      .orderBy(desc(transactions.createdAt));
  }

  // Subscription management operations
  async getAllSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db
      .select()
      .from(subscriptionPlans)
      .orderBy(desc(subscriptionPlans.createdAt));
  }

  async getAllChurchSubscriptions(): Promise<ChurchSubscription[]> {
    return await db
      .select()
      .from(churchSubscriptions)
      .orderBy(desc(churchSubscriptions.createdAt));
  }

  async getSubscriptionPlan(planId: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, planId));
    return plan;
  }

  async getChurchSubscription(subscriptionId: string): Promise<ChurchSubscription | undefined> {
    const [subscription] = await db
      .select()
      .from(churchSubscriptions)
      .where(eq(churchSubscriptions.id, subscriptionId));
    return subscription;
  }

  async getChurchAdmins(churchId: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(and(eq(users.churchId, churchId), eq(users.role, 'churchAdmin')))
      .orderBy(users.createdAt);
  }

  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [newPlan] = await db
      .insert(subscriptionPlans)
      .values(plan)
      .returning();
    return newPlan;
  }

  async updateSubscriptionPlan(planId: string, updates: Partial<InsertSubscriptionPlan>): Promise<SubscriptionPlan> {
    const [updatedPlan] = await db
      .update(subscriptionPlans)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptionPlans.id, planId))
      .returning();
    return updatedPlan;
  }

  async deleteSubscriptionPlan(planId: string): Promise<void> {
    await db
      .delete(subscriptionPlans)
      .where(eq(subscriptionPlans.id, planId));
  }

  async updateChurchSubscription(subscriptionId: string, updates: Partial<InsertChurchSubscription>): Promise<ChurchSubscription> {
    const [updatedSubscription] = await db
      .update(churchSubscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(churchSubscriptions.id, subscriptionId))
      .returning();
    return updatedSubscription;
  }

  // Payment provider operations
  async getAllPaymentProviders(): Promise<PaymentProvider[]> {
    return await db.select().from(paymentProviders).orderBy(desc(paymentProviders.createdAt));
  }

  async getPaymentProvider(id: string): Promise<PaymentProvider | undefined> {
    const [provider] = await db
      .select()
      .from(paymentProviders)
      .where(eq(paymentProviders.id, id));
    return provider;
  }

  async createPaymentProvider(provider: InsertPaymentProvider): Promise<PaymentProvider> {
    const [newProvider] = await db
      .insert(paymentProviders)
      .values(provider)
      .returning();
    return newProvider;
  }

  async updatePaymentProvider(id: string, updates: Partial<InsertPaymentProvider>): Promise<PaymentProvider> {
    const [updatedProvider] = await db
      .update(paymentProviders)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(paymentProviders.id, id))
      .returning();
    return updatedProvider;
  }

  async deletePaymentProvider(id: string): Promise<void> {
    await db
      .delete(paymentProviders)
      .where(eq(paymentProviders.id, id));
  }

  async testPaymentProviderConnection(id: string): Promise<boolean> {
    // Basic connection test - could be enhanced with actual API calls
    try {
      const provider = await this.getPaymentProvider(id);
      if (!provider) return false;
      
      // Update connection check timestamp
      await db
        .update(paymentProviders)
        .set({ 
          lastConnectionCheck: new Date(),
          connectionError: null,
          updatedAt: new Date() 
        })
        .where(eq(paymentProviders.id, id));
      
      return true;
    } catch (error) {
      // Update connection error
      await db
        .update(paymentProviders)
        .set({ 
          lastConnectionCheck: new Date(),
          connectionError: (error as Error).message,
          isConnected: false,
          updatedAt: new Date() 
        })
        .where(eq(paymentProviders.id, id));
      
      return false;
    }
  }

  // Payment reminder operations
  async getAllPaymentReminders(): Promise<PaymentReminder[]> {
    return await db.select().from(paymentReminders).orderBy(desc(paymentReminders.createdAt));
  }

  async getPaymentRemindersByChurch(churchId: string): Promise<PaymentReminder[]> {
    return await db
      .select()
      .from(paymentReminders)
      .where(eq(paymentReminders.churchId, churchId))
      .orderBy(desc(paymentReminders.createdAt));
  }

  async getPaymentReminder(id: string): Promise<PaymentReminder | undefined> {
    const [reminder] = await db
      .select()
      .from(paymentReminders)
      .where(eq(paymentReminders.id, id));
    return reminder;
  }

  async createPaymentReminder(reminder: InsertPaymentReminder): Promise<PaymentReminder> {
    const [newReminder] = await db
      .insert(paymentReminders)
      .values(reminder)
      .returning();
    return newReminder;
  }

  async updatePaymentReminder(id: string, updates: Partial<InsertPaymentReminder>): Promise<PaymentReminder> {
    const [updatedReminder] = await db
      .update(paymentReminders)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(paymentReminders.id, id))
      .returning();
    return updatedReminder;
  }

  async deletePaymentReminder(id: string): Promise<void> {
    await db
      .delete(paymentReminders)
      .where(eq(paymentReminders.id, id));
  }

  async markReminderSent(id: string, type: 'email' | 'sms'): Promise<PaymentReminder> {
    const updates: any = {
      lastReminderSent: new Date(),
      updatedAt: new Date()
    };

    if (type === 'email') {
      updates.emailSent = true;
      updates.emailSentAt = new Date();
    } else if (type === 'sms') {
      updates.smsSent = true;
      updates.smsSentAt = new Date();
    }

    // Increment reminder count
    const [currentReminder] = await db
      .select()
      .from(paymentReminders)
      .where(eq(paymentReminders.id, id));
    
    if (currentReminder) {
      updates.reminderCount = (currentReminder.reminderCount || 0) + 1;
    }

    const [updatedReminder] = await db
      .update(paymentReminders)
      .set(updates)
      .where(eq(paymentReminders.id, id))
      .returning();
    
    return updatedReminder;
  }

  async getOverduePaymentReminders(churchId?: string): Promise<PaymentReminder[]> {
    const now = new Date();
    const whereConditions = [
      eq(paymentReminders.isActive, true),
      eq(paymentReminders.reminderStatus, 'pending'),
      lte(paymentReminders.dueDate, now) // Due date is in the past (overdue)
    ];

    if (churchId) {
      whereConditions.push(eq(paymentReminders.churchId, churchId));
    }

    return await db
      .select()
      .from(paymentReminders)
      .where(and(...whereConditions))
      .orderBy(desc(paymentReminders.dueDate));
  }

  // Birthday & Anniversary Management Implementation
  async getMilestonesByChurch(churchId: string): Promise<Milestone[]> {
    return await db
      .select()
      .from(milestones)
      .where(eq(milestones.churchId, churchId))
      .orderBy(milestones.date);
  }

  async createMilestone(milestone: InsertMilestone): Promise<Milestone> {
    const [newMilestone] = await db
      .insert(milestones)
      .values(milestone)
      .returning();
    return newMilestone;
  }

  async updateMilestone(id: string, milestone: Partial<InsertMilestone>): Promise<Milestone | undefined> {
    const [updated] = await db
      .update(milestones)
      .set(milestone)
      .where(eq(milestones.id, id))
      .returning();
    return updated;
  }

  async deleteMilestone(id: string): Promise<boolean> {
    const result = await db
      .delete(milestones)
      .where(eq(milestones.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getUpcomingBirthdays(churchId: string, days: number = 30): Promise<User[]> {
    // Get users with birthdays in the next X days
    const today = new Date();
    const futureDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
    
    return await db
      .select()
      .from(users)
      .where(and(
        eq(users.churchId, churchId),
        sql`${users.dateOfBirth} IS NOT NULL AND (
          EXTRACT(month FROM ${users.dateOfBirth}::date) = EXTRACT(month FROM CURRENT_DATE) OR 
          EXTRACT(month FROM ${users.dateOfBirth}::date) = EXTRACT(month FROM ${futureDate}::date)
        )`
      ));
  }

  async getUpcomingAnniversaries(churchId: string, days: number = 30): Promise<User[]> {
    // Get users with anniversaries in the next X days
    const today = new Date();
    const futureDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
    
    return await db
      .select()
      .from(users)
      .where(and(
        eq(users.churchId, churchId),
        sql`${users.anniversaryDate} IS NOT NULL AND (
          EXTRACT(month FROM ${users.anniversaryDate}::date) = EXTRACT(month FROM CURRENT_DATE) OR 
          EXTRACT(month FROM ${users.anniversaryDate}::date) = EXTRACT(month FROM ${futureDate}::date)
        )`
      ));
  }

  async updateUserProfile(id: string, updates: { dateOfBirth?: Date; anniversaryDate?: Date; spouse?: string }): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async updateUserSettings(id: string, settings: { 
    emailNotifications?: boolean; 
    pushNotifications?: boolean; 
    eventNotifications?: boolean; 
    birthdayNotifications?: boolean; 
    anniversaryNotifications?: boolean; 
    theme?: string; 
    calendarSyncEnabled?: boolean; 
  }): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ ...settings, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  // Ticket Management Implementation
  async getAllTickets(): Promise<Ticket[]> {
    return await db
      .select()
      .from(tickets)
      .orderBy(desc(tickets.createdAt));
  }

  async getTicketsByChurch(churchId: string): Promise<Ticket[]> {
    return await db
      .select()
      .from(tickets)
      .where(eq(tickets.churchId, churchId))
      .orderBy(desc(tickets.createdAt));
  }

  async getTicketsByUser(userId: string): Promise<Ticket[]> {
    return await db
      .select()
      .from(tickets)
      .where(eq(tickets.createdBy, userId))
      .orderBy(desc(tickets.createdAt));
  }

  async createTicket(ticket: InsertTicket): Promise<Ticket> {
    const [newTicket] = await db
      .insert(tickets)
      .values(ticket)
      .returning();
    return newTicket;
  }

  async updateTicket(id: string, ticket: Partial<InsertTicket>): Promise<Ticket | undefined> {
    const [updated] = await db
      .update(tickets)
      .set({ ...ticket, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return updated;
  }

  async deleteTicket(id: string): Promise<boolean> {
    const result = await db
      .delete(tickets)
      .where(eq(tickets.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Access Management & Admin Dashboard Access Implementation
  async logAdminAccess(log: InsertAccessLog): Promise<AccessLog> {
    const [newLog] = await db
      .insert(accessLogs)
      .values(log)
      .returning();
    return newLog;
  }

  async getAccessLogs(adminUserId?: string, churchId?: string): Promise<AccessLog[]> {
    if (adminUserId && churchId) {
      return await db
        .select()
        .from(accessLogs)
        .where(and(
          eq(accessLogs.adminUserId, adminUserId),
          eq(accessLogs.targetChurchId, churchId)
        ))
        .orderBy(desc(accessLogs.createdAt));
    } else if (adminUserId) {
      return await db
        .select()
        .from(accessLogs)
        .where(eq(accessLogs.adminUserId, adminUserId))
        .orderBy(desc(accessLogs.createdAt));
    } else if (churchId) {
      return await db
        .select()
        .from(accessLogs)
        .where(eq(accessLogs.targetChurchId, churchId))
        .orderBy(desc(accessLogs.createdAt));
    }
    
    return await db
      .select()
      .from(accessLogs)
      .orderBy(desc(accessLogs.createdAt));
  }

  async canAccessChurch(adminUserId: string, targetChurchId: string): Promise<boolean> {
    const user = await this.getUser(adminUserId);
    
    // Super admins can access any church
    if (user?.role === 'superAdmin') {
      return true;
    }
    
    // Church admins can only access their own church
    if (user?.role === 'churchAdmin' && user.churchId === targetChurchId) {
      return true;
    }
    
    return false;
  }

  // Platform Settings operations
  async getPlatformSettings(): Promise<PlatformSettings> {
    const [settings] = await db.select().from(platformSettings).limit(1);
    
    if (!settings) {
      // Create default settings if none exist
      const [defaultSettings] = await db
        .insert(platformSettings)
        .values({})
        .returning();
      return defaultSettings;
    }
    
    return settings;
  }

  async updatePlatformSettings(settingsUpdate: Partial<InsertPlatformSettings>): Promise<PlatformSettings> {
    // First ensure settings exist
    const currentSettings = await this.getPlatformSettings();
    
    const [updatedSettings] = await db
      .update(platformSettings)
      .set({
        ...settingsUpdate,
        updatedAt: new Date(),
      })
      .where(eq(platformSettings.id, currentSettings.id))
      .returning();
    
    return updatedSettings;
  }

  // Dashboard feature settings operations
  async getDashboardFeatureSettings(): Promise<DashboardFeatureSettings> {
    const [settings] = await db.select().from(dashboardFeatureSettings).limit(1);
    
    if (!settings) {
      // Create default settings if none exist
      const [defaultSettings] = await db
        .insert(dashboardFeatureSettings)
        .values({})
        .returning();
      return defaultSettings;
    }
    
    return settings;
  }

  async updateDashboardFeatureSettings(settingsUpdate: Partial<InsertDashboardFeatureSettings>): Promise<DashboardFeatureSettings> {
    // First ensure settings exist
    const currentSettings = await this.getDashboardFeatureSettings();
    
    const [updatedSettings] = await db
      .update(dashboardFeatureSettings)
      .set({
        ...settingsUpdate,
        updatedAt: new Date(),
      })
      .where(eq(dashboardFeatureSettings.id, currentSettings.id))
      .returning();
    
    return updatedSettings;
  }

  // User permission override operations
  async getUserPermissionOverride(userId: string): Promise<UserPermissionOverride | undefined> {
    const [override] = await db
      .select()
      .from(userPermissionOverrides)
      .where(eq(userPermissionOverrides.userId, userId));
    return override;
  }

  async getAllUserPermissionOverrides(): Promise<UserPermissionOverride[]> {
    return await db
      .select()
      .from(userPermissionOverrides)
      .orderBy(desc(userPermissionOverrides.createdAt));
  }

  async createUserPermissionOverride(override: InsertUserPermissionOverride): Promise<UserPermissionOverride> {
    const [newOverride] = await db
      .insert(userPermissionOverrides)
      .values(override)
      .returning();
    return newOverride;
  }

  async updateUserPermissionOverride(userId: string, overrideUpdate: Partial<InsertUserPermissionOverride>): Promise<UserPermissionOverride> {
    const [updatedOverride] = await db
      .update(userPermissionOverrides)
      .set({
        ...overrideUpdate,
        updatedAt: new Date(),
      })
      .where(eq(userPermissionOverrides.userId, userId))
      .returning();
    return updatedOverride;
  }

  async deleteUserPermissionOverride(userId: string): Promise<void> {
    await db
      .delete(userPermissionOverrides)
      .where(eq(userPermissionOverrides.userId, userId));
  }
}

export const storage = new DatabaseStorage();
