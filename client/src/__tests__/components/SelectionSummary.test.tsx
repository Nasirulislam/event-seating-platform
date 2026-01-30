import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SelectionSummary from '../../components/SelectionSummary';
import { Seat } from '../../types/venue.types';

describe('SelectionSummary Component', () => {
  const createMockSeat = (id: string, col: number, priceTier: number): Seat => ({
    id,
    col,
    x: 100,
    y: 200,
    priceTier,
    status: 'available',
  });

  const mockOnClearSelection = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display correct count of selected seats', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1),
      createMockSeat('seat-2', 2, 2),
      createMockSeat('seat-3', 3, 3),
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/3 \/ 8/i)).toBeInTheDocument();
  });

  it('should calculate subtotal correctly (priceTier × $50)', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1), // $50
      createMockSeat('seat-2', 2, 2), // $100
      createMockSeat('seat-3', 3, 3), // $150
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    // Total: $50 + $100 + $150 = $300
    expect(screen.getByText('$300')).toBeInTheDocument();
  });

  it('should list all selected seat IDs', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1),
      createMockSeat('seat-2', 2, 2),
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/Seat 1 - Tier 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Seat 2 - Tier 2/i)).toBeInTheDocument();
  });

  it('should call onClearSelection when "Clear Selection" button is clicked', async () => {
    const user = userEvent.setup();
    const seats = [createMockSeat('seat-1', 1, 1)];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const clearButton = screen.getByRole('button', { name: /clear all selected seats/i });
    await user.click(clearButton);

    expect(mockOnClearSelection).toHaveBeenCalledTimes(1);
  });

  it('should show warning when approaching 8 seat limit (>= 6 seats)', () => {
    const seats = Array.from({ length: 6 }, (_, i) =>
      createMockSeat(`seat-${i + 1}`, i + 1, 1)
    );

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/You can select 2 more seats/i)).toBeInTheDocument();
  });

  it('should show warning at 7 seats', () => {
    const seats = Array.from({ length: 7 }, (_, i) =>
      createMockSeat(`seat-${i + 1}`, i + 1, 1)
    );

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/You can select 1 more seat/i)).toBeInTheDocument();
  });

  it('should show error message at 8 seat limit', () => {
    const seats = Array.from({ length: 8 }, (_, i) =>
      createMockSeat(`seat-${i + 1}`, i + 1, 1)
    );

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/Maximum selection limit reached/i)).toBeInTheDocument();
  });

  it('should show appropriate message with empty selection', () => {
    render(
      <SelectionSummary
        selectedSeats={[]}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(
      screen.getByText(/No seats selected. Click on available seats to add them to your selection/i)
    ).toBeInTheDocument();
  });

  it('should show singular "seat" text with 1 seat', () => {
    const seats = [createMockSeat('seat-1', 1, 1)];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/1 \/ 8/i)).toBeInTheDocument();
  });

  it('should show plural "seats" text with multiple seats', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1),
      createMockSeat('seat-2', 2, 2),
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/2 \/ 8/i)).toBeInTheDocument();
  });

  it('should display all seat details in summary', () => {
    const seats = [
      createMockSeat('seat-1', 5, 1),
      createMockSeat('seat-2', 10, 2),
      createMockSeat('seat-3', 15, 3),
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    expect(screen.getByText(/Seat 5 - Tier 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Seat 10 - Tier 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Seat 15 - Tier 3/i)).toBeInTheDocument();
    expect(screen.getByText('$50')).toBeInTheDocument();
    expect(screen.getByText('$100')).toBeInTheDocument();
    expect(screen.getByText('$150')).toBeInTheDocument();
  });

  it('should calculate subtotal for mixed price tiers', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1), // $50
      createMockSeat('seat-2', 2, 1), // $50
      createMockSeat('seat-3', 3, 2), // $100
      createMockSeat('seat-4', 4, 3), // $150
    ];

    render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    // Total: $50 + $50 + $100 + $150 = $350
    expect(screen.getByText('$350')).toBeInTheDocument();
  });

  it('should have correct aria-live region for count', () => {
    const seats = [createMockSeat('seat-1', 1, 1)];

    const { container } = render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const countElement = container.querySelector('[aria-live="polite"]');
    expect(countElement).toBeInTheDocument();
  });

  it('should have role="alert" for warnings', () => {
    const seats = Array.from({ length: 6 }, (_, i) =>
      createMockSeat(`seat-${i + 1}`, i + 1, 1)
    );

    const { container } = render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const alertElements = container.querySelectorAll('[role="alert"]');
    expect(alertElements.length).toBeGreaterThan(0);
  });

  it('should have role="list" for seat list', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1),
      createMockSeat('seat-2', 2, 2),
    ];

    const { container } = render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const listElement = container.querySelector('[role="list"]');
    expect(listElement).toBeInTheDocument();
  });

  it('should have role="listitem" for each seat', () => {
    const seats = [
      createMockSeat('seat-1', 1, 1),
      createMockSeat('seat-2', 2, 2),
    ];

    const { container } = render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const listItems = container.querySelectorAll('[role="listitem"]');
    expect(listItems.length).toBe(2);
  });

  it('should display count with limit class when at limit', () => {
    const seats = Array.from({ length: 8 }, (_, i) =>
      createMockSeat(`seat-${i + 1}`, i + 1, 1)
    );

    const { container } = render(
      <SelectionSummary
        selectedSeats={seats}
        onClearSelection={mockOnClearSelection}
      />
    );

    const countElement = container.querySelector('.selection-summary__count--limit');
    expect(countElement).toBeInTheDocument();
  });
});
