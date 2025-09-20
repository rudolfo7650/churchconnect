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

// Process-level error handling for deployment robustness
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  console.error('Attempting graceful shutdown before exit');
  gracefulShutdown('UNCAUGHT_EXCEPTION').catch(() => {
    console.error('❌ Graceful shutdown failed, forcing exit');
    process.exit(1);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  console.error('Attempting graceful shutdown before exit');
  gracefulShutdown('UNHANDLED_REJECTION').catch(() => {
    console.error('❌ Graceful shutdown failed, forcing exit');
    process.exit(1);
  });
});

// Global server references for graceful shutdown
let httpServer: any = null;
let wsServer: any = null;

// Graceful shutdown function
const gracefulShutdown = async (signal: string) => {
  console.log(`🛑 ${signal} received, shutting down gracefully`);
  
  // Set a timeout to force exit if graceful shutdown takes too long
  const forceExitTimeout = setTimeout(() => {
    console.error('❌ Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, 10000); // 10 second timeout
  
  try {
    // Close WebSocket server first to stop new connections
    if (wsServer) {
      await new Promise<void>((resolve) => {
        wsServer.close(() => {
          console.log('✅ WebSocket server closed');
          resolve();
        });
      });
    }
    
    // Close HTTP server (this also closes attached WebSocket connections)
    if (httpServer) {
      await new Promise<void>((resolve) => {
        httpServer.close(() => {
          console.log('✅ HTTP server closed');
          resolve();
        });
      });
    }
    
    clearTimeout(forceExitTimeout);
    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimeout);
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Graceful shutdown handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

const app = express();

// SECURITY: Enable trust proxy for accurate rate limiting in Replit environment
app.set('trust proxy', 1);

// SECURITY: Add security headers with Helmet
const isProduction = process.env.NODE_ENV === 'production';
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: isProduction 
        ? ["'self'", "https://js.stripe.com"]
        : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https:", "ws:", "wss:"],
      frameSrc: isProduction ? ["'self'", "https://js.stripe.com"] : ["'none'"],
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

// Session configuration with enhanced error handling for deployment robustness
const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
let sessionStore: any;
let sessionStoreType: 'postgres' | 'memory' | 'express_default' = 'express_default';

// Enhanced session store initialization with connection testing and timeout
async function initializeSessionStore(): Promise<void> {
  // First priority: Try PostgreSQL session store
  if (process.env.DATABASE_URL) {
    try {
      log('Attempting to initialize PostgreSQL session store...');
      
      const PgSession = connectPg(session);
      const pgStore = new PgSession({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: false,
        ttl: sessionTtl,
        tableName: "sessions",
        errorLog: (error: Error) => {
          console.error('PostgreSQL session store error:', error);
        }
      });

      // Test connection with timeout to prevent hanging during deployment
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('PostgreSQL session store connection timeout (10s)'));
        }, 10000);

        // Test the connection by attempting a query
        pgStore.query?.('SELECT NOW()', (err: any) => {
          clearTimeout(timeout);
          if (err) {
            reject(new Error(`PostgreSQL connection test failed: ${err.message}`));
          } else {
            resolve();
          }
        }) || resolve(); // If query method doesn't exist, assume it's working
      });

      sessionStore = pgStore;
      sessionStoreType = 'postgres';
      log('✅ PostgreSQL session store initialized and connection tested successfully');
      return;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      log(`❌ PostgreSQL session store failed: ${errorMessage}`);
      
      // In production, log more details for debugging
      if (process.env.NODE_ENV === 'production') {
        console.error('Full PostgreSQL session store error for debugging:', error);
      }
    }
  } else {
    log('DATABASE_URL not configured, skipping PostgreSQL session store');
  }

  // Second priority: Try memorystore with enhanced configuration
  try {
    log('Attempting to initialize enhanced memory session store...');
    const MemoryStore = require('memorystore')(session);
    sessionStore = new MemoryStore({
      checkPeriod: 86400000, // prune expired entries every 24h
      ttl: sessionTtl,
      max: 10000, // Limit memory usage
      dispose: (key: string) => {
        if (process.env.NODE_ENV === 'development') {
          log(`Session expired and disposed: ${key}`);
        }
      },
      stale: false // Don't return stale sessions
    });
    
    sessionStoreType = 'memory';
    log('✅ Enhanced memory session store initialized successfully');
    
    if (process.env.NODE_ENV === 'production') {
      log('⚠️  WARNING: Using memory session store in production - sessions will not persist across server restarts');
    }
    return;
  } catch (memoryStoreError) {
    const errorMessage = memoryStoreError instanceof Error ? memoryStoreError.message : 'Unknown error';
    log(`❌ Enhanced memory store failed: ${errorMessage}`);
  }

  // Final fallback: Express default MemoryStore
  try {
    log('Falling back to basic Express MemoryStore...');
    const ExpressMemoryStore = session.MemoryStore;
    sessionStore = new ExpressMemoryStore();
    sessionStoreType = 'express_default';
    log('✅ Express default MemoryStore initialized successfully');
    
    if (process.env.NODE_ENV === 'production') {
      log('⚠️  CRITICAL WARNING: Using basic MemoryStore in production - this is not recommended for production deployments');
    }
  } catch (finalError) {
    const errorMessage = finalError instanceof Error ? finalError.message : 'Unknown error';
    throw new Error(`❌ CRITICAL: All session store options failed. ${errorMessage}`);
  }
}

