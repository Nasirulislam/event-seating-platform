import { useState, useEffect } from 'react';
import { Venue } from '../types/venue.types';

interface UseVenueDataReturn {
  venue: Venue | null;
  loading: boolean;
  error: Error | null;
}

export function useVenueData(): UseVenueDataReturn {
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let isMounted = true;
    
    const fetchVenue = async (): Promise<void> => {
      try {
        if (isMounted) {
          setLoading(true);
          setError(null);
        }
        const response = await fetch('/venue.json');
        if (!response.ok) {
          throw new Error(`Failed to fetch venue data: ${response.statusText}`);
        }
        const data: Venue = await response.json();
        if (isMounted) {
          setVenue(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Unknown error occurred'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchVenue();

    return () => {
      isMounted = false;
    };
  }, []);

  return { venue, loading, error };
}
