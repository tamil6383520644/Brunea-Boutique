import type { ApiCollection } from 'src/admin/services/collection-service';
import type { ApiPreRegisterItem, PreRegisterItemPayload } from 'src/admin/services/pre-register-service';

import * as z from 'zod';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { refId, SIZE_OPTIONS } from 'src/admin/services/item-service';
import { preRegisterService } from 'src/admin/services/pre-register-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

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

const PreRegisterItemSchema = z
  .object({
    title_name: z.string().trim().min(1, 'Title is required').max(150),
    description: z.string().trim().max(2000),
    collection_id: z.string(),
    images: z.array(zOptionalUrl),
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
  .refine((v) => v.images.some(Boolean), {
    path: ['images', 0],
    message: 'Add at least one image',
  });

type FormInput = z.input<typeof PreRegisterItemSchema>;
type FormOutput = z.output<typeof PreRegisterItemSchema>;

const blankImages = () => Array.from({ length: IMAGE_SLOTS }, () => '');

const EMPTY: FormInput = {
  title_name: '',
  description: '',
  collection_id: '',
  images: blankImages(),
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
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            Images (the first one is the cover)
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
