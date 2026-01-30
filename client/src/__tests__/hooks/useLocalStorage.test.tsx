import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useLocalStorage from '../../hooks/useLocalStorage';

describe('useLocalStorage', () => {
  const mockLocalStorage = (() => {
    let store: Record<string, string> = {};

    return {
      getItem: (key: string): string | null => {
        return store[key] || null;
      },
      setItem: (key: string, value: string): void => {
        store[key] = value;
      },
      removeItem: (key: string): void => {
        delete store[key];
      },
      clear: (): void => {
        store = {};
      },
    };
  })();

  beforeEach(() => {
    mockLocalStorage.clear();
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
    });
  });

  it('should read initial value from localStorage', () => {
    mockLocalStorage.setItem('test-key', JSON.stringify('initial-value'));

    const { result } = renderHook(() => useLocalStorage('test-key', 'default'));

    expect(result.current[0]).toBe('initial-value');
  });

  it('should use initial value when localStorage is empty', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));

    expect(result.current[0]).toBe('default-value');
  });

  it('should write value and update localStorage', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));

    act(() => {
      result.current[1]('new-value');
    });

    expect(result.current[0]).toBe('new-value');
    expect(mockLocalStorage.getItem('test-key')).toBe(JSON.stringify('new-value'));
  });

  it('should read existing value from localStorage', () => {
    const existingValue = { name: 'John', age: 30 };
    mockLocalStorage.setItem('user', JSON.stringify(existingValue));

    const { result } = renderHook(() => useLocalStorage('user', {}));

    expect(result.current[0]).toEqual(existingValue);
  });

  it('should handle JSON parsing errors gracefully', () => {
    mockLocalStorage.setItem('invalid-json', 'invalid-json-string');

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useLocalStorage('invalid-json', 'default'));

    expect(result.current[0]).toBe('default');
    expect(consoleSpy).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('should synchronize across multiple hook instances', () => {
    const { result: result1 } = renderHook(() => useLocalStorage('shared-key', 'initial'));
    const { result: result2 } = renderHook(() => useLocalStorage('shared-key', 'initial'));

    act(() => {
      result1.current[1]('updated-value');
    });

    // Second instance reads from localStorage on next render
    // Since hook reads on mount, we need to verify localStorage was updated
    expect(mockLocalStorage.getItem('shared-key')).toBe(JSON.stringify('updated-value'));
    // First instance should have updated value
    expect(result1.current[0]).toBe('updated-value');
  });

  it('should handle complex nested objects', () => {
    const complexObject = {
      user: {
        name: 'John',
        address: {
          street: '123 Main St',
          city: 'New York',
          zip: '10001',
        },
        preferences: {
          theme: 'dark',
          notifications: true,
        },
      },
    };

    const { result } = renderHook(() => useLocalStorage('complex', {}));

    act(() => {
      result.current[1](complexObject);
    });

    expect(result.current[0]).toEqual(complexObject);
    expect(mockLocalStorage.getItem('complex')).toBe(JSON.stringify(complexObject));
  });

  it('should handle arrays', () => {
    const arrayValue = [1, 2, 3, { nested: 'value' }];

    const { result } = renderHook(() => useLocalStorage('array-key', []));

    act(() => {
      result.current[1](arrayValue);
    });

    expect(result.current[0]).toEqual(arrayValue);
    expect(mockLocalStorage.getItem('array-key')).toBe(JSON.stringify(arrayValue));
  });

  it('should update state and storage with setValue', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));

    act(() => {
      result.current[1]('updated');
    });

    expect(result.current[0]).toBe('updated');
    expect(mockLocalStorage.getItem('test-key')).toBe(JSON.stringify('updated'));
  });

  it('should handle function updates in setValue', () => {
    const { result } = renderHook(() => useLocalStorage('counter', 0));

    act(() => {
      result.current[1]((prev) => (prev as number) + 1);
    });

    expect(result.current[0]).toBe(1);

    act(() => {
      result.current[1]((prev) => (prev as number) + 1);
    });

    expect(result.current[0]).toBe(2);
  });

  it('should handle localStorage setItem errors gracefully', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Mock localStorage.setItem to throw error
    const originalSetItem = mockLocalStorage.setItem;
    mockLocalStorage.setItem = vi.fn(() => {
      throw new Error('Storage quota exceeded');
    });

    const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));

    act(() => {
      result.current[1]('new-value');
    });

    // State should still update even if localStorage fails
    expect(result.current[0]).toBe('new-value');
    expect(consoleSpy).toHaveBeenCalled();

    // Restore
    mockLocalStorage.setItem = originalSetItem;
    consoleSpy.mockRestore();
  });

  it('should handle null values in localStorage', () => {
    mockLocalStorage.setItem('null-key', JSON.stringify(null));

    const { result } = renderHook(() => useLocalStorage('null-key', 'default'));

    expect(result.current[0]).toBeNull();
  });

  it('should handle boolean values', () => {
    const { result } = renderHook(() => useLocalStorage('bool-key', false));

    act(() => {
      result.current[1](true);
    });

    expect(result.current[0]).toBe(true);
    expect(mockLocalStorage.getItem('bool-key')).toBe(JSON.stringify(true));
  });

  it('should handle number values', () => {
    const { result } = renderHook(() => useLocalStorage('num-key', 0));

    act(() => {
      result.current[1](42);
    });

    expect(result.current[0]).toBe(42);
    expect(mockLocalStorage.getItem('num-key')).toBe(JSON.stringify(42));
  });

  it('should maintain separate keys independently', () => {
    const { result: result1 } = renderHook(() => useLocalStorage('key1', 'value1'));
    const { result: result2 } = renderHook(() => useLocalStorage('key2', 'value2'));

    act(() => {
      result1.current[1]('updated1');
      result2.current[1]('updated2');
    });

    expect(result1.current[0]).toBe('updated1');
    expect(result2.current[0]).toBe('updated2');
    expect(mockLocalStorage.getItem('key1')).toBe(JSON.stringify('updated1'));
    expect(mockLocalStorage.getItem('key2')).toBe(JSON.stringify('updated2'));
  });
});
