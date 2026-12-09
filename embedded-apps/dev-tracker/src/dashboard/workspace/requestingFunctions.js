import { useEffect, useState } from 'react';
import { directoryFunctions } from '../../ccb/api.js';

// Same list the CR Tracker's "Requesting function" dropdown uses: the organisation directory,
// falling back to the Requesting Function master data when the directory is unavailable.
export function useRequestingFunctions(fallback) {
  const [list, setList] = useState(null);
  useEffect(() => {
    directoryFunctions().then((l) => setList(l && l.length ? l : [])).catch(() => setList([]));
  }, []);
  return list && list.length ? list : fallback || [];
}
