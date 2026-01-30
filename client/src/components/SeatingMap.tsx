import {
  memo,
  useRef,
  useState,
  useCallback,
  MouseEvent,
  TouchEvent,
  ReactElement,
  useMemo,
  useEffect,
} from 'react';
import { Venue, Seat as SeatType } from '../types/venue.types';
import Seat from './Seat';
import { useThrottledCallback, useDebouncedCallback } from '../utils/performance';

interface SeatingMapProps {
  venue: Venue;
  selectedSeats: SeatType[];
  onSeatClick: (seat: SeatType) => void;
  onSeatKeyDown?: (event: React.KeyboardEvent<SVGCircleElement>, seat: SeatType) => void;
}

function SeatingMap({
  venue,
  selectedSeats,
  onSeatClick,
  onSeatKeyDown,
}: SeatingMapProps): ReactElement {
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  const selectedSeatIds = useMemo(
    () => new Set(selectedSeats.map(seat => seat.id)),
    [selectedSeats]
  );

  const handleSeatClick = useCallback(
    (seat: SeatType): void => {
      onSeatClick(seat);
    },
    [onSeatClick]
  );

  const handleSeatKeyDown = useCallback(
    (event: React.KeyboardEvent<SVGCircleElement>, seat: SeatType): void => {
      if (onSeatKeyDown) {
        onSeatKeyDown(event, seat);
      }
    },
    [onSeatKeyDown]
  );

  const handleMouseDown = useCallback(
    (event: MouseEvent<SVGSVGElement>): void => {
      if (event.button === 0) {
        setIsPanning(true);
        setPanStart({
          x: event.clientX - transform.x,
          y: event.clientY - transform.y,
        });
      }
    },
    [transform]
  );

  // Use refs to avoid stale closures in throttled callback
  const isPanningRef = useRef(isPanning);
  const panStartRef = useRef(panStart);
  const transformRef = useRef(transform);

  useEffect(() => {
    isPanningRef.current = isPanning;
    panStartRef.current = panStart;
    transformRef.current = transform;
  }, [isPanning, panStart, transform]);

  const handleMouseMove = useThrottledCallback(
    (event: MouseEvent<SVGSVGElement>): void => {
      if (isPanningRef.current) {
        setTransform({
          ...transformRef.current,
          x: event.clientX - panStartRef.current.x,
          y: event.clientY - panStartRef.current.y,
        });
      }
    },
    16, // 60fps
    []
  );

  const handleMouseUp = useCallback((): void => {
    setIsPanning(false);
  }, []);

  const handleWheel = useDebouncedCallback(
    (event: React.WheelEvent<SVGSVGElement>): void => {
      event.preventDefault();
      const currentTransform = transformRef.current;
      const delta = event.deltaY > 0 ? 0.9 : 1.1;
      const newScale = Math.max(0.5, Math.min(3, currentTransform.scale * delta));

      if (svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;

        const scaleChange = newScale / currentTransform.scale;
        setTransform({
          x: mouseX - (mouseX - currentTransform.x) * scaleChange,
          y: mouseY - (mouseY - currentTransform.y) * scaleChange,
          scale: newScale,
        });
      }
    },
    300, // Debounce pan/zoom
    []
  );

  const handleTouchStart = useCallback(
    (event: TouchEvent<SVGSVGElement>): void => {
      if (event.touches.length === 1) {
        setIsPanning(true);
        setPanStart({
          x: event.touches[0].clientX - transform.x,
          y: event.touches[0].clientY - transform.y,
        });
      }
    },
    [transform]
  );

  const handleTouchMove = useCallback(
    (event: TouchEvent<SVGSVGElement>): void => {
      if (isPanning && event.touches.length === 1) {
        setTransform({
          ...transform,
          x: event.touches[0].clientX - panStart.x,
          y: event.touches[0].clientY - panStart.y,
        });
      }
    },
    [isPanning, panStart, transform]
  );

  const handleTouchEnd = useCallback((): void => {
    setIsPanning(false);
  }, []);

  const { width, height } = venue.dimensions;

  return (
    <div style={{ width: '100%', overflow: 'hidden', touchAction: 'none' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="auto"
        style={{ display: 'block' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        aria-label="Seating map"
        role="group"
      >
        <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
          {venue.sections.map(section =>
            section.rows.map(row =>
              row.seats.map(seat => (
                <Seat
                  key={seat.id}
                  seat={seat}
                  isSelected={selectedSeatIds.has(seat.id)}
                  onClick={handleSeatClick}
                  onKeyDown={(event, seat) => handleSeatKeyDown(event, seat)}
                  sectionName={section.name}
                  rowId={row.id}
                />
              ))
            )
          )}
        </g>
      </svg>
    </div>
  );
}

export default memo(SeatingMap);
