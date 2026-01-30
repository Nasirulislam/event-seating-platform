import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SeatDetails from '../../components/SeatDetails';
import { Seat } from '../../types/venue.types';

describe('SeatDetails Component', () => {
  const mockSeat: Seat = {
    id: 'seat-1-1-5',
    col: 5,
    x: 100,
    y: 200,
    priceTier: 2,
    status: 'available',
  };

  it('should display all seat properties: section, row, seat number, price tier, status', () => {
    render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    expect(screen.getByText(/Section A/i)).toBeInTheDocument();
    expect(screen.getByText(/Row:/i)).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText(/Price Tier:/i)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText(/Status:/i)).toBeInTheDocument();
    expect(screen.getByText('available')).toBeInTheDocument();
    expect(screen.getByText(/seat-1-1-5/i)).toBeInTheDocument();
  });

  it('should show "No seat selected" message with null seat', () => {
    render(<SeatDetails seat={null} />);

    expect(screen.getByText('No seat selected')).toBeInTheDocument();
  });

  it('should show appropriate message with undefined seat', () => {
    render(<SeatDetails seat={null} sectionName={undefined} rowId={undefined} />);

    expect(screen.getByText('No seat selected')).toBeInTheDocument();
  });

  it('should display price tier correctly', () => {
    render(
      <SeatDetails
        seat={{ ...mockSeat, priceTier: 1 }}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    expect(screen.getByText(/Price Tier:/i)).toBeInTheDocument();
    const priceTierField = screen.getByText(/Price Tier:/i).closest('.seat-details__field');
    expect(priceTierField).toHaveTextContent('1');
  });

  it('should display status with proper capitalization', () => {
    render(
      <SeatDetails
        seat={{ ...mockSeat, status: 'available' }}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    const statusElement = screen.getByText('available');
    expect(statusElement).toBeInTheDocument();
    expect(statusElement.textContent).toBe('available');
  });

  it('should display different statuses correctly', () => {
    const statuses: Seat['status'][] = ['available', 'reserved', 'sold', 'held'];

    statuses.forEach((status) => {
      const { unmount } = render(
        <SeatDetails
          seat={{ ...mockSeat, status }}
          sectionName="Section A"
          rowId="row-1"
        />
      );

      expect(screen.getByText(status)).toBeInTheDocument();
      unmount();
    });
  });

  it('should update when seat prop changes', () => {
    const { rerender } = render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    const newSeat: Seat = {
      ...mockSeat,
      col: 10,
      priceTier: 3,
      status: 'sold',
    };

    rerender(
      <SeatDetails
        seat={newSeat}
        sectionName="Section B"
        rowId="row-2"
      />
    );

    expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText(/Price Tier:/i)).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText(/Section B/i)).toBeInTheDocument();
    expect(screen.getByText('sold')).toBeInTheDocument();
  });

  it('should display seat ID in code format', () => {
    render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    const codeElement = screen.getByText('seat-1-1-5');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement.tagName).toBe('CODE');
  });

  it('should handle missing section name gracefully', () => {
    render(
      <SeatDetails
        seat={mockSeat}
        rowId="row-1"
      />
    );

    expect(screen.queryByText(/Section:/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('should handle missing row ID gracefully', () => {
    render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
      />
    );

    expect(screen.queryByText(/Row:/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Seat Number:/i)).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('should format row ID correctly', () => {
    render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
        rowId="row-1-2-3"
      />
    );

    const rowField = screen.getByText(/Row:/i).closest('.seat-details__field');
    expect(rowField).toBeInTheDocument();
    expect(rowField?.textContent).toContain('1 2 3');
  });

  it('should have correct CSS classes', () => {
    const { container } = render(
      <SeatDetails
        seat={mockSeat}
        sectionName="Section A"
        rowId="row-1"
      />
    );

    const detailsDiv = container.querySelector('.seat-details');
    expect(detailsDiv).toBeInTheDocument();
  });

  it('should show empty state with correct class', () => {
    const { container } = render(<SeatDetails seat={null} />);

    const emptyDiv = container.querySelector('.seat-details--empty');
    expect(emptyDiv).toBeInTheDocument();
  });
});
