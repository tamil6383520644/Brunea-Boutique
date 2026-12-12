import type { ApiItem } from 'src/admin/services/item-service';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Rating from '@mui/material/Rating';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { fCurrency, fShortenNumber } from 'src/admin/utils/format-number';

import { refName, SIZE_OPTIONS } from 'src/admin/services/item-service';

import { Label } from 'src/admin/components/label';
import { ColorPicker } from 'src/admin/components/color-utils';

import { totalStock, inventoryType, LOW_STOCK_TOTAL, INVENTORY_COLOR } from './product-table-row';

// ----------------------------------------------------------------------
// Adapted from the Minimal kit's product-details-summary. The shop's cart/quantity/buy
// controls are replaced with what staff need: per-color stock by size.

type Props = {
  product: ApiItem;
  selectedColor: string;
  onSelectColor: (color: string) => void;
};

export function ProductDetailsSummary({ product, selectedColor, onSelectColor }: Props) {
  const type = inventoryType(product);
  const variant = product.variants.find((v) => v.color === selectedColor) ?? product.variants[0];

  const renderLabels = () =>
    (product.is_on_discount || !product.is_active) && (
      <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
        {product.is_on_discount && (
          <Label color="error">{`${product.discount_percentage}% off`}</Label>
        )}
        {!product.is_active && <Label color="default">Hidden from shop</Label>}
      </Box>
    );

  const renderInventoryType = () => (
    <Box component="span" sx={{ typography: 'overline', color: `${INVENTORY_COLOR[type]}.main` }}>
      {type}
      {type !== 'made to order' && ` · ${totalStock(product)} pieces`}
    </Box>
  );

  const renderRating = () => (
    <Box
      sx={{ display: 'flex', typography: 'body2', alignItems: 'center', color: 'text.disabled' }}
    >
      <Rating
        size="small"
        value={product.ratings_average}
        precision={0.1}
        readOnly
        sx={{ mr: 1 }}
      />
      {`(${fShortenNumber(product.ratings_count) || 0} reviews)`}
    </Box>
  );

  const renderPrice = () => (
    <Box sx={{ typography: 'h5' }}>
      {product.is_on_discount && (
        <Box
          component="span"
          sx={{ color: 'text.disabled', textDecoration: 'line-through', mr: 0.5 }}
        >
          {fCurrency(product.mrp)}
        </Box>
      )}
      {fCurrency(product.selling_price)}
      <Box component="span" sx={{ ml: 1, typography: 'caption', color: 'text.secondary' }}>
        incl. {product.tax_rate}% GST
      </Box>
    </Box>
  );

  const renderSubDescription = () => (
    <Typography
      variant="body2"
      sx={{
        color: 'text.secondary',
        display: '-webkit-box',
        WebkitLineClamp: 3,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}
    >
      {product.description}
    </Typography>
  );

  const renderRow = (label: string, value: React.ReactNode) => (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
        {label}
      </Typography>
      {value}
    </Box>
  );

  const renderColorOptions = () =>
    renderRow(
      'Color',
      product.variants.length ? (
        <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {variant?.color}
          </Typography>
          <ColorPicker
            options={product.variants.map((v) => v.color_hex || v.color)}
            value={variant ? variant.color_hex || variant.color : ''}
            onChange={(value) => {
              const next = product.variants.find((v) => (v.color_hex || v.color) === value);
              if (next) onSelectColor(next.color);
            }}
            limit={6}
          />
        </Box>
      ) : (
        <Typography variant="body2" sx={{ color: 'text.disabled' }}>
          No colors added
        </Typography>
      )
    );

  // Sizes in the standard order, each with its stock for the selected color.
  const sizes = [...(variant?.sizes ?? [])].sort(
    (a, b) => SIZE_OPTIONS.indexOf(a.size as never) - SIZE_OPTIONS.indexOf(b.size as never)
  );

  const renderSizeOptions = () => (
    <Box>
      {renderRow(
        'Stock by size',
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {variant?.color ?? ''}
        </Typography>
      )}
      <Box sx={{ mt: 1.5, gap: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
        {sizes.length ? (
          sizes.map((s) => (
            <Tooltip key={s.size} title={s.sku ? `SKU ${s.sku}` : ''}>
              <Chip
                size="small"
                variant="soft"
                color={
                  s.stock === 0 ? 'error' : s.stock <= LOW_STOCK_TOTAL / 2 ? 'warning' : 'default'
                }
                label={`${s.size} · ${s.stock}`}
              />
            </Tooltip>
          ))
        ) : (
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
            No sizes added
          </Typography>
        )}
      </Box>
    </Box>
  );

  const renderInfo = () => (
    <Stack spacing={1.5}>
      {renderRow(
        'Category',
        <Typography variant="body2">
          {refName(product.category_id, 'category_name') || '—'}
        </Typography>
      )}
      {renderRow(
        'Material',
        <Typography variant="body2">
          {refName(product.material_id, 'material_name') || '—'}
        </Typography>
      )}
    </Stack>
  );

  return (
    <Stack spacing={3} sx={{ pt: 3 }}>
      <Stack spacing={2} alignItems="flex-start">
        {renderLabels()}
        {renderInventoryType()}

        <Typography variant="h5">{product.title_name}</Typography>

        {renderRating()}
        {renderPrice()}
        {renderSubDescription()}
      </Stack>

      <Divider sx={{ borderStyle: 'dashed' }} />

      {renderColorOptions()}
      {renderSizeOptions()}

      <Divider sx={{ borderStyle: 'dashed' }} />

      {renderInfo()}
    </Stack>
  );
}
