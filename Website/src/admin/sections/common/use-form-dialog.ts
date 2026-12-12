import { useState, useCallback } from 'react';

// ----------------------------------------------------------------------

/** Open/close state for a create-or-edit modal. `current` is undefined when creating. */
export function useFormDialog<T>() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<T>();

  const onCreate = useCallback(() => {
    setCurrent(undefined);
    setOpen(true);
  }, []);

  const onEdit = useCallback((row: T) => {
    setCurrent(row);
    setOpen(true);
  }, []);

  const onClose = useCallback(() => setOpen(false), []);

  return { open, current, onCreate, onEdit, onClose };
}
