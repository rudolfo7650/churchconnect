import { sql } from "drizzle-orm";
import { 
  pgTable, 
  text, 
  varchar,
  integer,
  boolean,
  timestamp,
  decimal,
  jsonb,
  index,
  pgEnum,
  unique
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums for user roles and statuses
export const userRoleEnum = pgEnum('user_role', ['member', 'churchAdmin', 'superAdmin']);
export const eventCategoryEnum = pgEnum('event_category', ['service', 'social', 'outreach', 'education']);
export const prayerCategoryEnum = pgEnum('prayer_category', ['health', 'family', 'spiritual', 'financial', 'other']);
export const priorityEnum = pgEnum('priority', ['low', 'medium', 'high']);
export const productCategoryEnum = pgEnum('product_category', ['books', 'music', 'apparel', 'accessories', 'digital']);
export const paymentStatusEnum = pgEnum('payment_status', ['pending', 'completed', 'failed', 'refunded']);
export const donationTypeEnum = pgEnum('donation_type', ['one_time', 'recurring']);
export const donationFrequencyEnum = pgEnum('donation_frequency', ['weekly', 'monthly', 'quarterly', 'yearly']);
export const transactionTypeEnum = pgEnum('transaction_type', ['donation', 'ticket', 'product', 'subscription']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['active', 'past_due', 'canceled', 'unpaid']);
export const reminderTypeEnum = pgEnum('reminder_type', ['donation', 'subscription', 'payment', 'general']);
export const reminderStatusEnum = pgEnum('reminder_status', ['pending', 'sent', 'completed', 'cancelled']);
export const reminderFrequencyEnum = pgEnum("reminder_frequency", ["once", "daily", "weekly", "monthly"]);
export const reminderTriggerEnum = pgEnum("reminder_trigger", ["before_due", "after_due", "both"]);
export const automationStatusEnum = pgEnum("automation_status", ["active", "paused", "disabled"]);

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Churches table
export const churches = pgTable("churches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address"),
  phone: varchar("phone"),
  email: varchar("email"),
  website: text("website"),
  description: text("description"),
  logo: text("logo"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Users table (updated for Replit Auth and church system)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"), 
  fullName: text("full_name").notNull(),
  profileImageUrl: varchar("profile_image_url"),
  role: userRoleEnum("role").default("member").notNull(),
  churchId: varchar("church_id").references(() => churches.id),
  pin: varchar("pin", { length: 60 }), // Increased for bcrypt hash
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  // Birthday & Anniversary Management
  dateOfBirth: timestamp("date_of_birth"),
  anniversaryDate: timestamp("anniversary_date"),
  spouse: text("spouse"),
  // Notification & Settings
  emailNotifications: boolean("email_notifications").default(true),
  pushNotifications: boolean("push_notifications").default(true),
  eventNotifications: boolean("event_notifications").default(true),
  birthdayNotifications: boolean("birthday_notifications").default(true),
  anniversaryNotifications: boolean("anniversary_notifications").default(true),
  theme: varchar("theme").default("light"), // light, dark, auto
  calendarSyncEnabled: boolean("calendar_sync_enabled").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Events table
export const events = pgTable("events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  date: timestamp("date").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  location: text("location").notNull(),
  category: eventCategoryEnum("category").notNull(),
  maxAttendees: integer("max_attendees"),
  ticketPrice: decimal("ticket_price", { precision: 10, scale: 2 }),
  ticketsAvailable: integer("tickets_available"),
  ticketsSold: integer("tickets_sold").default(0),
  requiresPayment: boolean("requires_payment").default(false),
  imageUrl: text("image_url"),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  isActive: boolean("is_active").default(true),
  isSiteWide: boolean("is_site_wide").default(false), // Allow church admins to push events across all churches
  isFeatured: boolean("is_featured").default(false), // Mark events as featured for carousel display
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Event registrations
export const eventRegistrations = pgTable("event_registrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  registeredAt: timestamp("registered_at").defaultNow(),
  paymentStatus: paymentStatusEnum("payment_status").default("pending"),
  ticketCode: text("ticket_code"),
  qrCode: text("qr_code"), // Base64 encoded QR code image
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }),
  emailSent: boolean("email_sent").default(false),
}, (table) => [unique().on(table.eventId, table.userId)]);

