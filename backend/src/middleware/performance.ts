import { Request, Response, NextFunction, Router } from 'express';
import { logger } from '../utils/logger';

interface PerformanceMetrics {
  totalRequests: number;
  totalResponseTime: number;
  slowRequests: number;
  averageResponseTime: number;
}

const metrics: PerformanceMetrics = {
  totalRequests: 0,
  totalResponseTime: 0,
  slowRequests: 0,
  averageResponseTime: 0,
};

const SLOW_REQUEST_THRESHOLD = 500; // milliseconds

export const performanceMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    metrics.totalRequests++;
    metrics.totalResponseTime += duration;

    if (duration > SLOW_REQUEST_THRESHOLD) {
      metrics.slowRequests++;
      logger.warn('Slow request detected', {
        method: req.method,
        path: req.path,
        duration,
        statusCode: res.statusCode,
        ip: req.ip,
      });
    }

    metrics.averageResponseTime =
      metrics.totalResponseTime / metrics.totalRequests;

    logger.debug('Request completed', {
      method: req.method,
      path: req.path,
      duration,
      statusCode: res.statusCode,
    });
  });

  next();
};

export const getMetricsRouter = (): Router => {
  const router = Router();

  router.get('/metrics', (_req: Request, res: Response): void => {
    res.json({
      totalRequests: metrics.totalRequests,
      averageResponseTime: Math.round(metrics.averageResponseTime),
      slowRequests: metrics.slowRequests,
    });
  });

  return router;
};

export const resetMetrics = (): void => {
  metrics.totalRequests = 0;
  metrics.totalResponseTime = 0;
  metrics.slowRequests = 0;
  metrics.averageResponseTime = 0;
};
