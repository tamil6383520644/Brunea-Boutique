import Button from '@mui/material/Button';

import { Iconify } from 'src/admin/components/iconify';
import { CustomBreadcrumbs } from 'src/admin/components/custom-breadcrumbs';

// ----------------------------------------------------------------------

type Props = {
  heading: string;
  /** Label of the "New …" button; omit to hide it. */
  createLabel?: string;
  onCreate?: () => void;
};

/** Page title + breadcrumbs + "New" button (kit's CustomBreadcrumbs). */
export function ListHeader({ heading, createLabel, onCreate }: Props) {
  return (
    <CustomBreadcrumbs
      heading={heading}
      links={[{ name: 'Dashboard', href: '/' }, { name: heading }]}
      action={
        createLabel &&
        onCreate && (
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={onCreate}
          >
            {createLabel}
          </Button>
        )
      }
      sx={{ mb: { xs: 3, md: 5 } }}
    />
  );
}
