import { User } from '../types/user.types';
import { simulateDbCall } from '../services/user.service';

interface QueueItem {
  userId: number;
  resolve: (value: User | null) => void;
  reject: (reason?: unknown) => void;
}

export class RequestQueue {
  private queue: QueueItem[] = [];
  private processing: number = 0;
  private readonly concurrencyLimit: number = 3;

  enqueue(item: QueueItem): void {
    this.queue.push(item);
    this.processQueue();
  }

  dequeue(): QueueItem | undefined {
    return this.queue.shift();
  }

  private async processQueue(): Promise<void> {
    if (this.processing >= this.concurrencyLimit || this.queue.length === 0) {
      return;
    }

    const item = this.dequeue();
    if (!item) {
      return;
    }

    this.processing++;

    try {
      const result = await simulateDbCall(item.userId);
      item.resolve(result);
    } catch (error) {
      item.reject(error);
    } finally {
      this.processing--;
      this.processQueue();
    }
  }
}

export const requestQueue = new RequestQueue();
