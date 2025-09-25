# P2P Trading Simulator

## Overview

This is a full-stack cryptocurrency trading simulator built with a modern web architecture. The application simulates P2P (peer-to-peer) trading functionality with real-time market data, portfolio management, order processing, and price alerts. It provides a comprehensive trading experience without real financial risk, making it ideal for learning and testing trading strategies.

The system features a React-based frontend with TypeScript, shadcn/ui components, and TailwindCSS for styling, backed by an Express server with WebSocket support for real-time data streaming. The architecture includes portfolio tracking, order management, position monitoring, and P2P market analysis capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The client-side application uses **React 18** with **TypeScript** and **Vite** as the build tool. The UI is built with **shadcn/ui** components styled using **TailwindCSS** with a dark theme optimized for trading interfaces. The application follows a component-based architecture with clear separation between layout, trading, portfolio, and P2P components.

**Routing** is handled by **Wouter** for lightweight client-side navigation. **TanStack Query** (React Query) manages server state, caching, and synchronization for API calls. Real-time data is handled through custom WebSocket hooks that connect to the backend for live market updates.

**State management** is primarily handled through React Query for server state and local React state for UI interactions. Forms use **React Hook Form** with **Zod** validation schemas for type-safe form handling.

### Backend Architecture

The server is built with **Express.js** and **TypeScript** using ES modules. It implements a **WebSocket server** alongside REST endpoints for real-time data streaming. The architecture includes:

- **Market Data Service**: Connects to external crypto APIs (Coinbase WebSocket) and simulates price data
- **Trading Engine**: Processes orders, manages positions, and calculates P&L
- **Storage Layer**: Abstracts database operations with a clean interface

The server uses **middleware pattern** for request logging and error handling. WebSocket connections are managed for broadcasting real-time market data to connected clients.

### Database Design

Uses **Drizzle ORM** with **PostgreSQL** as the database. The schema includes:

- **Users**: Authentication and user management
- **Portfolio**: Asset balances and availability tracking
- **Orders**: Trade orders with status management
- **Trades**: Executed trade records
- **Positions**: Open trading positions with P&L tracking
- **Alerts**: Price alert management
- **Market Data**: Historical price data storage

The database design supports multi-asset portfolios, leveraged trading, and comprehensive trade history tracking.

### Real-time Data Architecture

Implements **WebSocket communication** for real-time features:

- Live price updates from external crypto APIs
- Real-time portfolio value changes
- Order book simulation
- Alert notifications

The system includes price simulation capabilities for demo purposes and connects to real market data sources like Coinbase Pro WebSocket API.

### Component Architecture

The frontend follows a modular component structure:

- **Layout Components**: Sidebar navigation, top market bar
- **Trading Components**: Chart display, order panel, order book
- **Portfolio Components**: Asset lists, position tracking, P&L calculation
- **P2P Components**: Market analysis, spread calculation
- **Alert Components**: Price alert creation and management

Components are built with reusability in mind, using TypeScript interfaces for prop validation and consistent styling through the design system.

## External Dependencies

### Core Framework Dependencies
- **React 18** with TypeScript for frontend development
- **Express.js** for backend server
- **Vite** for frontend build tooling and development server

### Database and ORM
- **Drizzle ORM** for type-safe database operations
- **PostgreSQL** as the primary database (configured via Neon serverless)
- **Drizzle Kit** for database migrations and schema management

### UI and Styling
- **Tailwind CSS** for utility-first styling
- **shadcn/ui** component library built on Radix UI primitives
- **Radix UI** for accessible component primitives
- **Lucide React** for consistent iconography

### Data Management
- **TanStack React Query** for server state management and caching
- **React Hook Form** with **Zod** for form handling and validation
- **WebSocket (ws)** for real-time data streaming

### Chart and Visualization
- **Recharts** for trading charts and data visualization
- **date-fns** for date manipulation and formatting

### Development Tools
- **TypeScript** for type safety across the stack
- **ESBuild** for production builds
- **PostCSS** with Autoprefixer for CSS processing

### External APIs
- **Coinbase Pro WebSocket API** for real-time cryptocurrency price data
- Fallback price simulation system for demo functionality

The application is designed to work in development and production environments with proper error handling and fallback mechanisms for external API dependencies.