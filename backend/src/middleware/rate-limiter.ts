import { Request, Response, NextFunction } from 'express';

interface RateLimitData {
  tokens: number;
  lastRefill: number;
  burstTokens: number;
  lastBurst: number;
}

interface RateLimitConfig {
  maxTokens: number;
  refillRate: number; // tokens per second
  refillInterval: number; // milliseconds
  maxBurstTokens: number;
  burstRefillRate: number; // tokens per second
  burstWindow: number; // milliseconds
  cleanupInterval: number; // milliseconds
  staleTimeout: number; // milliseconds
}

class TokenBucketRateLimiter {
  private rateLimitData: Map<string, RateLimitData>;
  private config: RateLimitConfig;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.rateLimitData = new Map<string, RateLimitData>();
    this.config = {
      maxTokens: 10,
      refillRate: 10 / 60, // 10 tokens per 60 seconds = 0.1667 tokens/second
      refillInterval: 1000, // check every second
      maxBurstTokens: 5,
      burstRefillRate: 5 / 10, // 5 tokens per 10 seconds = 0.5 tokens/second
      burstWindow: 10000, // 10 seconds
      cleanupInterval: 60000, // cleanup every minute
      staleTimeout: 300000, // 5 minutes
    };
    this.startCleanup();
  }

  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleEntries();
    }, this.config.cleanupInterval);
    // Use unref() so the interval doesn't keep the process alive
    if (this.cleanupInterval && typeof this.cleanupInterval.unref === 'function') {
      this.cleanupInterval.unref();
    }
  }

  private cleanupStaleEntries(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [ip, data] of this.rateLimitData.entries()) {
      const timeSinceLastRefill = now - data.lastRefill;
      const timeSinceLastBurst = now - data.lastBurst;

      if (
        timeSinceLastRefill > this.config.staleTimeout &&
        timeSinceLastBurst > this.config.staleTimeout
      ) {
        keysToDelete.push(ip);
      }
    }

    for (const key of keysToDelete) {
      this.rateLimitData.delete(key);
    }
  }

  private getClientIp(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
    return req.socket?.remoteAddress || 'unknown';
  }

  private refillTokens(ip: string, now: number): void {
    const data = this.rateLimitData.get(ip);
    if (!data) {
      return;
    }

    // Refill main tokens
    const timeSinceLastRefill = (now - data.lastRefill) / 1000; // convert to seconds
    const tokensToAdd = timeSinceLastRefill * this.config.refillRate;
    data.tokens = Math.min(this.config.maxTokens, data.tokens + tokensToAdd);
    data.lastRefill = now;

    // Refill burst tokens
    const timeSinceLastBurst = (now - data.lastBurst) / 1000; // convert to seconds
    const burstTokensToAdd = timeSinceLastBurst * this.config.burstRefillRate;
    data.burstTokens = Math.min(this.config.maxBurstTokens, data.burstTokens + burstTokensToAdd);
    data.lastBurst = now;
  }

  private initializeClient(ip: string, now: number): void {
    this.rateLimitData.set(ip, {
      tokens: this.config.maxTokens,
      lastRefill: now,
      burstTokens: this.config.maxBurstTokens,
      lastBurst: now,
    });
  }

  private calculateRetryAfter(data: RateLimitData, now: number): number {
    // Calculate when tokens will be available
    const tokensNeeded = 1;
    const tokensShort = tokensNeeded - data.tokens;
    const timeToRefill = tokensShort / this.config.refillRate;

    // Calculate when burst tokens will be available
    const burstTokensNeeded = 1;
    const burstTokensShort = burstTokensNeeded - data.burstTokens;
    const timeToBurstRefill = burstTokensShort / this.config.burstRefillRate;

    // Return the maximum (longest wait time)
    return Math.ceil(Math.max(timeToRefill, timeToBurstRefill));
  }

  middleware(): (req: Request, res: Response, next: NextFunction) => void {
    return (req: Request, res: Response, next: NextFunction): void => {
      const ip = this.getClientIp(req);
      const now = Date.now();

      // Initialize client if not exists
      if (!this.rateLimitData.has(ip)) {
        this.initializeClient(ip, now);
      }

      // Refill tokens
      this.refillTokens(ip, now);

      const data = this.rateLimitData.get(ip)!;

      // Check burst limit first (stricter)
      if (data.burstTokens < 1) {
        const retryAfter = this.calculateRetryAfter(data, now);
        const resetTime = Math.ceil(now / 1000) + retryAfter;

        res.setHeader('X-RateLimit-Limit', this.config.maxTokens.toString());
        res.setHeader('X-RateLimit-Remaining', '0');
        res.setHeader('X-RateLimit-Reset', resetTime.toString());

        res.status(429).json({
          error: 'Rate limit exceeded',
          retryAfter,
        });
        return;
      }

      // Check main rate limit
      if (data.tokens < 1) {
        const retryAfter = this.calculateRetryAfter(data, now);
        const resetTime = Math.ceil(now / 1000) + retryAfter;

        res.setHeader('X-RateLimit-Limit', this.config.maxTokens.toString());
        res.setHeader('X-RateLimit-Remaining', '0');
        res.setHeader('X-RateLimit-Reset', resetTime.toString());

        res.status(429).json({
          error: 'Rate limit exceeded',
          retryAfter,
        });
        return;
      }

      // Consume tokens
      data.tokens -= 1;
      data.burstTokens -= 1;

      // Set response headers
      const resetTime = Math.ceil(
        (now + (this.config.maxTokens - data.tokens) / this.config.refillRate * 1000) / 1000
      );

      res.setHeader('X-RateLimit-Limit', this.config.maxTokens.toString());
      res.setHeader('X-RateLimit-Remaining', Math.max(0, Math.floor(data.tokens)).toString());
      res.setHeader('X-RateLimit-Reset', resetTime.toString());

      next();
    };
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  // For testing purposes - clear all rate limit data
  reset(): void {
    this.rateLimitData.clear();
  }
}

const rateLimiter = new TokenBucketRateLimiter();

export const rateLimiterMiddleware = rateLimiter.middleware();

// Export reset function for testing
export const resetRateLimiter = (): void => {
  rateLimiter.reset();
};
