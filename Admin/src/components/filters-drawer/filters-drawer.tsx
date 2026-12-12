import type { Theme, SxProps } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Drawer from '@mui/material/Drawer';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from '../iconify';
import { Scrollbar } from '../scrollbar';

// ----------------------------------------------------------------------

export type FiltersDrawerProps = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  /** Shows the red dot on the button and reset icon when any filter is active. */
  canReset: boolean;
  onReset: () => void;
  title?: string;
  width?: number;
  sx?: SxProps<Theme>;
  children: React.ReactNode;
};

/**
 * "Filters" button + right-hand drawer, based on the kit's tour/job filters.
 * Put <FiltersSection> blocks inside.
 */
export function FiltersDrawer({
  open,
  onOpen,
  onClose,
  canReset,
  onReset,
  title = 'Filters',
  width = 320,
  sx,
  children,
}: FiltersDrawerProps) {
  return (
    <>
      <Button
        disableRipple
        color="inherit"
        endIcon={
          <Badge color="error" variant="dot" invisible={!canReset}>
            <Iconify icon="ic:round-filter-list" />
          </Badge>
        }
        onClick={onOpen}
        sx={[{ flexShrink: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}
      >
        Filters
      </Button>

      <Drawer
        anchor="right"
        open={open}
        onClose={onClose}
        slotProps={{
          backdrop: { invisible: true },
          paper: { sx: { width } },
        }}
      >
        <Box sx={{ py: 2, pr: 1, pl: 2.5, display: 'flex', alignItems: 'center' }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {title}
          </Typography>

          <Tooltip title="Reset">
            <IconButton onClick={onReset}>
              <Badge color="error" variant="dot" invisible={!canReset}>
                <Iconify icon="solar:restart-bold" />
              </Badge>
            </IconButton>
          </Tooltip>

          <IconButton onClick={onClose}>
            <Iconify icon="mingcute:close-line" />
          </IconButton>
        </Box>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Scrollbar sx={{ px: 2.5, py: 3 }}>
          <Stack spacing={3}>{children}</Stack>
        </Scrollbar>
      </Drawer>
    </>
  );
}

// ----------------------------------------------------------------------

export function FiltersSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
        {label}
      </Typography>
      {children}
    </Box>
  );
}
