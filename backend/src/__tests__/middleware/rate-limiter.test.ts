import { Request, Response, NextFunction } from 'express';
import { rateLimiterMiddleware, resetRateLimiter } from '../../middleware/rate-limiter';

describe('Rate Limiter Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let statusCode: number;
  let responseBody: unknown;
  let responseHeaders: Record<string, string>;

  beforeEach(() => {
    jest.useFakeTimers();
    resetRateLimiter(); // Reset rate limiter state between tests
    statusCode = 0;
    responseBody = null;
    responseHeaders = {};

    mockRequest = {
      headers: {},
      socket: {
        remoteAddress: '127.0.0.1',
      } as Request['socket'],
    };

    mockResponse = {
      setHeader: jest.fn().mockImplementation((name: string, value: string) => {
        responseHeaders[name] = value;
        return mockResponse;
      }),
      status: jest.fn().mockImplementation((code: number) => {
        statusCode = code;
        return mockResponse;
      }),
      json: jest.fn().mockImplementation((body: unknown) => {
        responseBody = body;
        return mockResponse;
      }),
    } as Partial<Response>;

    mockNext = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    resetRateLimiter(); // Clean up after each test
  });

  describe('normal request flow', () => {
    it('should allow requests under limit to pass', () => {
      const middleware = rateLimiterMiddleware;

      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(5);
      expect(statusCode).toBe(0);
    });

    it('should call next() for allowed requests', () => {
      const middleware = rateLimiterMiddleware;
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(statusCode).toBe(0);
    });
  });

  describe('rate limit exceeded', () => {
    it('should return 429 status when rate limit is exceeded', () => {
      const middleware = rateLimiterMiddleware;

      // Exceed burst limit (5 requests)
      for (let i = 0; i < 6; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(statusCode).toBe(429);
      expect(responseBody).toHaveProperty('error', 'Rate limit exceeded');
    });

    it('should return 429 when main rate limit is exceeded', () => {
      const middleware = rateLimiterMiddleware;

      // Make 10 requests (at limit)
      for (let i = 0; i < 10; i++) {
        jest.advanceTimersByTime(1000);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // 11th request should be blocked
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusCode).toBe(429);
    });
  });

  describe('burst capacity', () => {
    it('should allow 5 requests in 10 second window', () => {
      const middleware = rateLimiterMiddleware;

      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(5);
      expect(statusCode).toBe(0);
    });

    it('should block 6th request in burst window', () => {
      const middleware = rateLimiterMiddleware;

      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // 6th request should be blocked
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(statusCode).toBe(429);
      expect(mockNext).toHaveBeenCalledTimes(5);
    });
  });

  describe('token refill mechanism', () => {
    it('should refill tokens over time', () => {
      const middleware = rateLimiterMiddleware;

      // Use all burst tokens
      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Advance time to allow refill (more than 2 seconds for 1 token)
      jest.advanceTimersByTime(3000);

      // Should allow one more request
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(6);
    });

    it('should refill main tokens over time', () => {
      const middleware = rateLimiterMiddleware;

      // Use all burst tokens (5) - these will succeed
      for (let i = 0; i < 5; i++) {
        jest.advanceTimersByTime(100);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Next 5 requests will be blocked by burst limit
      for (let i = 0; i < 5; i++) {
        jest.advanceTimersByTime(100);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Advance time significantly (more than 60 seconds) to refill both burst and main tokens
      jest.advanceTimersByTime(61000);

      // Should allow requests again (burst tokens refilled to 5, main tokens refilled to 10)
      // Make 5 more requests (burst limit allows 5)
      for (let i = 0; i < 5; i++) {
        jest.advanceTimersByTime(100);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Total: 5 initial + 5 after refill = 10
      expect(mockNext).toHaveBeenCalledTimes(10);
    });
  });

  describe('per-IP address isolation', () => {
    it('should track different IPs separately', () => {
      const middleware = rateLimiterMiddleware;
      const request1 = {
        ...mockRequest,
        socket: { remoteAddress: '127.0.0.1' },
      } as Request;
      const request2 = {
        ...mockRequest,
        socket: { remoteAddress: '192.168.1.1' },
      } as Request;

      // Use all tokens for IP1
      for (let i = 0; i < 5; i++) {
        middleware(request1, mockResponse as Response, mockNext);
      }

      // IP2 should still have tokens
      middleware(request2, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(6);
    });

    it('should handle x-forwarded-for header', () => {
      const middleware = rateLimiterMiddleware;
      const request1 = {
        ...mockRequest,
        headers: { 'x-forwarded-for': '192.168.1.1' },
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as Request;
      const request2 = {
        ...mockRequest,
        headers: { 'x-forwarded-for': '192.168.1.2' },
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as Request;

      // Use tokens for IP1
      for (let i = 0; i < 5; i++) {
        middleware(request1, mockResponse as Response, mockNext);
      }

      // IP2 should still have tokens
      middleware(request2, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(6);
    });

    it('should handle multiple IPs in x-forwarded-for', () => {
      const middleware = rateLimiterMiddleware;
      const request = {
        ...mockRequest,
        headers: { 'x-forwarded-for': '192.168.1.1, 10.0.0.1' },
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as Request;

      middleware(request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('rate limit headers', () => {
    it('should set X-RateLimit-Limit header', () => {
      const middleware = rateLimiterMiddleware;
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', '10');
    });

    it('should set X-RateLimit-Remaining header', () => {
      const middleware = rateLimiterMiddleware;
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-RateLimit-Remaining',
        expect.any(String)
      );
    });

    it('should set X-RateLimit-Reset header', () => {
      const middleware = rateLimiterMiddleware;
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Reset', expect.any(String));
    });

    it('should set remaining to 0 when limit exceeded', () => {
      const middleware = rateLimiterMiddleware;

      // Exceed limit
      for (let i = 0; i < 6; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(responseHeaders['X-RateLimit-Remaining']).toBe('0');
    });
  });

  describe('cleanup of stale entries', () => {
    it('should cleanup stale IP entries from memory', () => {
      const middleware = rateLimiterMiddleware;
      const request1 = {
        ...mockRequest,
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as Request;

      // First call
      middleware(request1, mockResponse as Response, mockNext);
      expect(mockNext).toHaveBeenCalledTimes(1);

      // Advance time past stale timeout (5 minutes)
      jest.advanceTimersByTime(300001);

      // Trigger cleanup interval (runs every 60 seconds)
      jest.advanceTimersByTime(60000);

      // Entry should be cleaned up, but we can't directly test internal state
      // Instead, verify the middleware still works
      middleware(request1, mockResponse as Response, mockNext);
      expect(mockNext).toHaveBeenCalledTimes(2);
    });
  });

  describe('concurrent requests', () => {
    it('should handle concurrent requests from same IP', () => {
      const middleware = rateLimiterMiddleware;

      // Simulate concurrent requests (middleware is synchronous)
      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(5);
    });
  });

  describe('retry-after information', () => {
    it('should include retryAfter in error response', () => {
      const middleware = rateLimiterMiddleware;

      // Exceed limit
      for (let i = 0; i < 6; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      expect(responseBody).toHaveProperty('retryAfter');
      expect((responseBody as { retryAfter: number }).retryAfter).toBeGreaterThan(0);
    });

    it('should calculate retryAfter based on token refill rate', () => {
      const middleware = rateLimiterMiddleware;

      // Use all tokens
      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // 6th request should have retryAfter
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      const retryAfter = (responseBody as { retryAfter: number }).retryAfter;
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(10); // Should be reasonable
    });
  });

  describe('edge cases', () => {
    it('should handle unknown IP address', () => {
      const middleware = rateLimiterMiddleware;
      const request = {
        ...mockRequest,
        socket: { remoteAddress: undefined },
        headers: {},
      } as Request;

      middleware(request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle missing socket', () => {
      const middleware = rateLimiterMiddleware;
      const request = {
        ...mockRequest,
        socket: undefined,
        headers: {},
      } as unknown as Request;

      middleware(request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle rapid successive requests', () => {
      const middleware = rateLimiterMiddleware;

      // Make requests as fast as possible
      for (let i = 0; i < 10; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Should allow up to burst limit
      expect(mockNext).toHaveBeenCalledTimes(5);
    });
  });
});
