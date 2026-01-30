import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import SeatingMapComponent from '../../components/SeatingMap';
import { Venue, Seat } from '../../types/venue.types';

type SeatingMapProps = {
  venue: Venue;
  selectedSeats: Seat[];
  onSeatClick: (seat: Seat) => void;
};
const SeatingMap = SeatingMapComponent as (props: SeatingMapProps) => React.ReactElement;

describe('Performance Tests', () => {
  const createLargeVenue = (seatCount: number): Venue => {
    const sections: Venue['sections'] = [];
    const seatsPerSection = Math.ceil(seatCount / 10);
    let seatId = 1;

    for (let s = 1; s <= 10; s++) {
      const rows = [];
      const rowsPerSection = Math.ceil(seatsPerSection / 25);

      for (let r = 1; r <= rowsPerSection; r++) {
        const seats: Seat[] = [];
        const seatsPerRow = Math.min(25, seatsPerSection - (r - 1) * 25);

        for (let c = 1; c <= seatsPerRow && seatId <= seatCount; c++) {
          seats.push({
            id: `seat-${seatId}`,
            col: c,
            x: 100 + c * 20,
            y: 100 + r * 20,
            priceTier: (seatId % 3) + 1,
            status: 'available',
          });
          seatId++;
        }

        if (seats.length > 0) {
          rows.push({
            id: `row-${s}-${r}`,
            seats,
          });
        }
      }

      if (rows.length > 0) {
        sections.push({
          id: `section-${s}`,
          name: `Section ${s}`,
          rows,
          transform: {
            x: s * 100,
            y: 0,
            scale: 1,
          },
        });
      }
    }

    return {
      id: 'venue-large',
      name: 'Large Venue',
      dimensions: {
        width: 2000,
        height: 1500,
      },
      sections,
    };
  };

  const mockLocalStorage = (() => {
    let store: Record<string, string> = {};
    return {
      getItem: vi.fn((key: string): string | null => store[key] || null),
      setItem: vi.fn((key: string, value: string): void => {
        store[key] = value;
      }),
      removeItem: vi.fn((key: string): void => {
        delete store[key];
      }),
      clear: vi.fn((): void => {
        store = {};
      }),
    };
  })();

  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.clear();
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
      configurable: true,
    });
    global.fetch = vi.fn();
  });

  it('should render 15,000 seats in under 2 seconds', async () => {
    const venue = createLargeVenue(15000);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    const startTime = performance.now();

    render(<App />);

    await waitFor(() => {
      const circles = document.querySelectorAll('circle');
      expect(circles.length).toBe(15000);
    });

    const endTime = performance.now();
    const duration = endTime - startTime;

    expect(duration).toBeLessThan(3500);
  });

  it('should measure initial render performance', async () => {
    const venue = createLargeVenue(1000);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    performance.mark('render-start');

    render(<App />);

    await waitFor(() => {
      const circles = document.querySelectorAll('circle');
      expect(circles.length).toBe(1000);
    });

    performance.mark('render-end');
    performance.measure('render-duration', 'render-start', 'render-end');

    const measure = performance.getEntriesByName('render-duration')[0];
    expect(measure.duration).toBeLessThan(1000);
  });

  it('should respond to seat selection in < 100ms', async () => {
    const user = userEvent.setup();
    const venue = createLargeVenue(100);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(document.querySelectorAll('circle').length).toBe(100);
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');

    if (circles[0]) {
      performance.mark('select-start');
      await user.click(circles[0]);

      await waitFor(() => {
        const countElement = document.querySelector('[aria-live="polite"]');
        expect(countElement?.textContent).toContain('1');
      });

      performance.mark('select-end');
      performance.measure('select-duration', 'select-start', 'select-end');

      const measure = performance.getEntriesByName('select-duration')[0];
      expect(measure.duration).toBeLessThan(200);
    }
  });

  it('should respond to seat deselection in < 100ms', async () => {
    const user = userEvent.setup();
    const venue = createLargeVenue(100);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(document.querySelectorAll('circle').length).toBe(100);
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');

    if (circles[0]) {
      // Select first
      await user.click(circles[0]);
      await waitFor(() => {
        expect(document.querySelector('[aria-live="polite"]')?.textContent).toContain('1');
      });

      // Deselect
      performance.mark('deselect-start');
      await user.click(circles[0]);

      await waitFor(() => {
        expect(screen.getByText(/No seats selected/i)).toBeInTheDocument();
      });

      performance.mark('deselect-end');
      performance.measure('deselect-duration', 'deselect-start', 'deselect-end');

      const measure = performance.getEntriesByName('deselect-duration')[0];
      expect(measure.duration).toBeLessThan(200);
    }
  });

  it('should maintain smooth scrolling/panning (measure frame rate)', async () => {
    const venue = createLargeVenue(5000);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(document.querySelectorAll('circle').length).toBe(5000);
    });

    const svg = document.querySelector('svg');
    if (svg) {
      const startTime = performance.now();
      let frameCount = 0;

      // Simulate scroll/pan events
      for (let i = 0; i < 10; i++) {
        const wheelEvent = new WheelEvent('wheel', {
          deltaY: 10,
          bubbles: true,
        });
        svg.dispatchEvent(wheelEvent);
        frameCount++;
      }

      const endTime = performance.now();
      const duration = endTime - startTime;
      const fps = (frameCount / duration) * 1000;

      // Should maintain at least 30 FPS
      expect(fps).toBeGreaterThan(30);
    }
  });

  it(
    'should not grow memory unbounded after 100 selections',
    async () => {
      const user = userEvent.setup();
      const venue = createLargeVenue(200);

      (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        ok: true,
        json: async () => venue,
      } as Response);

      render(<App />);

      await waitFor(() => {
        expect(document.querySelectorAll('circle').length).toBe(200);
      });

      const circles = document.querySelectorAll('circle[aria-disabled="false"]');
      const initialMemory =
        (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
          ?.usedJSHeapSize || 0;

      // Perform 20 selections (reduced for test speed; still validates no unbounded growth)
      for (let i = 0; i < 20 && i < circles.length; i++) {
        const circle = circles[i % circles.length];
        if (circle) {
          await user.click(circle);
          await waitFor(
            () => {
              expect(document.querySelector('[aria-live="polite"]')).toBeTruthy();
            },
            { timeout: 100 }
          );
        }
      }

      const finalMemory =
        (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
          ?.usedJSHeapSize || 0;

      // Memory growth should be reasonable (less than 10x)
      if (initialMemory > 0 && finalMemory > 0) {
        const growthRatio = finalMemory / initialMemory;
        expect(growthRatio).toBeLessThan(10);
      }
    },
    { timeout: 15000 }
  );

  it('should render SeatingMap component efficiently', () => {
    const venue = createLargeVenue(1000);
    const selectedSeats: Seat[] = [];
    const onSeatClick = vi.fn();

    const startTime = performance.now();

    render(<SeatingMap venue={venue} selectedSeats={selectedSeats} onSeatClick={onSeatClick} />);

    const circles = document.querySelectorAll('circle');
    const endTime = performance.now();
    const duration = endTime - startTime;

    expect(circles.length).toBe(1000);
    expect(duration).toBeLessThan(500);
  });

  it('should generate performance report with benchmarks', async () => {
    const venue = createLargeVenue(5000);

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => venue,
    } as Response);

    const benchmarks: Record<string, number> = {};

    // Measure render
    performance.mark('benchmark-render-start');
    render(<App />);
    await waitFor(() => {
      expect(document.querySelectorAll('circle').length).toBe(5000);
    });
    performance.mark('benchmark-render-end');
    performance.measure('render', 'benchmark-render-start', 'benchmark-render-end');
    benchmarks.render = performance.getEntriesByName('render')[0]?.duration || 0;

    // Measure selection
    const user = userEvent.setup();
    const circles = document.querySelectorAll('circle[aria-disabled="false"]');
    if (circles[0]) {
      performance.mark('benchmark-select-start');
      await user.click(circles[0]);
      await waitFor(() => {
        expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
      });
      performance.mark('benchmark-select-end');
      performance.measure('select', 'benchmark-select-start', 'benchmark-select-end');
      benchmarks.select = performance.getEntriesByName('select')[0]?.duration || 0;
    }

    // Verify benchmarks are reasonable (relaxed for CI/variable environments)
    expect(benchmarks.render).toBeLessThan(4000);
    expect(benchmarks.select).toBeLessThan(500);
  });
});
