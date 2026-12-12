import type { ApiMaterial } from 'src/admin/services/material-service';
import type { ApiCategory } from 'src/admin/services/category-service';
import type { ApiCollection } from 'src/admin/services/collection-service';
import type { ApiItem, ItemPayload } from 'src/admin/services/item-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, useFieldArray, useFormContext } from 'react-hook-form';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { fCurrency } from 'src/admin/utils/format-number';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { refId, itemService, SIZE_OPTIONS, AVAILABILITY_OPTIONS } from 'src/admin/services/item-service';

import { toast } from 'src/admin/components/snackbar';
import { Iconify } from 'src/admin/components/iconify';
import { Field } from 'src/admin/components/hook-form';

import { VariantImages, normalizeImages } from './variant-images';
import { zNumber, fullRowSx, FormDialog, formGridSx } from '../common';

// ----------------------------------------------------------------------

const SizeSchema = z.object({
  size: z.enum(SIZE_OPTIONS),
  stock: zNumber('Stock', { int: true }),
  sku: z.string().trim(),
});

const VariantSchema = z
  .object({
    color: z.string().trim().min(1, 'Color is required'),
    color_hex: z.union([
      z.literal(''),
      z.string().regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, 'Use #RRGGBB'),
    ]),
    /** Photos by view (alt = "Front", "Back", … or "" for extras); one is the main photo. */
    images: z.array(
      z.object({
        url: z.string().regex(/^(https?:\/\/|\/)/, 'Invalid image link'),
        alt: z.string(),
        is_primary: z.boolean(),
      })
    ),
    sizes: z.array(SizeSchema),
  })
  .refine((v) => new Set(v.sizes.map((s) => s.size)).size === v.sizes.length, {
    path: ['sizes'],
    message: 'Each size can appear only once per color',
  });

const ProductSchema = z
  .object({
    title_name: z.string().trim().min(1, 'Title is required'),
    description: z.string().trim().min(1, 'Description is required'),
    category_id: z.string().min(1, 'Category is required'),
    collection_id: z.string(),
    material_id: z.string().min(1, 'Material is required'),
    fit: z.string(),
    availability: z.enum(['in_stock', 'made_to_order', 'out_of_stock']),
    mrp: zNumber('MRP'),
    selling_price: zNumber('Selling price'),
    tax_rate: zNumber('GST'),
    is_active: z.boolean(),
    variants: z.array(VariantSchema),
  })
  .refine((d) => Number(d.selling_price) <= Number(d.mrp), {
    path: ['selling_price'],
    message: 'Selling price cannot be more than MRP',
  })
  .refine(
    (d) => new Set(d.variants.map((v) => v.color.trim().toLowerCase())).size === d.variants.length,
    { path: ['variants'], message: 'Each color can be added only once' }
  );

type ProductInput = z.input<typeof ProductSchema>;
type ProductOutput = z.output<typeof ProductSchema>;

const EMPTY_VARIANT: ProductInput['variants'][number] = {
  color: '',
  color_hex: '',
  images: [],
  sizes: [],
};

const EMPTY: ProductInput = {
  title_name: '',
  description: '',
  category_id: '',
  collection_id: '',
  material_id: '',
  fit: '',
  availability: 'in_stock',
  mrp: '',
  selling_price: '',
  tax_rate: 5,
  is_active: true,
  variants: [],
};

const toForm = (item: ApiItem): ProductInput => ({
  title_name: item.title_name,
  description: item.description,
  category_id: refId(item.category_id),
  collection_id: refId(item.collection_id),
  material_id: refId(item.material_id),
  fit: item.fit ?? '',
  availability: item.availability,
  mrp: item.mrp,
  selling_price: item.selling_price,
  tax_rate: item.tax_rate,
  is_active: item.is_active,
  variants: item.variants.map((v) => ({
    color: v.color,
    color_hex: v.color_hex ?? '',
    images: normalizeImages(
      v.images.map((img) => ({ url: img.url, alt: img.alt ?? '', is_primary: !!img.is_primary }))
    ),
    sizes: v.sizes.map((s) => ({
      size: s.size as (typeof SIZE_OPTIONS)[number],
      stock: s.stock,
      sku: s.sku ?? '',
    })),
  })),
});

