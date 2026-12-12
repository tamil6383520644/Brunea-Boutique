import type { UseFormReturn } from 'react-hook-form';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { useTheme } from '@mui/material/styles';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import useMediaQuery from '@mui/material/useMediaQuery';

import { Form } from 'src/admin/components/hook-form';

// ----------------------------------------------------------------------

type Props<T extends Record<string, unknown>> = {
  open: boolean;
  onClose: () => void;
  title: string;
  methods: UseFormReturn<T, any, any>;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  submitLabel: string;
  /** Dialog paper width in px. */
  maxWidth?: number;
  children: React.ReactNode;
};

/** Create/edit modal: kit dialog + react-hook-form <Form>. Goes full screen on phones. */
export function FormDialog<T extends Record<string, unknown>>({
  open,
  onClose,
  title,
  methods,
  onSubmit,
  submitLabel,
  maxWidth = 600,
  children,
}: Props<T>) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

  const { isSubmitting } = methods.formState;

  return (
    <Dialog
      fullWidth
      fullScreen={fullScreen}
      maxWidth={false}
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      slotProps={{ paper: { sx: { maxWidth } } }}
    >
      <DialogTitle>{title}</DialogTitle>

      <Form methods={methods} onSubmit={onSubmit}>
        <DialogContent dividers sx={{ pt: 3 }}>
          {children}
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </DialogActions>
      </Form>
    </Dialog>
  );
}

// ----------------------------------------------------------------------

/** Two-column responsive grid for form fields. Use `sx={{ gridColumn: '1 / -1' }}` for full width. */
export const formGridSx = {
  rowGap: 3,
  columnGap: 2,
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)' },
} as const;

export const fullRowSx = { gridColumn: '1 / -1' } as const;
