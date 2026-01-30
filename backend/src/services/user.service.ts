import { User } from '../types/user.types';
import { mockUsers } from '../data/mock-users';

const pendingRequests: Map<number, Promise<User | null>> = new Map();

export async function simulateDbCall(userId: number): Promise<User | null> {
  if (pendingRequests.has(userId)) {
    return pendingRequests.get(userId)!;
  }

  const requestPromise = new Promise<User | null>((resolve) => {
    setTimeout(() => {
      const user = mockUsers[userId] || null;
      pendingRequests.delete(userId);
      resolve(user);
    }, 200);
  });

  pendingRequests.set(userId, requestPromise);
  return requestPromise;
}
