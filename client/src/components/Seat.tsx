import { KeyboardEvent, useState, memo, type ReactElement } from 'react';
import { Seat as SeatType } from '../types/venue.types';

interface SeatProps {
  seat: SeatType;
  isSelected: boolean;
  onClick: (seat: SeatType) => void;
  onKeyDown: (event: KeyboardEvent<SVGCircleElement>, seat: SeatType) => void;
  sectionName?: string;
  rowId?: string;
}

const SEAT_RADIUS = 8;
const SELECTED_STROKE_WIDTH = 3;
const FOCUS_STROKE_WIDTH = 2;

function getSeatColor(status: SeatType['status'], isSelected: boolean): string {
  if (isSelected) {
    return '#3b82f6'; // blue
  }

  switch (status) {
    case 'available':
      return '#065f46'; // darker green for contrast
    case 'reserved':
      return '#854d0e'; // darker yellow/brown for contrast
    case 'sold':
      return '#b91c1c'; // darker red for contrast
    case 'held':
      return '#c2410c'; // darker orange for contrast
    default:
      return '#6b7280'; // gray
  }
}

function getAriaLabel(seat: SeatType, sectionName?: string, rowId?: string): string {
  const sectionLabel = sectionName ? `Section ${sectionName}` : '';
  const parts = [
    `Seat ${seat.col}`,
    sectionLabel,
    rowId ? `Row ${rowId}` : '',
    `Price Tier ${seat.priceTier}`,
    `Status: ${seat.status}`,
  ].filter(Boolean);

  return parts.join(', ');
}

function Seat({
  seat,
  isSelected,
  onClick,
  onKeyDown,
  sectionName,
  rowId,
}: SeatProps): ReactElement {
  const [isFocused, setIsFocused] = useState(false);
  const fillColor = getSeatColor(seat.status, isSelected);
  const isAvailable = seat.status === 'available';
  const isInteractive = isAvailable;

  const handleClick = (): void => {
    if (isInteractive) {
      onClick(seat);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<SVGCircleElement>): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isInteractive) {
        onClick(seat);
      }
    }
    onKeyDown(event, seat);
  };

  const handleFocus = (): void => {
    if (isInteractive) {
      setIsFocused(true);
    }
  };

  const handleBlur = (): void => {
    setIsFocused(false);
  };

  const getStrokeColor = (): string => {
    if (isSelected) {
      return '#1e40af';
    }
    if (isFocused && isInteractive) {
      return '#3b82f6';
    }
    return 'none';
  };

  const getStrokeWidth = (): number => {
    if (isSelected) {
      return SELECTED_STROKE_WIDTH;
    }
    if (isFocused && isInteractive) {
      return FOCUS_STROKE_WIDTH;
    }
    return 0;
  };

  return (
    // @ts-ignore - SVG circle element is valid but TypeScript types may not recognize it in some configurations
    <circle
      cx={seat.x}
      cy={seat.y}
      r={SEAT_RADIUS}
      fill={fillColor}
      stroke={getStrokeColor()}
      strokeWidth={getStrokeWidth()}
      opacity={isAvailable ? 1 : 0.6}
      tabIndex={isInteractive ? 0 : -1}
      aria-label={getAriaLabel(seat, sectionName, rowId)}
      role="button"
      aria-disabled={!isInteractive}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={{
        cursor: isInteractive ? 'pointer' : 'not-allowed',
        outline: 'none',
        transition: 'all 0.2s ease',
      }}
      className="seat"
    />
  ) as unknown as ReactElement;
}

// Custom comparison function to prevent unnecessary re-renders
const areEqual = (prevProps: SeatProps, nextProps: SeatProps): boolean => {
  return (
    prevProps.seat.id === nextProps.seat.id &&
    prevProps.seat.status === nextProps.seat.status &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.sectionName === nextProps.sectionName &&
    prevProps.rowId === nextProps.rowId
  );
};

export default memo(Seat, areEqual);
