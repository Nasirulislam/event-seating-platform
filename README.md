# Event Management System

Monorepo containing backend API and frontend seating map application.

## Project Structure

```
Full-stack/
├── backend/          # Express.js API with caching & rate limiting
│   ├── src/
│   │   ├── cache/    # LRU cache implementation
│   │   ├── middleware/  # Rate limiter, validators, error handlers
│   │   ├── queue/    # Request queue
│   │   └── routes/   # API routes
│   └── README.md     # Backend documentation
│
└── client/           # React interactive seating map
    ├── src/
    │   ├── components/  # React components
    │   ├── hooks/      # Custom hooks
    │   └── types/      # TypeScript types
    └── README.md     # Client documentation
```

## Quick Start

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

### Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in new terminal)
cd client
npm install
```

### Run Projects

**Backend:**
```bash
cd backend
cp .env.example .env
npm run dev
```

Backend API runs at http://localhost:5000

**Frontend (in new terminal):**
```bash
cd client
npm run dev
```

Frontend app runs at http://localhost:5173

## Testing

### Test Both Projects

```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd client && npm test
```

## Documentation

- **[Backend README](./backend/README.md)** - API documentation, architecture, caching strategy, rate limiting
- **[Client README](./client/README.md)** - Frontend architecture, performance optimizations, accessibility
- **[Testing Guide](./TESTING.md)** - Comprehensive testing documentation
- **[Performance Guide](./PERFORMANCE.md)** - Performance benchmarks and optimization strategies

## Features

### Backend

- ✅ Express.js API with TypeScript
- ✅ LRU Cache with TTL (60s)
- ✅ Token Bucket Rate Limiting (10 req/min, burst: 5 in 10s)
- ✅ Request Queue (3 concurrent)
- ✅ User CRUD operations
- ✅ Cache statistics endpoint
- ✅ Performance metrics endpoint
- ✅ Health check endpoint
- ✅ Production-ready error handling
- ✅ Winston logging
- ✅ Input validation with express-validator
- ✅ Security headers (Helmet)
- ✅ Compression middleware

### Frontend

- ✅ Interactive seating map (15k+ seats)
- ✅ Seat selection (max 8)
- ✅ Pan & zoom
- ✅ Keyboard navigation
- ✅ Mobile touch support
- ✅ Accessibility (ARIA, focus management)
- ✅ Error boundaries
- ✅ LocalStorage persistence
- ✅ React.memo optimizations
- ✅ Code splitting with lazy loading
- ✅ PWA support
- ✅ Production build optimizations

## Development

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

### Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in new terminal)
cd client
npm install
```

### Run Both Projects

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

- Backend API: http://localhost:5000
- Client App: http://localhost:5173

## Scripts Reference

| Location | Script   | Description              |
|----------|----------|--------------------------|
| backend  | `npm dev`   | Start dev server (nodemon + tsx) |
| backend  | `npm build` | Compile TypeScript to `dist/`    |
| backend  | `npm start` | Run compiled app from `dist/`    |
| backend  | `npm test`  | Run tests with Jest            |
| backend  | `npm run test:coverage` | Run tests with coverage |
| client   | `npm dev`   | Start Vite dev server            |
| client   | `npm build` | Build for production             |
| client   | `npm preview` | Preview production build      |
| client   | `npm test`  | Run tests with Vitest           |
| client   | `npm run test:coverage` | Run tests with coverage |
| client   | `npm run build:analyze` | Build and analyze bundle |

## Build for Production

```bash
# Backend
cd backend && npm build && npm start

# Client
cd client && npm build && npm preview
```

## Performance Benchmarks

### Backend
- Cache hit response: < 10ms
- Cache miss response: ~200ms
- Handles 100+ concurrent requests
- Memory: ~50MB with full cache

### Frontend
- Initial render (15k seats): < 2s
- Seat selection response: < 100ms
- Smooth 60fps scrolling
- Bundle size: < 500KB gzipped
- Lighthouse score: 95+

See [PERFORMANCE.md](./PERFORMANCE.md) for detailed benchmarks and load testing instructions.

## Testing

### Coverage Requirements

- **Backend**: 80% coverage (statements, branches, functions, lines)
- **Frontend**: 70% coverage

See [TESTING.md](./TESTING.md) for comprehensive testing documentation.

## License

MIT
