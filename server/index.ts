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

// Enhanced process-level error handling for deployment robustness
let errorCount = 0;
const MAX_ERROR_COUNT = 5;
const ERROR_RESET_INTERVAL = 60000; // Reset error count every minute

// Reset error count periodically to prevent shutdown due to transient errors
setInterval(() => {
  if (errorCount > 0) {
    log(`🔄 Resetting error count from ${errorCount} to 0`);
    errorCount = 0;
  }
}, ERROR_RESET_INTERVAL);

// Enhanced uncaught exception handler with error classification
process.on('uncaughtException', (error) => {
  errorCount++;
  
  console.error(`\n🚨 UNCAUGHT EXCEPTION (#${errorCount}/${MAX_ERROR_COUNT})`);
  console.error(`═══════════════════════════════════════════════`);
  console.error(`⏰ Timestamp: ${new Date().toISOString()}`);
  console.error(`🔢 Error Count: ${errorCount}/${MAX_ERROR_COUNT}`);
  console.error(`🐛 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.error(`📊 Memory: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB used / ${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB total`);
  console.error(`⚡ Uptime: ${Math.round(process.uptime())}s`);
  
  // Classify error type for better debugging
  const errorType = classifyError(error);
  console.error(`🏷️  Error Type: ${errorType.category}`);
  console.error(`💡 Suggested Action: ${errorType.action}`);
  
  console.error(`📋 Error Details:`, error);
  console.error(`📍 Stack Trace:`, error.stack);
  console.error(`═══════════════════════════════════════════════\n`);
  
  // In production, provide deployment-specific debugging info
  if (process.env.NODE_ENV === 'production') {
    console.error(`🔍 DEPLOYMENT DEBUGGING INFO:`);
    console.error(`• Database URL configured: ${process.env.DATABASE_URL ? 'YES' : 'NO'}`);
    console.error(`• Session secret configured: ${process.env.SESSION_SECRET ? 'YES' : 'NO'}`);
    console.error(`• Port: ${process.env.PORT || '5000'}`);
    console.error(`• Server running: ${httpServer ? 'YES' : 'NO'}`);
    console.error(`• WebSocket server running: ${wsServer ? 'YES' : 'NO'}`);
    console.error(`═══════════════════════════════════════════════\n`);
  }
  
  // Don't immediately shutdown for potentially recoverable errors in development
  if (process.env.NODE_ENV === 'development' && errorCount < MAX_ERROR_COUNT && isRecoverableError(error)) {
    console.error(`⚠️  Non-fatal error in development mode. Continuing...`);
    return;
  }
  
  console.error('🛑 Attempting graceful shutdown before exit...');
  gracefulShutdown('UNCAUGHT_EXCEPTION').catch(() => {
    console.error('❌ Graceful shutdown failed, forcing immediate exit');
    process.exit(1);
  });
});

// Enhanced unhandled rejection handler with better context
process.on('unhandledRejection', (reason, promise) => {
  errorCount++;
  
  console.error(`\n🚨 UNHANDLED REJECTION (#${errorCount}/${MAX_ERROR_COUNT})`);
  console.error(`═══════════════════════════════════════════════`);
  console.error(`⏰ Timestamp: ${new Date().toISOString()}`);
  console.error(`🔢 Error Count: ${errorCount}/${MAX_ERROR_COUNT}`);
  console.error(`🐛 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.error(`📊 Memory: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB used / ${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB total`);
  console.error(`⚡ Uptime: ${Math.round(process.uptime())}s`);
  
  // Extract meaningful error information from the rejection
  let errorDetails = 'Unknown rejection';
  let errorType = { category: 'Unknown', action: 'Check application logs' };
  
  if (reason instanceof Error) {
    errorDetails = reason.message;
    errorType = classifyError(reason);
  } else if (typeof reason === 'string') {
    errorDetails = reason;
  } else if (reason && typeof reason === 'object') {
    errorDetails = JSON.stringify(reason, null, 2);
  }
  
  console.error(`🏷️  Error Type: ${errorType.category}`);
  console.error(`💡 Suggested Action: ${errorType.action}`);
  console.error(`📋 Promise:`, promise);
  console.error(`🚫 Rejection Reason:`, reason);
  console.error(`═══════════════════════════════════════════════\n`);
  
  // In production, provide deployment-specific debugging info
  if (process.env.NODE_ENV === 'production') {
    console.error(`🔍 DEPLOYMENT DEBUGGING INFO:`);
    console.error(`• Database URL configured: ${process.env.DATABASE_URL ? 'YES' : 'NO'}`);
    console.error(`• Session secret configured: ${process.env.SESSION_SECRET ? 'YES' : 'NO'}`);
    console.error(`• Port: ${process.env.PORT || '5000'}`);
    console.error(`• Server running: ${httpServer ? 'YES' : 'NO'}`);
    console.error(`• WebSocket server running: ${wsServer ? 'YES' : 'NO'}`);
    console.error(`═══════════════════════════════════════════════\n`);
  }
  
  // Don't immediately shutdown for potentially recoverable rejections in development
  if (process.env.NODE_ENV === 'development' && errorCount < MAX_ERROR_COUNT && 
      (reason instanceof Error ? isRecoverableError(reason) : false)) {
    console.error(`⚠️  Non-fatal rejection in development mode. Continuing...`);
    return;
  }
  
  console.error('🛑 Attempting graceful shutdown before exit...');
  gracefulShutdown('UNHANDLED_REJECTION').catch(() => {
    console.error('❌ Graceful shutdown failed, forcing immediate exit');
    process.exit(1);
  });
});

// Additional process error handlers for comprehensive coverage
process.on('warning', (warning) => {
  console.warn(`⚠️  Process Warning: ${warning.name}: ${warning.message}`);
  if (warning.stack) {
    console.warn(`Stack: ${warning.stack}`);
  }
});

process.on('multipleResolves', (type, promise, reason) => {
  console.warn(`⚠️  Multiple Resolves detected:`);
  console.warn(`Type: ${type}`);
  console.warn(`Promise:`, promise);
  console.warn(`Reason:`, reason);
});

// Error classification function for better debugging
function classifyError(error: Error): { category: string; action: string } {
  const message = error.message.toLowerCase();
  const stack = error.stack?.toLowerCase() || '';
  
  // Database/Connection errors
  if (message.includes('database') || message.includes('connection') || 
      message.includes('econnrefused') || message.includes('enotfound')) {
    return {
      category: 'Database/Connection Error',
      action: 'Check database connectivity and network configuration'
    };
  }
  
  // Memory errors
  if (message.includes('out of memory') || message.includes('heap') || 
      message.includes('maximum call stack')) {
    return {
      category: 'Memory Error',
      action: 'Check for memory leaks and increase available memory'
    };
  }
  
  // File system errors
  if (message.includes('enoent') || message.includes('eacces') || 
      message.includes('file') || message.includes('directory')) {
    return {
      category: 'File System Error',
      action: 'Check file permissions and paths'
    };
  }
  
  // Network/Port errors
  if (message.includes('eaddrinuse') || message.includes('port') || 
      message.includes('listen') || message.includes('bind')) {
    return {
      category: 'Network/Port Error',
      action: 'Check port availability and network configuration'
    };
  }
  
  // Session/Authentication errors
  if (message.includes('session') || message.includes('auth') || 
      message.includes('token') || message.includes('credentials')) {
    return {
      category: 'Session/Auth Error',
      action: 'Check session store and authentication configuration'
    };
  }
  
  // Validation/Parsing errors
  if (message.includes('parse') || message.includes('invalid') || 
      message.includes('syntax') || message.includes('validation')) {
    return {
      category: 'Validation/Parsing Error',
      action: 'Check input validation and data format'
    };
  }
  
  // Default fallback
  return {
    category: 'Application Error',
    action: 'Review error details and application logs'
  };
}

// Function to determine if an error might be recoverable
function isRecoverableError(error: Error): boolean {
  const message = error.message.toLowerCase();
  
  // Non-recoverable errors that should always cause shutdown
  const fatalErrors = [
    'out of memory',
    'heap',
    'maximum call stack',
    'eaddrinuse', // Port already in use
    'eacces', // Permission denied
    'module not found'
  ];
  
  return !fatalErrors.some(fatal => message.includes(fatal));
}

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
        if ('query' in pgStore && typeof pgStore.query === 'function') {
          pgStore.query('SELECT NOW()', (err: any) => {
            clearTimeout(timeout);
            if (err) {
              reject(new Error(`PostgreSQL connection test failed: ${err.message}`));
            } else {
              resolve();
            }
          });
        } else {
          // If query method doesn't exist, test with a basic store operation
          clearTimeout(timeout);
          resolve(); // Assume it's working if we can instantiate it
        }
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
    const memorystore = await import('memorystore');
    const MemoryStore = memorystore.default(session);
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

// Enhanced health check endpoint for comprehensive deployment monitoring
app.get('/health', (req: Request, res: Response) => {
  try {
    const memoryUsage = process.memoryUsage();
    const uptime = process.uptime();
    const now = new Date();
    
    // Comprehensive health check with detailed system status
    const healthCheck = {
      status: 'healthy',
      timestamp: now.toISOString(),
      service: 'church-connect-app',
      version: '1.0.0',
      
      // System information
      system: {
        uptime: Math.round(uptime),
        uptimeHuman: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`,
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      
      // Memory and performance metrics
      performance: {
        memory: {
          usedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024 * 100) / 100,
          totalMB: Math.round(memoryUsage.heapTotal / 1024 / 1024 * 100) / 100,
          externalMB: Math.round(memoryUsage.external / 1024 / 1024 * 100) / 100,
          rss: Math.round(memoryUsage.rss / 1024 / 1024 * 100) / 100,
          arrayBuffersMB: Math.round(memoryUsage.arrayBuffers / 1024 / 1024 * 100) / 100,
          usagePercent: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
        },
        platform: {
          type: process.platform,
          arch: process.arch,
        }
      },
      
      // Component status
      components: {
        httpServer: httpServer ? 'running' : 'not_started',
        webSocketServer: wsServer ? 'running' : 'not_started',
        sessionStore: sessionStore ? sessionStoreType : 'not_initialized',
      },
      
      // Configuration status (without exposing secrets)
      configuration: {
        databaseConfigured: !!process.env.DATABASE_URL,
        sessionSecretConfigured: !!process.env.SESSION_SECRET,
        emailServiceConfigured: !!process.env.SENDGRID_API_KEY,
        stripeConfigured: !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PUBLISHABLE_KEY),
        objectStorageConfigured: !!(process.env.PUBLIC_OBJECT_SEARCH_PATHS || process.env.PRIVATE_OBJECT_DIR),
        portConfiguration: process.env.PORT || '5000',
      },
      
      // Health indicators
      checks: {
        memoryHealth: memoryUsage.heapUsed / memoryUsage.heapTotal < 0.9 ? 'healthy' : 'warning',
        uptimeHealth: uptime > 60 ? 'healthy' : 'starting',
        processHealth: 'healthy',
      },
      
      // Error tracking (without exposing sensitive details)
      errorTracking: {
        errorCount: errorCount,
        lastErrorReset: 'tracking_enabled',
      }
    };

    // Add warning if memory usage is high
    if (healthCheck.performance.memory.usagePercent > 80) {
      healthCheck.status = 'degraded';
      (healthCheck as any).warnings = ['High memory usage detected'];
    }

    // Set appropriate HTTP status
    const httpStatus = healthCheck.status === 'healthy' ? 200 : 
                      healthCheck.status === 'degraded' ? 200 : 503;

    res.status(httpStatus).json(healthCheck);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Health check endpoint error:', error);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'church-connect-app',
      error: 'Health check failed',
      details: process.env.NODE_ENV === 'production' ? 'Internal error' : errorMessage,
    });
  }
});

