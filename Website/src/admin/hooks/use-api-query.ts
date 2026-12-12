import { useRef, useState, useEffect, useCallback } from 'react';

import { getErrorMessage } from 'src/admin/lib/api-client';

// ----------------------------------------------------------------------

export type UseApiQueryReturn<T> = {
  data: T | undefined;
  loading: boolean;
  error: string;
  reload: () => void;
};

/**
 * Runs `fetcher` whenever `key` changes (use JSON of the params) or `reload()` is called.
 * Responses from stale requests are ignored.
 */
export function useApiQuery<T>(key: string, fetcher: () => Promise<T>): UseApiQueryReturn<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetcherRef
      .current()
      .then((res) => active && setData(res))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [key, reloadToken]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  return { data, loading, error, reload };
}
