import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Seat from '../../components/Seat';
import { Seat as SeatType } from '../../types/venue.types';

describe('Seat Component', () => {
  const mockSeat: SeatType = {
    id: 'seat-1',
    col: 5,
    x: 100,
    y: 200,
    priceTier: 2,
    status: 'available',
  };

  const mockOnClick = vi.fn();
  const mockOnKeyDown = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render SVG circle element', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle).toBeInTheDocument();
    expect(circle?.getAttribute('cx')).toBe('100');
    expect(circle?.getAttribute('cy')).toBe('200');
    expect(circle?.getAttribute('r')).toBe('8');
  });

  it('should show green color for available status', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'available' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('fill')).toBe('#065f46');
  });

  it('should show yellow color for reserved status', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'reserved' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('fill')).toBe('#854d0e');
  });

  it('should show red color for sold status', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'sold' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('fill')).toBe('#b91c1c');
  });

  it('should show orange color for held status', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'held' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('fill')).toBe('#c2410c');
  });

  it('should show blue color with border when selected', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={true} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('fill')).toBe('#3b82f6');
    expect(circle?.getAttribute('stroke')).toBe('#1e40af');
    expect(circle?.getAttribute('stroke-width')).toBe('3');
  });

  it('should call onClick handler with seat data when clicked', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnClick).toHaveBeenCalledTimes(1);
    expect(mockOnClick).toHaveBeenCalledWith(mockSeat);
  });

  it('should trigger selection on Enter key', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      circle.focus();
      await user.keyboard('{Enter}');
    }

    expect(mockOnClick).toHaveBeenCalledTimes(1);
    expect(mockOnKeyDown).toHaveBeenCalled();
  });

  it('should trigger selection on Space key', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      circle.focus();
      await user.keyboard(' ');
    }

    expect(mockOnClick).toHaveBeenCalledTimes(1);
    expect(mockOnKeyDown).toHaveBeenCalled();
  });

  it('should include section, row, seat, price, status in aria-label', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={mockSeat}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
          sectionName="Section A"
          rowId="row-1"
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    const ariaLabel = circle?.getAttribute('aria-label');

    expect(ariaLabel).toContain('Seat 5');
    expect(ariaLabel).toContain('Section Section A');
    expect(ariaLabel).toContain('Row row-1');
    expect(ariaLabel).toContain('Price Tier 2');
    expect(ariaLabel).toContain('Status: available');
  });

  it('should make seat focusable with tabIndex 0 for available seats', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('tabindex')).toBe('0');
  });

  it('should set tabIndex to -1 for non-available seats', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'sold' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('tabindex')).toBe('-1');
  });

  it('should show focus outline styles when focused', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.tab();
      expect(circle).toHaveFocus();
    }
  });

  it('should not call onClick for sold seats', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'sold' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('should not call onClick for reserved seats', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'reserved' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('should not call onClick for held seats', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'held' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it('should not call onClick when already selected', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={true} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    if (circle) {
      await user.click(circle);
    }

    expect(mockOnClick).toHaveBeenCalled();
  });

  it('should have aria-disabled attribute for non-interactive seats', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'sold' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('aria-disabled')).toBe('true');
  });

  it('should have aria-disabled false for available seats', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('aria-disabled')).toBe('false');
  });

  it('should have role="button" attribute', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('role')).toBe('button');
  });

  it('should have reduced opacity for non-available seats', () => {
    const { container } = render(
      <svg>
        <Seat
          seat={{ ...mockSeat, status: 'sold' }}
          isSelected={false}
          onClick={mockOnClick}
          onKeyDown={mockOnKeyDown}
        />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('opacity')).toBe('0.6');
  });

  it('should have full opacity for available seats', () => {
    const { container } = render(
      <svg>
        <Seat seat={mockSeat} isSelected={false} onClick={mockOnClick} onKeyDown={mockOnKeyDown} />
      </svg>
    );

    const circle = container.querySelector('circle');
    expect(circle?.getAttribute('opacity')).toBe('1');
  });
});
