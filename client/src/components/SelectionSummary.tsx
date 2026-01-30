import { ReactElement, memo, useMemo } from 'react';
import { Seat } from '../types/venue.types';

interface SelectionSummaryProps {
  selectedSeats: Seat[];
  onClearSelection: () => void;
}

const MAX_SELECTION = 8;
const PRICE_PER_TIER = 50;

function calculateSubtotal(seats: Seat[]): number {
  return seats.reduce((total, seat) => total + seat.priceTier * PRICE_PER_TIER, 0);
}

function SelectionSummary({
  selectedSeats,
  onClearSelection,
}: SelectionSummaryProps): ReactElement {
  const count = selectedSeats.length;
  const subtotal = useMemo(() => calculateSubtotal(selectedSeats), [selectedSeats]);
  const isNearLimit = useMemo(() => count >= MAX_SELECTION - 2, [count]);
  const isAtLimit = useMemo(() => count >= MAX_SELECTION, [count]);

  return (
    <div className="selection-summary">
      <div className="selection-summary__header">
        <h2 className="selection-summary__title">Selected Seats</h2>
        <span
          className={`selection-summary__count ${isAtLimit ? 'selection-summary__count--limit' : ''}`}
          aria-live="polite"
        >
          {count} / {MAX_SELECTION}
        </span>
      </div>

      {isNearLimit && !isAtLimit && (
        <div className="selection-summary__warning" role="alert">
          <span aria-label="Warning">⚠️</span> You can select {MAX_SELECTION - count} more seat
          {MAX_SELECTION - count !== 1 ? 's' : ''}
        </div>
      )}

      {isAtLimit && (
        <div className="selection-summary__warning selection-summary__warning--error" role="alert">
          <span aria-label="Error">⚠️</span> Maximum selection limit reached
        </div>
      )}

      {count > 0 && (
        <>
          <div className="selection-summary__list" role="list" aria-label="Selected seats">
            {selectedSeats.map(seat => (
              <div
                key={seat.id}
                className="selection-summary__item"
                role="listitem"
                aria-label={`Seat ${seat.col}, Price Tier ${seat.priceTier}`}
              >
                <span className="selection-summary__seat-info">
                  Seat {seat.col} - Tier {seat.priceTier}
                </span>
                <span className="selection-summary__seat-price">
                  ${seat.priceTier * PRICE_PER_TIER}
                </span>
              </div>
            ))}
          </div>

          <div className="selection-summary__footer">
            <div className="selection-summary__subtotal">
              <span className="selection-summary__subtotal-label">Subtotal:</span>
              <span
                className="selection-summary__subtotal-value"
                aria-label={`Subtotal: $${subtotal}`}
              >
                ${subtotal}
              </span>
            </div>

            <button
              type="button"
              className="selection-summary__clear-button"
              onClick={onClearSelection}
              aria-label="Clear all selected seats"
            >
              Clear Selection
            </button>
          </div>
        </>
      )}

      {count === 0 && (
        <div className="selection-summary__empty" aria-live="polite">
          No seats selected. Click on available seats to add them to your selection.
        </div>
      )}
    </div>
  );
}

export default memo(SelectionSummary);