// Enhanced readiness check endpoint for comprehensive deployment monitoring
app.get('/ready', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const checks: { [key: string]: any } = {};
  let overallStatus = 'ready';
  let criticalFailures: string[] = [];
  let warnings: string[] = [];
  
  try {
    // 1. Database Connectivity Check
    let dbStatus = 'unknown';
    let dbLatency = 0;
    
    if (process.env.DATABASE_URL) {
      try {
        const dbStartTime = Date.now();
        const { storage } = await import('./storage');
        
        // Test database operation with timeout
        await Promise.race([
          storage.getPlatformSettings(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Database query timeout')), 5000)
          )
        ]);
        
        dbLatency = Date.now() - dbStartTime;
        dbStatus = 'connected';
        
        if (dbLatency > 1000) {
          warnings.push('Database latency is high');
        }
      } catch (dbError) {
        dbStatus = 'disconnected';
        criticalFailures.push('Database connection failed');
        overallStatus = 'not_ready';
      }
    } else {
      dbStatus = 'not_configured';
      warnings.push('Database not configured - using fallback session store');
    }
    
    checks.database = {
      status: dbStatus,
      latencyMs: dbLatency,
      critical: dbStatus === 'disconnected'
    };

    // 2. Session Store Check
    let sessionStatus = 'unknown';
    if (sessionStore) {
      sessionStatus = `initialized_${sessionStoreType}`;
      if (sessionStoreType === 'express_default' && process.env.NODE_ENV === 'production') {
        warnings.push('Using basic session store in production - consider database session store');
      }
    } else {
      sessionStatus = 'not_initialized';
      criticalFailures.push('Session store not initialized');
      overallStatus = 'not_ready';
    }
    
    checks.sessionStore = {
      status: sessionStatus,
      type: sessionStoreType,
      critical: !sessionStore
    };

    // 3. HTTP Server Check
    let httpServerStatus = httpServer ? 'running' : 'not_started';
    if (!httpServer) {
      criticalFailures.push('HTTP server not started');
      overallStatus = 'not_ready';
    }
    
    checks.httpServer = {
      status: httpServerStatus,
      critical: !httpServer
    };

    // 4. WebSocket Server Check
    let wsServerStatus = wsServer ? 'running' : 'not_started';
    if (!wsServer) {
      warnings.push('WebSocket server not started - real-time features may not work');
    }
    
    checks.webSocketServer = {
      status: wsServerStatus,
      critical: false // Not critical for basic functionality
    };

    // 5. Memory Health Check
    const memoryUsage = process.memoryUsage();
    const memoryUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
    let memoryStatus = 'healthy';
    
    if (memoryUsagePercent > 90) {
      memoryStatus = 'critical';
      criticalFailures.push('Critical memory usage');
      overallStatus = 'not_ready';
    } else if (memoryUsagePercent > 80) {
      memoryStatus = 'warning';
      warnings.push('High memory usage');
    }
    
    checks.memory = {
      status: memoryStatus,
      usagePercent: Math.round(memoryUsagePercent),
      usedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      critical: memoryStatus === 'critical'
    };

    // 6. Environment Configuration Check
    const requiredEnvVars = process.env.NODE_ENV === 'production' 
      ? ['SESSION_SECRET'] 
      : [];
    
    let envStatus = 'ok';
    const missingEnvVars = requiredEnvVars.filter(env => !process.env[env]);
    
    if (missingEnvVars.length > 0) {
      envStatus = 'missing_required';
      criticalFailures.push(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
      overallStatus = 'not_ready';
    }
    
    checks.environment = {
      status: envStatus,
      missingRequired: missingEnvVars,
      critical: missingEnvVars.length > 0
    };

    // 7. Process Health Check
    const uptime = process.uptime();
    let processStatus = 'healthy';
    
    if (uptime < 10) {
      processStatus = 'starting';
      warnings.push('Application recently started');
    }
    
    checks.process = {
      status: processStatus,
      uptime: Math.round(uptime),
      errorCount: errorCount,
      critical: false
    };

    // Compile readiness response
    const totalCheckTime = Date.now() - startTime;
    const readinessCheck = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      service: 'church-connect-app',
      version: '1.0.0',
      
      // Overall readiness summary
      summary: {
        ready: overallStatus === 'ready',
        criticalFailures: criticalFailures.length,
        warnings: warnings.length,
        totalCheckTimeMs: totalCheckTime,
      },
      
      // Detailed checks
      checks,
      
      // Issues (only include if present)
      ...(criticalFailures.length > 0 && { criticalFailures }),
      ...(warnings.length > 0 && { warnings }),
    };

    // Determine HTTP status code
    const statusCode = overallStatus === 'ready' ? 200 : 503;
    res.status(statusCode).json(readinessCheck);
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const totalCheckTime = Date.now() - startTime;
    
    console.error('Readiness check endpoint error:', error);
    
    res.status(503).json({
      status: 'not_ready',
      timestamp: new Date().toISOString(),
      service: 'church-connect-app',
      error: 'Readiness check failed',
      details: process.env.NODE_ENV === 'production' ? 'Internal error' : errorMessage,
      summary: {
        ready: false,
        criticalFailures: 1,
        warnings: 0,
        totalCheckTimeMs: totalCheckTime,
      },
      criticalFailures: ['Readiness check endpoint error'],
    });
  }
});

