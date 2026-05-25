import { useEffect, useState } from 'react';
import type { LocationData } from '@/types/recommendation';
import { getFullLocation } from '@/lib/services/locationService';

export function useLocation() {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getFullLocation()
      .then((data) => active && setLocation(data))
      .catch(() => active && setLocation(null))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, []);

  return { location, loading };
}
