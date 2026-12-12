import type { BoxProps } from '@mui/material/Box';

import { usePopover } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';

import { RouterLink } from 'src/admin/routes/components';

import { Iconify } from 'src/admin/components/iconify';
import { CustomPopover } from 'src/admin/components/custom-popover';

// ----------------------------------------------------------------------
// Adapted from the Minimal kit's product-details-toolbar: Back · Edit · Active/Inactive menu.

export const PUBLISH_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
] as const;

export type PublishValue = (typeof PUBLISH_OPTIONS)[number]['value'];

type Props = BoxProps & {
  backHref: string;
  onEdit: () => void;
  publish: PublishValue;
  publishing?: boolean;
  onChangePublish: (newValue: PublishValue) => void;
};

export function ProductDetailsToolbar({
  sx,
  publish,
  backHref,
  onEdit,
  publishing,
  onChangePublish,
  ...other
}: Props) {
  const menuActions = usePopover();

  const renderMenuActions = () => (
    <CustomPopover
      open={menuActions.open}
      anchorEl={menuActions.anchorEl}
      onClose={menuActions.onClose}
      slotProps={{ arrow: { placement: 'top-right' } }}
    >
      <MenuList>
        {PUBLISH_OPTIONS.map((option) => (
          <MenuItem
            key={option.value}
            selected={option.value === publish}
            onClick={() => {
              menuActions.onClose();
              if (option.value !== publish) onChangePublish(option.value);
            }}
          >
            {option.value === 'active' && <Iconify icon="eva:cloud-upload-fill" />}
            {option.value === 'inactive' && <Iconify icon="solar:eye-closed-bold" />}
            {option.label}
          </MenuItem>
        ))}
      </MenuList>
    </CustomPopover>
  );

  return (
    <>
      <Box
        sx={[
          { gap: 1.5, display: 'flex', mb: { xs: 3, md: 5 } },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
        {...other}
      >
        <Button
          component={RouterLink}
          href={backHref}
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={16} />}
        >
          Back
        </Button>

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title="Edit">
          <IconButton aria-label="Edit" onClick={onEdit}>
            <Iconify icon="solar:pen-bold" />
          </IconButton>
        </Tooltip>

        <Tooltip describeChild title="Active products are visible in the shop">
          <Button
            color="inherit"
            variant="contained"
            loading={publishing}
            endIcon={<Iconify icon="eva:arrow-ios-downward-fill" />}
            onClick={menuActions.onOpen}
            sx={{ textTransform: 'capitalize' }}
          >
            {publish}
          </Button>
        </Tooltip>
      </Box>

      {renderMenuActions()}
    </>
  );
}
