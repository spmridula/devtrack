import { useCallback, useEffect, useState } from 'react';

/**
 * Runs an async function and tracks { data, loading, error }.
 * Re-runs when any value in `deps` changes or when reload() is called.
 * Old data is kept while reloading so the screen does not flash.
 */
export default function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false; // ignore results from outdated requests
    setState((prev) => ({ ...prev, loading: true, error: '' }));

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState({ data: null, loading: false, error: err.message });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
