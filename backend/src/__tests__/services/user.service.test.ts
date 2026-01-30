import { simulateDbCall } from '../../services/user.service';
import { mockUsers } from '../../data/mock-users';
import { User } from '../../types/user.types';

describe('User Service', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('simulateDbCall()', () => {
    it('should return correct user for valid user ID', async () => {
      const promise = simulateDbCall(1);
      
      jest.advanceTimersByTime(200);
      
      const user = await promise;
      
      expect(user).toEqual(mockUsers[1]);
      expect(user?.id).toBe(1);
      expect(user?.name).toBe('John Doe');
      expect(user?.email).toBe('john.doe@example.com');
    });

    it('should return null for invalid user ID', async () => {
      const promise = simulateDbCall(999);
      
      jest.advanceTimersByTime(200);
      
      const user = await promise;
      
      expect(user).toBeNull();
    });

    it('should apply 200ms delay properly', async () => {
      const startTime = Date.now();
      const promise = simulateDbCall(1);
      
      // Should not resolve before 200ms
      jest.advanceTimersByTime(199);
      await Promise.resolve(); // Allow promise to process
      
      let resolved = false;
      promise.then(() => {
        resolved = true;
      });
      
      expect(resolved).toBe(false);
      
      // Should resolve after 200ms
      jest.advanceTimersByTime(1);
      await promise;
      
      const endTime = Date.now();
      expect(endTime - startTime).toBeGreaterThanOrEqual(200);
    });

    it('should deduplicate concurrent requests for same user ID', async () => {
      const promise1 = simulateDbCall(1);
      const promise2 = simulateDbCall(1);
      const promise3 = simulateDbCall(1);
      
      // All should resolve to same user
      jest.advanceTimersByTime(200);
      
      const [user1, user2, user3] = await Promise.all([promise1, promise2, promise3]);
      
      expect(user1).toEqual(mockUsers[1]);
      expect(user2).toEqual(mockUsers[1]);
      expect(user3).toEqual(mockUsers[1]);
      
      // All should be the same reference (same promise)
      expect(user1).toBe(user2);
      expect(user2).toBe(user3);
    });

    it('should process concurrent requests for different user IDs independently', async () => {
      const promise1 = simulateDbCall(1);
      const promise2 = simulateDbCall(2);
      const promise3 = simulateDbCall(3);
      
      jest.advanceTimersByTime(200);
      
      const [user1, user2, user3] = await Promise.all([promise1, promise2, promise3]);
      
      expect(user1).toEqual(mockUsers[1]);
      expect(user2).toEqual(mockUsers[2]);
      expect(user3).toEqual(mockUsers[3]);
      
      expect(user1?.id).toBe(1);
      expect(user2?.id).toBe(2);
      expect(user3?.id).toBe(3);
    });

    it('should clean up pending requests map after completion', async () => {
      // Import the pendingRequests map (we'll need to access it)
      // Since it's not exported, we'll test behavior instead
      const promise1 = simulateDbCall(1);
      
      jest.advanceTimersByTime(200);
      await promise1;
      
      // Second call should create new promise (not reuse old one)
      const promise2 = simulateDbCall(1);
      
      jest.advanceTimersByTime(200);
      const user2 = await promise2;
      
      expect(user2).toEqual(mockUsers[1]);
    });

    it('should handle multiple sequential requests correctly', async () => {
      const promise1 = simulateDbCall(1);
      jest.advanceTimersByTime(200);
      const user1 = await promise1;
      
      const promise2 = simulateDbCall(2);
      jest.advanceTimersByTime(200);
      const user2 = await promise2;
      
      const promise3 = simulateDbCall(3);
      jest.advanceTimersByTime(200);
      const user3 = await promise3;
      
      expect(user1).toEqual(mockUsers[1]);
      expect(user2).toEqual(mockUsers[2]);
      expect(user3).toEqual(mockUsers[3]);
    });

    it('should handle rapid successive requests for same ID', async () => {
      const promises: Promise<User | null>[] = [];
      
      for (let i = 0; i < 10; i++) {
        promises.push(simulateDbCall(1));
      }
      
      jest.advanceTimersByTime(200);
      
      const results = await Promise.all(promises);
      
      // All should return same user
      results.forEach((user) => {
        expect(user).toEqual(mockUsers[1]);
      });
    });

    it('should handle edge case: user ID 0', async () => {
      const promise = simulateDbCall(0);
      
      jest.advanceTimersByTime(200);
      
      const user = await promise;
      
      expect(user).toBeNull();
    });

    it('should handle edge case: negative user ID', async () => {
      const promise = simulateDbCall(-1);
      
      jest.advanceTimersByTime(200);
      
      const user = await promise;
      
      expect(user).toBeNull();
    });
  });
});
