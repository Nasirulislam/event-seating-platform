import { Router, Request, Response } from 'express';
import { User } from '../types/user.types';
import { LRUCache } from '../cache/lru-cache';
import { requestQueue } from '../queue/request-queue';
import { mockUsers } from '../data/mock-users';
import {
  validateUserId,
  validateUserCreation,
  handleValidationErrors,
} from '../middleware/validators';
import { asyncHandler } from '../middleware/error-handler';

const router = Router();
const cache = new LRUCache<number, User>(100, 60000);

interface CreateUserBody {
  name: string;
  email: string;
}

router.get(
  '/users/:id',
  validateUserId,
  handleValidationErrors,
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const id = parseInt(req.params.id, 10);

    let user: User | null = null;

    const cachedUser = cache.get(id);
    if (cachedUser) {
      user = cachedUser;
    } else {
      user = await new Promise<User | null>((resolve, reject) => {
        requestQueue.enqueue({
          userId: id,
          resolve,
          reject,
        });
      });

      if (user) {
        cache.set(id, user);
      }
    }

    const responseTime = Date.now() - startTime;
    cache.getStats();

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json(user);
  })
);

router.post(
  '/users',
  validateUserCreation,
  handleValidationErrors,
  (req: Request, res: Response): void => {
    const body = req.body as CreateUserBody;

    const existingIds = Object.keys(mockUsers).map(Number);
    const maxId = existingIds.length > 0 ? Math.max(...existingIds) : 0;
    const newId = maxId + 1;

    const newUser: User = {
      id: newId,
      name: body.name,
      email: body.email,
    };

    mockUsers[newId] = newUser;
    cache.set(newId, newUser);

    res.status(201).json(newUser);
  }
);

router.get('/cache-status', (_req: Request, res: Response): void => {
  const stats = cache.getStats();
  res.json(stats);
});

router.delete('/cache', (_req: Request, res: Response): void => {
  cache.clear();
  res.status(200).json({ message: 'Cache cleared successfully' });
});

export default router;
