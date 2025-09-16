# Church Member App

## Overview

This is a modern church member management application designed to foster community connection and streamline church operations. The platform serves both church members and administrators with features including event management, prayer requests, announcements, messaging, and an integrated shop. Built as a full-stack web application, it emphasizes accessibility, multi-generational appeal, and spiritual reverence in its design approach.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: Custom component library based on shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS with custom design system implementing Material Design 3 principles
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Design System**: Hybrid approach combining modern church platform references with Material Design 3, featuring warm color palettes and multi-generational accessibility

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Session Management**: Express sessions with PostgreSQL store
- **Authentication**: Custom demo login system using full name, church ID, and PIN
- **API Design**: RESTful endpoints with proper error handling and logging middleware

### Database Architecture
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Design**: Multi-tenant architecture supporting multiple churches
- **Key Entities**: Users, Churches, Events, Prayer Requests, Announcements, Products, Chat Rooms, and Cart Items
- **Data Relationships**: Church-centric design with proper foreign key constraints and role-based access control

### Component Architecture
- **Design Patterns**: Compound component pattern for complex UI elements
- **Reusability**: Modular card-based components (EventCard, PrayerRequestCard, AnnouncementCard, ProductCard)
- **Accessibility**: ARIA-compliant components with proper semantic HTML
- **Responsive Design**: Mobile-first approach with collapsible sidebar for desktop and bottom navigation for mobile

### Role-Based Access Control
- **Member Role**: Access to events, messages, prayer requests, and shop
- **Church Admin Role**: Full management capabilities for their church's content
- **Super Admin Role**: Cross-church management and global analytics
- **Security**: PIN-based authentication with session management

## External Dependencies

### Core Technologies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router

### UI and Styling
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **lucide-react**: Icon library

### Authentication and Security
- **bcrypt**: Password hashing (prepared for future password-based auth)
- **express-session**: Session management middleware
- **connect-pg-simple**: PostgreSQL session store

### Payment Processing
- **@stripe/stripe-js** and **@stripe/react-stripe-js**: Stripe integration for church shop payments

### Development Tools
- **vite**: Fast build tool and development server
- **tsx**: TypeScript execution for development
- **esbuild**: Fast JavaScript bundler for production builds

### Fonts and Assets
- **Google Fonts**: Inter (body text) and Poppins (headings) for optimal readability
- **Font loading**: Preconnected for performance optimization