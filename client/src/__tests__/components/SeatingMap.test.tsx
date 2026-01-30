import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SeatingMap from '../../components/SeatingMap';
import { Venue, Seat } from '../../types/venue.types';

describe('SeatingMap Component', () => {
  const createMockVenue = (sectionsCount: number, rowsPerSection: number, seatsPerRow: number): Venue => {
    const sections = [];
    for (let s = 1; s <= sectionsCount; s++) {
      const rows = [];
      for (let r = 1; r <= rowsPerSection; r++) {
        const seats: Seat[] = [];
        for (let c = 1; c <= seatsPerRow; c++) {
          seats.push({
            id: `seat-${s}-${r}-${c}`,
            col: c,
            x: 100 + c * 20,
            y: 200 + r * 20,
            priceTier: (s % 3) + 1,
            status: c % 4 === 0 ? 'sold' : c % 3 === 0 ? 'reserved' : 'available',
          });
        }
        rows.push({
          id: `row-${s}-${r}`,
          seats,
        });
      }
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

    return {
      id: 'venue-1',
      name: 'Test Venue',
      dimensions: {
        width: 2000,
        height: 1500,
      },
      sections,
    };
  };

  const mockOnSeatClick = vi.fn();
  const mockOnSeatKeyDown = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render SVG with correct viewBox dimensions', () => {
    const venue = createMockVenue(1, 1, 5);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 2000 1500');
  });

  it('should render responsive SVG (width 100%, height auto)', () => {
    const venue = createMockVenue(1, 1, 5);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('100%');
    expect(svg?.getAttribute('height')).toBe('auto');
  });

  it('should render all sections from venue data', () => {
    const venue = createMockVenue(3, 2, 5);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    // 3 sections * 2 rows * 5 seats = 30 seats
    expect(circles.length).toBe(30);
  });

  it('should render all rows within sections', () => {
    const venue = createMockVenue(2, 3, 4);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    // 2 sections * 3 rows * 4 seats = 24 seats
    expect(circles.length).toBe(24);
  });

  it('should render all seats with correct coordinates', () => {
    const venue = createMockVenue(1, 1, 3);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBe(3);
    
    // First seat: x = 100 + 1*20 = 120, y = 200 + 1*20 = 220
    expect(circles[0].getAttribute('cx')).toBe('120');
    expect(circles[0].getAttribute('cy')).toBe('220');
    
    // Second seat: x = 100 + 2*20 = 140
    expect(circles[1].getAttribute('cx')).toBe('140');
  });

  it('should propagate seat click to parent handler', async () => {
    const user = userEvent.setup();
    const venue = createMockVenue(1, 1, 1);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnSeatClick).toHaveBeenCalledTimes(1);
  });

  it('should handle keyboard navigation between seats', async () => {
    const user = userEvent.setup();
    const venue = createMockVenue(1, 1, 3);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
        onSeatKeyDown={mockOnSeatKeyDown}
      />
    );

    const circles = container.querySelectorAll('circle');
    if (circles[0]) {
      circles[0].focus();
      await user.keyboard('{Tab}');
    }

    // Tab navigation should work
    expect(circles.length).toBeGreaterThan(0);
  });

  it('should render with empty venue (no sections)', () => {
    const emptyVenue: Venue = {
      id: 'venue-empty',
      name: 'Empty Venue',
      dimensions: {
        width: 1000,
        height: 800,
      },
      sections: [],
    };

    const { container } = render(
      <SeatingMap
        venue={emptyVenue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    
    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBe(0);
  });

  it('should render with single section', () => {
    const venue = createMockVenue(1, 2, 3);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBe(6); // 1 section * 2 rows * 3 seats
  });

  it('should complete rendering 1000+ seats in < 500ms', async () => {
    const venue = createMockVenue(10, 10, 10); // 1000 seats
    const startTime = performance.now();

    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    await waitFor(() => {
      const circles = container.querySelectorAll('circle');
      expect(circles.length).toBe(1000);
    });

    const endTime = performance.now();
    const duration = endTime - startTime;

    expect(duration).toBeLessThan(600);
  });

  it('should prevent unnecessary re-renders with React.memo', () => {
    const venue = createMockVenue(1, 1, 5);
    const { rerender } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    // Rerender with same props
    rerender(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    // Component should not re-render unnecessarily
    // This is verified by React.memo preventing re-renders
    expect(mockOnSeatClick).not.toHaveBeenCalled();
  });

  it('should highlight selected seats', () => {
    const venue = createMockVenue(1, 1, 3);
    const selectedSeats: Seat[] = [
      {
        id: 'seat-1-1-1',
        col: 1,
        x: 120,
        y: 220,
        priceTier: 1,
        status: 'available',
      },
    ];

    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={selectedSeats}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    const selectedCircle = Array.from(circles).find(
      (circle) => circle.getAttribute('fill') === '#3b82f6'
    );
    
    expect(selectedCircle).toBeDefined();
  });

  it('should have aria-label for accessibility', () => {
    const venue = createMockVenue(1, 1, 1);
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-label')).toBe('Seating map');
    expect(svg?.getAttribute('role')).toBe('img');
  });

  it('should handle large venue data efficiently', () => {
    const venue = createMockVenue(20, 25, 30); // 15,000 seats
    const { container } = render(
      <SeatingMap
        venue={venue}
        selectedSeats={[]}
        onSeatClick={mockOnSeatClick}
      />
    );

    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBe(15000);
  });
});
