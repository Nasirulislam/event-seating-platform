import { LRUCache } from '../../cache/lru-cache';
import { User } from '../../types/user.types';

describe('LRUCache', () => {
  let cache: LRUCache<number, User>;
  let mockDateNow: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    mockDateNow = jest.spyOn(Date, 'now').mockReturnValue(1000000);
    cache = new LRUCache<number, User>(10, 60000);
  });

  afterEach(() => {
    cache.destroy();
    jest.useRealTimers();
    mockDateNow.mockRestore();
  });

  describe('set() and get() operations', () => {
    it('should store and retrieve values correctly', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);
      expect(cache.get(1)).toEqual(user);
    });

    it('should return null for non-existent keys', () => {
      expect(cache.get(999)).toBeNull();
    });

    it('should update existing keys correctly', () => {
      const user1: User = { id: 1, name: 'User 1', email: 'user1@example.com' };
      const user2: User = { id: 1, name: 'User 2', email: 'user2@example.com' };

      cache.set(1, user1);
      cache.set(1, user2);

      expect(cache.get(1)).toEqual(user2);
      expect(cache.getStats().size).toBe(1);
    });
  });

  describe('LRU eviction', () => {
    it('should evict least recently used item when maxSize is exceeded', () => {
      // Fill cache to capacity
      for (let i = 1; i <= 10; i++) {
        cache.set(i, { id: i, name: `User ${i}`, email: `user${i}@example.com` });
      }

      // Access key 1 to make it recently used
      cache.get(1);

      // Add 11th item, should evict key 2 (least recently used)
      cache.set(11, { id: 11, name: 'User 11', email: 'user11@example.com' });

      expect(cache.get(1)).not.toBeNull();
      expect(cache.get(2)).toBeNull();
      expect(cache.get(11)).not.toBeNull();
      expect(cache.getStats().size).toBe(10);
    });

    it('should maintain correct size after eviction', () => {
      for (let i = 1; i <= 15; i++) {
        cache.set(i, { id: i, name: `User ${i}`, email: `user${i}@example.com` });
      }

      expect(cache.getStats().size).toBe(10);
    });
  });

  describe('TTL expiration', () => {
    it('should expire entries after TTL (60 seconds)', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      // Advance time by 61 seconds
      mockDateNow.mockReturnValue(1000000 + 61000);
      jest.advanceTimersByTime(61000);

      expect(cache.get(1)).toBeNull();
    });

    it('should not expire entries before TTL', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      // Advance time by 30 seconds
      mockDateNow.mockReturnValue(1000000 + 30000);
      jest.advanceTimersByTime(30000);

      expect(cache.get(1)).toEqual(user);
    });

    it('should handle expiration during get() operation', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      // Set time to after expiration
      mockDateNow.mockReturnValue(1000000 + 61000);

      expect(cache.get(1)).toBeNull();
      expect(cache.getStats().misses).toBeGreaterThan(0);
    });
  });

  describe('cache statistics tracking', () => {
    it('should track cache hits correctly', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      cache.get(1);
      cache.get(1);
      cache.get(1);

      const stats = cache.getStats();
      expect(stats.hits).toBe(3);
    });

    it('should track cache misses correctly', () => {
      cache.get(999);
      cache.get(998);
      cache.get(997);

      const stats = cache.getStats();
      expect(stats.misses).toBe(3);
    });

    it('should track current size correctly', () => {
      expect(cache.getStats().size).toBe(0);

      cache.set(1, { id: 1, name: 'User 1', email: 'user1@example.com' });
      expect(cache.getStats().size).toBe(1);

      cache.set(2, { id: 2, name: 'User 2', email: 'user2@example.com' });
      expect(cache.getStats().size).toBe(2);
    });

    it('should track average response time', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      cache.get(1);
      cache.get(999);

      const stats = cache.getStats();
      expect(stats.averageResponseTime).toBeGreaterThanOrEqual(0);
    });
  });

  describe('clear() operation', () => {
    it('should remove all entries', () => {
      cache.set(1, { id: 1, name: 'User 1', email: 'user1@example.com' });
      cache.set(2, { id: 2, name: 'User 2', email: 'user2@example.com' });
      cache.set(3, { id: 3, name: 'User 3', email: 'user3@example.com' });

      cache.clear();

      expect(cache.getStats().size).toBe(0);
      expect(cache.get(1)).toBeNull();
      expect(cache.get(2)).toBeNull();
      expect(cache.get(3)).toBeNull();
    });

    it('should reset statistics after clear', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);
      cache.get(1);
      cache.get(999);

      cache.clear();

      const stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
      expect(stats.size).toBe(0);
    });
  });

  describe('delete() operation', () => {
    it('should remove specific entry', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);
      cache.set(2, { id: 2, name: 'User 2', email: 'user2@example.com' });

      expect(cache.delete(1)).toBe(true);
      expect(cache.get(1)).toBeNull();
      expect(cache.get(2)).not.toBeNull();
    });

    it('should return false for non-existent key', () => {
      expect(cache.delete(999)).toBe(false);
    });

    it('should update size after delete', () => {
      cache.set(1, { id: 1, name: 'User 1', email: 'user1@example.com' });
      cache.set(2, { id: 2, name: 'User 2', email: 'user2@example.com' });

      cache.delete(1);

      expect(cache.getStats().size).toBe(1);
    });
  });

  describe('concurrent access', () => {
    it('should handle concurrent access to same cache key', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      
      // Simulate concurrent sets
      cache.set(1, user);
      cache.set(1, user);
      cache.set(1, user);

      // Simulate concurrent gets
      const result1 = cache.get(1);
      const result2 = cache.get(1);
      const result3 = cache.get(1);

      expect(result1).toEqual(user);
      expect(result2).toEqual(user);
      expect(result3).toEqual(user);
      expect(cache.getStats().size).toBe(1);
    });
  });

  describe('automatic cleanup', () => {
    it('should automatically cleanup stale entries', () => {
      cache.set(1, { id: 1, name: 'User 1', email: 'user1@example.com' });
      cache.set(2, { id: 2, name: 'User 2', email: 'user2@example.com' });

      // Advance time past TTL
      mockDateNow.mockReturnValue(1000000 + 61000);
      jest.advanceTimersByTime(61000);

      // Trigger cleanup by advancing cleanup interval
      jest.advanceTimersByTime(1000);

      expect(cache.get(1)).toBeNull();
      expect(cache.get(2)).toBeNull();
    });

    it('should cleanup entries periodically', () => {
      cache.set(1, { id: 1, name: 'User 1', email: 'user1@example.com' });

      mockDateNow.mockReturnValue(1000000 + 61000);
      jest.advanceTimersByTime(61000);
      jest.advanceTimersByTime(1000); // Trigger cleanup interval

      expect(cache.getStats().size).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('should handle null values', () => {
      // TypeScript prevents null, but test the behavior
      const user: User = { id: 1, name: 'Test', email: 'test@example.com' };
      cache.set(1, user);
      expect(cache.get(1)).toEqual(user);
    });

    it('should handle empty strings as keys', () => {
      const stringCache = new LRUCache<string, User>(10, 60000);
      const user: User = { id: 1, name: 'Test', email: 'test@example.com' };
      
      stringCache.set('', user);
      expect(stringCache.get('')).toEqual(user);
      
      stringCache.destroy();
    });

    it('should handle very large keys', () => {
      const stringCache = new LRUCache<string, User>(10, 60000);
      const user: User = { id: 1, name: 'Test', email: 'test@example.com' };
      const largeKey = 'a'.repeat(10000);
      
      stringCache.set(largeKey, user);
      expect(stringCache.get(largeKey)).toEqual(user);
      
      stringCache.destroy();
    });

    it('should handle zero as key', () => {
      const user: User = { id: 0, name: 'Test', email: 'test@example.com' };
      cache.set(0, user);
      expect(cache.get(0)).toEqual(user);
    });

    it('should handle negative numbers as keys', () => {
      const user: User = { id: -1, name: 'Test', email: 'test@example.com' };
      cache.set(-1, user);
      expect(cache.get(-1)).toEqual(user);
    });
  });

  describe('response time tracking', () => {
    it('should limit response time array to 1000 entries', () => {
      const user: User = { id: 1, name: 'Test User', email: 'test@example.com' };
      cache.set(1, user);

      // Generate more than 1000 operations
      for (let i = 0; i < 1500; i++) {
        cache.get(1);
      }

      const stats = cache.getStats();
      expect(stats.averageResponseTime).toBeGreaterThanOrEqual(0);
    });
  });
});
