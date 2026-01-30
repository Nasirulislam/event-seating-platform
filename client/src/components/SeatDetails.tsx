import { ReactElement, memo } from 'react';
import { Seat as SeatType } from '../types/venue.types';

interface SeatDetailsProps {
  seat: SeatType | null;
  sectionName?: string;
  rowId?: string;
}

function SeatDetails({ seat, sectionName, rowId }: SeatDetailsProps): ReactElement | null {
  if (!seat) {
    return <div className="seat-details seat-details--empty">No seat selected</div>;
  }

  const statusColors: Record<SeatType['status'], string> = {
    available: '#065f46',
    reserved: '#854d0e',
    sold: '#b91c1c',
    held: '#c2410c',
  };

  return (
    <div className="seat-details">
      <h3 className="seat-details__title">Seat Details</h3>
      <div className="seat-details__content">
        {sectionName && (
          <div className="seat-details__field">
            <strong>Section:</strong> {sectionName}
          </div>
        )}
        {rowId && (
          <div className="seat-details__field">
            <strong>Row:</strong> {rowId.replace('row-', '').replace(/-/g, ' ')}
          </div>
        )}
        <div className="seat-details__field">
          <strong>Seat Number:</strong> {seat.col}
        </div>
        <div className="seat-details__field">
          <strong>Price Tier:</strong> {seat.priceTier}
        </div>
        <div className="seat-details__field">
          <strong>Status:</strong>{' '}
          <span
            className="seat-details__status"
            style={{
              backgroundColor: statusColors[seat.status],
            }}
          >
            {seat.status}
          </span>
        </div>
        <div className="seat-details__field">
          <strong>Seat ID:</strong> <code className="seat-details__code">{seat.id}</code>
        </div>
      </div>
    </div>
  );
}

export default memo(SeatDetails);
