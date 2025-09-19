import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import "./seed"; // Initialize database with demo users

const app = express();

// SECURITY: Enable trust proxy for accurate rate limiting in Replit environment
app.set('trust proxy', 1);

// SECURITY: Add security headers with Helmet
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  crossOriginEmbedderPolicy: false, // Allow for development
}));

// SECURITY: Configure CORS for production
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL || false 
    : true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// SECURITY: Rate limiting for all API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// SECURITY: Stricter rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 5 : 50, // More permissive in development for testing
  message: {
    error: 'Too many login attempts from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting - EXEMPT webhooks from rate limiting for production readiness
app.use('/api/', (req: Request, res: Response, next: NextFunction) => {
  // Exempt Stripe webhooks from rate limiting to prevent blocking legitimate webhook calls
  if (req.path === '/stripe/webhook') {
    return next();
  }
  return apiLimiter(req, res, next);
});
app.use('/api/auth/', authLimiter);

// CRITICAL: Stripe webhooks need raw body for signature verification
// Apply raw body parsing ONLY for stripe webhook before other middleware
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));

// Apply JSON parsing for all other routes with size limits for security
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

// Session configuration
const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
const PgSession = connectPg(session);
const sessionStore = new PgSession({
  conString: process.env.DATABASE_URL,
  createTableIfMissing: false,
  ttl: sessionTtl,
  tableName: "sessions",
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'church-connect-dev-secret',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // Enable secure cookies in production
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    maxAge: sessionTtl,
  },
}));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// MAINTENANCE MODE ENFORCEMENT MIDDLEWARE
app.use(async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Import storage here to avoid circular dependency issues
    const { storage } = await import('./storage');
    
    // Get platform settings to check maintenance status
    const platformSettings = await storage.getPlatformSettings();
    
    if (!platformSettings.maintenanceEnabled) {
      return next(); // Maintenance mode is not enabled, continue normally
    }
    
    // Check if we're in maintenance window
    const now = new Date();
    const maintenanceStart = platformSettings.maintenanceStartTime;
    const maintenanceEnd = platformSettings.maintenanceEndTime;
    
    const isInMaintenanceWindow = (!maintenanceStart || now >= new Date(maintenanceStart)) &&
                                 (!maintenanceEnd || now <= new Date(maintenanceEnd));
    
    if (!isInMaintenanceWindow) {
      return next(); // We're not in the maintenance window
    }
    
    // Get client IP for whitelist checking
    const clientIP = req.ip || req.connection.remoteAddress || '';
    
    // Check if IP is whitelisted
    if (platformSettings.whitelistIps && platformSettings.whitelistIps.includes(clientIP)) {
      return next(); // IP is whitelisted, allow access
    }
    
    // Always allow access to auth endpoints for super admin authentication
    if (req.path.startsWith('/api/auth/')) {
      return next();
    }
    
    // Always allow access to platform-settings endpoints for super admins
    if (req.path.startsWith('/api/super-admin/platform-settings')) {
      return next();
    }
    
    // Check if user is super admin - if so, allow access
    const userId = (req as any).session?.userId;
    if (userId) {
      const isSuperAdmin = await storage.isUserSuperAdmin(userId);
      if (isSuperAdmin) {
        return next(); // Super admin can access everything
      }
    }
    
    // Return maintenance response
    const maintenanceMessage = platformSettings.maintenanceMessage || 
      'The site is currently undergoing maintenance. Please check back later.';
    
    // For API requests, return JSON response
    if (req.path.startsWith('/api/')) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: maintenanceMessage,
        retryAfter: maintenanceEnd ? Math.ceil((new Date(maintenanceEnd).getTime() - now.getTime()) / 1000) : undefined
      });
    }
    
    // For web requests, return HTML maintenance page
    return res.status(503).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Site Maintenance</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          .container {
            text-align: center;
            padding: 2rem;
            max-width: 600px;
          }
          .icon {
            font-size: 4rem;
            margin-bottom: 1rem;
          }
          h1 {
            font-size: 2.5rem;
            margin-bottom: 1rem;
            font-weight: 300;
          }
          p {
            font-size: 1.2rem;
            line-height: 1.6;
            opacity: 0.9;
          }
          .retry-info {
            margin-top: 2rem;
            padding: 1rem;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 8px;
            font-size: 1rem;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🔧</div>
          <h1>Site Maintenance</h1>
          <p>${maintenanceMessage}</p>
          ${maintenanceEnd ? `
            <div class="retry-info">
              Estimated completion: ${new Date(maintenanceEnd).toLocaleString()}
            </div>
          ` : ''}
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('Maintenance middleware error:', error);
    // If there's an error checking maintenance status, continue normally
    next();
  }
});

// Static file serving for uploads with proper caching headers
app.use('/uploads', express.static(path.resolve('server/uploads'), {
  setHeaders: (res, path, stat) => {
    // Cache uploaded files for 1 year
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
  }
}));

(async () => {
  const server = await registerRoutes(app, sessionStore);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    
    // SECURITY: Sanitize error messages in production to prevent information leakage
    let message = err.message || "Internal Server Error";
    
    if (process.env.NODE_ENV === 'production') {
      // Only expose generic messages in production unless it's a client error
      if (status >= 500) {
        message = "Internal Server Error";
        // Log the actual error for debugging but don't expose it
        console.error('Production error:', err);
      } else if (status >= 400 && status < 500) {
        // Keep client error messages but sanitize them
        const allowedClientMessages = [
          'Authentication required',
          'Invalid credentials',
          'Access denied',
          'Resource not found',
          'Invalid request',
          'Too many requests',
          'Payment required',
          'Forbidden'
        ];
        
        if (!allowedClientMessages.some(allowed => message.toLowerCase().includes(allowed.toLowerCase()))) {
          message = "Bad Request";
        }
      }
    }

    res.status(status).json({ message });
    
    // In development, still throw the error for debugging
    if (process.env.NODE_ENV !== 'production') {
      throw err;
    }
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
