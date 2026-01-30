import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { Venue, Seat } from '../types/venue.types';

describe('App Integration Tests', () => {
  const createMockVenue = (): Venue => ({
    id: 'venue-1',
    name: 'Test Venue',
    dimensions: {
      width: 1000,
      height: 800,
    },
    sections: [
      {
        id: 'section-1',
        name: 'Section A',
        rows: [
          {
            id: 'row-1',
            seats: [
              {
                id: 'seat-1',
                col: 1,
                x: 100,
                y: 100,
                priceTier: 1,
                status: 'available',
              },
              {
                id: 'seat-2',
                col: 2,
                x: 120,
                y: 100,
                priceTier: 2,
                status: 'available',
              },
              {
                id: 'seat-3',
                col: 3,
                x: 140,
                y: 100,
                priceTier: 3,
                status: 'reserved',
              },
              {
                id: 'seat-4',
                col: 4,
                x: 160,
                y: 100,
                priceTier: 1,
                status: 'sold',
              },
            ],
          },
        ],
        transform: {
          x: 0,
          y: 0,
          scale: 1,
        },
      },
    ],
  });

  const mockLocalStorage = (() => {
    let store: Record<string, string> = {};

    return {
      getItem: (key: string): string | null => store[key] || null,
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
    vi.clearAllMocks();
    mockLocalStorage.clear();
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
    });

    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render full application without crashing', async () => {
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });
  });

  it('should show loading state with spinner/message', () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<App />);

    expect(screen.getByText('Loading venue data...')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading venue data')).toBeInTheDocument();
  });

  it('should show error state with error message', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Error Loading Venue/i)).toBeInTheDocument();
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });
  });

  it('should add seat to selection when clicking available seat', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle');
    const availableSeat = Array.from(circles).find(circle =>
      circle.getAttribute('aria-label')?.includes('Seat 1')
    );

    if (availableSeat) {
      await user.click(availableSeat);
    }

    await waitFor(() => {
      expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
    });
  });

  it('should show limit warning when selecting 8 seats', async () => {
    const user = userEvent.setup();
    const mockVenue: Venue = {
      ...createMockVenue(),
      sections: [
        {
          id: 'section-1',
          name: 'Section A',
          rows: [
            {
              id: 'row-1',
              seats: Array.from({ length: 10 }, (_, i) => ({
                id: `seat-${i + 1}`,
                col: i + 1,
                x: 100 + i * 20,
                y: 100,
                priceTier: 1,
                status: 'available' as const,
              })),
            },
          ],
          transform: { x: 0, y: 0, scale: 1 },
        },
      ],
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    // Select 8 seats
    // Select 8 seats
    const allSeats = await screen.findAllByRole('button', { name: /Seat \d+,/i });
    const availableSeats = allSeats.filter(s => s.getAttribute('aria-disabled') === 'false');

    for (let i = 0; i < 8; i++) {
      await user.click(availableSeats[i]);
      await waitFor(() => {
        const count = screen.getByText(new RegExp(`${i + 1} / 8`, 'i'));
        expect(count).toBeInTheDocument();
      });
    }

    await waitFor(() => {
      expect(screen.getByText(/Maximum selection limit reached/i)).toBeInTheDocument();
    });
  });

  it('should prevent selecting 9th seat', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const mockVenue: Venue = {
      ...createMockVenue(),
      sections: [
        {
          id: 'section-1',
          name: 'Section A',
          rows: [
            {
              id: 'row-1',
              seats: Array.from({ length: 10 }, (_, i) => ({
                id: `seat-${i + 1}`,
                col: i + 1,
                x: 100 + i * 20,
                y: 100,
                priceTier: 1,
                status: 'available' as const,
              })),
            },
          ],
          transform: { x: 0, y: 0, scale: 1 },
        },
      ],
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    // Select 8 seats first
    for (let i = 0; i < 8; i++) {
      const seatNumber = i + 1;
      const seat = screen.getByLabelText(new RegExp(`Seat ${seatNumber},`, 'i'));
      await user.click(seat);
    }

    await waitFor(() => {
      expect(screen.getByText(/8 \/ 8/i)).toBeInTheDocument();
    });

    // Try to select 9th seat
    const seat9 = screen.getByLabelText(/Seat 9,/i);
    await user.click(seat9);

    expect(alertSpy).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('should remove seat from selection when deselecting', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');
    const firstSeat = circles[0];

    if (firstSeat) {
      // Select seat
      await user.click(firstSeat);
      await waitFor(() => {
        expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
      });

      // Deselect seat
      await user.click(firstSeat);
      await waitFor(() => {
        expect(screen.getByText(/No seats selected/i)).toBeInTheDocument();
      });
    }
  });

  it('should persist selected seats in localStorage', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');
    if (circles[0]) {
      await user.click(circles[0]);
    }

    await waitFor(() => {
      const stored = mockLocalStorage.getItem('seating-selection');
      expect(stored).not.toBeNull();
      if (stored) {
        const seats = JSON.parse(stored);
        expect(seats.length).toBe(1);
      }
    });
  });

  it('should clear selection and empty the list', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    // Select a seat
    const circles = document.querySelectorAll('circle[aria-disabled="false"]');
    if (circles[0]) {
      await user.click(circles[0]);
    }

    await waitFor(() => {
      expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
    });

    // Clear selection
    const clearButton = screen.getByRole('button', { name: /clear selection/i });
    await user.click(clearButton);

    await waitFor(() => {
      expect(screen.getByText(/No seats selected/i)).toBeInTheDocument();
    });
  });

  it('should calculate subtotal correctly with multiple seat tiers', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');

    // Select seats with different tiers
    // seat-1: tier 1 = $50
    // seat-2: tier 2 = $100
    if (circles[0]) await user.click(circles[0]);
    if (circles[1]) await user.click(circles[1]);

    await waitFor(() => {
      // Total: $50 + $100 = $150
      expect(screen.getByText('$150')).toBeInTheDocument();
    });
  });

  it('should not select reserved seat when clicked', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle');
    const reservedSeat = Array.from(circles).find(circle =>
      circle.getAttribute('aria-label')?.includes('Seat 3')
    );

    if (reservedSeat) {
      await user.click(reservedSeat);
    }

    // Should not add to selection
    await waitFor(() => {
      const countElement = screen.queryByText(/1 \/ 8/i);
      expect(countElement).not.toBeInTheDocument();
    });
  });

  it('should not select sold seat when clicked', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle');
    const soldSeat = Array.from(circles).find(circle =>
      circle.getAttribute('aria-label')?.includes('Seat 4')
    );

    if (soldSeat) {
      await user.click(soldSeat);
    }

    // Should not add to selection
    await waitFor(() => {
      const countElement = screen.queryByText(/1 \/ 8/i);
      expect(countElement).not.toBeInTheDocument();
    });
  });

  it('should update seat details panel on selection', async () => {
    const user = userEvent.setup();
    const mockVenue = createMockVenue();
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    const circles = document.querySelectorAll('circle[aria-disabled="false"]');
    if (circles[0]) {
      await user.click(circles[0]);
    }

    await waitFor(() => {
      expect(screen.getByText(/Seat Details/i)).toBeInTheDocument();
      expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    });
    const seatNumberField = screen.getByText(/Seat Number:/i).closest('.seat-details__field');
    expect(seatNumberField).toHaveTextContent('1');
  });

  it('should load selected seats from localStorage on mount', async () => {
    const mockVenue = createMockVenue();
    const savedSeats: Seat[] = [
      {
        id: 'seat-1',
        col: 1,
        x: 100,
        y: 100,
        priceTier: 1,
        status: 'available',
      },
    ];

    mockLocalStorage.setItem('seating-selection', JSON.stringify(savedSeats));

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => mockVenue,
    } as Response);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Test Venue')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
    });
  });
});