// Event requests table (for members to request new events)
export const eventRequests = pgTable("event_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: eventCategoryEnum("category").notNull(),
  preferredDate: text("preferred_date").notNull(),
  location: text("location").notNull(),
  estimatedAttendees: text("estimated_attendees").notNull(),
  additionalNotes: text("additional_notes"),
  userId: varchar("user_id").references(() => users.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  status: varchar("status").default("pending"), // pending, approved, rejected
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Prayer requests table
export const prayerRequests = pgTable("prayer_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: prayerCategoryEnum("category").notNull(),
  isAnonymous: boolean("is_anonymous").default(false),
  userId: varchar("user_id").references(() => users.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  prayerCount: integer("prayer_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Prayer responses (who prayed for what)
export const prayers = pgTable("prayers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  prayerRequestId: varchar("prayer_request_id").references(() => prayerRequests.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  prayedAt: timestamp("prayed_at").defaultNow(),
}, (table) => [unique().on(table.prayerRequestId, table.userId)]);

// Announcements table
export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: priorityEnum("priority").default("medium"),
  category: text("category"),
  authorId: varchar("author_id").references(() => users.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products table for shop
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: productCategoryEnum("category").notNull(),
  imageUrl: text("image_url"),
  isDigital: boolean("is_digital").default(false),
  inStock: boolean("in_stock").default(true),
  stockCount: integer("stock_count"),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Cart items
export const cartItems = pgTable("cart_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  productId: varchar("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").default(1),
  addedAt: timestamp("added_at").defaultNow(),
}, (table) => [unique().on(table.userId, table.productId)]);

// Enums for chat functionality
export const chatRoomTypeEnum = pgEnum("chat_room_type", [
  "church", // Church-specific chat rooms
  "admin_only", // Church admin and Super admin only
  "global_admin", // Super admin across all churches
  "general" // Open to all members
]);

export const messageStatusEnum = pgEnum("message_status", [
  "sent",
  "delivered", 
  "read"
]);

// Enhanced Chat rooms with role-based access
export const chatRooms = pgTable("chat_rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  churchId: varchar("church_id").references(() => churches.id), // Nullable for global rooms
  roomType: chatRoomTypeEnum("room_type").default("church"),
  requiredRole: userRoleEnum("required_role").default("member"), // Minimum role required
  isActive: boolean("is_active").default(true),
  isPrivate: boolean("is_private").default(false),
  maxMembers: integer("max_members"),
  createdById: varchar("created_by_id").references(() => users.id), // Nullable for existing records
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced Chat messages with status and features
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  chatRoomId: varchar("chat_room_id").references(() => chatRooms.id).notNull(),
  replyToId: varchar("reply_to_id"), // For threaded replies - FK constraint added later
  messageStatus: messageStatusEnum("message_status").default("sent"),
  isEdited: boolean("is_edited").default(false),
  editedAt: timestamp("edited_at"),
  attachmentUrl: text("attachment_url"), // For file attachments
  attachmentType: varchar("attachment_type"), // image, file, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat room members for private rooms and permissions
export const chatRoomMembers = pgTable("chat_room_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatRoomId: varchar("chat_room_id").references(() => chatRooms.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
  lastSeenAt: timestamp("last_seen_at").defaultNow(),
  isAdmin: boolean("is_admin").default(false),
  canPost: boolean("can_post").default(true),
  canInvite: boolean("can_invite").default(false),
}, (table) => [unique().on(table.chatRoomId, table.userId)]);

// User presence and typing indicators
export const userPresence = pgTable("user_presence", {
  userId: varchar("user_id").primaryKey().references(() => users.id),
  chatRoomId: varchar("chat_room_id").references(() => chatRooms.id),
  isOnline: boolean("is_online").default(false),
  lastSeen: timestamp("last_seen").defaultNow(),
  isTyping: boolean("is_typing").default(false),
  typingStartedAt: timestamp("typing_started_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Live streams table
export const liveStreams = pgTable("live_streams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  streamUrl: text("stream_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  isLive: boolean("is_live").default(false),
  scheduledAt: timestamp("scheduled_at"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  viewerCount: integer("viewer_count").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Live stream viewers (for tracking)
export const liveStreamViewers = pgTable("live_stream_viewers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  streamId: varchar("stream_id").references(() => liveStreams.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
  leftAt: timestamp("left_at"),
}, (table) => [unique().on(table.streamId, table.userId)]);

// Donations table
export const donations = pgTable("donations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  donationType: donationTypeEnum("donation_type").notNull(),
  frequency: donationFrequencyEnum("frequency"),
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  paymentStatus: paymentStatusEnum("payment_status").default("pending"),
  donationMessage: text("donation_message"),
  isAnonymous: boolean("is_anonymous").default(false),
  emailReceiptSent: boolean("email_receipt_sent").default(false),
  nextDonationDate: timestamp("next_donation_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Subscription plans for churches
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency").default("usd"),
  billingInterval: varchar("billing_interval").default("monthly"), // monthly, yearly
  features: jsonb("features"), // JSON array of features
  maxMembers: integer("max_members"),
  maxEvents: integer("max_events"),
  maxStorage: integer("max_storage"), // in MB
  stripePriceId: varchar("stripe_price_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Church subscriptions
export const churchSubscriptions = pgTable("church_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  planId: varchar("plan_id").references(() => subscriptionPlans.id).notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  stripeCustomerId: varchar("stripe_customer_id"),
  status: subscriptionStatusEnum("status").default("active"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Transactions table (for all payment records)
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  transactionType: transactionTypeEnum("transaction_type").notNull(),
  relatedId: varchar("related_id"), // ID of related donation, ticket, product, etc.
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).default('0'),
  churchAmount: decimal("church_amount", { precision: 10, scale: 2 }).notNull(),
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  stripeTransferId: varchar("stripe_transfer_id"),
  paymentStatus: paymentStatusEnum("payment_status").default("pending"),
  currency: varchar("currency").default("usd"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment reminders table (for tracking overdue payments and notifications)
export const paymentReminders = pgTable("payment_reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  userId: varchar("user_id").references(() => users.id), // Optional - can be general church reminder
  reminderType: reminderTypeEnum("reminder_type").notNull(),
  relatedId: varchar("related_id"), // ID of related donation, subscription, transaction, etc.
  amount: decimal("amount", { precision: 10, scale: 2 }),
  currency: varchar("currency").default("usd"),
  dueDate: timestamp("due_date").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  reminderStatus: reminderStatusEnum("reminder_status").default("pending"),
  priority: priorityEnum("priority").default("medium"),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  smsSent: boolean("sms_sent").default(false),
  smsSentAt: timestamp("sms_sent_at"),
  lastReminderSent: timestamp("last_reminder_sent"),
  reminderCount: integer("reminder_count").default(0),
  maxReminders: integer("max_reminders").default(3),
  isActive: boolean("is_active").default(true),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Automatic payment reminder configurations
export const automaticReminderConfigs = pgTable("automatic_reminder_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  churchId: varchar("church_id").references(() => churches.id), // null for global settings
  name: text("name").notNull(),
  description: text("description"),
  reminderType: reminderTypeEnum("reminder_type").notNull(),
  isEnabled: boolean("is_enabled").default(true),
  status: automationStatusEnum("status").default("active"),
  
  // Trigger conditions
  triggerType: reminderTriggerEnum("trigger_type").default("after_due"),
  daysBefore: integer("days_before").default(0), // Send X days before due
  daysAfter: integer("days_after").default(1), // Send X days after due
  
  // Frequency and limits
  frequency: reminderFrequencyEnum("frequency").default("once"),
  maxReminders: integer("max_reminders").default(3),
  reminderInterval: integer("reminder_interval").default(7), // Days between reminders
  
  // Delivery channels
  sendEmail: boolean("send_email").default(true),
  sendSms: boolean("send_sms").default(false),
  sendInternal: boolean("send_internal").default(true),
  
  // Template content
  emailSubject: text("email_subject"),
  emailTemplate: text("email_template"),
  smsTemplate: text("sms_template"),
  internalTemplate: text("internal_template"),
  
  // Automation metadata
  lastProcessed: timestamp("last_processed"),
  nextProcessingTime: timestamp("next_processing_time"),
  totalRemindersSent: integer("total_reminders_sent").default(0),
  totalRecipients: integer("total_recipients").default(0),
  successRate: decimal("success_rate", { precision: 5, scale: 2 }).default("0.00"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Automatic reminder executions (audit trail for automation)
export const automaticReminderExecutions = pgTable("automatic_reminder_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  configId: varchar("config_id").references(() => automaticReminderConfigs.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  subscriptionId: varchar("subscription_id").references(() => churchSubscriptions.id),
  
  // Execution details
  executionType: text("execution_type").notNull(), // "scheduled", "manual", "triggered"
  triggerReason: text("trigger_reason"), // "overdue_payment", "approaching_due", etc.
  recipientsCount: integer("recipients_count").default(0),
  
  // Channel results
  emailsSent: integer("emails_sent").default(0),
  emailsSuccessful: integer("emails_successful").default(0),
  emailsFailed: integer("emails_failed").default(0),
  smssSent: integer("smss_sent").default(0),
  smssSuccessful: integer("smss_successful").default(0),
  smssFailed: integer("smss_failed").default(0),
  internalsSent: integer("internals_sent").default(0),
  internalsSuccessful: integer("internals_successful").default(0),
  internalsFailed: integer("internals_failed").default(0),
  
  // Execution metadata
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
  executionStatus: text("execution_status").default("pending"), // "pending", "running", "completed", "failed"
  
  createdAt: timestamp("created_at").defaultNow(),
});

// Commission settings (per church or global)
export const commissionSettings = pgTable("commission_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  churchId: varchar("church_id").references(() => churches.id), // null = global setting
  transactionType: transactionTypeEnum("transaction_type").notNull(),
  commissionPercentage: decimal("commission_percentage", { precision: 5, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payment providers enum
export const paymentProviderEnum = pgEnum("payment_provider", ["stripe", "paypal", "flutterwave", "other"]);

// Payment providers table
export const paymentProviders = pgTable("payment_providers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Stripe, PayPal, Flutterwave, etc.
  provider: paymentProviderEnum("provider").notNull(),
  isEnabled: boolean("is_enabled").default(false),
  isConnected: boolean("is_connected").default(false), // API test connection status
  apiKeyLast4: text("api_key_last4"), // Last 4 chars of API key for display
  webhookUrl: text("webhook_url"),
  webhookSecret: text("webhook_secret"), // Encrypted webhook secret
  testMode: boolean("test_mode").default(true),
  supportedCurrencies: text("supported_currencies").array().default(sql`ARRAY['USD']::text[]`), // JSON array of supported currencies
  features: text("features").array().default(sql`ARRAY[]::text[]`), // checkout, recurring, refunds, etc.
  configuration: text("configuration"), // JSON config for provider-specific settings
  lastConnectionCheck: timestamp("last_connection_check"),
  connectionError: text("connection_error"),
  monthlyVolume: decimal("monthly_volume", { precision: 15, scale: 2 }).default("0.00"),
  totalTransactions: integer("total_transactions").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChurchSchema = createInsertSchema(churches).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// API-specific schema that accepts date strings and transforms them to Date objects
export const insertEventApiSchema = insertEventSchema.omit({
  churchId: true,
  createdById: true,
}).extend({
  date: z.string().transform((str) => new Date(str)).refine((date) => !isNaN(date.getTime()), {
    message: "Invalid date",
  }),
  startTime: z.string().transform((str) => new Date(str)).refine((date) => !isNaN(date.getTime()), {
    message: "Invalid start time",
  }),
  endTime: z.string().nullable().transform((str) => str ? new Date(str) : null).refine((date) => !date || !isNaN(date.getTime()), {
    message: "Invalid end time",
  }),
});

export const insertEventRequestSchema = createInsertSchema(eventRequests).omit({
  id: true,
  status: true,
  reviewedBy: true,
  reviewedAt: true,
  reviewNotes: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPrayerRequestSchema = createInsertSchema(prayerRequests).omit({
  id: true,
  prayerCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLiveStreamSchema = createInsertSchema(liveStreams).omit({
  id: true,
  viewerCount: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDonationSchema = createInsertSchema(donations).omit({
  id: true,
  emailReceiptSent: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAutomaticReminderConfigSchema = createInsertSchema(automaticReminderConfigs).omit({
  id: true,
  lastProcessed: true,
  nextProcessingTime: true,
  totalRemindersSent: true,
  totalRecipients: true,
  successRate: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAutomaticReminderExecutionSchema = createInsertSchema(automaticReminderExecutions).omit({
  id: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
});

// TypeScript types for automatic reminder automation
export type AutomaticReminderConfig = typeof automaticReminderConfigs.$inferSelect;
export type InsertAutomaticReminderConfig = typeof automaticReminderConfigs.$inferInsert;
export type AutomaticReminderExecution = typeof automaticReminderExecutions.$inferSelect;
export type InsertAutomaticReminderExecution = typeof automaticReminderExecutions.$inferInsert;

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChurchSubscriptionSchema = createInsertSchema(churchSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCommissionSettingSchema = createInsertSchema(commissionSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentReminderSchema = createInsertSchema(paymentReminders).omit({
  id: true,
  emailSent: true,
  emailSentAt: true,
  smsSent: true,
  smsSentAt: true,
  lastReminderSent: true,
  reminderCount: true,
  resolvedAt: true,
  resolvedBy: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPaymentProviderSchema = createInsertSchema(paymentProviders).omit({
  id: true,
  isConnected: true,
  lastConnectionCheck: true,
  connectionError: true,
  monthlyVolume: true,
  totalTransactions: true,
  createdAt: true,
  updatedAt: true,
});

// Types for TypeScript
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type Church = typeof churches.$inferSelect;
export type InsertChurch = z.infer<typeof insertChurchSchema>;

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

export type EventRequest = typeof eventRequests.$inferSelect;
export type InsertEventRequest = z.infer<typeof insertEventRequestSchema>;

export type PrayerRequest = typeof prayerRequests.$inferSelect;
export type InsertPrayerRequest = z.infer<typeof insertPrayerRequestSchema>;

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

export type LiveStream = typeof liveStreams.$inferSelect;
export type InsertLiveStream = z.infer<typeof insertLiveStreamSchema>;

export type Donation = typeof donations.$inferSelect;
export type InsertDonation = z.infer<typeof insertDonationSchema>;

export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;

export type ChurchSubscription = typeof churchSubscriptions.$inferSelect;
export type InsertChurchSubscription = z.infer<typeof insertChurchSubscriptionSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type CommissionSetting = typeof commissionSettings.$inferSelect;
export type InsertCommissionSetting = z.infer<typeof insertCommissionSettingSchema>;

export type PaymentReminder = typeof paymentReminders.$inferSelect;
export type InsertPaymentReminder = z.infer<typeof insertPaymentReminderSchema>;

export type PaymentProvider = typeof paymentProviders.$inferSelect;
export type InsertPaymentProvider = z.infer<typeof insertPaymentProviderSchema>;

export type EventRegistration = typeof eventRegistrations.$inferSelect;
export type Prayer = typeof prayers.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type ChatRoom = typeof chatRooms.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;

export type LiveStreamViewer = typeof liveStreamViewers.$inferSelect;

// Birthday & Anniversary Management Tables
export const milestones = pgTable("milestones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  type: varchar("type").notNull(), // birthday, anniversary, baptism, membership
  date: timestamp("date").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  isRecurring: boolean("is_recurring").default(true),
  notifyDays: integer("notify_days").default(7), // Days before to notify
  churchId: varchar("church_id").references(() => churches.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Ticket Management System
export const tickets = pgTable("tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: varchar("category").notNull(), // technical, billing, access, general
  priority: priorityEnum("priority").default("medium"),
  status: varchar("status").default("open"), // open, in_progress, resolved, closed
  assignedTo: varchar("assigned_to").references(() => users.id),
  createdBy: varchar("created_by").references(() => users.id).notNull(),
  churchId: varchar("church_id").references(() => churches.id),
  resolution: text("resolution"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Access Management & Admin Dashboard Access  
export const accessLogs = pgTable("access_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adminUserId: varchar("admin_user_id").references(() => users.id).notNull(),
  targetChurchId: varchar("target_church_id").references(() => churches.id).notNull(),
  accessedUserId: varchar("accessed_user_id").references(() => users.id),
  action: text("action").notNull(), // login_as, view_dashboard, modify_settings
  details: jsonb("details"),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// User favorites table
export const userFavorites = pgTable("user_favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  eventId: varchar("event_id").references(() => events.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [unique().on(table.userId, table.eventId)]);

// Zod schemas for new tables
export const insertMilestoneSchema = createInsertSchema(milestones).omit({
  id: true,
  createdAt: true,
});

export const insertTicketSchema = createInsertSchema(tickets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccessLogSchema = createInsertSchema(accessLogs).omit({
  id: true,
  createdAt: true,
});

export const insertUserFavoriteSchema = createInsertSchema(userFavorites).omit({
  id: true,
  createdAt: true,
});

// New types for birthday & anniversary management
export type Milestone = typeof milestones.$inferSelect;
export type InsertMilestone = z.infer<typeof insertMilestoneSchema>;

export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = z.infer<typeof insertTicketSchema>;

export type AccessLog = typeof accessLogs.$inferSelect;
export type InsertAccessLog = z.infer<typeof insertAccessLogSchema>;

export type UserFavorite = typeof userFavorites.$inferSelect;
export type InsertUserFavorite = z.infer<typeof insertUserFavoriteSchema>;

// Enhanced Chat Zod schemas
export const insertChatRoomSchema = createInsertSchema(chatRooms).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatRoomMemberSchema = createInsertSchema(chatRoomMembers).omit({
  id: true,
  joinedAt: true,
  lastSeenAt: true,
});

export const insertUserPresenceSchema = createInsertSchema(userPresence).omit({
  lastSeen: true,
  typingStartedAt: true,
  updatedAt: true,
});

// Enhanced Chat types
export type EnhancedChatRoom = typeof chatRooms.$inferSelect;
export type InsertChatRoom = z.infer<typeof insertChatRoomSchema>;

export type EnhancedChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export type ChatRoomMember = typeof chatRoomMembers.$inferSelect;
export type InsertChatRoomMember = z.infer<typeof insertChatRoomMemberSchema>;

export type UserPresence = typeof userPresence.$inferSelect;
export type InsertUserPresence = z.infer<typeof insertUserPresenceSchema>;

// Additional validation schemas for API endpoints
export const updateUserProfileSchema = z.object({
  dateOfBirth: z.string().transform(str => new Date(str)).optional(),
  anniversaryDate: z.string().transform(str => new Date(str)).optional(),
  spouse: z.string().optional()
});

export const updateUserSettingsSchema = z.object({
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  eventNotifications: z.boolean().optional(),
  birthdayNotifications: z.boolean().optional(),
  anniversaryNotifications: z.boolean().optional(),
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  calendarSyncEnabled: z.boolean().optional()
});

export const updateMilestoneSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(500).optional(),
  date: z.string().transform(str => new Date(str)).optional(),
  category: z.enum(['birthday', 'anniversary', 'special', 'memorial']).optional(),
  userId: z.string().optional()
});

// Platform Settings table for super admin configuration
export const platformSettings = pgTable("platform_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Maintenance settings
  maintenanceEnabled: boolean("maintenance_enabled").default(false),
  maintenanceStartTime: timestamp("maintenance_start_time"),
  maintenanceEndTime: timestamp("maintenance_end_time"),
  maintenanceMessage: text("maintenance_message"),
  whitelistIps: text("whitelist_ips").array(),
  
  // Platform configuration
  currency: varchar("currency").default("USD"),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("5.00"),
  transactionFee: decimal("transaction_fee", { precision: 10, scale: 2 }).default("0.30"),
  minDonationAmount: decimal("min_donation_amount", { precision: 10, scale: 2 }).default("1.00"),
  platformName: text("platform_name").default("ChurchConnect"),
  platformLogo: text("platform_logo"),
  primaryColor: varchar("primary_color").default("#1f2937"),
  secondaryColor: varchar("secondary_color").default("#4b5563"),
  accentColor: varchar("accent_color").default("#3b82f6"),
  font: varchar("font").default("Inter"),
  timezone: varchar("timezone").default("America/New_York"),
  platformDescription: text("platform_description"),
  
  // Access control settings
  hideHomepageForChurchAdmins: boolean("hide_homepage_for_church_admins").default(false),
  hideHomepageForSuperAdmins: boolean("hide_homepage_for_super_admins").default(false),
  
  // Email templates
  welcomeEmailSubject: text("welcome_email_subject").default("Welcome to {{platform_name}}!"),
  welcomeEmailBody: text("welcome_email_body").default("Dear {{user_name}},\n\nWelcome to {{platform_name}}! We're excited to have you join our community.\n\nBest regards,\n{{platform_name}} Team"),
  resetEmailSubject: text("reset_email_subject").default("Reset Your Password - {{platform_name}}"),
  resetEmailBody: text("reset_email_body").default("Dear {{user_name}},\n\nYou've requested to reset your password. Click the link below to create a new password:\n\n{{reset_link}}\n\nIf you didn't request this, please ignore this email."),
  notificationEmailSubject: text("notification_email_subject").default("{{platform_name}} Notification"),
  notificationEmailBody: text("notification_email_body").default("Dear {{user_name}},\n\nYou have a new notification from {{platform_name}}.\n\n{{notification_content}}\n\nBest regards,\n{{platform_name}} Team"),
  
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Platform Settings schemas
export const insertPlatformSettingsSchema = createInsertSchema(platformSettings).omit({
  id: true,
  updatedAt: true,
}).extend({
  // Add custom validation for dates
  maintenanceStartTime: z.string().datetime().optional().or(z.literal("")),
  maintenanceEndTime: z.string().datetime().optional().or(z.literal("")),
  whitelistIps: z.array(z.string().ip()).optional(),
  currency: z.string().min(3).max(3),
  commissionRate: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid decimal with up to 2 decimal places"),
  transactionFee: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid decimal with up to 2 decimal places"),
  minDonationAmount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid decimal with up to 2 decimal places"),
  platformName: z.string().min(1).max(100),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color"),
  timezone: z.string().min(1),
  welcomeEmailSubject: z.string().min(1).max(200),
  welcomeEmailBody: z.string().min(1),
  resetEmailSubject: z.string().min(1).max(200),
  resetEmailBody: z.string().min(1),
  notificationEmailSubject: z.string().min(1).max(200),
  notificationEmailBody: z.string().min(1),
}).refine((data) => {
  if (data.maintenanceStartTime && data.maintenanceEndTime) {
    return new Date(data.maintenanceStartTime) < new Date(data.maintenanceEndTime);
  }
  return true;
}, {
  message: "Maintenance end time must be after start time",
  path: ["maintenanceEndTime"],
});

export const selectPlatformSettingsSchema = createSelectSchema(platformSettings);

export type PlatformSettings = typeof platformSettings.$inferSelect;
export type InsertPlatformSettings = z.infer<typeof insertPlatformSettingsSchema>;

// Dashboard Feature Settings table (Global dashboard feature control)
export const dashboardFeatureSettings = pgTable("dashboard_feature_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Core Dashboard Features
  showEvents: boolean("show_events").default(true),
  showAnnouncements: boolean("show_announcements").default(true),
  showPrayerRequests: boolean("show_prayer_requests").default(true),
  showLiveStreams: boolean("show_live_streams").default(true),
  showBirthdays: boolean("show_birthdays").default(true),
  showAnniversaries: boolean("show_anniversaries").default(true),
  showCommunityEvents: boolean("show_community_events").default(true),
  showMapsIntegration: boolean("show_maps_integration").default(false),
  
  // Action Permissions
  allowEventRegistration: boolean("allow_event_registration").default(true),
  allowPrayerSubmission: boolean("allow_prayer_submission").default(true),
  allowAnnouncementComments: boolean("allow_announcement_comments").default(true),
  
  // Layout Settings
  showCarousel: boolean("show_carousel").default(true),
  compactLayout: boolean("compact_layout").default(false),
  showFeatureDescriptions: boolean("show_feature_descriptions").default(true),
  showQuickActions: boolean("show_quick_actions").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User Permission Overrides table (User-specific permission overrides)
export const userPermissionOverrides = pgTable("user_permission_overrides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  
  // Override Dashboard Features (null = use global setting)
  showEvents: boolean("show_events"),
  showAnnouncements: boolean("show_announcements"),
  showPrayerRequests: boolean("show_prayer_requests"),
  showLiveStreams: boolean("show_live_streams"),
  showBirthdays: boolean("show_birthdays"),
  showAnniversaries: boolean("show_anniversaries"),
  showCommunityEvents: boolean("show_community_events"),
  showMapsIntegration: boolean("show_maps_integration"),
  
  // Override Action Permissions (null = use global setting)
  allowEventRegistration: boolean("allow_event_registration"),
  allowPrayerSubmission: boolean("allow_prayer_submission"),
  allowAnnouncementComments: boolean("allow_announcement_comments"),
  
  // Override Layout Settings (null = use global setting)
  showCarousel: boolean("show_carousel"),
  compactLayout: boolean("compact_layout"),
  showFeatureDescriptions: boolean("show_feature_descriptions"),
  showQuickActions: boolean("show_quick_actions"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [unique().on(table.userId)]); // One override per user

// Dashboard Feature Settings schemas
export const insertDashboardFeatureSettingsSchema = createInsertSchema(dashboardFeatureSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectDashboardFeatureSettingsSchema = createSelectSchema(dashboardFeatureSettings);

export type DashboardFeatureSettings = typeof dashboardFeatureSettings.$inferSelect;
export type InsertDashboardFeatureSettings = z.infer<typeof insertDashboardFeatureSettingsSchema>;

// User Permission Override schemas
export const insertUserPermissionOverrideSchema = createInsertSchema(userPermissionOverrides).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectUserPermissionOverrideSchema = createSelectSchema(userPermissionOverrides);

export type UserPermissionOverride = typeof userPermissionOverrides.$inferSelect;
export type InsertUserPermissionOverride = z.infer<typeof insertUserPermissionOverrideSchema>;

// Analytics Types
export interface AnalyticsOverview {
  totalChurches: number;
  totalUsers: number;
  totalEvents: number;
  totalDonations: number;
  totalRevenue: string;
  activeSubscriptions: number;
  totalTransactions: number;
  averageEventAttendance: number;
}

export interface ChurchAnalytics {
  churchId: string;
  churchName: string;
  memberCount: number;
  eventCount: number;
  totalDonations: string;
  activeSubscription: boolean;
  lastActivity: string;
  subscriptionPlan?: string;
}

export interface RevenueAnalytics {
  date: string;
  donations: string;
  eventTickets: string;
  subscriptions: string;
  products: string;
  total: string;
}

export interface UserEngagementAnalytics {
  period: string;
  activeUsers: number;
  newRegistrations: number;
  eventRegistrations: number;
  chatMessages: number;
  prayerRequests: number;
  donations: number;
}

export interface PopularContent {
  type: 'event' | 'product' | 'stream' | 'announcement';
  id: string;
  title: string;
  interactions: number;
  revenue?: string;
  churchName: string;
}

export interface DateRangeFilter {
  startDate: string;
  endDate: string;
}
