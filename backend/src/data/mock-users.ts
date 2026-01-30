import { User } from '../types/user.types';

export const mockUsers: Record<number, User> = {
  1: {
    id: 1,
    name: 'John Doe',
    email: 'john.doe@example.com',
  },
  2: {
    id: 2,
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
  },
  3: {
    id: 3,
    name: 'Bob Johnson',
    email: 'bob.johnson@example.com',
  },
};
