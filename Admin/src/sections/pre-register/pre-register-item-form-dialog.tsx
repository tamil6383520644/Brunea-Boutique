import type { ApiCollection } from 'src/services/collection-service';
import type { ApiPreRegisterItem, PreRegisterItemPayload } from 'src/services/pre-register-service';

import * as z from 'zod';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, useFieldArray, useFormContext } from 'react-hook-form';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { getErrorMessage } from 'src/lib/api-client';
import { refId, SIZE_OPTIONS } from 'src/services/item-service';
import { preRegisterService } from 'src/services/pre-register-service';

import { toast } from 'src/components/snackbar';
import { Iconify } from 'src/components/iconify';
import { Field } from 'src/components/hook-form';

import { VariantImages, normalizeImages } from '../product/variant-images';
import {
  zNumber,
  fullRowSx,
  FormDialog,
  formGridSx,
  zOptionalUrl,
  zOptionalDate,
  ImageUrlField,
  zOptionalNumber,
} from '../common';

// ----------------------------------------------------------------------

const IMAGE_SLOTS = 4;

const SIZE_CHOICES = [...SIZE_OPTIONS, 'FREE'].map((s) => ({ value: s, label: s }));

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** A color with its photos, like a product color but without per-size stock. */
const VariantSchema = z.object({
  color: z.string().trim().min(1, 'Color is required'),
  color_hex: z.union([z.literal(''), z.string().regex(HEX, 'Use #RRGGBB')]),
  images: z.array(
    z.object({
      url: z.string().regex(/^(https?:\/\/|\/)/, 'Invalid image link'),
      alt: z.string(),
      is_primary: z.boolean(),
    })
  ),
});

const PreRegisterItemSchema = z
  .object({
    title_name: z.string().trim().min(1, 'Title is required').max(150),
    description: z.string().trim().max(2000),
    collection_id: z.string(),
    images: z.array(zOptionalUrl),
    variants: z.array(VariantSchema),
    sizes: z.array(z.string()),
    mrp: zOptionalNumber('MRP'),
    price: zNumber('Price'),
    total_slots: zNumber('Pre-register count', { min: 1, int: true }),
    max_per_customer: zNumber('Limit per customer', { min: 1, int: true }),
    expected_date: zOptionalDate,
    closes_at: zOptionalDate,
    show_in_banner: z.boolean(),
    is_active: z.boolean(),
    sort_order: zNumber('Display order', { int: true }),
  })
  .refine((v) => v.mrp === undefined || v.price <= v.mrp, {
    path: ['price'],
    message: 'Price cannot be more than the MRP',
  })
  .refine((v) => v.max_per_customer <= v.total_slots, {
    path: ['max_per_customer'],
    message: 'Cannot be more than the pre-register count',
  })
  .refine(
    (v) => new Set(v.variants.map((c) => c.color.trim().toLowerCase())).size === v.variants.length,
    { path: ['variants'], message: 'Each color can be added only once' }
  )
  .refine((v) => v.images.some(Boolean) || v.variants.some((c) => c.images.length > 0), {
    path: ['images', 0],
    message: 'Add photos to a color, or at least one image here',
  });

type FormInput = z.input<typeof PreRegisterItemSchema>;
type FormOutput = z.output<typeof PreRegisterItemSchema>;

const blankImages = () => Array.from({ length: IMAGE_SLOTS }, () => '');

const EMPTY_VARIANT: FormInput['variants'][number] = { color: '', color_hex: '', images: [] };

const EMPTY: FormInput = {
  title_name: '',
  description: '',
  collection_id: '',
  images: blankImages(),
  variants: [],
  sizes: [],
  mrp: '',
  price: '',
  total_slots: 10,
  max_per_customer: 2,
  expected_date: null,
  closes_at: null,
  show_in_banner: true,
  is_active: true,
  sort_order: 0,
};

const toForm = (item: ApiPreRegisterItem): FormInput => ({
  title_name: item.title_name,
  description: item.description ?? '',
  collection_id: refId(item.collection_id),
  images: [...item.images, ...blankImages()].slice(0, IMAGE_SLOTS),
  variants: (item.variants ?? []).map((v) => ({
    color: v.color,
    color_hex: v.color_hex ?? '',
    images: normalizeImages(
      v.images.map((img) => ({ url: img.url, alt: img.alt ?? '', is_primary: !!img.is_primary }))
    ),
  })),
  sizes: item.sizes,
  mrp: item.mrp ?? '',
  price: item.price,
  total_slots: item.total_slots,
  max_per_customer: item.max_per_customer,
  expected_date: item.expected_date ?? null,
  closes_at: item.closes_at ?? null,
  show_in_banner: item.show_in_banner,
  is_active: item.is_active,
  sort_order: item.sort_order,
});

const toPayload = (d: FormOutput): PreRegisterItemPayload => ({
  ...d,
  collection_id: d.collection_id || null,
  images: d.images.filter(Boolean),
  variants: d.variants.map((v) => ({
    color: v.color,
    color_hex: v.color_hex || undefined,
    images: normalizeImages(v.images).map((img) => ({ ...img, alt: img.alt || undefined })),
  })),
  mrp: d.mrp ?? null,
  expected_date: d.expected_date ? dayjs(d.expected_date).startOf('day').toISOString() : null,
  // Open until the end of the closing day.
  closes_at: d.closes_at ? dayjs(d.closes_at).endOf('day').toISOString() : null,
});

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiPreRegisterItem;
  onSaved: () => void;
  collections: ApiCollection[];
};

