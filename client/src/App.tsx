import { useState, useCallback, useEffect, useRef, KeyboardEvent, Suspense, lazy } from 'react';
import { Seat } from './types/venue.types';
import { useVenueData } from './hooks/useVenueData';
import useLocalStorage from './hooks/useLocalStorage';
import SeatingMap from './components/SeatingMap';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';

// Lazy load components for code splitting
const SeatDetails = lazy(() => import('./components/SeatDetails'));
const SelectionSummary = lazy(() => import('./components/SelectionSummary'));

const MAX_SELECTION = 8;

function App(): JSX.Element {
  const { venue, loading, error } = useVenueData();
  const [selectedSeats, setSelectedSeats] = useLocalStorage<Seat[]>('seating-selection', []);
  const [currentSeat, setCurrentSeat] = useState<Seat | null>(null);
  const [currentSection, setCurrentSection] = useState<string>('');
  const [currentRow, setCurrentRow] = useState<string>('');
  const mapRef = useRef<HTMLDivElement>(null);
  const focusedSeatRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    if (selectedSeats.length > MAX_SELECTION) {
      setSelectedSeats(selectedSeats.slice(0, MAX_SELECTION));
    }
  }, [selectedSeats, setSelectedSeats]);

  const findSeatInVenue = useCallback(
    (seatId: string): { seat: Seat; sectionName: string; rowId: string } | null => {
      if (!venue) return null;

      for (const section of venue.sections) {
        for (const row of section.rows) {
          const seat = row.seats.find(s => s.id === seatId);
          if (seat) {
            return { seat, sectionName: section.name, rowId: row.id };
          }
        }
      }
      return null;
    },
    [venue]
  );

  const getAllAvailableSeats = useCallback((): Array<{
    seat: Seat;
    sectionName: string;
    rowId: string;
  }> => {
    if (!venue) return [];

    const seats: Array<{ seat: Seat; sectionName: string; rowId: string }> = [];
    for (const section of venue.sections) {
      for (const row of section.rows) {
        for (const seat of row.seats) {
          if (seat.status === 'available') {
            seats.push({ seat, sectionName: section.name, rowId: row.id });
          }
        }
      }
    }
    return seats;
  }, [venue]);

  const handleSeatClick = useCallback(
    (seat: Seat): void => {
      const seatInfo = findSeatInVenue(seat.id);
      if (!seatInfo) return;

      setCurrentSeat(seat);
      setCurrentSection(seatInfo.sectionName);
      setCurrentRow(seatInfo.rowId);

      if (seat.status !== 'available') {
        return;
      }

      setSelectedSeats(prev => {
        const isSelected = prev.some(s => s.id === seat.id);

        if (isSelected) {
          return prev.filter(s => s.id !== seat.id);
        }

        if (prev.length >= MAX_SELECTION) {
          alert(
            `Maximum selection limit reached. You can only select up to ${MAX_SELECTION} seats.`
          );
          return prev;
        }
        return [...prev, seat];
      });
    },
    [setSelectedSeats, findSeatInVenue]
  );

  const handleClearSelection = useCallback((): void => {
    setSelectedSeats([]);
    setCurrentSeat(null);
  }, [setSelectedSeats]);

  const handleKeyboardNavigation = useCallback(
    (event: KeyboardEvent<SVGCircleElement>, seat: Seat): void => {
      if (!venue) return;

      const allSeats = getAllAvailableSeats();
      const currentIndex = allSeats.findIndex(s => s.seat.id === seat.id);

      if (currentIndex === -1) return;

      let nextIndex = currentIndex;
      const deltaX = 50;
      const deltaY = 20;

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          nextIndex = allSeats.findIndex(s => {
            return (
              Math.abs(s.seat.y - seat.y) < deltaY &&
              s.seat.x < seat.x &&
              Math.abs(s.seat.x - seat.x) < 200
            );
          });
          if (nextIndex === -1) {
            nextIndex = currentIndex > 0 ? currentIndex - 1 : allSeats.length - 1;
          }
          break;
        case 'ArrowRight':
          event.preventDefault();
          nextIndex = allSeats.findIndex(s => {
            return (
              Math.abs(s.seat.y - seat.y) < deltaY &&
              s.seat.x > seat.x &&
              Math.abs(s.seat.x - seat.x) < 200
            );
          });
          if (nextIndex === -1) {
            nextIndex = currentIndex < allSeats.length - 1 ? currentIndex + 1 : 0;
          }
          break;
        case 'ArrowUp':
          event.preventDefault();
          nextIndex = allSeats.findIndex(s => {
            return (
              Math.abs(s.seat.x - seat.x) < deltaX &&
              s.seat.y < seat.y &&
              Math.abs(s.seat.y - seat.y) < 200
            );
          });
          if (nextIndex === -1) {
            nextIndex = currentIndex > 0 ? currentIndex - 1 : allSeats.length - 1;
          }
          break;
        case 'ArrowDown':
          event.preventDefault();
          nextIndex = allSeats.findIndex(s => {
            return (
              Math.abs(s.seat.x - seat.x) < deltaX &&
              s.seat.y > seat.y &&
              Math.abs(s.seat.y - seat.y) < 200
            );
          });
          if (nextIndex === -1) {
            nextIndex = currentIndex < allSeats.length - 1 ? currentIndex + 1 : 0;
          }
          break;
        case 'Escape':
          event.preventDefault();
          focusedSeatRef.current?.blur();
          setCurrentSeat(null);
          break;
        default:
          return;
      }

      if (nextIndex !== -1 && nextIndex !== currentIndex) {
        const nextSeatInfo = allSeats[nextIndex];
        const nextSeatElement = document.querySelector(
          `circle[aria-label*="${nextSeatInfo.seat.col}"]`
        ) as SVGCircleElement;
        if (nextSeatElement) {
          nextSeatElement.focus();
          setCurrentSeat(nextSeatInfo.seat);
          setCurrentSection(nextSeatInfo.sectionName);
          setCurrentRow(nextSeatInfo.rowId);
        }
      }
    },
    [venue, getAllAvailableSeats]
  );

  if (loading) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <div className="app-loading__spinner" aria-label="Loading venue data"></div>
        <p>Loading venue data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error" role="alert">
        <h1>Error Loading Venue</h1>
        <p>{error.message}</p>
        <button type="button" onClick={() => window.location.reload()} aria-label="Reload page">
          Reload Page
        </button>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="app-error" role="alert">
        <p>No venue data available</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="app">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <header className="app-header">
          <h1 className="app-title">{venue.name}</h1>
          <p className="app-subtitle">Select up to {MAX_SELECTION} seats</p>
        </header>

        <main id="main-content" className="app-main" role="main">
          <div className="app-main__content">
            <div className="app-map-container" ref={mapRef}>
              <SeatingMap
                venue={venue}
                selectedSeats={selectedSeats}
                onSeatClick={handleSeatClick}
                onSeatKeyDown={handleKeyboardNavigation}
              />
            </div>

            <aside className="app-sidebar" aria-label="Seat details">
              <Suspense
                fallback={<div className="seat-details seat-details--empty">Loading...</div>}
              >
                <SeatDetails seat={currentSeat} sectionName={currentSection} rowId={currentRow} />
              </Suspense>
            </aside>
          </div>

          <div className="app-summary" aria-label="Selection summary">
            <Suspense fallback={<div className="selection-summary__empty">Loading...</div>}>
              <SelectionSummary
                selectedSeats={selectedSeats}
                onClearSelection={handleClearSelection}
              />
            </Suspense>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;
