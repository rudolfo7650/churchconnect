// TypeScript declarations for server-side types
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    churchId?: string | null;
    userRole?: string;
    originalSession?: {
      userId: string;
      churchId: string;
      userRole: string;
      originalUserId?: string;
      originalChurchId?: string;
      originalUserRole?: string;
      isImpersonating?: boolean;
      impersonationStartTime?: string;
    };
  }
}

export {};