import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs `load()` on mount and whenever `deps` change.
 * Returns { data, loading, error, reload, setData }. Responses from outdated calls are ignored.
 */
export default function useApi(load, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const callId = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const run = useCallback(() => {
    const id = ++callId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(() => loadRef.current())
      .then(
        (data) => id === callId.current && setState({ data, loading: false, error: null }),
        (error) => id === callId.current && setState({ data: null, loading: false, error })
      );
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(run, deps);

  const setData = useCallback((updater) => {
    setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater }));
  }, []);

  return { ...state, reload: run, setData };
}