export function PreRegisterItemFormDialog({ open, onClose, current, onSaved, collections }: Props) {
  const methods = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(PreRegisterItemSchema),
    defaultValues: EMPTY,
  });

  const variants = useFieldArray({ control: methods.control, name: 'variants' });
  const variantsError =
    methods.formState.errors.variants?.root?.message ?? methods.formState.errors.variants?.message;

  useEffect(() => {
    if (!open) return;
    methods.reset(current ? toForm(current) : EMPTY);
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    if (current && data.total_slots < current.booked_count) {
      methods.setError('total_slots', {
        message: `${current.booked_count} are already booked`,
      });
      return;
    }
    try {
      if (current) await preRegisterService.updateItem(current._id, toPayload(data));
      else await preRegisterService.createItem(toPayload(data));
      toast.success(current ? 'Pre-register item updated' : 'Pre-register item created');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={current ? 'Edit pre-register item' : 'New pre-register item'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
      maxWidth={760}
    >
      {current && current.booked_count > 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {current.booked_count} of {current.total_slots} already pre-registered —{' '}
          {current.remaining} left.
        </Alert>
      )}

      <Box sx={formGridSx}>
        <Field.Text
          name="title_name"
          label="Item name"
          placeholder="e.g. Emerald Kanjivaram Silk Saree"
          sx={fullRowSx}
        />
        <Field.Text
          name="description"
          label="Details"
          multiline
          rows={3}
          placeholder="Fabric, work, colours, what the customer will receive"
          sx={fullRowSx}
        />

        <Field.Select name="collection_id" label="Collection (optional)">
          <MenuItem value="">
            <em>None</em>
          </MenuItem>
          {collections.map((c) => (
            <MenuItem key={c._id} value={c._id}>
              {c.collection_name}
            </MenuItem>
          ))}
        </Field.Select>
        <Field.MultiSelect
          name="sizes"
          label="Sizes (optional)"
          options={SIZE_CHOICES}
          chip
          checkbox
          helperText="Leave empty for one size"
        />

        <Field.Text name="mrp" label="MRP (optional)" type="number" />
        <Field.Text name="price" label="Pre-register price" type="number" />

        <Field.Text
          name="total_slots"
          label="Pre-register count"
          type="number"
          helperText="How many pieces customers can reserve. Hidden on the website when all are taken."
        />
        <Field.Text
          name="max_per_customer"
          label="Limit per customer"
          type="number"
          helperText="Most pieces one customer can reserve"
        />

        <Field.DatePicker
          name="expected_date"
          label="Expected arrival (optional)"
          slotProps={{ field: { clearable: true } }}
        />
        <Field.DatePicker
          name="closes_at"
          label="Pre-register closes (optional)"
          slotProps={{
            field: { clearable: true },
            textField: { helperText: 'Empty = open until sold out' },
          }}
        />

        <Box sx={fullRowSx}>
          <Box sx={{ mb: 1.5, display: 'flex', alignItems: 'center' }}>
            <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
              Colors &amp; photos
            </Typography>
            <Button
              size="small"
              startIcon={<Iconify icon="mingcute:add-line" />}
              onClick={() => variants.append(EMPTY_VARIANT)}
            >
              Add color
            </Button>
          </Box>
          <Stack spacing={2}>
            {!variants.fields.length && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                No colors yet. Add the colors customers can choose, each with its own photos.
              </Typography>
            )}
            {variants.fields.map((field, index) => (
              <ColorCard key={field.id} index={index} onRemove={() => variants.remove(index)} />
            ))}
            {variantsError && (
              <Typography variant="caption" sx={{ color: 'error.main' }}>
                {variantsError}
              </Typography>
            )}
          </Stack>
        </Box>

        <Box sx={fullRowSx}>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            Other images (used when no color has photos; the first one is the cover)
          </Typography>
          <Box sx={formGridSx}>
            {Array.from({ length: IMAGE_SLOTS }, (_, i) => (
              <ImageUrlField key={i} name={`images.${i}`} label={`Image ${i + 1}`} />
            ))}
          </Box>
        </Box>

        <Field.Text
          name="sort_order"
          label="Display order"
          type="number"
          helperText="Lower numbers are shown first"
        />
        <Box />
        <Field.Switch name="show_in_banner" label="Show in the home page banner" />
        <Field.Switch name="is_active" label="Show on website" />
      </Box>
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

function ColorCard({ index, onRemove }: { index: number; onRemove: () => void }) {
  const { control } = useFormContext<FormInput>();
  const hex = useWatch({ control, name: `variants.${index}.color_hex` });
  const base = `variants.${index}` as const;

  return (
    <Card variant="outlined" sx={{ p: 2.5 }}>
      <Box sx={{ ...formGridSx, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr auto' } }}>
        <Field.Text name={`${base}.color`} label="Color" placeholder="e.g. Emerald" size="small" />
        <Field.Text
          name={`${base}.color_hex`}
          label="Swatch (hex)"
          placeholder="#046307"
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
                      bgcolor: HEX.test(String(hex)) ? String(hex) : 'transparent',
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
    </Card>
  );
}
