import type { Theme, SxProps } from '@mui/material/styles';
import type { ApiItem } from 'src/admin/services/item-service';

import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';

import { fDateTime } from 'src/admin/utils/format-time';
import { fCurrency } from 'src/admin/utils/format-number';

import { refName, SIZE_OPTIONS, AVAILABILITY_OPTIONS } from 'src/admin/services/item-service';

// ----------------------------------------------------------------------
// Same look as the Minimal kit's product-details-description (Specifications table +
// text), built from the product's fields instead of Markdown.

type Props = {
  product: ApiItem;
  sx?: SxProps<Theme>;
};

export function ProductDetailsDescription({ product, sx }: Props) {
  const skus = product.variants.flatMap((v) =>
    v.sizes.filter((s) => s.sku).map((s) => `${v.color} ${s.size}: ${s.sku}`)
  );
  const sizes = SIZE_OPTIONS.filter((s) => product.available_sizes.includes(s));

  const specs: [string, React.ReactNode][] = [
    ['Category', refName(product.category_id, 'category_name') || '—'],
    ['Collection', refName(product.collection_id, 'collection_name') || '—'],
    ['Material', refName(product.material_id, 'material_name') || '—'],
    ['Fit', product.fit || '—'],
    ['Colors', product.variants.map((v) => v.color).join(', ') || '—'],
    ['Sizes', sizes.join(', ') || '—'],
    ['Availability', AVAILABILITY_OPTIONS.find((o) => o.value === product.availability)?.label],
    ['MRP', fCurrency(product.mrp)],
    [
      'Selling price',
      `${fCurrency(product.selling_price)}${product.is_on_discount ? ` (${product.discount_percentage}% off)` : ''}`,
    ],
    ['GST', `${product.tax_rate}% (included in price)`],
    ...(skus.length ? [['SKUs', skus.join(' · ')] as [string, string]] : []),
    ['Created', fDateTime(product.createdAt)],
    ['Last updated', fDateTime(product.updatedAt)],
  ];

  return (
    <Box sx={[{ p: 3 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Specifications
      </Typography>

      <Table
        size="small"
        sx={(theme) => ({
          maxWidth: 640,
          border: `solid 1px ${theme.vars.palette.divider}`,
          '& td': { px: 2, py: 1.25, typography: 'body2', borderColor: theme.vars.palette.divider },
          '& td:first-of-type': {
            width: '40%',
            color: 'text.secondary',
            borderRight: `solid 1px ${theme.vars.palette.divider}`,
          },
        })}
      >
        <TableBody>
          {specs.map(([label, value]) => (
            <TableRow key={label}>
              <TableCell>{label}</TableCell>
              <TableCell>{value}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Typography variant="h6" sx={{ mt: 4, mb: 1.5 }}>
        Product details
      </Typography>
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
        {product.description}
      </Typography>
    </Box>
  );
}