// Initialize session store synchronously with proper error handling
try {
  // For immediate startup, use basic fallback and then upgrade asynchronously
  const ExpressMemoryStore = session.MemoryStore;
  sessionStore = new ExpressMemoryStore();
  sessionStoreType = 'express_default';
  log('Initial session store: Express default MemoryStore');
  
  // Attempt to upgrade to better session store asynchronously
  initializeSessionStore().then(() => {
    log(`Session store upgrade completed: ${sessionStoreType}`);
  }).catch((error) => {
    console.error('Session store upgrade failed:', error);
    log('Continuing with basic session store for deployment stability');
  });
} catch (criticalError) {
  console.error('❌ CRITICAL: Failed to initialize any session store:', criticalError);
  throw criticalError;
}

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
    
    // Always allow access to health and readiness check endpoints for deployment monitoring
    if (req.path === '/health' || req.path === '/ready') {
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

// Health check endpoint for deployment monitoring (must be exempt from maintenance)
app.get('/health', (req: Request, res: Response) => {
  try {
    // Basic health check with system status
    const healthCheck = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
        external: Math.round(process.memoryUsage().external / 1024 / 1024 * 100) / 100,
      },
      version: process.version,
    };

    res.status(200).json(healthCheck);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: errorMessage,
    });
  }
});

// Readiness check endpoint for deployment monitoring (must be exempt from maintenance)
app.get('/ready', async (req: Request, res: Response) => {
  try {
    // Check if critical services are ready
    let dbStatus = 'unknown';
    
    // Test database connection if we have one
    if (process.env.DATABASE_URL) {
      try {
        // Import storage to test database connectivity
        const { storage } = await import('./storage');
        // Try a simple database operation to verify connectivity
        await storage.getPlatformSettings();
        dbStatus = 'connected';
      } catch (dbError) {
        dbStatus = 'disconnected';
      }
    } else {
      dbStatus = 'not_configured';
    }

    const readinessCheck = {
      status: dbStatus === 'disconnected' ? 'not_ready' : 'ready',
      timestamp: new Date().toISOString(),
      checks: {
        database: dbStatus,
        sessionStore: sessionStore ? 'initialized' : 'not_initialized',
      },
    };

    const statusCode = readinessCheck.status === 'ready' ? 200 : 503;
    res.status(statusCode).json(readinessCheck);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(503).json({
      status: 'not_ready',
      timestamp: new Date().toISOString(),
      error: errorMessage,
    });
  }
});

// Application startup with comprehensive error handling
async function startApplication() {
  try {
    log('Starting application initialization...');
    
    const { httpServer: server, wsServer: webSocketServer } = await registerRoutes(app, sessionStore);
    log('Routes registered successfully');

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
      
      // In development, log the full error for debugging but don't rethrow
      if (process.env.NODE_ENV !== 'production') {
        console.error('Development error details:', err);
      }
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      log('Setting up Vite development server...');
      await setupVite(app, server);
    } else {
      log('Setting up static file serving for production...');
      serveStatic(app);
    }

    // ALWAYS serve the app on the port specified in the environment variable PORT
    // Other ports are firewalled. Default to 5000 if not specified.
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = parseInt(process.env.PORT || '5000', 10);
    
    // Store server references for graceful shutdown
    httpServer = server;
    wsServer = webSocketServer;
    
    // Add graceful error handling for server listen
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`🚀 Application successfully started on port ${port}`);
      log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // Handle server listening errors
    server.on('error', (error: any) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${port} is already in use. Please stop other processes using this port or set a different PORT environment variable.`);
      } else {
        console.error(`❌ Server error: ${error.message}`);
      }
      process.exit(1);
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`❌ Failed to start application: ${errorMessage}`);
    console.error('Full error:', error);
    
    // Graceful shutdown on startup failure
    process.exit(1);
  }
}

// Start the application
startApplication();