const toPayload = (d: ProductOutput): ItemPayload => ({
  ...d,
  collection_id: d.collection_id || null,
  variants: d.variants.map((v) => ({
    color: v.color,
    color_hex: v.color_hex || undefined,
    images: normalizeImages(v.images).map((img) => ({ ...img, alt: img.alt || undefined })),
    sizes: v.sizes.map((s) => ({ size: s.size, stock: s.stock, sku: s.sku || undefined })),
  })),
});

// ----------------------------------------------------------------------

export type ProductFormOptions = {
  categories: ApiCategory[];
  collections: ApiCollection[];
  materials: ApiMaterial[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiItem;
  onSaved: () => void;
  options: ProductFormOptions;
};

export function ProductFormDialog({ open, onClose, current, onSaved, options }: Props) {
  const methods = useForm<ProductInput, unknown, ProductOutput>({
    resolver: zodResolver(ProductSchema),
    defaultValues: EMPTY,
  });

  const variants = useFieldArray({ control: methods.control, name: 'variants' });

  const [mrp, sellingPrice] = useWatch({
    control: methods.control,
    name: ['mrp', 'selling_price'],
  });
  const discount =
    Number(mrp) > 0 && Number(sellingPrice) >= 0 ? Number(mrp) - Number(sellingPrice) : 0;

  useEffect(() => {
    if (open) methods.reset(current ? toForm(current) : EMPTY);
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      const payload = toPayload(data);
      if (current) await itemService.update(current._id, payload);
      else await itemService.create(payload);
      toast.success(current ? 'Product updated' : 'Product created');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  const variantsError =
    methods.formState.errors.variants?.root?.message ?? methods.formState.errors.variants?.message;

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={current ? 'Edit product' : 'New product'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
      maxWidth={960}
    >
      <Box sx={formGridSx}>
        <SectionTitle>Details</SectionTitle>

        <Field.Text name="title_name" label="Title" sx={fullRowSx} />
        <Field.Text name="description" label="Description" multiline rows={3} sx={fullRowSx} />

        <Field.Select name="category_id" label="Category">
          {options.categories.map((c) => (
            <MenuItem key={c._id} value={c._id}>
              {c.category_name}
              {!c.is_active && ' (inactive)'}
            </MenuItem>
          ))}
        </Field.Select>

        <Field.Select name="material_id" label="Material">
          {options.materials.map((m) => (
            <MenuItem key={m._id} value={m._id}>
              {m.material_name}
            </MenuItem>
          ))}
        </Field.Select>

        <Field.Select name="collection_id" label="Collection (optional)">
          <MenuItem value="">
            <em>None</em>
          </MenuItem>
          {options.collections.map((c) => (
            <MenuItem key={c._id} value={c._id}>
              {c.collection_name}
            </MenuItem>
          ))}
        </Field.Select>

        <Field.Text name="fit" label="Fit (optional)" placeholder="e.g. Regular" />

        <Field.Select
          name="availability"
          label="Availability"
          helperText="Recalculated from stock unless Made to order"
        >
          {AVAILABILITY_OPTIONS.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </Field.Select>

        <Field.Switch name="is_active" label="Active (visible in the shop)" />

        <SectionTitle>Pricing (GST inclusive)</SectionTitle>

        <Field.Text
          name="mrp"
          label="MRP"
          type="number"
          slotProps={{
            input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
          }}
        />
        <Field.Text
          name="selling_price"
          label="Selling price"
          type="number"
          helperText={
            discount > 0
              ? `${fCurrency(discount)} off (${Math.round((discount / Number(mrp)) * 100)}%)`
              : undefined
          }
          slotProps={{
            input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
          }}
        />
        <Field.Text
          name="tax_rate"
          label="GST rate"
          type="number"
          slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
        />

        <SectionTitle
          action={
            <Button
              size="small"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => variants.append(EMPTY_VARIANT)}
            >
              Add color
            </Button>
          }
        >
          Colors, images & stock
        </SectionTitle>

        <Stack spacing={2} sx={fullRowSx}>
          {!variants.fields.length && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              No colors yet. Add one to set images and per-size stock.
            </Typography>
          )}

          {variants.fields.map((field, index) => (
            <VariantCard key={field.id} index={index} onRemove={() => variants.remove(index)} />
          ))}

          {variantsError && (
            <Typography variant="caption" sx={{ color: 'error.main' }}>
              {variantsError}
            </Typography>
          )}
        </Stack>
      </Box>
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

function VariantCard({ index, onRemove }: { index: number; onRemove: () => void }) {
  const { control, formState } = useFormContext<ProductInput>();
  const sizes = useFieldArray({ control, name: `variants.${index}.sizes` });
  const hex = useWatch({ control, name: `variants.${index}.color_hex` });

  const sizesError =
    formState.errors.variants?.[index]?.sizes?.root?.message ??
    formState.errors.variants?.[index]?.sizes?.message;

  const base = `variants.${index}` as const;

  return (
    <Card variant="outlined" sx={{ p: 2.5 }}>
      <Box sx={{ ...formGridSx, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' } }}>
        <Field.Text name={`${base}.color`} label="Color" placeholder="e.g. Maroon" size="small" />
        <Field.Text
          name={`${base}.color_hex`}
          label="Swatch (hex)"
          placeholder="#800000"
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Box
                    sx={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      bgcolor: /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(hex))
                        ? String(hex)
                        : 'transparent',
                      border: (theme) => `solid 1px ${theme.vars.palette.divider}`,
                    }}
                  />
                </InputAdornment>
              ),
            },
          }}
        />
        <Tooltip title="Remove color">
          <IconButton color="error" onClick={onRemove} sx={{ alignSelf: 'center' }}>
            <Iconify icon="solar:trash-bin-trash-bold" />
          </IconButton>
        </Tooltip>

        <VariantImages index={index} />
      </Box>

      <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

      <Stack spacing={1.5}>
        {sizes.fields.map((sizeField, sizeIndex) => (
          <Box
            key={sizeField.id}
            sx={{
              gap: 1.5,
              display: 'grid',
              gridTemplateColumns: '110px 1fr 1fr auto',
              alignItems: 'start',
            }}
          >
            <Field.Select name={`${base}.sizes.${sizeIndex}.size`} label="Size" size="small">
              {SIZE_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </Field.Select>
            <Field.Text
              name={`${base}.sizes.${sizeIndex}.stock`}
              label="Stock"
              type="number"
              size="small"
            />
            <Field.Text
              name={`${base}.sizes.${sizeIndex}.sku`}
              label="SKU (optional)"
              size="small"
            />
            <IconButton onClick={() => sizes.remove(sizeIndex)}>
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          </Box>
        ))}

        {sizesError && (
          <Typography variant="caption" sx={{ color: 'error.main' }}>
            {sizesError}
          </Typography>
        )}

        <Box>
          <Button
            size="small"
            color="inherit"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              const used = new Set(sizes.fields.map((s) => s.size));
              const next = SIZE_OPTIONS.find((s) => !used.has(s)) ?? 'M';
              sizes.append({ size: next, stock: 0, sku: '' });
            }}
          >
            Add size
          </Button>
        </Box>
      </Stack>
    </Card>
  );
}

// ----------------------------------------------------------------------

function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Box sx={{ ...fullRowSx, mt: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography variant="overline" sx={{ color: 'text.secondary', flexGrow: 1 }}>
          {children}
        </Typography>
        {action}
      </Box>
      <Divider sx={{ borderStyle: 'dashed' }} />
    </Box>
  );
}
