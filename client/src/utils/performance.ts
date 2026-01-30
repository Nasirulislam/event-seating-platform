import { useMemo, useCallback, useRef, useEffect, DependencyList } from 'react';

// Debounce function
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>): void {
    const later = (): void => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

// Throttle function
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  let lastResult: ReturnType<T>;

  return function executedFunction(...args: Parameters<T>): ReturnType<T> {
    if (!inThrottle) {
      lastResult = func(...args) as ReturnType<T>;
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
    return lastResult;
  };
}

// useMemo wrapper for expensive calculations
export function useExpensiveMemo<T>(
  factory: () => T,
  deps: DependencyList
): T {
  return useMemo(factory, deps);
}

// useCallback wrapper for event handlers
export function useStableCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  deps: DependencyList
): T {
  return useCallback(callback, deps) as T;
}

// Throttled callback hook for event handlers
export function useThrottledCallback<T extends (...args: unknown[]) => void>(
  callback: T,
  delay: number,
  deps: DependencyList
): T {
  const callbackRef = useRef(callback);
  const lastRunRef = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback, ...deps]);

  return useCallback(
    ((...args: Parameters<T>) => {
      const now = Date.now();
      
      if (now - lastRunRef.current >= delay) {
        callbackRef.current(...args);
        lastRunRef.current = now;
      } else {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
          callbackRef.current(...args);
          lastRunRef.current = Date.now();
        }, delay - (now - lastRunRef.current));
      }
    }) as T,
    [delay]
  );
}

// Debounced callback hook for event handlers
export function useDebouncedCallback<T extends (...args: unknown[]) => void>(
  callback: T,
  delay: number,
  deps: DependencyList
): T {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback, ...deps]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return useCallback(
    ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }) as T,
    [delay]
  );
}

// Intersection Observer hook for virtualization
export function useIntersectionObserver(
  callback: (entries: IntersectionObserverEntry[]) => void,
  options?: IntersectionObserverInit
): (element: Element | null) => void {
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(callback, options);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [callback, options]);

  return useCallback(
    (element: Element | null) => {
      if (observerRef.current) {
        if (element) {
          observerRef.current.observe(element);
        } else {
          observerRef.current.disconnect();
        }
      }
    },
    []
  );
}

// Viewport-based seat virtualization
export interface ViewportBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getSeatsInViewport(
  seats: Array<{ x: number; y: number }>,
  viewport: ViewportBounds,
  padding: number = 100
): number[] {
  const indices: number[] = [];

  seats.forEach((seat, index) => {
    if (
      seat.x >= viewport.x - padding &&
      seat.x <= viewport.x + viewport.width + padding &&
      seat.y >= viewport.y - padding &&
      seat.y <= viewport.y + viewport.height + padding
    ) {
      indices.push(index);
    }
  });

  return indices;
}
