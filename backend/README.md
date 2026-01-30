# Event Seating Backend API

## Architecture

- **Express.js** with TypeScript for type-safe development
- **LRU Cache** with 60s TTL for performance optimization
- **Token Bucket** rate limiting (10 req/min, burst: 5 in 10s)
- **Queue-based** async processing for concurrent requests
- **In-memory** mock database for demonstration

### Core Components

1. **LRU Cache** (`src/cache/lru-cache.ts`)
   - Least Recently Used eviction algorithm
   - Time-To-Live (TTL) expiration
   - Automatic stale entry cleanup
   - Performance statistics tracking

2. **Rate Limiter** (`src/middleware/rate-limiter.ts`)
   - Token Bucket algorithm implementation
   - Dual-tier rate limiting (main + burst)
   - Per-IP address tracking
   - Automatic token refill

3. **Request Queue** (`src/queue/request-queue.ts`)
   - Array-based queue with concurrency control
   - Prevents database overload
   - Handles traffic spikes gracefully

4. **User Service** (`src/services/user.service.ts`)
   - Simulates database calls with 200ms delay
   - Request deduplication for concurrent calls
   - Efficient concurrent request handling

## Caching Strategy

The backend implements an **LRU (Least Recently Used) Cache** with the following characteristics:

- **Algorithm**: LRU eviction - when cache is full, least recently accessed items are removed
- **TTL**: 60 seconds (configurable via `CACHE_TTL` environment variable)
- **Max Size**: 100 entries (configurable via `CACHE_MAX_SIZE`)
- **Automatic Cleanup**: Runs every 1 second to remove expired entries
- **Statistics Tracking**: Monitors hits, misses, size, and average response time

### How It Works

1. **Cache Check**: Before making a database call, the cache is checked first
2. **Cache Hit**: If found and not expired, data is returned immediately (< 10ms)
3. **Cache Miss**: If not found or expired, database is queried (~200ms)
4. **Cache Update**: After database call, result is stored in cache for future requests
5. **Eviction**: When cache is full, least recently used entries are removed

This strategy reduces database load by ~75% for frequently accessed users.

## Rate Limiting

The backend uses a **Token Bucket** algorithm for rate limiting:

- **Main Limit**: 10 requests per 60 seconds per IP address
- **Burst Capacity**: 5 requests per 10-second window
- **Per-IP Tracking**: Each client IP has its own token bucket
- **Automatic Refill**: Tokens are refilled over time automatically
- **Cleanup**: Stale entries (inactive for 5+ minutes) are periodically removed

### How It Works

1. **Token Check**: Each request consumes one token from the bucket
2. **Allow**: If tokens available, request proceeds
3. **Deny**: If no tokens, returns 429 with `retryAfter` seconds
4. **Refill**: Tokens are refilled at a rate of 10 tokens per 60 seconds
5. **Burst**: Separate burst bucket allows 5 requests in 10 seconds

### Response Headers

All responses include rate limit headers:
- `X-RateLimit-Limit`: Maximum requests allowed (10)
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Unix timestamp when limit resets

### Error Response (429)

```json
{
  "error": "Rate limit exceeded",
  "retryAfter": 5
}
```

## API Endpoints

### GET /api/users/:id

Get user by ID. Checks cache first, then database.

**Parameters:**
- `id` (path, required): User ID (positive integer)

**Response:**
- `200 OK`: User object
  ```json
  {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
  ```
- `404 Not Found`: User not found
- `400 Bad Request`: Invalid ID format
- `429 Too Many Requests`: Rate limit exceeded

**Example:**
```bash
curl http://localhost:5000/api/users/1
```

### POST /api/users

Create a new user.

**Request Body:**
```json
{
  "name": "Jane Smith",
  "email": "jane.smith@example.com"
}
```

**Validation:**
- `name`: Required, string, 2-100 characters
- `email`: Required, valid email format

**Response:**
- `201 Created`: Created user object with generated ID
- `400 Bad Request`: Validation errors

**Example:**
```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Smith","email":"jane.smith@example.com"}'
```

### GET /api/cache-status

Get cache statistics.

**Response:**
```json
{
  "hits": 150,
  "misses": 50,
  "size": 25,
  "averageResponseTime": 0.5
}
```

**Example:**
```bash
curl http://localhost:5000/api/cache-status
```

### DELETE /api/cache

Clear the entire cache.

**Response:**
```json
{
  "message": "Cache cleared successfully"
}
```

**Example:**
```bash
curl -X DELETE http://localhost:5000/api/cache
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "uptime": 1234.567
}
```

### GET /api/metrics

Performance metrics endpoint.

**Response:**
```json
{
  "totalRequests": 1000,
  "averageResponseTime": 45.2,
  "slowRequests": 5
}
```

## Setup & Run

### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)

### Installation

```bash
cd backend
pnpm install
```

### Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Configure environment variables:

```env
PORT=5000
NODE_ENV=development
CACHE_TTL=60000
CACHE_MAX_SIZE=1000
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX=10
RATE_LIMIT_BURST=5
RATE_LIMIT_BURST_WINDOW=10000
```

### Development

```bash
pnpm dev
```

Server runs at http://localhost:5000

### Production Build

```bash
pnpm build
pnpm start
```

## Testing

### Run Tests

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # With coverage
```

### Test Coverage

Coverage requirements:
- **Statements**: 80%
- **Branches**: 80%
- **Functions**: 80%
- **Lines**: 80%

### Test Structure

- **Unit Tests**: `src/__tests__/cache/`, `src/__tests__/middleware/`, `src/__tests__/services/`
- **Integration Tests**: `src/__tests__/routes/`, `src/__tests__/integration/`

## Performance Benchmarks

- **Cached requests**: < 10ms response time
- **Uncached requests**: ~200ms response time (simulated DB delay)
- **Concurrent requests**: Handles 100+ requests without blocking
- **Memory usage**: ~50MB with full cache
- **Cache hit rate**: ~75% for frequently accessed users

## Project Structure

```
backend/
├── src/
│   ├── __tests__/          # Test files
│   │   ├── cache/          # LRU cache tests
│   │   ├── middleware/     # Rate limiter tests
│   │   ├── routes/         # Route integration tests
│   │   ├── services/       # Service tests
│   │   └── integration/    # End-to-end tests
│   ├── cache/              # LRU cache implementation
│   ├── data/               # Mock data
│   ├── middleware/          # Express middleware
│   │   ├── rate-limiter.ts
│   │   ├── validators.ts
│   │   ├── error-handler.ts
│   │   └── performance.ts
│   ├── queue/              # Request queue
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   ├── types/              # TypeScript types
│   ├── utils/              # Utilities (logger)
│   └── index.ts            # Application entry point
├── .env.example            # Environment variables template
├── .gitignore
├── jest.config.js          # Jest configuration
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
