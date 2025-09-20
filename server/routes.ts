import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { insertEventSchema, insertEventApiSchema, insertEventRequestSchema, insertPrayerRequestSchema, insertAnnouncementSchema, insertChurchSchema, insertMilestoneSchema, insertTicketSchema, insertAccessLogSchema, insertUserFavoriteSchema, updateUserProfileSchema, updateUserSettingsSchema, updateMilestoneSchema, users, insertDashboardFeatureSettingsSchema, insertUserPermissionOverrideSchema, insertPaymentReminderSchema } from "@shared/schema";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sendWelcomeEmail } from "./services/emailService";
import Stripe from "stripe";
import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";
import session from "express-session";
import { parse } from "cookie";
import { unsign } from "cookie-signature";
import "./types"; // Import session type extensions

// Initialize Stripe (only if secret key is available)
let stripe: Stripe | null = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2023-10-16" as any,
  });
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

export async function registerRoutes(app: Express, sessionStore?: any): Promise<{ httpServer: Server, wsServer: any }> {
  // Registration route for new users
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { fullName, email, churchId, pin } = req.body;

      if (!fullName || !email || !churchId || !pin) {
        return res.status(400).json({ message: 'Full name, email, church, and PIN are required' });
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address' });
      }

      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        return res.status(400).json({ message: 'PIN must be exactly 4 digits' });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByFullNameAndChurch(fullName, churchId);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this name in this church' });
      }

      // Create new user
      const newUser = await storage.upsertUser({
        fullName,
        email,
        churchId,
        pin,
        role: 'member', // New users are always members
        isActive: true
      });

      // Set user session
      (req as any).session.userId = newUser.id;
      (req as any).session.churchId = newUser.churchId;
      (req as any).session.userRole = newUser.role;

      // Get church info for welcome email
      const church = await storage.getChurch(churchId);
      
      // Send welcome email if user has email
      if (newUser.email && church) {
        sendWelcomeEmail(newUser.email, newUser.fullName, church.name)
          .then(sent => {
            if (sent) {
              console.log(`Welcome email sent to ${newUser.email}`);
            } else {
              console.log(`Failed to send welcome email to ${newUser.email}`);
            }
          })
          .catch(err => {
            console.error('Welcome email error:', err);
          });
      }

      // Save session before responding
      (req as any).session.save((err: any) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ message: 'Failed to save session' });
        }

        // Broadcast analytics update for user registration
        if ((global as any).broadcastAnalyticsUpdate) {
          (global as any).broadcastAnalyticsUpdate('user_registration');
        }

        res.status(201).json({ 
          user: {
            id: newUser.id,
            fullName: newUser.fullName,
            email: newUser.email,
            role: newUser.role,
            churchId: newUser.churchId
          },
          message: 'Registration successful' 
        });
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ message: 'Registration failed' });
    }
  });

  // Custom authentication route for demo login (full name, church, PIN)
  app.post('/api/auth/demo-login', async (req, res) => {
    try {
      const { fullName, churchId, pin } = req.body;

      if (!fullName || !churchId || !pin) {
        return res.status(400).json({ message: 'Full name, church, and PIN are required' });
      }

      // Find user by full name and church
      let user = await storage.getUserByFullNameAndChurch(fullName, churchId);
      
      // If not found, check if this is a Super Admin (they have churchId = null)
      if (!user) {
        const superAdminUser = await storage.getUserByFullName(fullName);
        if (superAdminUser && superAdminUser.role === 'superAdmin') {
          user = superAdminUser;
        }
      }
      
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }

      // Verify PIN using bcrypt
      const isValidPin = await storage.verifyUserPin(user, pin);
      if (!isValidPin) {
        return res.status(401).json({ message: 'Invalid PIN' });
      }

      if (!user.isActive) {
        return res.status(401).json({ message: 'Account is inactive' });
      }

      // Set user session (simplified for demo)
      (req as any).session.userId = user.id;
      (req as any).session.churchId = user.churchId;
      (req as any).session.userRole = user.role;

      // Ensure session is saved before responding
      (req as any).session.save((err: any) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ message: 'Failed to save session' });
        }

        res.json({ 
          user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            churchId: user.churchId
          },
          message: 'Login successful' 
        });
      });
    } catch (error) {
      console.error('Demo login error:', error);
      res.status(500).json({ message: 'Login failed' });
    }
  });

  // Get current user
  app.get('/api/auth/user', async (req, res) => {
    try {
      const userId = (req as any).session?.userId;
      if (!userId) {
        return res.status(401).json({ message: 'Not authenticated' });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }

      res.json({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        churchId: user.churchId,
        isImpersonating: !!(req as any).session?.originalSession,
        originalSession: (req as any).session?.originalSession || null
      });
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: 'Failed to get user' });
    }
  });

  // Logout
  app.post('/api/auth/logout', async (req, res) => {
    try {
      (req as any).session.destroy((err: any) => {
        if (err) {
          return res.status(500).json({ message: 'Logout failed' });
        }
        res.json({ message: 'Logged out successfully' });
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ message: 'Logout failed' });
    }
  });

  // Get all churches (for login dropdown)
  app.get('/api/churches', async (req, res) => {
    try {
      const churches = await storage.getAllChurches();
      res.json(churches);
    } catch (error) {
      console.error('Get churches error:', error);
      res.status(500).json({ message: 'Failed to get churches' });
    }
  });

  // Middleware to check authentication
  const requireAuth = (req: any, res: any, next: any) => {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    req.userId = userId;
    req.churchId = req.session.churchId;
    req.userRole = req.session.userRole;
    
    // Debug logging for super admin authentication
    if (process.env.NODE_ENV === 'development') {
      console.log('Authentication middleware - Session data:', {
        userId: req.session.userId,
        userRole: req.session.userRole,
        churchId: req.session.churchId
      });
    }
    
    next();
  };

  // Middleware to check church admin or super admin role
  const requireChurchAdmin = (req: any, res: any, next: any) => {
    if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
      return res.status(403).json({ message: 'Church admin access required' });
    }
    next();
  };

  // Events API
  app.get('/api/events', requireAuth, async (req: any, res) => {
    try {
      const events = await storage.getEventsByChurch(req.churchId);
      res.json(events);
    } catch (error) {
      console.error('Get events error:', error);
      res.status(500).json({ message: 'Failed to get events' });
    }
  });

  // Get site-wide community events from other churches
  app.get('/api/events/community', requireAuth, async (req: any, res) => {
    try {
      const communityEvents = await storage.getCommunityEvents(req.churchId);
      res.json(communityEvents);
    } catch (error) {
      console.error('Get community events error:', error);
      res.status(500).json({ message: 'Failed to get community events' });
    }
  });

  // Get featured events for carousel display
  app.get('/api/events/featured', requireAuth, async (req: any, res) => {
    try {
      const featuredEvents = await storage.getFeaturedEvents();
      res.json(featuredEvents);
    } catch (error) {
      console.error('Get featured events error:', error);
      res.status(500).json({ message: 'Failed to get featured events' });
    }
  });

  app.post('/api/events', requireAuth, async (req: any, res) => {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('Event creation - User:', { userId: req.userId, churchId: req.churchId });
      }
      
      const eventData = insertEventApiSchema.parse(req.body);
      
      const finalData = {
        ...eventData,
        churchId: req.churchId,
        createdById: req.userId
      };
      
      const event = await storage.createEvent(finalData);
      res.status(201).json(event);
    } catch (error) {
      // Handle Zod validation errors
      if ((error as any)?.constructor?.name === 'ZodError') {
        const zodError = error as any;
        return res.status(400).json({ 
          message: 'Validation failed', 
          issues: zodError.issues 
        });
      }
      
      console.error('Create event error:', error);
      res.status(500).json({ message: 'Failed to create event' });
    }
  });

  // Event requests endpoint
  app.post('/api/event-requests', requireAuth, async (req: any, res) => {
    try {
      const eventRequestData = insertEventRequestSchema.parse(req.body);
      const eventRequest = await storage.createEventRequest({
        ...eventRequestData,
        churchId: req.churchId,
        userId: req.userId
      });
      res.status(201).json(eventRequest);
    } catch (error) {
      console.error('Create event request error:', error);
      res.status(500).json({ message: 'Failed to create event request' });
    }
  });

  // SECURE EVENT REGISTRATION - FREE EVENTS ONLY
  // This route is locked to free events only for security
  app.post('/api/events/:eventId/register', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.params;
      
      // Get event details to check if payment is required
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      if (!event.isActive) {
        return res.status(410).json({ message: 'Event is no longer active' });
      }

      // SECURITY: REJECT ALL PAID EVENTS - must use checkout flow
      if (event.requiresPayment) {
        return res.status(400).json({ 
          message: 'Paid events must use checkout flow. Use /api/events/:id/create-checkout instead.',
          requiresCheckout: true
        });
      }

      // Only handle FREE events from this point forward
      console.log(`Processing free event registration for event ${eventId} by user ${req.userId}`);

      // Register for FREE event using enhanced method with capacity checking
      const registration = await storage.registerForEventWithPayment(
        eventId, 
        req.userId, 
        undefined, // No payment intent for free events
        undefined  // No amount paid for free events
      );

      // Broadcast analytics update for event registration
      if ((global as any).broadcastAnalyticsUpdate) {
        (global as any).broadcastAnalyticsUpdate('event_registration');
      }

      res.status(201).json({ registration });
    } catch (error: any) {
      console.error('Free event registration error:', error);
      
      // Handle specific error cases
      if (error.message === 'Event not found') {
        return res.status(404).json({ message: 'Event not found' });
      }
      if (error.message === 'Event is sold out') {
        return res.status(410).json({ message: 'Event is sold out' });
      }
      if (error.message === 'User already registered for this event') {
        return res.status(409).json({ message: 'Already registered for this event' });
      }
      
      res.status(500).json({ message: 'Failed to register for event' });
    }
  });

  // Create Stripe Checkout session for paid event registration
  app.post('/api/events/:eventId/create-checkout', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.params;
      const { successUrl, cancelUrl } = req.body;
      
      if (!successUrl || !cancelUrl) {
        return res.status(400).json({ message: 'Success and cancel URLs are required' });
      }
      
      // Get event details
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      if (!event.isActive) {
        return res.status(410).json({ message: 'Event is no longer active' });
      }

      if (!event.requiresPayment || !event.ticketPrice) {
        return res.status(400).json({ message: 'This event does not require payment' });
      }

      // Check if Stripe is configured
      if (!stripe) {
        return res.status(500).json({ message: 'Payment processing not configured. Please contact administrator.' });
      }

      // Check if tickets are still available (without holding/reserving yet)
      if (event.ticketsAvailable !== null && (event.ticketsSold || 0) >= event.ticketsAvailable) {
        return res.status(410).json({ message: 'Event is sold out' });
      }

      // Check if user is already registered
      const existingRegistration = await storage.getUserEventRegistration(eventId, req.userId);
      if (existingRegistration) {
        return res.status(409).json({ message: 'Already registered for this event' });
      }

      // Create Stripe Checkout Session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: event.title,
              description: event.description,
              images: event.imageUrl ? [event.imageUrl] : undefined,
            },
            unit_amount: Math.round(parseFloat(event.ticketPrice) * 100), // Convert to cents
          },
          quantity: 1,
        }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          eventId: eventId,
          userId: req.userId,
          eventTitle: event.title,
        },
        expires_at: Math.floor(Date.now() / 1000) + (15 * 60), // 15 minutes expiration
      });

      res.json({
        checkoutUrl: session.url,
        sessionId: session.id
      });

    } catch (error: any) {
      console.error('Create checkout session error:', error);
      res.status(500).json({ message: 'Failed to create checkout session' });
    }
  });

  // Prayer Requests API
  app.get('/api/prayer-requests', requireAuth, async (req: any, res) => {
    try {
      const prayers = await storage.getPrayerRequestsByChurch(req.churchId);
      
      // Add user prayer status for each request
      const prayersWithStatus = await Promise.all(
        prayers.map(async (prayer) => {
          const userHasPrayed = await storage.getUserPrayerForRequest(prayer.id, req.userId);
          return { ...prayer, userHasPrayed };
        })
      );
      
      res.json(prayersWithStatus);
    } catch (error) {
      console.error('Get prayer requests error:', error);
      res.status(500).json({ message: 'Failed to get prayer requests' });
    }
  });

  app.post('/api/prayer-requests', requireAuth, async (req: any, res) => {
    try {
      // Defense-in-depth: verify auth worked
      if (!req.userId || !req.churchId) {
        console.error('Prayer request auth issue - missing userId or churchId');
        return res.status(401).json({ message: 'Authentication required' });
      }

      // Add userId and churchId from session, then validate complete data
      const dataToValidate = {
        ...req.body,
        userId: req.userId,
        churchId: req.churchId
      };
      
      console.log('Prayer request data to validate:', { 
        ...dataToValidate, 
        userId: '[hidden]', 
        churchId: '[hidden]' 
      });

      // Use safeParse for better error handling
      const validation = insertPrayerRequestSchema.safeParse(dataToValidate);
      if (!validation.success) {
        console.error('Prayer request validation error:', validation.error.issues);
        return res.status(400).json({ 
          message: 'Invalid prayer request data', 
          errors: validation.error.issues 
        });
      }

      const prayer = await storage.createPrayerRequest(validation.data);
      res.status(201).json(prayer);
    } catch (error: any) {
      console.error('Create prayer request error:', {
        name: error.name,
        message: error.message,
        code: error.code
      });
      
      // Handle database constraint errors
      if (error.code === '23503') { // Foreign key violation
        return res.status(400).json({ message: 'Invalid user or church reference' });
      }
      
      res.status(500).json({ message: 'Failed to create prayer request' });
    }
  });

  app.post('/api/prayer-requests/:prayerId/pray', requireAuth, async (req: any, res) => {
    try {
      const { prayerId } = req.params;
      
      // Check if already prayed
      const alreadyPrayed = await storage.getUserPrayerForRequest(prayerId, req.userId);
      if (alreadyPrayed) {
        return res.status(400).json({ message: 'Already prayed for this request' });
      }

      await storage.prayForRequest(prayerId, req.userId);
      res.json({ message: 'Prayer recorded' });
    } catch (error) {
      console.error('Pray for request error:', error);
      res.status(500).json({ message: 'Failed to record prayer' });
    }
  });

  // Announcements API
  app.get('/api/announcements', requireAuth, async (req: any, res) => {
    try {
      const announcements = await storage.getAnnouncementsByChurch(req.churchId);
      res.json(announcements);
    } catch (error) {
      console.error('Get announcements error:', error);
      res.status(500).json({ message: 'Failed to get announcements' });
    }
  });

  app.post('/api/announcements', requireAuth, async (req: any, res) => {
    try {
      const announcementData = insertAnnouncementSchema.parse(req.body);
      const announcement = await storage.createAnnouncement({
        ...announcementData,
        authorId: req.userId,
        churchId: req.churchId
      });
      res.status(201).json(announcement);
    } catch (error) {
      console.error('Create announcement error:', error);
      res.status(500).json({ message: 'Failed to create announcement' });
    }
  });

  // Middleware to check super admin role
  const requireSuperAdmin = (req: any, res: any, next: any) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Super admin middleware check - userRole:', req.userRole, 'expected: superAdmin');
    }
    
    if (req.userRole !== 'superAdmin') {
      console.log('Super admin access denied - userRole:', req.userRole, 'is not superAdmin');
      return res.status(403).json({ message: 'Super admin access required' });
    }
    next();
  };

  // Get all church admins (Super Admin only)
  app.get('/api/church-admins', requireAuth, requireSuperAdmin, async (req, res) => {
    try {
      const churchAdmins = await storage.getAllChurchAdmins();
      res.json(churchAdmins);
    } catch (error) {
      console.error('Error fetching church admins:', error);
      res.status(500).json({ message: 'Failed to fetch church admins' });
    }
  });

  // Impersonate church admin (Super Admin only)
  app.post('/api/auth/impersonate', requireAuth, requireSuperAdmin, async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: 'User ID is required' });
      }

      // Get the user to impersonate
      const userToImpersonate = await storage.getUser(userId);
      
      if (!userToImpersonate) {
        return res.status(404).json({ message: 'User not found' });
      }

      if (userToImpersonate.role !== 'churchAdmin') {
        return res.status(400).json({ message: 'Can only impersonate church admins' });
      }

      if (!userToImpersonate.isActive) {
        return res.status(400).json({ message: 'Cannot impersonate inactive user' });
      }

      // Store original session data for restoration
      const originalSession = {
        originalUserId: req.session.userId,
        originalChurchId: req.session.churchId,
        originalUserRole: req.session.userRole,
        isImpersonating: true,
        impersonationStartTime: new Date().toISOString()
      };

      // Regenerate session ID to prevent session fixation
      req.session.regenerate((err: any) => {
        if (err) {
          console.error('Session regeneration error:', err);
          return res.status(500).json({ message: 'Failed to start impersonation - session error' });
        }

        // Set impersonation session after regeneration
        req.session.userId = userToImpersonate.id;
        req.session.churchId = userToImpersonate.churchId;
        req.session.userRole = userToImpersonate.role;
        req.session.originalSession = originalSession;

        // Save session with new identity
        req.session.save((saveErr: any) => {
          if (saveErr) {
            console.error('Session save error:', saveErr);
            return res.status(500).json({ message: 'Failed to save impersonation session' });
          }

          // Log impersonation start for audit trail
          console.log(`AUDIT: Impersonation started by super admin ${originalSession.originalUserId} targeting church admin ${userToImpersonate.id} at ${new Date().toISOString()}`);

          res.json({
            message: 'Impersonation started successfully',
            impersonatedUser: {
              id: userToImpersonate.id,
              fullName: userToImpersonate.fullName,
              email: userToImpersonate.email,
              role: userToImpersonate.role,
              churchId: userToImpersonate.churchId
            },
            originalSession
          });
        });
      });
    } catch (error) {
      console.error('Impersonation error:', error);
      res.status(500).json({ message: 'Impersonation failed' });
    }
  });

  // Stop impersonation and restore original session
  app.post('/api/auth/stop-impersonation', requireAuth, async (req, res) => {
    try {
      if (!req.session.originalSession) {
        return res.status(400).json({ message: 'Not currently impersonating' });
      }

      const { originalUserId, originalChurchId, originalUserRole } = req.session.originalSession;
      const impersonatedUserId = req.session.userId; // Store for audit logging

      // Regenerate session ID to prevent session fixation 
      req.session.regenerate((err: any) => {
        if (err) {
          console.error('Session regeneration error:', err);
          return res.status(500).json({ message: 'Failed to stop impersonation - session error' });
        }

        // Restore original session after regeneration
        req.session.userId = originalUserId;
        req.session.churchId = originalChurchId;
        req.session.userRole = originalUserRole;
        // originalSession is already cleared by regeneration

        // Save restored session
        req.session.save((saveErr: any) => {
          if (saveErr) {
            console.error('Session save error:', saveErr);
            return res.status(500).json({ message: 'Failed to restore original session' });
          }

          // Log impersonation stop for audit trail
          console.log(`AUDIT: Impersonation stopped by super admin ${originalUserId}, was impersonating ${impersonatedUserId} at ${new Date().toISOString()}`);

          res.json({ message: 'Impersonation stopped successfully' });
        });
      });
    } catch (error) {
      console.error('Stop impersonation error:', error);
      res.status(500).json({ message: 'Failed to stop impersonation' });
    }
  });

  // Super Admin Announcement Management API
  app.get('/api/super-admin/announcements', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const announcements = await storage.getAllAnnouncements();
      res.json(announcements);
    } catch (error) {
      console.error('Get all announcements error:', error);
      res.status(500).json({ message: 'Failed to get announcements' });
    }
  });

  app.get('/api/super-admin/announcements/stats', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getAnnouncementStats();
      res.json(stats);
    } catch (error) {
      console.error('Get announcement stats error:', error);
      res.status(500).json({ message: 'Failed to get announcement statistics' });
    }
  });

  app.post('/api/super-admin/announcements', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      // Parse request body without authorId (it comes from session)
      const announcementData = insertAnnouncementSchema.omit({ authorId: true }).parse(req.body);
      const announcement = await storage.createAnnouncement({
        ...announcementData,
        authorId: req.userId,
        churchId: req.body.churchId || req.churchId // Allow specifying churchId for super admin
      });
      res.status(201).json(announcement);
    } catch (error) {
      console.error('Super admin create announcement error:', error);
      res.status(500).json({ message: 'Failed to create announcement' });
    }
  });

  app.put('/api/super-admin/announcements/:id', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      // Parse request body without authorId (it comes from session)
      const updates = insertAnnouncementSchema.omit({ authorId: true }).partial().parse(req.body);
      const announcement = await storage.updateAnnouncement(id, updates);
      res.json(announcement);
    } catch (error) {
      console.error('Update announcement error:', error);
      res.status(500).json({ message: 'Failed to update announcement' });
    }
  });

  app.delete('/api/super-admin/announcements/:id', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteAnnouncement(id);
      res.json({ message: 'Announcement deleted successfully' });
    } catch (error) {
      console.error('Delete announcement error:', error);
      res.status(500).json({ message: 'Failed to delete announcement' });
    }
  });

  // Products API
  app.get('/api/products', requireAuth, async (req: any, res) => {
    try {
      const products = await storage.getProductsByChurch(req.churchId);
      res.json(products);
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({ message: 'Failed to get products' });
    }
  });

  // Cart API
  app.get('/api/cart', requireAuth, async (req: any, res) => {
    try {
      const cartItems = await storage.getCartItems(req.userId);
      res.json(cartItems);
    } catch (error) {
      console.error('Get cart items error:', error);
      res.status(500).json({ message: 'Failed to get cart items' });
    }
  });

  app.post('/api/cart/add', requireAuth, async (req: any, res) => {
    try {
      const { productId, quantity } = req.body;
      
      if (!productId) {
        return res.status(400).json({ message: 'Product ID is required' });
      }

      const quantityToAdd = parseInt(quantity) || 1;
      if (quantityToAdd < 1) {
        return res.status(400).json({ message: 'Quantity must be at least 1' });
      }

      // Verify product exists and is active
      const product = await storage.getProduct(productId);
      if (!product || !product.isActive) {
        return res.status(404).json({ message: 'Product not found or inactive' });
      }

      // Verify product belongs to user's church for security
      if (product.churchId !== req.churchId) {
        return res.status(403).json({ message: 'Cannot add products from other churches' });
      }

      const cartItem = await storage.addToCart(req.userId, productId, quantityToAdd);
      res.status(201).json(cartItem);
    } catch (error) {
      console.error('Add to cart error:', error);
      res.status(500).json({ message: 'Failed to add item to cart' });
    }
  });

  app.delete('/api/cart/:productId', requireAuth, async (req: any, res) => {
    try {
      const { productId } = req.params;
      
      if (!productId) {
        return res.status(400).json({ message: 'Product ID is required' });
      }

      await storage.removeFromCart(req.userId, productId);
      res.json({ message: 'Item removed from cart' });
    } catch (error) {
      console.error('Remove from cart error:', error);
      res.status(500).json({ message: 'Failed to remove item from cart' });
    }
  });

  // Enhanced Chat Rooms API with Role-Based Access
  app.get('/api/chat-rooms', requireAuth, async (req: any, res) => {
    try {
      // Use role-based access: Super Admin sees all, Church Admin sees church + admin rooms, Members see church rooms
      const chatRooms = await storage.getChatRoomsByRole(req.userId, req.userRole, req.churchId);
      res.json(chatRooms);
    } catch (error) {
      console.error('Get chat rooms error:', error);
      res.status(500).json({ message: 'Failed to get chat rooms' });
    }
  });

  // Legacy endpoint for backward compatibility
  app.get('/api/chat-rooms/church/:churchId', requireAuth, async (req: any, res) => {
    try {
      const { churchId } = req.params;
      const chatRooms = await storage.getChatRoomsByChurch(churchId);
      res.json(chatRooms);
    } catch (error) {
      console.error('Get church chat rooms error:', error);
      res.status(500).json({ message: 'Failed to get church chat rooms' });
    }
  });

  app.get('/api/chat-rooms/:roomId/messages', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      const messages = await storage.getEnhancedChatMessages(roomId);
      res.json(messages);
    } catch (error) {
      console.error('Get chat messages error:', error);
      res.status(500).json({ message: 'Failed to get messages' });
    }
  });

  app.post('/api/chat-rooms/:roomId/messages', requireAuth, upload.single('file'), async (req: any, res) => {
    try {
      const { roomId } = req.params;
      const { content, messageType = 'text', attachment } = req.body;
      
      if (!content || !content.trim()) {
        return res.status(400).json({ message: 'Message content is required' });
      }

      const messageData = {
        userId: req.userId,
        chatRoomId: roomId,
        content: content.trim(),
        messageType,
        attachment,
        status: 'sent' as const
      };

      const message = await storage.createEnhancedChatMessage(messageData);
      res.status(201).json(message);
    } catch (error) {
      console.error('Send chat message error:', error);
      res.status(500).json({ message: 'Failed to send message' });
    }
  });

  // Enhanced Chat Room Management
  app.post('/api/chat-rooms', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { name, description, roomType = 'general', isPrivate = false, churchId } = req.body;
      
      if (!name || !name.trim()) {
        return res.status(400).json({ message: 'Room name is required' });
      }

      // Use the church ID from the authenticated user or allow super admins to specify
      const targetChurchId = req.userRole === 'superAdmin' ? (churchId || req.churchId) : req.churchId;

      const roomData = {
        name: name.trim(),
        description,
        churchId: targetChurchId,
        roomType,
        isPrivate,
        createdBy: req.userId,
        isActive: true
      };

      const room = await storage.createEnhancedChatRoom(roomData);
      
      // Auto-join the creator to the room
      await storage.joinChatRoom(req.userId, room.id);
      
      res.status(201).json(room);
    } catch (error) {
      console.error('Create chat room error:', error);
      res.status(500).json({ message: 'Failed to create chat room' });
    }
  });

  // Join/Leave Chat Room
  app.post('/api/chat-rooms/:roomId/join', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      await storage.joinChatRoom(req.userId, roomId);
      res.json({ message: 'Successfully joined chat room' });
    } catch (error) {
      console.error('Join chat room error:', error);
      res.status(500).json({ message: 'Failed to join chat room' });
    }
  });

  app.post('/api/chat-rooms/:roomId/leave', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      await storage.leaveChatRoom(req.userId, roomId);
      res.json({ message: 'Successfully left chat room' });
    } catch (error) {
      console.error('Leave chat room error:', error);
      res.status(500).json({ message: 'Failed to leave chat room' });
    }
  });

  // User Presence and Typing Indicators
  app.post('/api/chat-rooms/:roomId/presence', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      const { isOnline = true, isTyping = false } = req.body;
      
      const presence = await storage.updateUserPresence(req.userId, roomId, isOnline, isTyping);
      res.json(presence);
    } catch (error) {
      console.error('Update presence error:', error);
      res.status(500).json({ message: 'Failed to update presence' });
    }
  });

  app.get('/api/chat-rooms/:roomId/presence', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      const presence = await storage.getChatRoomPresence(roomId);
      res.json(presence);
    } catch (error) {
      console.error('Get presence error:', error);
      res.status(500).json({ message: 'Failed to get presence' });
    }
  });

  app.get('/api/chat-rooms/:roomId/typing', requireAuth, async (req: any, res) => {
    try {
      const { roomId } = req.params;
      const typingUsers = await storage.getTypingUsers(roomId);
      res.json(typingUsers);
    } catch (error) {
      console.error('Get typing users error:', error);
      res.status(500).json({ message: 'Failed to get typing users' });
    }
  });

  // Enhanced Chat Message Management
  app.put('/api/chat-rooms/:roomId/messages/:messageId', requireAuth, async (req: any, res) => {
    try {
      const { roomId, messageId } = req.params;
      const { content } = req.body;
      
      if (!content || !content.trim()) {
        return res.status(400).json({ message: 'Message content is required' });
      }

      const updatedMessage = await storage.updateChatMessage(messageId, content.trim(), req.userId);
      
      if (!updatedMessage) {
        return res.status(404).json({ message: 'Message not found or unauthorized' });
      }

      res.json(updatedMessage);
    } catch (error) {
      console.error('Update chat message error:', error);
      res.status(500).json({ message: 'Failed to update message' });
    }
  });

  app.delete('/api/chat-rooms/:roomId/messages/:messageId', requireAuth, async (req: any, res) => {
    try {
      const { roomId, messageId } = req.params;
      
      const deleted = await storage.deleteChatMessage(messageId, req.userId);
      
      if (!deleted) {
        return res.status(404).json({ message: 'Message not found or unauthorized' });
      }

      res.json({ message: 'Message deleted successfully' });
    } catch (error) {
      console.error('Delete chat message error:', error);
      res.status(500).json({ message: 'Failed to delete message' });
    }
  });

  // Object Storage API for file uploads
  app.get('/objects/:objectPath(*)', requireAuth, async (req: any, res) => {
    try {
      const userId = req.userId;
      const objectStorageService = new (require('./objectStorage').ObjectStorageService)();
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: require('./objectAcl').ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error('Error accessing object:', error);
      if (error instanceof require('./objectStorage').ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post('/api/objects/upload', requireAuth, async (req: any, res) => {
    try {
      const objectStorageService = new (require('./objectStorage').ObjectStorageService)();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error('Error getting upload URL:', error);
      res.status(500).json({ error: 'Failed to get upload URL' });
    }
  });

  app.put('/api/chat-attachments', requireAuth, async (req: any, res) => {
    try {
      if (!req.body.attachmentURL) {
        return res.status(400).json({ error: 'attachmentURL is required' });
      }

      const userId = req.userId;
      const objectStorageService = new (require('./objectStorage').ObjectStorageService)();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.attachmentURL,
        {
          owner: userId,
          visibility: "private", // Chat attachments are private by default
        },
      );

      res.status(200).json({ objectPath });
    } catch (error) {
      console.error('Error setting chat attachment policy:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Live Streaming API
  app.get('/api/live-streams', requireAuth, async (req: any, res) => {
    try {
      // Super admin sees all streams, others see their church's streams
      const streams = req.userRole === 'superAdmin' 
        ? await storage.getAllLiveStreams()
        : await storage.getLiveStreamsByChurch(req.churchId);
      res.json(streams);
    } catch (error) {
      console.error('Get live streams error:', error);
      res.status(500).json({ message: 'Failed to get live streams' });
    }
  });

  app.get('/api/live-streams/:streamId', requireAuth, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      const stream = await storage.getLiveStream(streamId);
      if (!stream) {
        return res.status(404).json({ message: 'Stream not found' });
      }
      res.json(stream);
    } catch (error) {
      console.error('Get live stream error:', error);
      res.status(500).json({ message: 'Failed to get live stream' });
    }
  });

  app.post('/api/live-streams', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { title, description, streamUrl, thumbnailUrl, scheduledAt } = req.body;
      
      if (!title || !streamUrl) {
        return res.status(400).json({ message: 'Title and stream URL are required' });
      }

      const stream = await storage.createLiveStream({
        title,
        description,
        streamUrl,
        thumbnailUrl,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        isLive: false,
        churchId: req.churchId,
        createdById: req.userId,
        isActive: true
      });
      
      res.status(201).json(stream);
    } catch (error) {
      console.error('Create live stream error:', error);
      res.status(500).json({ message: 'Failed to create live stream' });
    }
  });

  app.patch('/api/live-streams/:streamId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      const updates = req.body;
      
      const stream = await storage.getLiveStream(streamId);
      if (!stream) {
        return res.status(404).json({ message: 'Stream not found' });
      }

      // Check permissions
      if (req.userRole !== 'superAdmin' && stream.churchId !== req.churchId) {
        return res.status(403).json({ message: 'Unauthorized' });
      }

      const updatedStream = await storage.updateLiveStream(streamId, updates);
      res.json(updatedStream);
    } catch (error) {
      console.error('Update live stream error:', error);
      res.status(500).json({ message: 'Failed to update live stream' });
    }
  });

  app.delete('/api/live-streams/:streamId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      
      const stream = await storage.getLiveStream(streamId);
      if (!stream) {
        return res.status(404).json({ message: 'Stream not found' });
      }

      // Check permissions
      if (req.userRole !== 'superAdmin' && stream.churchId !== req.churchId) {
        return res.status(403).json({ message: 'Unauthorized' });
      }

      await storage.deleteLiveStream(streamId);
      res.json({ message: 'Stream deleted successfully' });
    } catch (error) {
      console.error('Delete live stream error:', error);
      res.status(500).json({ message: 'Failed to delete live stream' });
    }
  });

  app.post('/api/live-streams/:streamId/join', requireAuth, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      await storage.joinLiveStream(streamId, req.userId);
      const viewerCount = await storage.getStreamViewerCount(streamId);
      res.json({ message: 'Joined stream', viewerCount });
    } catch (error) {
      console.error('Join stream error:', error);
      res.status(500).json({ message: 'Failed to join stream' });
    }
  });

  app.post('/api/live-streams/:streamId/leave', requireAuth, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      await storage.leaveLiveStream(streamId, req.userId);
      const viewerCount = await storage.getStreamViewerCount(streamId);
      res.json({ message: 'Left stream', viewerCount });
    } catch (error) {
      console.error('Leave stream error:', error);
      res.status(500).json({ message: 'Failed to leave stream' });
    }
  });

  app.patch('/api/live-streams/:streamId/toggle-live', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { streamId } = req.params;
      const { isLive } = req.body;
      
      const stream = await storage.getLiveStream(streamId);
      if (!stream) {
        return res.status(404).json({ message: 'Stream not found' });
      }

      // Check permissions
      if (req.userRole !== 'superAdmin' && stream.churchId !== req.churchId) {
        return res.status(403).json({ message: 'Unauthorized' });
      }

      const updatedStream = await storage.updateLiveStream(streamId, {
        isLive,
        startedAt: isLive ? new Date() : stream.startedAt,
        endedAt: !isLive ? new Date() : null
      });
      
      res.json(updatedStream);
    } catch (error) {
      console.error('Toggle live stream error:', error);
      res.status(500).json({ message: 'Failed to toggle live stream' });
    }
  });

  // Payment confirmation route
  app.post('/api/events/:eventId/confirm-payment', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.params;
      const { paymentIntentId } = req.body;

      if (!paymentIntentId) {
        return res.status(400).json({ message: 'Payment intent ID is required' });
      }

      if (!stripe) {
        return res.status(500).json({ message: 'Payment processing not configured' });
      }

      // Get the payment intent from Stripe to verify payment status
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: 'Payment has not been completed' });
      }

      // Find the registration and update payment status
      const registration = await storage.getUserEventRegistration(eventId, req.userId);
      if (!registration) {
        return res.status(404).json({ message: 'Registration not found' });
      }

      if (registration.stripePaymentIntentId !== paymentIntentId) {
        return res.status(400).json({ message: 'Payment intent does not match registration' });
      }

      // Update registration with completed payment
      const updatedRegistration = await storage.updateEventRegistrationPayment(
        registration.id,
        paymentIntentId,
        'completed',
        paymentIntent.amount / 100 // Convert back from cents
      );

      // Broadcast analytics update for paid event registration
      if ((global as any).broadcastAnalyticsUpdate) {
        (global as any).broadcastAnalyticsUpdate('event_registration');
        (global as any).broadcastAnalyticsUpdate('transaction');
      }

      res.json({ 
        message: 'Payment confirmed successfully',
        registration: updatedRegistration 
      });
    } catch (error) {
      console.error('Payment confirmation error:', error);
      res.status(500).json({ message: 'Failed to confirm payment' });
    }
  });

  // Upload event image endpoint (Church Admin only)
  app.post('/api/events/:eventId/image', requireAuth, upload.single('image'), async (req: any, res) => {
    try {
      const { eventId } = req.params;
      
      if (!req.file) {
        return res.status(400).json({ message: 'No image file provided' });
      }

      // Get the event to verify ownership
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      // Check permissions - only church admins can upload images for their church's events
      if (req.userRole !== 'superAdmin' && (req.userRole !== 'churchAdmin' || event.churchId !== req.churchId)) {
        return res.status(403).json({ message: 'Unauthorized. Only church admins can upload event images.' });
      }

      // Process the image with sharp
      const filename = `${uuidv4()}.jpg`;
      const filepath = path.join('server/uploads/events', filename);
      
      // Ensure the directory exists
      await fs.mkdir(path.dirname(filepath), { recursive: true });

      // Process and save the image
      await sharp(req.file.buffer)
        .resize(1600, 900, { 
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ 
          quality: 80,
          progressive: true 
        })
        .toFile(filepath);

      // Delete previous image if it exists
      if (event.imageUrl) {
        const oldImagePath = path.join('server', event.imageUrl);
        try {
          await fs.unlink(oldImagePath);
        } catch (error) {
          // Ignore errors if old file doesn't exist
          console.log('Previous image file not found, continuing...');
        }
      }

      // Update event with new image URL
      const imageUrl = `/uploads/events/${filename}`;
      const updatedEvent = await storage.updateEvent(eventId, { imageUrl });

      res.json({
        message: 'Image uploaded successfully',
        event: updatedEvent,
        imageUrl
      });
    } catch (error) {
      console.error('Image upload error:', error);
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File size too large. Maximum size is 5MB.' });
        }
      }
      res.status(500).json({ message: 'Failed to upload image' });
    }
  });

  // Toggle event featured status (Church Admin only)
  app.patch('/api/events/:eventId/featured', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.params;
      const { isFeatured } = req.body;

      if (typeof isFeatured !== 'boolean') {
        return res.status(400).json({ message: 'isFeatured must be a boolean value' });
      }

      // Get the event to verify ownership
      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      // Check permissions - only church admins can feature events for their church
      if (req.userRole !== 'superAdmin' && (req.userRole !== 'churchAdmin' || event.churchId !== req.churchId)) {
        return res.status(403).json({ message: 'Unauthorized. Only church admins can feature events.' });
      }

      // Update event featured status
      const updatedEvent = await storage.updateEvent(eventId, { isFeatured });

      res.json({
        message: `Event ${isFeatured ? 'featured' : 'unfeatured'} successfully`,
        event: updatedEvent
      });
    } catch (error) {
      console.error('Toggle featured error:', error);
      res.status(500).json({ message: 'Failed to update featured status' });
    }
  });

  // Create payment intent route (for frontend checkout flow)
  app.post('/api/create-payment-intent', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.body;
      
      if (!stripe) {
        return res.status(500).json({ message: 'Payment processing not configured' });
      }

      const event = await storage.getEvent(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      if (!event.requiresPayment || !event.ticketPrice) {
        return res.status(400).json({ message: 'Event does not require payment' });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(parseFloat(event.ticketPrice) * 100), // Convert to cents
        currency: "usd",
        metadata: {
          eventId: eventId,
          userId: req.userId,
          eventTitle: event.title
        }
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error('Create payment intent error:', error);
      res.status(500).json({ message: 'Error creating payment intent: ' + error.message });
    }
  });

  // Favorites API
  app.get('/api/favorites', requireAuth, async (req: any, res) => {
    try {
      const favorites = await storage.getUserFavorites(req.userId);
      res.json(favorites);
    } catch (error) {
      console.error('Get favorites error:', error);
      res.status(500).json({ message: 'Failed to get favorites' });
    }
  });

  app.post('/api/favorites', requireAuth, async (req: any, res) => {
    try {
      // Validate request body
      const validation = insertUserFavoriteSchema.safeParse({
        userId: req.userId,
        eventId: req.body.eventId
      });
      
      if (!validation.success) {
        console.error('Favorite validation error:', validation.error.issues);
        return res.status(400).json({ 
          message: 'Invalid favorite data', 
          errors: validation.error.issues 
        });
      }

      // Check if event exists and is accessible to user
      const event = await storage.getEvent(req.body.eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      // Verify event belongs to user's church (security check)
      if (event.churchId !== req.churchId) {
        return res.status(403).json({ message: 'Cannot favorite events from other churches' });
      }

      // Check if already favorited
      const existingFavorite = await storage.getUserFavorite(req.userId, req.body.eventId);
      if (existingFavorite) {
        return res.status(400).json({ message: 'Event is already in favorites' });
      }

      const favorite = await storage.addUserFavorite(validation.data);
      res.status(201).json(favorite);
    } catch (error: any) {
      console.error('Add favorite error:', error);
      
      // Handle database constraint errors
      if (error.code === '23505') { // Unique violation
        return res.status(400).json({ message: 'Event is already in favorites' });
      }
      if (error.code === '23503') { // Foreign key violation
        return res.status(400).json({ message: 'Invalid event or user reference' });
      }
      
      res.status(500).json({ message: 'Failed to add favorite' });
    }
  });

  app.delete('/api/favorites/:eventId', requireAuth, async (req: any, res) => {
    try {
      const { eventId } = req.params;
      
      // Check if favorite exists
      const favorite = await storage.getUserFavorite(req.userId, eventId);
      if (!favorite) {
        return res.status(404).json({ message: 'Favorite not found' });
      }

      await storage.removeUserFavorite(req.userId, eventId);
      res.json({ message: 'Favorite removed successfully' });
    } catch (error) {
      console.error('Remove favorite error:', error);
      res.status(500).json({ message: 'Failed to remove favorite' });
    }
  });

  // PRODUCTION SECURITY: Store processed webhook event IDs for idempotency
  const processedWebhookEvents = new Map<string, Date>();
  
  // Clean up old processed events every hour (24 hour retention)
  setInterval(() => {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    for (const [eventId, processedAt] of Array.from(processedWebhookEvents.entries())) {
      if (processedAt < oneDayAgo) {
        processedWebhookEvents.delete(eventId);
      }
    }
  }, 60 * 60 * 1000); // Run every hour

  // CRITICAL PRODUCTION WEBHOOK: Secure Stripe webhook handler with idempotent processing
  app.post('/api/stripe/webhook', async (req, res) => {
    // SECURITY: Only accept POST requests - reject all other methods
    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed. Only POST requests accepted.' });
    }

    if (!stripe) {
      console.error('Stripe webhook called but Stripe not configured');
      return res.status(500).json({ message: 'Stripe not configured' });
    }

    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !endpointSecret) {
      console.error('Missing stripe signature or webhook secret');
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    let stripeEvent: any;

    try {
      // SECURITY: Verify webhook signature to ensure request is from Stripe
      stripeEvent = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).json({ message: 'Webhook signature verification failed' });
    }

    // PRODUCTION SECURITY: Implement idempotent processing to prevent duplicate handling
    const eventId = stripeEvent.id;
    if (processedWebhookEvents.has(eventId)) {
      console.log(`Webhook event ${eventId} already processed. Skipping duplicate.`);
      return res.json({ received: true, status: 'already_processed' });
    }

    try {
      // PRODUCTION: Handle multiple critical Stripe event types
      switch (stripeEvent.type) {
        case 'checkout.session.completed': {
          const session = stripeEvent.data.object;
          
          // Extract metadata from the session
          const eventId = session.metadata?.eventId;
          const userId = session.metadata?.userId;
          
          if (!eventId || !userId) {
            console.error('Missing eventId or userId in checkout session metadata:', session.metadata);
            return res.status(400).json({ message: 'Invalid session metadata' });
          }

          console.log(`Checkout session completed for event ${eventId} by user ${userId}`);

          // Confirm payment and increment ticket count atomically
          try {
            await storage.confirmEventPayment(eventId, userId, session.payment_intent as string);
            console.log(`Registration confirmed and ticket count updated for event ${eventId}`);
            
            // Broadcast analytics update for event transaction
            if ((global as any).broadcastAnalyticsUpdate) {
              (global as any).broadcastAnalyticsUpdate('transaction');
            }
          } catch (error: any) {
            console.error('Error confirming checkout payment:', error.message);
            // Don't return error to Stripe - we want to acknowledge receipt
            // But mark for manual investigation
          }
          
          break;
        }

        case 'payment_intent.succeeded': {
          const paymentIntent = stripeEvent.data.object;
          
          // Extract metadata from payment intent
          const eventId = paymentIntent.metadata?.eventId;
          const userId = paymentIntent.metadata?.userId;
          
          if (!eventId || !userId) {
            console.log(`Payment intent succeeded but missing metadata: ${paymentIntent.id}`);
            break; // Not an event payment, skip silently
          }

          console.log(`Payment intent succeeded for event ${eventId} by user ${userId}`);

          // Confirm payment and increment ticket count atomically
          try {
            await storage.confirmEventPayment(eventId, userId, paymentIntent.id);
            console.log(`Registration confirmed via payment intent for event ${eventId}`);
          } catch (error: any) {
            console.error('Error confirming payment intent:', error.message);
            // Don't return error to Stripe - we want to acknowledge receipt
          }
          
          break;
        }
        
        case 'checkout.session.expired': {
          const session = stripeEvent.data.object;
          console.log(`Checkout session expired: ${session.id}`);
          // Future: Could clean up any temporary reservations here
          break;
        }

        case 'payment_intent.payment_failed': {
          const paymentIntent = stripeEvent.data.object;
          console.log(`Payment failed for intent: ${paymentIntent.id}`);
          // Future: Could notify user of payment failure
          break;
        }
        
        default:
          console.log(`Unhandled Stripe webhook event type: ${stripeEvent.type}`);
      }

      // CRITICAL: Mark event as processed for idempotency
      processedWebhookEvents.set(eventId, new Date());

      // Return 200 to acknowledge receipt of the event
      res.json({ received: true, eventId, eventType: stripeEvent.type });
    } catch (error: any) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ message: 'Webhook handler error' });
    }
  });

  // === SUPER ADMIN ENDPOINTS ===

  // Global user management - get all users across all churches
  app.get('/api/super-admin/users', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({ message: 'Failed to get users' });
    }
  });

  // Update user role (super admin only)
  app.patch('/api/super-admin/users/:userId/role', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!['member', 'churchAdmin', 'superAdmin'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }

      const updatedUser = await storage.updateUserRole(userId, role);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Update user role error:', error);
      res.status(500).json({ message: 'Failed to update user role' });
    }
  });

  // Toggle user active status
  app.patch('/api/super-admin/users/:userId/status', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { isActive } = req.body;

      const updatedUser = await storage.updateUserStatus(userId, isActive);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Update user status error:', error);
      res.status(500).json({ message: 'Failed to update user status' });
    }
  });

  // Get specific user details (super admin only)
  app.get('/api/super-admin/users/:userId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(user);
    } catch (error) {
      console.error('Get user details error:', error);
      res.status(500).json({ message: 'Failed to get user details' });
    }
  });

  // Create new user (super admin only)
  app.post('/api/super-admin/users', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { insertUserSchema } = await import('@shared/schema');
      const validatedData = insertUserSchema.parse(req.body);

      const newUser = await storage.createUser(validatedData);
      res.status(201).json(newUser);
    } catch (error: any) {
      console.error('Create user error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid user data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create user' });
    }
  });

  // Update user details (super admin only)
  app.put('/api/super-admin/users/:userId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const { insertUserSchema } = await import('@shared/schema');
      
      // Create partial schema for updates
      const updateUserSchema = insertUserSchema.partial();
      const validatedData = updateUserSchema.parse(req.body);

      const updatedUser = await storage.updateUserProfile(userId, validatedData);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error: any) {
      console.error('Update user error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid user data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update user' });
    }
  });

  // Delete user (super admin only)
  app.delete('/api/super-admin/users/:userId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      
      // Prevent self-deletion
      if (userId === req.userId) {
        return res.status(400).json({ message: 'Cannot delete your own account' });
      }

      await storage.deleteUser(userId);
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  });

  // Reset user PIN (super admin only)
  app.post('/api/super-admin/users/:userId/reset-pin', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Generate a secure temporary PIN
      const tempPin = Math.floor(1000 + Math.random() * 9000).toString();
      
      // Hash the temporary PIN
      const bcrypt = await import('bcrypt');
      const hashedPin = await bcrypt.hash(tempPin, 10);

      // Update user with new PIN
      await storage.updateUserPin(userId, hashedPin);

      res.json({ 
        message: 'PIN reset successfully',
        temporaryPin: tempPin,
        note: 'Please provide this temporary PIN to the user securely'
      });
    } catch (error) {
      console.error('Reset PIN error:', error);
      res.status(500).json({ message: 'Failed to reset PIN' });
    }
  });

  // Bulk operations on users (super admin only)
  app.post('/api/super-admin/users/bulk', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { action, userIds } = req.body;
      
      if (!action || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ message: 'Action and user IDs are required' });
      }

      let result;
      switch (action) {
        case 'activate':
          result = await Promise.all(userIds.map(id => storage.updateUserStatus(id, true)));
          break;
        case 'deactivate':
          result = await Promise.all(userIds.map(id => storage.updateUserStatus(id, false)));
          break;
        case 'delete':
          // Prevent deletion of current user
          const safeUserIds = userIds.filter(id => id !== req.userId);
          result = await Promise.all(safeUserIds.map(id => storage.deleteUser(id)));
          break;
        case 'role-change':
          const { newRole } = req.body;
          if (!['member', 'churchAdmin', 'superAdmin'].includes(newRole)) {
            return res.status(400).json({ message: 'Invalid role' });
          }
          result = await Promise.all(userIds.map(id => storage.updateUserRole(id, newRole)));
          break;
        default:
          return res.status(400).json({ message: 'Invalid action' });
      }

      res.json({ 
        message: `Bulk ${action} completed successfully`,
        affectedUsers: result.length
      });
    } catch (error) {
      console.error('Bulk operation error:', error);
      res.status(500).json({ message: 'Failed to perform bulk operation' });
    }
  });

  // Export users data (super admin only)
  app.get('/api/super-admin/users/export', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { format = 'json' } = req.query;
      const users = await storage.getAllUsers();

      // Remove sensitive data
      const safeUsers = users.map(user => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        churchId: user.churchId,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }));

      if (format === 'csv') {
        // Simple CSV generation without external library
        const csvHeaders = 'id,fullName,email,role,churchId,isActive,createdAt,updatedAt\n';
        const csvRows = safeUsers.map(user => 
          `${user.id},"${user.fullName}","${user.email || ''}",${user.role},"${user.churchId || ''}",${user.isActive},${user.createdAt},${user.updatedAt}`
        ).join('\n');
        const csv = csvHeaders + csvRows;
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=users.csv');
        res.send(csv);
      } else {
        res.json(safeUsers);
      }
    } catch (error) {
      console.error('Export users error:', error);
      res.status(500).json({ message: 'Failed to export users' });
    }
  });

  // Add new church (super admin only)
  app.post('/api/super-admin/churches', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      // Validate request body with Zod schema
      const validation = insertChurchSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          message: 'Invalid church data', 
          errors: validation.error.errors 
        });
      }

      const newChurch = await storage.createChurch({
        ...validation.data,
        isActive: true
      });

      res.status(201).json(newChurch);
    } catch (error) {
      console.error('Create church error:', error);
      res.status(500).json({ message: 'Failed to create church' });
    }
  });

  // Toggle church active status
  app.patch('/api/super-admin/churches/:churchId/status', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { churchId } = req.params;
      const { isActive } = req.body;

      const updatedChurch = await storage.updateChurchStatus(churchId, isActive);
      if (!updatedChurch) {
        return res.status(404).json({ message: 'Church not found' });
      }

      res.json(updatedChurch);
    } catch (error) {
      console.error('Update church status error:', error);
      res.status(500).json({ message: 'Failed to update church status' });
    }
  });

  // Global analytics - platform statistics
  app.get('/api/super-admin/analytics', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getGlobalAnalytics();
      res.json(stats);
    } catch (error) {
      console.error('Get global analytics error:', error);
      res.status(500).json({ message: 'Failed to get analytics' });
    }
  });

  // Global activity feed
  app.get('/api/super-admin/activity', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const activity = await storage.getGlobalActivity();
      res.json(activity);
    } catch (error) {
      console.error('Get global activity error:', error);
      res.status(500).json({ message: 'Failed to get global activity' });
    }
  });

  // Get all churches for super admin (includes inactive)
  app.get('/api/super-admin/churches', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const churches = await storage.getAllChurchesAdmin(true);
      res.json(churches);
    } catch (error) {
      console.error('Get all churches admin error:', error);
      res.status(500).json({ message: 'Failed to get all churches' });
    }
  });

  // Cross-church analytics by church
  app.get('/api/super-admin/churches/:churchId/analytics', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { churchId } = req.params;
      const analytics = await storage.getChurchAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error('Get church analytics error:', error);
      res.status(500).json({ message: 'Failed to get church analytics' });
    }
  });

  // Get all events across all churches (super admin only)
  app.get('/api/super-admin/events', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const events = await storage.getAllEventsAdmin();
      res.json(events);
    } catch (error) {
      console.error('Get all events admin error:', error);
      res.status(500).json({ message: 'Failed to get all events' });
    }
  });

  // Get all donations across all churches (super admin only)
  app.get('/api/super-admin/donations', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const donations = await storage.getAllDonations();
      res.json(donations);
    } catch (error) {
      console.error('Get all donations admin error:', error);
      res.status(500).json({ message: 'Failed to get all donations' });
    }
  });

  // Get all transactions across all churches (super admin only)
  app.get('/api/super-admin/transactions', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const transactions = await storage.getAllTransactions();
      res.json(transactions);
    } catch (error) {
      console.error('Get all transactions admin error:', error);
      res.status(500).json({ message: 'Failed to get all transactions' });
    }
  });

  // Subscription management endpoints (super admin only)
  app.get('/api/super-admin/subscription-plans', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const plans = await storage.getAllSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error('Get all subscription plans error:', error);
      res.status(500).json({ message: 'Failed to get subscription plans' });
    }
  });

  app.get('/api/super-admin/church-subscriptions', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const subscriptions = await storage.getAllChurchSubscriptions();
      res.json(subscriptions);
    } catch (error) {
      console.error('Get all church subscriptions error:', error);
      res.status(500).json({ message: 'Failed to get church subscriptions' });
    }
  });

  app.post('/api/super-admin/subscription-plans', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const plan = await storage.createSubscriptionPlan(req.body);
      res.json(plan);
    } catch (error) {
      console.error('Create subscription plan error:', error);
      res.status(500).json({ message: 'Failed to create subscription plan' });
    }
  });

  app.patch('/api/super-admin/subscription-plans/:planId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { planId } = req.params;
      const plan = await storage.updateSubscriptionPlan(planId, req.body);
      res.json(plan);
    } catch (error) {
      console.error('Update subscription plan error:', error);
      res.status(500).json({ message: 'Failed to update subscription plan' });
    }
  });

  app.delete('/api/super-admin/subscription-plans/:planId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { planId } = req.params;
      await storage.deleteSubscriptionPlan(planId);
      res.json({ success: true });
    } catch (error) {
      console.error('Delete subscription plan error:', error);
      res.status(500).json({ message: 'Failed to delete subscription plan' });
    }
  });

  app.patch('/api/super-admin/church-subscriptions/:subscriptionId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { subscriptionId } = req.params;
      const subscription = await storage.updateChurchSubscription(subscriptionId, req.body);
      res.json(subscription);
    } catch (error) {
      console.error('Update church subscription error:', error);
      res.status(500).json({ message: 'Failed to update church subscription' });
    }
  });

  // Send payment reminder for church subscription (super admin only)
  app.post('/api/super-admin/church-subscriptions/:subscriptionId/send-reminder', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      // Validate params and body
      const paramsSchema = z.object({
        subscriptionId: z.string().uuid()
      });
      
      const reminderSchema = z.object({
        reminderType: z.enum(['email', 'sms', 'internal', 'all'])
      });
      
      const paramsResult = paramsSchema.safeParse(req.params);
      const bodyResult = reminderSchema.safeParse(req.body);
      
      if (!paramsResult.success) {
        return res.status(400).json({ 
          message: 'Invalid subscription ID', 
          errors: paramsResult.error.errors 
        });
      }
      
      if (!bodyResult.success) {
        return res.status(400).json({ 
          message: 'Invalid reminder type', 
          errors: bodyResult.error.errors 
        });
      }
      
      const { subscriptionId } = paramsResult.data;
      const { reminderType } = bodyResult.data;

      // Get the subscription details
      const subscription = await storage.getChurchSubscription(subscriptionId);
      if (!subscription) {
        return res.status(404).json({ message: 'Church subscription not found' });
      }

      // Get the church details
      const church = await storage.getChurch(subscription.churchId);
      if (!church) {
        return res.status(404).json({ message: 'Church not found' });
      }

      // Get the subscription plan details
      const plan = await storage.getSubscriptionPlan(subscription.planId);
      if (!plan) {
        return res.status(404).json({ message: 'Subscription plan not found' });
      }

      // Get church admin emails
      const churchAdmins = await storage.getChurchAdmins(subscription.churchId);
      if (!churchAdmins || churchAdmins.length === 0) {
        return res.status(404).json({ message: 'No church administrators found' });
      }

      let emailsSent = 0;
      let smsSent = 0;
      let internalSent = 0;
      let errors: string[] = [];
      const auditRecords: string[] = [];

      // Send reminders based on type
      if (reminderType === 'email' || reminderType === 'all') {
        const { sendPaymentReminderEmail } = await import('./services/emailService');
        
        for (const admin of churchAdmins) {
          let success = false;
          let errorMsg = '';
          
          try {
            const dueDate = subscription.currentPeriodEnd 
              ? new Date(subscription.currentPeriodEnd).toLocaleDateString() 
              : 'Not set';
            
            success = await sendPaymentReminderEmail(
              admin.email,
              church.name,
              plan.name,
              plan.price || '0',
              dueDate,
              plan.billingInterval || 'monthly'
            );
            
            if (success) {
              emailsSent++;
            } else {
              errorMsg = 'Email delivery failed';
              errors.push(`Failed to send email to admin`);
            }
          } catch (error) {
            console.error(`Error sending reminder email to admin:`, error);
            errorMsg = `Email error: ${error}`;
            errors.push(`Error sending email to admin`);
          }
          
          // Create audit record for this email attempt
          try {
            const auditRecord = await storage.createPaymentReminder({
              title: `Email Reminder: ${church.name} Subscription`,
              churchId: subscription.churchId,
              reminderType: 'subscription' as const,
              dueDate: subscription.currentPeriodEnd || new Date(),
              description: `Email reminder sent to admin for ${plan.name} subscription (${success ? 'Success' : 'Failed'})${errorMsg ? ': ' + errorMsg : ''}`,
              amount: parseFloat(plan.price || '0'),
              currency: plan.currency || 'USD',
              isActive: true,
              emailSent: success,
              smsSent: false,
              reminderStatus: success ? 'sent' as const : 'cancelled' as const,
              reminderCount: 1,
              subscriptionId: subscriptionId
            });
            auditRecords.push(auditRecord.id);
          } catch (auditError) {
            console.error('Failed to create email audit record:', auditError);
          }
        }
      }

      // SMS reminders 
      if (reminderType === 'sms' || reminderType === 'all') {
        const { sendPaymentReminderSms } = await import('./services/smsService');
        
        let success = false;
        let errorMsg = '';
        
        // Use church phone number for SMS since users don't have phone numbers in the current schema
        if (church.phone && church.phone.trim() !== '') {
          try {
            const dueDate = subscription.currentPeriodEnd 
              ? new Date(subscription.currentPeriodEnd).toLocaleDateString() 
              : 'Not set';
            
            success = await sendPaymentReminderSms(
              church.phone,
              church.name,
              plan.name,
              plan.price || '0',
              dueDate,
              plan.billingInterval || 'monthly'
            );
            
            if (success) {
              smsSent++;
            } else {
              errorMsg = 'SMS delivery failed';
              errors.push(`Failed to send SMS to church`);
            }
          } catch (error) {
            console.error(`Error sending reminder SMS to church:`, error);
            errorMsg = `SMS error: ${error}`;
            errors.push(`Error sending SMS to church`);
          }
        } else {
          errorMsg = 'Church phone number not available';
          errors.push('Church phone number not available for SMS');
        }
        
        // Create audit record for this SMS attempt
        try {
          const auditRecord = await storage.createPaymentReminder({
            title: `SMS Reminder: ${church.name} Subscription`,
            churchId: subscription.churchId,
            reminderType: 'subscription' as const,
            dueDate: subscription.currentPeriodEnd || new Date(),
            description: `SMS reminder sent to church for ${plan.name} subscription (${success ? 'Success' : 'Failed'})${errorMsg ? ': ' + errorMsg : ''}`,
            amount: parseFloat(plan.price || '0'),
            currency: plan.currency || 'USD',
            isActive: true,
            emailSent: false,
            smsSent: success,
            reminderStatus: success ? 'sent' as const : 'cancelled' as const,
            reminderCount: 1,
            subscriptionId: subscriptionId
          });
          auditRecords.push(auditRecord.id);
        } catch (auditError) {
          console.error('Failed to create SMS audit record:', auditError);
        }
      }

      // Internal message reminders
      if (reminderType === 'internal' || reminderType === 'all') {
        let success = false;
        let errorMsg = '';
        
        try {
          // Create internal payment reminder record
          const reminderData = {
            title: `Internal Reminder: ${church.name} Subscription`,
            churchId: subscription.churchId,
            reminderType: 'subscription' as const,
            dueDate: subscription.currentPeriodEnd || new Date(),
            description: `Internal payment reminder created for ${plan.name} subscription - visible in church admin dashboard`,
            amount: parseFloat(plan.price || '0'),
            currency: plan.currency || 'USD',
            isActive: true,
            emailSent: false,
            smsSent: false,
            reminderStatus: 'sent' as const,
            reminderCount: 1,
            subscriptionId: subscriptionId
          };
          
          const reminder = await storage.createPaymentReminder(reminderData);
          if (reminder) {
            internalSent = 1;
            success = true;
            auditRecords.push(reminder.id);
          }
        } catch (error) {
          console.error('Error creating internal reminder record:', error);
          errorMsg = `Internal reminder error: ${error}`;
          errors.push('Failed to create internal reminder');
        }
      }

      // Determine overall success
      const totalSent = emailsSent + smsSent + internalSent;
      const success = totalSent > 0;

      // Log the reminder activity with audit record count
      console.log(`Payment reminder sent to ${church.name} for subscription ${subscriptionId}: ${totalSent} successful, ${auditRecords.length} audit records created`);

      res.json({
        success,
        message: success 
          ? `Payment reminder sent successfully` 
          : `Payment reminder failed`,
        details: {
          emailsSent,
          smsSent,
          internalSent,
          totalSent,
          totalAdmins: churchAdmins.length,
          errorCount: errors.length,
          auditRecords: auditRecords.length,
          reminderType,
          churchName: church.name,
          subscriptionPlan: plan.name,
          ...(errors.length > 0 && { errors: errors })
        }
      });

    } catch (error) {
      console.error('Send payment reminder error:', error);
      res.status(500).json({ message: 'Failed to send payment reminder' });
    }
  });

  // Platform Settings management routes (Super Admin only)
  
  // GET /api/super-admin/platform-settings - Get platform settings
  app.get('/api/super-admin/platform-settings', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const settings = await storage.getPlatformSettings();
      res.json(settings);
    } catch (error) {
      console.error('Get platform settings error:', error);
      res.status(500).json({ message: 'Failed to get platform settings' });
    }
  });

  // PATCH /api/super-admin/platform-settings - Update platform settings
  app.patch('/api/super-admin/platform-settings', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { insertPlatformSettingsSchema } = await import('@shared/schema');
      
      // Create a partial schema that allows optional fields for partial updates
      // We'll validate each field that is present in the request body
      const requestFields = Object.keys(req.body);
      const partialData: any = {};
      
      // Only validate and include fields that are present in the request
      for (const field of requestFields) {
        partialData[field] = req.body[field];
      }
      
      // Use the insert schema to validate, but allow partial data
      // We'll catch validation errors for missing required fields
      let validatedData;
      try {
        validatedData = insertPlatformSettingsSchema.parse(partialData);
      } catch (validationError: any) {
        // For partial updates, we'll ignore missing field errors
        // but still validate the fields that are present
        if (validationError.name === 'ZodError') {
          // Filter out "required" errors and only keep format/type errors
          const nonRequiredErrors = validationError.errors.filter((err: any) => 
            err.code !== 'invalid_type' || err.message !== 'Required'
          );
          
          if (nonRequiredErrors.length > 0) {
            return res.status(400).json({ 
              message: 'Invalid platform settings data', 
              errors: nonRequiredErrors 
            });
          }
        }
        // If all errors were "required" field errors, use the partial data as-is
        validatedData = partialData;
      }

      const updatedSettings = await storage.updatePlatformSettings(validatedData);
      res.json(updatedSettings);
    } catch (error: any) {
      console.error('Update platform settings error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ 
          message: 'Invalid platform settings data', 
          errors: error.errors 
        });
      }
      res.status(500).json({ message: 'Failed to update platform settings' });
    }
  });

  // Public platform settings endpoint for access control
  app.get('/api/platform-settings', async (req: any, res) => {
    try {
      const settings = await storage.getPlatformSettings();
      // Only return access control settings that are safe to expose publicly
      res.json({
        hideHomepageForChurchAdmins: settings?.hideHomepageForChurchAdmins || false,
        hideHomepageForSuperAdmins: settings?.hideHomepageForSuperAdmins || false
      });
    } catch (error) {
      console.error('Get platform settings error:', error);
      // Return default values if there's an error
      res.json({
        hideHomepageForChurchAdmins: false,
        hideHomepageForSuperAdmins: false
      });
    }
  });

  // Church member management routes (Church Admin)
  app.get('/api/church/members', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const members = await storage.getUsersByChurch(req.churchId);
      res.json(members);
    } catch (error) {
      console.error('Error fetching church members:', error);
      res.status(500).json({ message: 'Failed to fetch members' });
    }
  });

  app.post('/api/church/members', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const insertUserSchema = createInsertSchema(users).omit({ 
        id: true, 
        createdAt: true, 
        updatedAt: true 
      }).extend({
        dateOfBirth: z.string().optional().transform((str) => str ? new Date(str) : undefined)
      });
      
      const validatedData = insertUserSchema.parse({
        ...req.body,
        churchId: req.churchId
      });

      const newUser = await storage.createUser(validatedData);
      res.status(201).json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Validation failed', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create user' });
    }
  });

  app.put('/api/church/members/:id/role', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const { role } = req.body;
      if (!['member', 'churchAdmin'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role. Must be member or churchAdmin.' });
      }

      const updatedUser = await storage.updateUserRole(req.params.id, role);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user role:', error);
      res.status(500).json({ message: 'Failed to update user role' });
    }
  });

  app.put('/api/church/members/:id/status', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const { isActive } = req.body;
      const updatedUser = await storage.updateUserStatus(req.params.id, isActive);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user status:', error);
      res.status(500).json({ message: 'Failed to update user status' });
    }
  });

  app.delete('/api/church/members/:id', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      await storage.deleteUser(req.params.id);
      res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  });

  // Church-specific analytics routes (Church Admin)
  app.get('/api/analytics/church', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const analytics = await storage.getChurchSpecificAnalytics(req.churchId);
      res.json(analytics);
    } catch (error) {
      console.error('Error fetching church analytics:', error);
      res.status(500).json({ message: 'Failed to fetch analytics' });
    }
  });

  app.get('/api/analytics/church/timeline', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const days = parseInt(req.query.days as string) || 30;
      const timeline = await storage.getChurchActivityTimeline(req.churchId, days);
      res.json(timeline);
    } catch (error) {
      console.error('Error fetching church timeline:', error);
      res.status(500).json({ message: 'Failed to fetch timeline' });
    }
  });

  app.get('/api/analytics/church/growth', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const months = parseInt(req.query.months as string) || 6;
      const growth = await storage.getChurchMemberGrowth(req.churchId, months);
      res.json(growth);
    } catch (error) {
      console.error('Error fetching church growth:', error);
      res.status(500).json({ message: 'Failed to fetch growth data' });
    }
  });

  app.get('/api/analytics/church/events', requireAuth, async (req: any, res) => {
    try {
      if (req.userRole !== 'churchAdmin' && req.userRole !== 'superAdmin') {
        return res.status(403).json({ message: 'Access denied. Church admin role required.' });
      }

      const eventAnalytics = await storage.getChurchEventAnalytics(req.churchId);
      res.json(eventAnalytics);
    } catch (error) {
      console.error('Error fetching church event analytics:', error);
      res.status(500).json({ message: 'Failed to fetch event analytics' });
    }
  });

  // Analytics routes (Super Admin only)

  // GET /api/super-admin/analytics/overview - Get platform overview analytics
  app.get('/api/super-admin/analytics/overview', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const overview = await storage.getAnalyticsOverview();
      res.json(overview);
    } catch (error) {
      console.error('Get analytics overview error:', error);
      res.status(500).json({ message: 'Failed to get analytics overview' });
    }
  });

  // GET /api/super-admin/analytics/churches - Get church analytics data
  app.get('/api/super-admin/analytics/churches', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const churchAnalytics = await storage.getChurchAnalytics();
      res.json(churchAnalytics);
    } catch (error) {
      console.error('Get church analytics error:', error);
      res.status(500).json({ message: 'Failed to get church analytics' });
    }
  });

  // GET /api/super-admin/analytics/revenue - Get revenue analytics with date range
  app.get('/api/super-admin/analytics/revenue', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: 'Start date and end date are required' });
      }

      const revenueAnalytics = await storage.getRevenueAnalytics(startDate as string, endDate as string);
      res.json(revenueAnalytics);
    } catch (error) {
      console.error('Get revenue analytics error:', error);
      res.status(500).json({ message: 'Failed to get revenue analytics' });
    }
  });

  // GET /api/super-admin/analytics/engagement - Get user engagement analytics
  app.get('/api/super-admin/analytics/engagement', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: 'Start date and end date are required' });
      }

      const engagementAnalytics = await storage.getUserEngagementAnalytics(startDate as string, endDate as string);
      res.json(engagementAnalytics);
    } catch (error) {
      console.error('Get engagement analytics error:', error);
      res.status(500).json({ message: 'Failed to get engagement analytics' });
    }
  });

  // GET /api/super-admin/analytics/popular-content - Get popular content analytics
  app.get('/api/super-admin/analytics/popular-content', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const popularContent = await storage.getPopularContent();
      res.json(popularContent);
    } catch (error) {
      console.error('Get popular content analytics error:', error);
      res.status(500).json({ message: 'Failed to get popular content analytics' });
    }
  });

  // Member Dashboard Control routes (Super Admin only)
  
  // GET /api/super-admin/member-dashboard/settings - Get global dashboard feature settings
  app.get('/api/super-admin/member-dashboard/settings', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const settings = await storage.getDashboardFeatureSettings();
      res.json(settings);
    } catch (error) {
      console.error('Get dashboard feature settings error:', error);
      res.status(500).json({ message: 'Failed to get dashboard feature settings' });
    }
  });

  // PUT /api/super-admin/member-dashboard/settings - Update global dashboard feature settings  
  app.put('/api/super-admin/member-dashboard/settings', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const validatedData = insertDashboardFeatureSettingsSchema.partial().parse(req.body);
      const updatedSettings = await storage.updateDashboardFeatureSettings(validatedData);
      res.json(updatedSettings);
    } catch (error: any) {
      console.error('Update dashboard feature settings error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid dashboard settings data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update dashboard feature settings' });
    }
  });

  // GET /api/super-admin/member-dashboard/overrides - Get all user permission overrides
  app.get('/api/super-admin/member-dashboard/overrides', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const overrides = await storage.getAllUserPermissionOverrides();
      res.json(overrides);
    } catch (error) {
      console.error('Get user permission overrides error:', error);
      res.status(500).json({ message: 'Failed to get user permission overrides' });
    }
  });

  // POST /api/super-admin/member-dashboard/overrides - Create user permission override
  app.post('/api/super-admin/member-dashboard/overrides', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const validatedData = insertUserPermissionOverrideSchema.parse(req.body);
      
      // Check if override already exists for this user
      const existingOverride = await storage.getUserPermissionOverride(validatedData.userId);
      if (existingOverride) {
        return res.status(409).json({ message: 'User permission override already exists. Use PUT to update.' });
      }
      
      const newOverride = await storage.createUserPermissionOverride(validatedData);
      res.status(201).json(newOverride);
    } catch (error: any) {
      console.error('Create user permission override error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid override data', errors: error.errors });
      }
      // Handle unique constraint violation if check above somehow missed it
      if (error.message && error.message.includes('unique')) {
        return res.status(409).json({ message: 'User permission override already exists' });
      }
      res.status(500).json({ message: 'Failed to create user permission override' });
    }
  });

  // PUT /api/super-admin/member-dashboard/overrides/:userId - Update user permission override
  app.put('/api/super-admin/member-dashboard/overrides/:userId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const validatedData = insertUserPermissionOverrideSchema.partial().parse(req.body);
      
      // Check if override exists first
      const existingOverride = await storage.getUserPermissionOverride(userId);
      if (!existingOverride) {
        return res.status(404).json({ message: 'User permission override not found' });
      }
      
      const updatedOverride = await storage.updateUserPermissionOverride(userId, validatedData);
      res.json(updatedOverride);
    } catch (error: any) {
      console.error('Update user permission override error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid override data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update user permission override' });
    }
  });

  // DELETE /api/super-admin/member-dashboard/overrides/:userId - Delete user permission override
  app.delete('/api/super-admin/member-dashboard/overrides/:userId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      await storage.deleteUserPermissionOverride(userId);
      res.status(204).send();
    } catch (error) {
      console.error('Delete user permission override error:', error);
      res.status(500).json({ message: 'Failed to delete user permission override' });
    }
  });

  // Payment provider management routes (Super Admin only)
  
  // GET /api/super-admin/payment-providers - Get all payment providers
  app.get('/api/super-admin/payment-providers', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const providers = await storage.getAllPaymentProviders();
      
      // Create safe DTO - only return non-sensitive fields
      const safeProviders = providers.map(provider => ({
        id: provider.id,
        name: provider.name,
        provider: provider.provider,
        isEnabled: provider.isEnabled,
        isConnected: provider.isConnected,
        webhookUrl: provider.webhookUrl,
        testMode: provider.testMode,
        supportedCurrencies: provider.supportedCurrencies,
        features: provider.features,
        apiKeyLast4: provider.apiKeyLast4,
        lastConnectionCheck: provider.lastConnectionCheck,
        connectionError: provider.connectionError,
        monthlyVolume: provider.monthlyVolume,
        transactionCount: provider.totalTransactions,
        createdAt: provider.createdAt,
        updatedAt: provider.updatedAt
      }));
      res.json(safeProviders);
    } catch (error: any) {
      console.error('Get payment providers error:', error);
      res.status(500).json({ message: 'Failed to fetch payment providers' });
    }
  });

  // POST /api/super-admin/payment-providers - Create new payment provider
  app.post('/api/super-admin/payment-providers', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { insertPaymentProviderSchema } = await import('@shared/schema');
      const validatedData = insertPaymentProviderSchema.parse(req.body);
      const newProvider = await storage.createPaymentProvider(validatedData);
      
      // Create safe DTO - only return non-sensitive fields
      const safeProvider = {
        id: newProvider.id,
        name: newProvider.name,
        provider: newProvider.provider,
        isEnabled: newProvider.isEnabled,
        isConnected: newProvider.isConnected,
        webhookUrl: newProvider.webhookUrl,
        testMode: newProvider.testMode,
        supportedCurrencies: newProvider.supportedCurrencies,
        features: newProvider.features,
        apiKeyLast4: newProvider.apiKeyLast4,
        lastConnectionCheck: newProvider.lastConnectionCheck,
        connectionError: newProvider.connectionError,
        monthlyVolume: newProvider.monthlyVolume,
        transactionCount: newProvider.totalTransactions,
        createdAt: newProvider.createdAt,
        updatedAt: newProvider.updatedAt
      };
      res.status(201).json(safeProvider);
    } catch (error: any) {
      console.error('Create payment provider error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create payment provider' });
    }
  });

  // PATCH /api/super-admin/payment-providers/:providerId - Update payment provider
  app.patch('/api/super-admin/payment-providers/:providerId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      const { insertPaymentProviderSchema } = await import('@shared/schema');
      
      // Allow partial updates by making all fields optional
      const partialSchema = insertPaymentProviderSchema.partial();
      const validatedData = partialSchema.parse(req.body);

      const updatedProvider = await storage.updatePaymentProvider(providerId, validatedData);
      
      // Create safe DTO - only return non-sensitive fields
      const safeProvider = {
        id: updatedProvider.id,
        name: updatedProvider.name,
        provider: updatedProvider.provider,
        isEnabled: updatedProvider.isEnabled,
        isConnected: updatedProvider.isConnected,
        webhookUrl: updatedProvider.webhookUrl,
        testMode: updatedProvider.testMode,
        supportedCurrencies: updatedProvider.supportedCurrencies,
        features: updatedProvider.features,
        apiKeyLast4: updatedProvider.apiKeyLast4,
        lastConnectionCheck: updatedProvider.lastConnectionCheck,
        connectionError: updatedProvider.connectionError,
        monthlyVolume: updatedProvider.monthlyVolume,
        transactionCount: updatedProvider.totalTransactions,
        createdAt: updatedProvider.createdAt,
        updatedAt: updatedProvider.updatedAt
      };
      res.json(safeProvider);
    } catch (error: any) {
      console.error('Update payment provider error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update payment provider' });
    }
  });

  // DELETE /api/super-admin/payment-providers/:providerId - Delete payment provider
  app.delete('/api/super-admin/payment-providers/:providerId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      await storage.deletePaymentProvider(providerId);
      res.json({ message: 'Payment provider deleted successfully' });
    } catch (error: any) {
      console.error('Delete payment provider error:', error);
      res.status(500).json({ message: 'Failed to delete payment provider' });
    }
  });

  // POST /api/super-admin/payment-providers/:providerId/test - Test payment provider connection
  app.post('/api/super-admin/payment-providers/:providerId/test', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      const isConnected = await storage.testPaymentProviderConnection(providerId);
      
      res.json({ 
        providerId,
        connected: isConnected,
        testedAt: new Date().toISOString()
      });
    } catch (error: any) {
      console.error('Test payment provider connection error:', error);
      res.status(500).json({ message: 'Failed to test payment provider connection' });
    }
  });

  // =====================================================
  // 💰 PAYMENT REMINDER MANAGEMENT ENDPOINTS
  // =====================================================

  // Church Admin Payment Reminders - Get reminders for their church (Super Admin gets all)
  app.get('/api/payment-reminders', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      // Super admin can see all reminders across churches
      if (req.userRole === 'superAdmin') {
        const reminders = await storage.getAllPaymentReminders();
        res.json(reminders);
      } else {
        // Church admin sees only their church's reminders
        const reminders = await storage.getPaymentRemindersByChurch(req.session.churchId);
        res.json(reminders);
      }
    } catch (error: any) {
      console.error('Get payment reminders error:', error);
      res.status(500).json({ message: 'Failed to get payment reminders' });
    }
  });

  // Church Admin - Create payment reminder for their church
  app.post('/api/payment-reminders', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      // Super admin cannot use this endpoint - they must use the super-admin endpoint to specify churchId
      if (req.userRole === 'superAdmin') {
        return res.status(403).json({ 
          message: 'Super admins must use /api/super-admin/payment-reminders endpoint to specify churchId explicitly' 
        });
      }
      
      // Strip server-managed fields from client input
      const clientData = insertPaymentReminderSchema
        .omit({ 
          churchId: true, 
          reminderCount: true, 
          emailSent: true, 
          smsSent: true,
          emailSentAt: true,
          smsSentAt: true,
          lastReminderSent: true,
          createdAt: true,
          updatedAt: true
        })
        .parse(req.body);
      
      const finalData = {
        ...clientData,
        churchId: req.session.churchId,
        reminderCount: 0,
        emailSent: false,
        smsSent: false,
        reminderStatus: 'pending' as const
      };
      
      const reminder = await storage.createPaymentReminder(finalData);
      res.status(201).json(reminder);
    } catch (error: any) {
      console.error('Create payment reminder error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create payment reminder' });
    }
  });

  // Church Admin - Update payment reminder
  app.patch('/api/payment-reminders/:reminderId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { reminderId } = req.params;
      
      // Get reminder to check church ownership
      const reminder = await storage.getPaymentReminder(reminderId);
      if (!reminder) {
        return res.status(404).json({ message: 'Payment reminder not found' });
      }
      
      // Check if reminder belongs to user's church (unless super admin)
      if (req.userRole !== 'superAdmin' && reminder.churchId !== req.session.churchId) {
        return res.status(403).json({ message: 'Access denied to this payment reminder' });
      }
      
      // Explicitly whitelist only the fields that church admins can update
      const whitelistedFields = ['title', 'description', 'amount', 'dueDate', 'priority', 'notes', 'isActive', 'memberId', 'donationId', 'subscriptionId', 'transactionId', 'reminderType'];
      const filteredBody = Object.fromEntries(
        Object.entries(req.body).filter(([key]) => whitelistedFields.includes(key))
      );
      
      const allowedUpdates = insertPaymentReminderSchema
        .pick({ 
          title: true, 
          description: true, 
          amount: true, 
          dueDate: true, 
          priority: true, 
          notes: true, 
          isActive: true, 
          memberId: true, 
          donationId: true, 
          subscriptionId: true, 
          transactionId: true, 
          reminderType: true
        })
        .partial()
        .parse(filteredBody);
      
      const updatedReminder = await storage.updatePaymentReminder(reminderId, allowedUpdates);
      res.json(updatedReminder);
    } catch (error: any) {
      console.error('Update payment reminder error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update payment reminder' });
    }
  });

  // Church Admin - Mark reminder as sent
  app.post('/api/payment-reminders/:reminderId/mark-sent', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { reminderId } = req.params;
      const { type } = req.body; // 'email' or 'sms'
      
      if (!type || !['email', 'sms'].includes(type)) {
        return res.status(400).json({ message: 'Type must be either "email" or "sms"' });
      }
      
      // Get reminder to check church ownership
      const reminder = await storage.getPaymentReminder(reminderId);
      if (!reminder) {
        return res.status(404).json({ message: 'Payment reminder not found' });
      }
      
      // Check if reminder belongs to user's church (unless super admin)
      if (req.userRole !== 'superAdmin' && reminder.churchId !== req.session.churchId) {
        return res.status(403).json({ message: 'Access denied to this payment reminder' });
      }
      
      const updatedReminder = await storage.markReminderSent(reminderId, type);
      res.json(updatedReminder);
    } catch (error: any) {
      console.error('Mark reminder sent error:', error);
      res.status(500).json({ message: 'Failed to mark reminder as sent' });
    }
  });

  // Church Admin - Get overdue reminders for their church (Super Admin gets all overdue)
  app.get('/api/payment-reminders/overdue', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      // Super admin can see all overdue reminders across churches
      if (req.userRole === 'superAdmin') {
        const reminders = await storage.getOverduePaymentReminders();
        res.json(reminders);
      } else {
        // Church admin sees only their church's overdue reminders
        const reminders = await storage.getOverduePaymentReminders(req.session.churchId);
        res.json(reminders);
      }
    } catch (error: any) {
      console.error('Get overdue payment reminders error:', error);
      res.status(500).json({ message: 'Failed to get overdue payment reminders' });
    }
  });

  // Super Admin Payment Reminders - Get all reminders across all churches
  app.get('/api/super-admin/payment-reminders', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const reminders = await storage.getAllPaymentReminders();
      res.json(reminders);
    } catch (error: any) {
      console.error('Get all payment reminders error:', error);
      res.status(500).json({ message: 'Failed to get payment reminders' });
    }
  });

  // Super Admin - Create payment reminder for any church
  app.post('/api/super-admin/payment-reminders', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      // Strip server-managed fields from client input (super admin must specify churchId)
      const clientData = insertPaymentReminderSchema
        .omit({ 
          reminderCount: true, 
          emailSent: true, 
          smsSent: true,
          emailSentAt: true,
          smsSentAt: true,
          lastReminderSent: true,
          createdAt: true,
          updatedAt: true
        })
        .parse(req.body);
      
      // Super admin must provide a valid churchId
      if (!clientData.churchId) {
        return res.status(400).json({ 
          message: 'Super admin must specify churchId when creating payment reminders' 
        });
      }
      
      const finalData = {
        ...clientData,
        reminderCount: 0,
        emailSent: false,
        smsSent: false,
        reminderStatus: clientData.reminderStatus || 'pending' as const
      };
      
      const reminder = await storage.createPaymentReminder(finalData);
      res.status(201).json(reminder);
    } catch (error: any) {
      console.error('Super admin create payment reminder error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create payment reminder' });
    }
  });

  // Super Admin - Update any payment reminder
  app.patch('/api/super-admin/payment-reminders/:reminderId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { reminderId } = req.params;
      
      // Explicitly whitelist fields that super admins can update (including churchId)
      const whitelistedFields = ['title', 'description', 'amount', 'dueDate', 'priority', 'notes', 'isActive', 'memberId', 'donationId', 'subscriptionId', 'transactionId', 'reminderType', 'churchId', 'reminderStatus'];
      const filteredBody = Object.fromEntries(
        Object.entries(req.body).filter(([key]) => whitelistedFields.includes(key))
      );
      
      const allowedUpdates = insertPaymentReminderSchema
        .pick({ 
          title: true, 
          description: true, 
          amount: true, 
          dueDate: true, 
          priority: true, 
          notes: true, 
          isActive: true, 
          memberId: true, 
          donationId: true, 
          subscriptionId: true, 
          transactionId: true, 
          reminderType: true,
          churchId: true,
          reminderStatus: true
        })
        .partial()
        .parse(filteredBody);
      
      const updatedReminder = await storage.updatePaymentReminder(reminderId, allowedUpdates);
      res.json(updatedReminder);
    } catch (error: any) {
      console.error('Super admin update payment reminder error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update payment reminder' });
    }
  });

  // Super Admin - Delete payment reminder
  app.delete('/api/super-admin/payment-reminders/:reminderId', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { reminderId } = req.params;
      await storage.deletePaymentReminder(reminderId);
      res.json({ message: 'Payment reminder deleted successfully' });
    } catch (error: any) {
      console.error('Delete payment reminder error:', error);
      res.status(500).json({ message: 'Failed to delete payment reminder' });
    }
  });

  // Super Admin - Get all overdue reminders across all churches
  app.get('/api/super-admin/payment-reminders/overdue', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const reminders = await storage.getOverduePaymentReminders();
      res.json(reminders);
    } catch (error: any) {
      console.error('Get all overdue payment reminders error:', error);
      res.status(500).json({ message: 'Failed to get overdue payment reminders' });
    }
  });

  // =====================================================
  // 🎂 BIRTHDAY & ANNIVERSARY MANAGEMENT ENDPOINTS
  // =====================================================

  // GET /api/birthdays - Get upcoming birthdays for current user's church
  app.get('/api/birthdays', requireAuth, async (req: any, res) => {
    try {
      // Validate and sanitize query parameters
      let days = 30;
      if (req.query.days) {
        const parsedDays = parseInt(req.query.days as string);
        if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 365) {
          return res.status(400).json({ message: 'Days parameter must be between 1 and 365' });
        }
        days = parsedDays;
      }
      
      const birthdays = await storage.getUpcomingBirthdays(req.session.churchId, days);
      res.json(birthdays);
    } catch (error: any) {
      console.error('Get birthdays error:', error);
      res.status(500).json({ message: 'Failed to get birthdays' });
    }
  });

  // GET /api/anniversaries - Get upcoming anniversaries for current user's church
  app.get('/api/anniversaries', requireAuth, async (req: any, res) => {
    try {
      // Validate and sanitize query parameters
      let days = 30;
      if (req.query.days) {
        const parsedDays = parseInt(req.query.days as string);
        if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 365) {
          return res.status(400).json({ message: 'Days parameter must be between 1 and 365' });
        }
        days = parsedDays;
      }
      
      const anniversaries = await storage.getUpcomingAnniversaries(req.session.churchId, days);
      res.json(anniversaries);
    } catch (error: any) {
      console.error('Get anniversaries error:', error);
      res.status(500).json({ message: 'Failed to get anniversaries' });
    }
  });

  // GET /api/milestones - Get milestones for current user's church
  app.get('/api/milestones', requireAuth, async (req: any, res) => {
    try {
      const milestones = await storage.getMilestonesByChurch(req.session.churchId);
      res.json(milestones);
    } catch (error: any) {
      console.error('Get milestones error:', error);
      res.status(500).json({ message: 'Failed to get milestones' });
    }
  });

  // POST /api/milestones - Create a new milestone (Admin only)
  app.post('/api/milestones', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const milestoneData = insertMilestoneSchema.parse(req.body);
      milestoneData.churchId = req.session.churchId;
      
      const milestone = await storage.createMilestone(milestoneData);
      res.status(201).json(milestone);
    } catch (error: any) {
      console.error('Create milestone error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create milestone' });
    }
  });

  // PUT /api/milestones/:milestoneId - Update milestone (Admin only with ownership check)
  app.put('/api/milestones/:milestoneId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { milestoneId } = req.params;
      
      // SECURITY: Verify milestone belongs to user's church before update
      const existingMilestone = await storage.getMilestonesByChurch(req.session.churchId);
      const milestone = existingMilestone.find(m => m.id === milestoneId);
      
      if (!milestone) {
        return res.status(404).json({ message: 'Milestone not found or access denied' });
      }
      
      // Validate and sanitize updates using Zod schema
      const updates = updateMilestoneSchema.parse(req.body);
      
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: 'No valid fields to update' });
      }
      
      const updatedMilestone = await storage.updateMilestone(milestoneId, updates);
      if (!updatedMilestone) {
        return res.status(404).json({ message: 'Milestone not found' });
      }
      
      res.json(updatedMilestone);
    } catch (error: any) {
      console.error('Update milestone error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update milestone' });
    }
  });

  // DELETE /api/milestones/:milestoneId - Delete milestone (Admin only with ownership check)
  app.delete('/api/milestones/:milestoneId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { milestoneId } = req.params;
      
      // SECURITY: Verify milestone belongs to user's church before deletion
      const existingMilestones = await storage.getMilestonesByChurch(req.session.churchId);
      const milestone = existingMilestones.find(m => m.id === milestoneId);
      
      if (!milestone) {
        return res.status(404).json({ message: 'Milestone not found or access denied' });
      }
      
      const deleted = await storage.deleteMilestone(milestoneId);
      
      if (!deleted) {
        return res.status(404).json({ message: 'Milestone not found' });
      }
      
      res.json({ message: 'Milestone deleted successfully' });
    } catch (error: any) {
      console.error('Delete milestone error:', error);
      res.status(500).json({ message: 'Failed to delete milestone' });
    }
  });

  // =====================================================
  // ⚙️ USER SETTINGS & PROFILE MANAGEMENT
  // =====================================================

  // PUT /api/users/profile - Update user birthday/anniversary profile
  app.put('/api/users/profile', requireAuth, async (req: any, res) => {
    try {
      // Validate and sanitize input using Zod schema
      const validatedData = updateUserProfileSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserProfile(req.session.userId, validatedData);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      res.json({
        id: updatedUser.id,
        fullName: updatedUser.fullName,
        dateOfBirth: updatedUser.dateOfBirth,
        anniversaryDate: updatedUser.anniversaryDate,
        spouse: updatedUser.spouse
      });
    } catch (error: any) {
      console.error('Update profile error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update profile' });
    }
  });

  // PUT /api/users/settings - Update user notification and theme settings
  app.put('/api/users/settings', requireAuth, async (req: any, res) => {
    try {
      // Validate and sanitize input using Zod schema
      const validatedSettings = updateUserSettingsSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserSettings(req.session.userId, validatedSettings);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      res.json({
        emailNotifications: updatedUser.emailNotifications,
        pushNotifications: updatedUser.pushNotifications,
        eventNotifications: updatedUser.eventNotifications,
        birthdayNotifications: updatedUser.birthdayNotifications,
        anniversaryNotifications: updatedUser.anniversaryNotifications,
        theme: updatedUser.theme,
        calendarSyncEnabled: updatedUser.calendarSyncEnabled
      });
    } catch (error: any) {
      console.error('Update settings error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update settings' });
    }
  });

  // =====================================================
  // 🎫 TICKET MANAGEMENT SYSTEM
  // =====================================================

  // GET /api/tickets - Get tickets (all for super admin, church-specific for admin, user-specific for members)
  app.get('/api/tickets', requireAuth, async (req: any, res) => {
    try {
      let tickets;
      
      if (req.session.userRole === 'superAdmin') {
        tickets = await storage.getAllTickets();
      } else if (req.session.userRole === 'churchAdmin') {
        tickets = await storage.getTicketsByChurch(req.session.churchId);
      } else {
        tickets = await storage.getTicketsByUser(req.session.userId);
      }
      
      res.json(tickets);
    } catch (error: any) {
      console.error('Get tickets error:', error);
      res.status(500).json({ message: 'Failed to get tickets' });
    }
  });

  // POST /api/tickets - Create a new ticket
  app.post('/api/tickets', requireAuth, async (req: any, res) => {
    try {
      const ticketData = insertTicketSchema.parse(req.body);
      ticketData.createdBy = req.session.userId;
      ticketData.churchId = req.session.churchId;
      
      const ticket = await storage.createTicket(ticketData);
      res.status(201).json(ticket);
    } catch (error: any) {
      console.error('Create ticket error:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Invalid request data', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create ticket' });
    }
  });

  // PUT /api/tickets/:ticketId - Update ticket (admin only)
  app.put('/api/tickets/:ticketId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { ticketId } = req.params;
      const updates = req.body;
      
      if (updates.status === 'resolved') {
        updates.resolvedAt = new Date();
      }
      
      const ticket = await storage.updateTicket(ticketId, updates);
      if (!ticket) {
        return res.status(404).json({ message: 'Ticket not found' });
      }
      
      res.json(ticket);
    } catch (error: any) {
      console.error('Update ticket error:', error);
      res.status(500).json({ message: 'Failed to update ticket' });
    }
  });

  // DELETE /api/tickets/:ticketId - Delete ticket (admin only)
  app.delete('/api/tickets/:ticketId', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const { ticketId } = req.params;
      const deleted = await storage.deleteTicket(ticketId);
      
      if (!deleted) {
        return res.status(404).json({ message: 'Ticket not found' });
      }
      
      res.json({ message: 'Ticket deleted successfully' });
    } catch (error: any) {
      console.error('Delete ticket error:', error);
      res.status(500).json({ message: 'Failed to delete ticket' });
    }
  });

  // =====================================================
  // 🔐 ACCESS MANAGEMENT & ADMIN DASHBOARD ACCESS
  // =====================================================

  // POST /api/admin-access/login-as - Super admin login as church admin
  app.post('/api/admin-access/login-as', requireAuth, requireSuperAdmin, async (req: any, res) => {
    try {
      const { targetUserId, targetChurchId } = req.body;
      
      if (!targetUserId || !targetChurchId) {
        return res.status(400).json({ message: 'Target user ID and church ID are required' });
      }
      
      // Check if admin can access this church
      const canAccess = await storage.canAccessChurch(req.session.userId, targetChurchId);
      if (!canAccess) {
        return res.status(403).json({ message: 'Access denied to this church' });
      }
      
      // Log the access
      await storage.logAdminAccess({
        adminUserId: req.session.userId,
        targetChurchId,
        accessedUserId: targetUserId,
        action: 'login_as',
        details: { originalSession: req.session.userId },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });
      
      // Get target user info
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ message: 'Target user not found' });
      }
      
      // Update session to impersonate target user
      req.session.originalUserId = req.session.userId; // Store original admin ID
      req.session.userId = targetUser.id;
      req.session.churchId = targetUser.churchId;
      req.session.userRole = targetUser.role;
      req.session.isImpersonating = true;
      
      res.json({
        message: 'Successfully logged in as target user',
        targetUser: {
          id: targetUser.id,
          fullName: targetUser.fullName,
          role: targetUser.role,
          churchId: targetUser.churchId
        }
      });
    } catch (error: any) {
      console.error('Admin login-as error:', error);
      res.status(500).json({ message: 'Failed to access target user' });
    }
  });

  // POST /api/admin-access/exit-impersonation - Exit impersonation mode
  app.post('/api/admin-access/exit-impersonation', requireAuth, async (req: any, res) => {
    try {
      if (!req.session.isImpersonating || !req.session.originalUserId) {
        return res.status(400).json({ message: 'Not currently impersonating' });
      }
      
      // Get original admin user
      const originalUser = await storage.getUser(req.session.originalUserId);
      if (!originalUser) {
        return res.status(404).json({ message: 'Original admin user not found' });
      }
      
      // Restore original session
      req.session.userId = originalUser.id;
      req.session.churchId = originalUser.churchId;
      req.session.userRole = originalUser.role;
      delete req.session.originalUserId;
      delete req.session.isImpersonating;
      
      res.json({
        message: 'Successfully exited impersonation mode',
        originalUser: {
          id: originalUser.id,
          fullName: originalUser.fullName,
          role: originalUser.role
        }
      });
    } catch (error: any) {
      console.error('Exit impersonation error:', error);
      res.status(500).json({ message: 'Failed to exit impersonation mode' });
    }
  });

  // GET /api/admin-access/logs - Get access logs
  app.get('/api/admin-access/logs', requireAuth, requireChurchAdmin, async (req: any, res) => {
    try {
      const adminUserId = req.session.userRole === 'superAdmin' ? undefined : req.session.userId;
      const churchId = req.session.userRole === 'superAdmin' ? undefined : req.session.churchId;
      
      const logs = await storage.getAccessLogs(adminUserId, churchId);
      res.json(logs);
    } catch (error: any) {
      console.error('Get access logs error:', error);
      res.status(500).json({ message: 'Failed to get access logs' });
    }
  });

  const httpServer = createServer(app);

  // SECURITY: Get session configuration for WebSocket authentication
  const sessionSecret = process.env.SESSION_SECRET || 'church-connect-dev-secret';
  
  // WebSocket Server for Real-time Chat Synchronization with Secure Authentication
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: '/ws/chat',
    verifyClient: (info, done) => {
      try {
        // SECURITY: Validate Origin header to prevent cross-site WebSocket attacks
        const origin = info.origin;
        const allowedOrigins = process.env.NODE_ENV === 'production' 
          ? [process.env.FRONTEND_URL] 
          : ['http://localhost:5000', 'http://127.0.0.1:5000'];
        
        if (process.env.NODE_ENV === 'production' && (!origin || !allowedOrigins.includes(origin))) {
          console.log('WebSocket connection rejected: Invalid origin', origin);
          return done(false, 401, 'Unauthorized origin');
        }

        // SECURITY: Parse and validate session cookie
        const cookies = info.req.headers.cookie;
        if (!cookies) {
          console.log('WebSocket connection rejected: No cookies');
          return done(false, 401, 'No session cookie');
        }

        const parsedCookies = parse(cookies);
        const sessionCookie = parsedCookies['connect.sid'];
        if (!sessionCookie) {
          console.log('WebSocket connection rejected: No session cookie');
          return done(false, 401, 'Missing session');
        }

        // SECURITY: Verify signed session cookie
        const sessionId = sessionCookie.startsWith('s:') 
          ? unsign(sessionCookie.slice(2), sessionSecret) 
          : false;
        
        if (!sessionId) {
          console.log('WebSocket connection rejected: Invalid session signature');
          return done(false, 401, 'Invalid session');
        }

        // SECURITY: Load session from store to validate it exists and is valid
        if (!sessionStore) {
          console.log('WebSocket connection rejected: No session store available');
          return done(false, 500, 'Session store unavailable');
        }

        sessionStore.get(sessionId, (err: any, session: any) => {
          if (err) {
            console.error('WebSocket session lookup error:', err);
            return done(false, 500, 'Session lookup failed');
          }

          if (!session || !session.userId) {
            console.log('WebSocket connection rejected: Invalid or expired session');
            return done(false, 401, 'Session expired');
          }

          // Store session data for connection handler
          (info.req as any).sessionId = sessionId;
          (info.req as any).sessionData = session;
          
          console.log(`WebSocket connection authorized for user: ${session.userId}`);
          return done(true);
        });
      } catch (error) {
        console.error('WebSocket verifyClient error:', error);
        return done(false, 500, 'Verification failed');
      }
    }
  });

  // Store active WebSocket connections with heartbeat tracking
  const activeConnections = new Map<string, { 
    userId: string, 
    userRole: string, 
    churchId?: string, 
    chatRoomId?: string,
    ws: any,
    lastPing: number,
    sessionValid: boolean
  }>();

  // Store connections by room for efficient broadcasting
  const roomConnections = new Map<string, Set<string>>();

  // Heartbeat interval for connection cleanup
  const heartbeatInterval = setInterval(() => {
    const now = Date.now();
    for (const [connId, conn] of Array.from(activeConnections.entries())) {
      if (now - conn.lastPing > 60000) { // 60 second timeout
        console.log(`Cleaning up dead connection: ${connId}`);
        conn.ws.terminate();
        cleanupConnection(connId);
      } else {
        // Send ping
        if (conn.ws.readyState === conn.ws.OPEN) {
          conn.ws.ping();
        }
      }
    }
  }, 30000); // Check every 30 seconds

  wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection established');
    let connectionId: string;
    let connectionData: any = null;

    // Handle heartbeat
    ws.on('pong', () => {
      if (connectionId && activeConnections.has(connectionId)) {
        activeConnections.get(connectionId)!.lastPing = Date.now();
      }
    });

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'auth':
            // SECURITY: Use pre-loaded session data - ZERO CLIENT TRUST
            try {
              const sessionData = (req as any).sessionData;
              const sessionId = (req as any).sessionId;
              
              if (!sessionData || !sessionId) {
                ws.send(JSON.stringify({ type: 'auth_error', message: 'No valid session data' }));
                ws.close();
                return;
              }

              // SECURITY: Derive user identity ONLY from verified session - ignore ALL client data
              const user = await storage.getUser(sessionData.userId);
              if (!user) {
                ws.send(JSON.stringify({ type: 'auth_error', message: 'User not found in session' }));
                ws.close();
                return;
              }

              // SECURITY: Validate session data matches current user record
              if (sessionData.userRole !== user.role || sessionData.churchId !== user.churchId) {
                ws.send(JSON.stringify({ type: 'auth_error', message: 'Session data mismatch - please re-login' }));
                ws.close();
                return;
              }

              connectionId = `${user.id}-${Date.now()}`;
              connectionData = {
                userId: user.id,
                userRole: user.role,
                churchId: user.churchId,
                sessionId: sessionId,
                ws,
                lastPing: Date.now(),
                sessionValid: true
              };

              activeConnections.set(connectionId, connectionData);
              
              ws.send(JSON.stringify({ 
                type: 'auth_success', 
                connectionId,
                userId: user.id,
                userRole: user.role,
                message: 'WebSocket authenticated via secure session binding' 
              }));
              
              console.log(`WebSocket authenticated for user: ${user.fullName} (${user.role}) via secure session binding`);
            } catch (error) {
              console.error('WebSocket auth error:', error);
              ws.send(JSON.stringify({ type: 'auth_error', message: 'Authentication failed' }));
              ws.close();
            }
            break;

          case 'join_room':
            // SECURITY: Validate room access before joining
            if (connectionId && activeConnections.has(connectionId)) {
              const conn = activeConnections.get(connectionId)!;
              
              try {
                // Verify user has access to this chat room
                const userRooms = await storage.getChatRoomsByRole(conn.userId, conn.userRole, conn.churchId);
                const hasAccess = userRooms.some(room => room.id === data.chatRoomId);
                
                if (!hasAccess) {
                  ws.send(JSON.stringify({ 
                    type: 'join_error', 
                    message: 'Access denied to chat room' 
                  }));
                  break;
                }

                // Leave previous room if any
                if (conn.chatRoomId && conn.chatRoomId !== data.chatRoomId) {
                  await storage.updateUserPresence(conn.userId, conn.chatRoomId, false, false);
                  removeFromRoom(conn.chatRoomId, connectionId);
                }

                // Join new room
                conn.chatRoomId = data.chatRoomId;
                await storage.updateUserPresence(conn.userId, data.chatRoomId, true, false);
                addToRoom(data.chatRoomId, connectionId);
                
                // Notify user of successful join
                ws.send(JSON.stringify({
                  type: 'join_success',
                  chatRoomId: data.chatRoomId
                }));
                
                // Broadcast user joined to room members (excluding self)
                broadcastToRoom(data.chatRoomId, {
                  type: 'user_joined',
                  userId: conn.userId,
                  chatRoomId: data.chatRoomId
                }, connectionId);
                
                console.log(`User ${conn.userId} joined room ${data.chatRoomId}`);
              } catch (error) {
                console.error('Error joining room:', error);
                ws.send(JSON.stringify({ 
                  type: 'join_error', 
                  message: 'Failed to join chat room' 
                }));
              }
            }
            break;

          case 'leave_room':
            if (connectionId && activeConnections.has(connectionId)) {
              const conn = activeConnections.get(connectionId)!;
              if (conn.chatRoomId) {
                await storage.updateUserPresence(conn.userId, conn.chatRoomId, false, false);
                
                // Broadcast user left to room members
                broadcastToRoom(conn.chatRoomId, {
                  type: 'user_left',
                  userId: conn.userId,
                  chatRoomId: conn.chatRoomId
                }, connectionId);
                
                conn.chatRoomId = undefined;
              }
            }
            break;

          case 'typing_start':
            if (connectionId && activeConnections.has(connectionId)) {
              const conn = activeConnections.get(connectionId)!;
              if (conn.chatRoomId) {
                await storage.updateUserPresence(conn.userId, conn.chatRoomId, true, true);
                
                // Broadcast typing indicator to room members
                broadcastToRoom(conn.chatRoomId, {
                  type: 'typing_indicator',
                  userId: conn.userId,
                  isTyping: true,
                  chatRoomId: conn.chatRoomId
                }, connectionId);
              }
            }
            break;

          case 'typing_stop':
            if (connectionId && activeConnections.has(connectionId)) {
              const conn = activeConnections.get(connectionId)!;
              if (conn.chatRoomId) {
                await storage.updateUserPresence(conn.userId, conn.chatRoomId, true, false);
                
                // Broadcast typing stopped to room members
                broadcastToRoom(conn.chatRoomId, {
                  type: 'typing_indicator',
                  userId: conn.userId,
                  isTyping: false,
                  chatRoomId: conn.chatRoomId
                }, connectionId);
              }
            }
            break;

          case 'new_message':
            // Broadcast new message to all room members across dashboards
            if (data.chatRoomId) {
              broadcastToRoom(data.chatRoomId, {
                type: 'message_received',
                message: data.message,
                chatRoomId: data.chatRoomId
              });
            }
            break;

          case 'edit_message':
            // Broadcast message edit to all room members
            if (data.chatRoomId && data.message) {
              broadcastToRoom(data.chatRoomId, {
                type: 'message_edited',
                message: data.message,
                chatRoomId: data.chatRoomId
              });
            }
            break;

          case 'delete_message':
            // Broadcast message deletion to all room members
            if (data.chatRoomId && data.messageId) {
              broadcastToRoom(data.chatRoomId, {
                type: 'message_deleted',
                messageId: data.messageId,
                chatRoomId: data.chatRoomId
              });
            }
            break;

          case 'file_uploaded':
            // Broadcast file upload to all room members
            if (data.chatRoomId && data.message) {
              broadcastToRoom(data.chatRoomId, {
                type: 'message_received',
                message: data.message,
                chatRoomId: data.chatRoomId
              });
            }
            break;

          default:
            ws.send(JSON.stringify({ 
              type: 'error', 
              message: 'Unknown message type' 
            }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ 
          type: 'error', 
          message: 'Invalid message format' 
        }));
      }
    });

    ws.on('close', async () => {
      if (connectionId && activeConnections.has(connectionId)) {
        const conn = activeConnections.get(connectionId)!;
        
        // Update user presence to offline
        if (conn.chatRoomId) {
          await storage.updateUserPresence(conn.userId, conn.chatRoomId, false, false);
          
          // Broadcast user disconnected
          broadcastToRoom(conn.chatRoomId, {
            type: 'user_disconnected',
            userId: conn.userId,
            chatRoomId: conn.chatRoomId
          }, connectionId);
        }
        
        activeConnections.delete(connectionId);
      }
      console.log('WebSocket connection closed');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // Helper functions for connection and room management
  function cleanupConnection(connectionId: string) {
    const conn = activeConnections.get(connectionId);
    if (conn && conn.chatRoomId) {
      removeFromRoom(conn.chatRoomId, connectionId);
    }
    activeConnections.delete(connectionId);
  }

  function addToRoom(chatRoomId: string, connectionId: string) {
    if (!roomConnections.has(chatRoomId)) {
      roomConnections.set(chatRoomId, new Set());
    }
    roomConnections.get(chatRoomId)!.add(connectionId);
  }

  function removeFromRoom(chatRoomId: string, connectionId: string) {
    const roomConns = roomConnections.get(chatRoomId);
    if (roomConns) {
      roomConns.delete(connectionId);
      if (roomConns.size === 0) {
        roomConnections.delete(chatRoomId);
      }
    }
  }

  // Helper function to broadcast messages to all connections in a chat room
  function broadcastToRoom(chatRoomId: string, message: any, excludeConnectionId?: string) {
    const roomConns = roomConnections.get(chatRoomId);
    if (!roomConns) return;

    for (const connId of Array.from(roomConns)) {
      if (connId !== excludeConnectionId && activeConnections.has(connId)) {
        const conn = activeConnections.get(connId)!;
        try {
          if (conn.ws.readyState === conn.ws.OPEN) {
            conn.ws.send(JSON.stringify(message));
          } else {
            // Clean up dead connection
            cleanupConnection(connId);
          }
        } catch (error) {
          console.error('Error broadcasting to connection:', error);
          cleanupConnection(connId);
        }
      }
    }
  }

  // Helper function to broadcast to all connections of a specific role
  function broadcastToRole(userRole: string, message: any, churchId?: string) {
    for (const [connId, conn] of Array.from(activeConnections.entries())) {
      if (conn.userRole === userRole && (!churchId || conn.churchId === churchId)) {
        try {
          conn.ws.send(JSON.stringify(message));
        } catch (error) {
          console.error('Error broadcasting to role:', error);
          activeConnections.delete(connId);
        }
      }
    }
  }

  // Analytics broadcasting utility
  const broadcastAnalyticsUpdate = (updateType: string) => {
    const analyticsMessage = {
      type: 'analytics_update',
      updateType,
      timestamp: new Date().toISOString()
    };

    // Broadcast to all super admin connections
    broadcastToRole('superAdmin', analyticsMessage);
    console.log(`Analytics update broadcasted: ${updateType}`);
  };

  // Export for use in other routes
  (global as any).broadcastAnalyticsUpdate = broadcastAnalyticsUpdate;

  console.log('WebSocket server initialized for real-time chat synchronization');

  return { httpServer, wsServer: wss };
}