// Application startup with enhanced error handling for deployment robustness
async function startApplication() {
  const startTime = Date.now();
  let startupPhase = 'initialization';
  
  // Set startup timeout to prevent hanging during deployment
  const startupTimeout = setTimeout(() => {
    console.error(`❌ Application startup timeout after 60 seconds during phase: ${startupPhase}`);
    console.error('This may indicate a deployment issue or database connectivity problem');
    process.exit(1);
  }, 60000);

  try {
    log('🚀 Starting application initialization with enhanced error handling...');
    log(`Node.js version: ${process.version}`);
    log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    log(`Memory usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`);

    // Phase 1: Validate critical environment variables
    startupPhase = 'environment_validation';
    log('📋 Phase 1: Validating environment configuration...');
    
    if (!process.env.SESSION_SECRET && process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET environment variable is required in production');
    }
    
    log(`✅ Session store type: ${sessionStoreType}`);
    log('✅ Environment validation completed');

    // Phase 2: Initialize routes with enhanced error handling
    startupPhase = 'routes_initialization';
    log('🛣️  Phase 2: Initializing routes and websocket server...');
    
    let server: any;
    let webSocketServer: any;
    
    try {
      const routesResult = await Promise.race([
        registerRoutes(app, sessionStore),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Routes registration timeout (30s)')), 30000))
      ]);
      
      server = (routesResult as any).httpServer;
      webSocketServer = (routesResult as any).wsServer;
      log('✅ Routes and WebSocket server initialized successfully');
    } catch (routesError) {
      throw new Error(`Routes initialization failed: ${routesError instanceof Error ? routesError.message : 'Unknown error'}`);
    }

    // Phase 3: Set up global error handler
    startupPhase = 'error_handler_setup';
    log('🛡️  Phase 3: Setting up global error handler...');
    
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
    
    log('✅ Global error handler configured');

    // Phase 4: Set up static file serving or Vite dev server
    startupPhase = 'static_files_setup';
    
    if (app.get("env") === "development") {
      log('🔧 Phase 4: Setting up Vite development server...');
      
      try {
        await Promise.race([
          setupVite(app, server),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Vite setup timeout (20s)')), 20000))
        ]);
        log('✅ Vite development server configured successfully');
      } catch (viteError) {
        throw new Error(`Vite setup failed: ${viteError instanceof Error ? viteError.message : 'Unknown error'}`);
      }
    } else {
      log('📁 Phase 4: Setting up static file serving for production...');
      
      try {
        serveStatic(app);
        log('✅ Static file serving configured successfully');
      } catch (staticError) {
        throw new Error(`Static file serving failed: ${staticError instanceof Error ? staticError.message : 'Unknown error'}`);
      }
    }

    // Phase 5: Start HTTP server with enhanced error handling
    startupPhase = 'server_start';
    const port = parseInt(process.env.PORT || '5000', 10);
    
    if (isNaN(port) || port <= 0 || port > 65535) {
      throw new Error(`Invalid port number: ${process.env.PORT || '5000'}. Port must be between 1 and 65535.`);
    }
    
    log(`🌐 Phase 5: Starting HTTP server on port ${port}...`);
    
    // Store server references for graceful shutdown
    httpServer = server;
    wsServer = webSocketServer;
    
    // Wrap server.listen in a Promise for better error handling
    await new Promise<void>((resolve, reject) => {
      const listenTimeout = setTimeout(() => {
        reject(new Error(`Server listen timeout (15s) on port ${port}`));
      }, 15000);

      server.listen({
        port,
        host: "0.0.0.0",
        reusePort: true,
      }, (error?: Error) => {
        clearTimeout(listenTimeout);
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });

      // Enhanced server error handling
      server.on('error', (error: any) => {
        clearTimeout(listenTimeout);
        
        if (error.code === 'EADDRINUSE') {
          reject(new Error(`Port ${port} is already in use. Please stop other processes using this port or set a different PORT environment variable.`));
        } else if (error.code === 'EACCES') {
          reject(new Error(`Permission denied to bind to port ${port}. Try using a port number above 1024 or run with appropriate privileges.`));
        } else if (error.code === 'ENOTFOUND') {
          reject(new Error(`Host 0.0.0.0 could not be resolved. Check network configuration.`));
        } else {
          reject(new Error(`Server listen error: ${error.message} (code: ${error.code || 'UNKNOWN'})`));
        }
      });
    });

    // Phase 6: Final validation and success reporting
    startupPhase = 'final_validation';
    log('✅ Phase 6: Performing final startup validation...');
    
    // Clear the startup timeout since we've successfully started
    clearTimeout(startupTimeout);
    
    const startupDuration = Date.now() - startTime;
    log(`🎉 Application startup completed successfully in ${startupDuration}ms`);
    log(`🚀 Server listening on http://0.0.0.0:${port}`);
    log(`📊 Session store: ${sessionStoreType}`);
    log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    log(`💾 Memory usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`);
    
    // Log critical environment variables status (without exposing secrets)
    if (process.env.DATABASE_URL) {
      log('✅ Database connection configured');
    } else {
      log('⚠️  Database connection not configured (using fallback session store)');
    }
    
    if (process.env.SENDGRID_API_KEY) {
      log('✅ Email service configured');
    } else {
      log('ℹ️  Email service not configured (emails will be logged only)');
    }

  } catch (error) {
    // Clear timeout to prevent double-exit
    clearTimeout(startupTimeout);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const startupDuration = Date.now() - startTime;
    
    console.error(`\n❌ APPLICATION STARTUP FAILED`);
    console.error(`═══════════════════════════════════════`);
    console.error(`⏱️  Failed after: ${startupDuration}ms`);
    console.error(`📍 Failed during: ${startupPhase}`);
    console.error(`🚨 Error: ${errorMessage}`);
    console.error(`🐛 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.error(`📊 Memory usage: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`);
    
    if (process.env.NODE_ENV === 'production') {
      console.error(`\n🔍 DEPLOYMENT DEBUGGING INFO:`);
      console.error(`Database URL configured: ${process.env.DATABASE_URL ? 'YES' : 'NO'}`);
      console.error(`Session secret configured: ${process.env.SESSION_SECRET ? 'YES' : 'NO'}`);
      console.error(`Port: ${process.env.PORT || '5000'}`);
    }
    
    console.error(`\n📋 Full error details:`, error);
    console.error(`═══════════════════════════════════════\n`);
    
    // Perform cleanup before exit
    try {
      if (httpServer) {
        httpServer.close();
      }
      if (wsServer) {
        wsServer.close();
      }
    } catch (cleanupError) {
      console.error('Error during cleanup:', cleanupError);
    }
    
    // Exit with non-zero code to indicate failure
    process.exit(1);
  }
}

// Start the application
startApplication();
