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
