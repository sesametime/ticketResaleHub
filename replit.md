# TicketExchange - Event Ticket Marketplace

## Overview

TicketExchange is a secure event ticket marketplace application built with a full-stack TypeScript architecture. The platform enables users to buy and sell event tickets through organized waiting queues with real-time chat functionality for secure transactions. The system implements a position-based queue system where sellers and buyers are matched based on availability and pricing preferences.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation schemas
- **Real-time Communication**: WebSocket client for live messaging

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with WebSocket support for real-time features
- **Request Handling**: Express middleware for JSON parsing, session management, and error handling
- **Development Setup**: tsx for TypeScript execution in development, esbuild for production builds

### Database Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL using Neon serverless database
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Connection Pooling**: Neon serverless connection pooling for optimal performance

### Authentication System
- **Multi-provider Support**: Supports local email/password, Google OAuth, and Replit OAuth
- **Session Management**: Express sessions with PostgreSQL session store
- **Password Security**: bcrypt for password hashing
- **Passport.js**: For OAuth strategy implementation

### Real-time Features
- **WebSocket Server**: Native WebSocket implementation for chat functionality
- **Message Broadcasting**: Real-time message delivery to chat participants
- **Connection Management**: Automatic reconnection handling on the client side

### Queue Management System
- **Sell Queue**: Position-based system for sellers with ticket count and pricing
- **Buy Queue**: Matching system for buyers with maximum price preferences
- **Automatic Matching**: Server-side logic to match buyers with available sellers
- **Position Updates**: Dynamic queue position management based on availability

### File Structure Organization
- **Shared Types**: Common schemas and types in `/shared` directory
- **Client Code**: React application in `/client` with organized components, pages, and utilities
- **Server Code**: Express backend in `/server` with modular route handling
- **Database**: Centralized database connection and schema definitions

### Build and Deployment
- **Development**: Concurrent client and server development with hot reloading
- **Production Build**: Optimized client build with server bundling
- **Asset Management**: Vite for client assets, static file serving for production

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database with connection pooling
- **Database URL**: Environment-based configuration for database connections

### Authentication Providers
- **Google OAuth**: OAuth 2.0 integration for Google authentication
- **Replit OAuth**: Integration with Replit's authentication system
- **OpenID Connect**: Standard OAuth implementation for multiple providers

### UI and Styling
- **Radix UI**: Comprehensive set of low-level UI primitives
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide Icons**: Modern icon library for consistent iconography

### Development Tools
- **Replit Integration**: Development banner and cartographer for Replit environment
- **Vite Plugins**: Runtime error overlay and development optimizations
- **TypeScript**: Full type safety across frontend and backend

### Session Storage
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **Session Security**: HTTP-only cookies with secure configuration

### Real-time Infrastructure
- **WebSocket**: Native WebSocket implementation for bidirectional communication
- **Message Queuing**: In-memory message handling for real-time chat features