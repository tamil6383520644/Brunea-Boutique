import type { ApiItem } from 'src/admin/services/item-service';
import type { LinearProgressProps } from '@mui/material/LinearProgress';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Avatar from '@mui/material/Avatar';
import ListItemText from '@mui/material/ListItemText';
import LinearProgress from '@mui/material/LinearProgress';

import { RouterLink } from 'src/admin/routes/components';

import { fCurrency } from 'src/admin/utils/format-number';
import { fTime, fDate } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import { refName, getItemCover } from 'src/admin/services/item-service';

import { Label } from 'src/admin/components/label';

// ----------------------------------------------------------------------
// Table cells adapted from the Minimal kit's product list (product-table-row.tsx).

/** Total pieces at or below this count show as "low stock". */
export const LOW_STOCK_TOTAL = 10;

/** Units shown as a full stock bar. */
const FULL_STOCK = 50;

export type InventoryType = 'in stock' | 'low stock' | 'out of stock' | 'made to order';

export function totalStock(item: ApiItem) {
  return item.variants.reduce((sum, v) => sum + v.sizes.reduce((n, s) => n + s.stock, 0), 0);
}

export function inventoryType(item: ApiItem): InventoryType {
  if (item.availability === 'made_to_order') return 'made to order';
  const total = totalStock(item);
  const tracksSizes = item.variants.some((v) => v.sizes.length);
  if (!tracksSizes) return item.availability === 'out_of_stock' ? 'out of stock' : 'in stock';
  if (total === 0) return 'out of stock';
  return total <= LOW_STOCK_TOTAL ? 'low stock' : 'in stock';
}

export const INVENTORY_COLOR: Record<InventoryType, 'success' | 'warning' | 'error' | 'info'> = {
  'in stock': 'success',
  'low stock': 'warning',
  'out of stock': 'error',
  'made to order': 'info',
};

// ----------------------------------------------------------------------

export function RenderCellProduct({ item, href }: { item: ApiItem; href: string }) {
  const category = refName(item.category_id, 'category_name');

  return (
    <Box sx={{ py: 1, gap: 2, width: 1, display: 'flex', alignItems: 'center' }}>
      <Avatar
        alt={item.title_name}
        src={mediaUrl(getItemCover(item))}
        variant="rounded"
        sx={{ width: 64, height: 64 }}
      >
        {item.title_name.charAt(0).toUpperCase()}
      </Avatar>

      <ListItemText
        primary={
          <Link component={RouterLink} href={href} color="inherit">
            {item.title_name}
          </Link>
        }
        secondary={
          <>
            {category || '—'}
            {!item.is_active && (
              <Label color="default" sx={{ ml: 1 }}>
                Inactive
              </Label>
            )}
          </>
        }
        slotProps={{
          primary: { noWrap: true },
          secondary: { component: 'div', sx: { color: 'text.disabled' } },
        }}
      />
    </Box>
  );
}

export function RenderCellCreatedAt({ item }: { item: ApiItem }) {
  return (
    <Box sx={{ gap: 0.5, display: 'flex', flexDirection: 'column' }}>
      <span>{fDate(item.createdAt)}</span>
      <Box component="span" sx={{ typography: 'caption', color: 'text.secondary' }}>
        {fTime(item.createdAt)}
      </Box>
    </Box>
  );
}

export function RenderCellStock({ item }: { item: ApiItem }) {
  const type = inventoryType(item);
  const total = totalStock(item);
  const color: LinearProgressProps['color'] = INVENTORY_COLOR[type];

  return (
    <Box sx={{ width: 1, typography: 'caption', color: 'text.secondary' }}>
      <LinearProgress
        color={color}
        variant="determinate"
        value={type === 'made to order' ? 100 : Math.min(100, (total * 100) / FULL_STOCK)}
        sx={{ mb: 1, width: 80, height: 6 }}
      />
      {type !== 'made to order' && !!total && `${total} `}
      {type}
    </Box>
  );
}

export function RenderCellPrice({ item }: { item: ApiItem }) {
  return (
    <Box sx={{ gap: 0.25, display: 'flex', flexDirection: 'column' }}>
      <span>{fCurrency(item.selling_price)}</span>
      {item.is_on_discount && (
        <Box component="span" sx={{ typography: 'caption', color: 'text.disabled' }}>
          <Box component="span" sx={{ textDecoration: 'line-through' }}>
            {fCurrency(item.mrp)}
          </Box>{' '}
          −{item.discount_percentage}%
        </Box>
      )}
    </Box>
  );
}
