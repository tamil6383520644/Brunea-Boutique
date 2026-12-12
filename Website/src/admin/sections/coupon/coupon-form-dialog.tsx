import type { ApiCoupon, CouponPayload } from 'src/admin/services/coupon-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fIsAfter } from 'src/admin/utils/format-time';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { itemService } from 'src/admin/services/item-service';
import { categoryService } from 'src/admin/services/category-service';
import {
  couponService,
  APPLICABLE_TO_OPTIONS,
  DISCOUNT_TYPE_OPTIONS,
} from 'src/admin/services/coupon-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

import {
  zNumber,
  fullRowSx,
  FormDialog,
  formGridSx,
  zOptionalDate,
  zOptionalNumber,
} from '../common';

// ----------------------------------------------------------------------

const CouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3, 'At least 3 characters')
      .regex(/^[A-Za-z0-9_-]+$/, 'Letters, numbers, - and _ only'),
    description: z.string(),
    discount_type: z.enum(['percentage', 'flat']),
    discount_value: zNumber('Discount'),
    max_discount_amount: zOptionalNumber('Max discount'),
    min_order_value: zNumber('Minimum order'),
    applicable_to: z.enum(['all_items', 'specific_categories', 'specific_items']),
    applicable_category_ids: z.array(z.string()),
    applicable_item_ids: z.array(z.string()),
    excluded_item_ids: z.array(z.string()),
    usage_limit_per_user: zNumber('Per-customer limit', { min: 1, int: true }),
    total_usage_limit: zOptionalNumber('Total limit', { min: 1, int: true }),
    stackable_with_item_discount: z.boolean(),
    valid_from: zOptionalDate,
    valid_until: zOptionalDate,
    is_active: z.boolean(),
  })
  .refine((d) => d.discount_type !== 'percentage' || Number(d.discount_value) <= 100, {
    path: ['discount_value'],
    message: 'Percentage cannot exceed 100',
  })
  .refine((d) => !fIsAfter(d.valid_from, d.valid_until), {
    path: ['valid_until'],
    message: 'Must be after "valid from"',
  })
  .refine((d) => d.applicable_to !== 'specific_categories' || d.applicable_category_ids.length, {
    path: ['applicable_category_ids'],
    message: 'Pick at least one category',
  })
  .refine((d) => d.applicable_to !== 'specific_items' || d.applicable_item_ids.length, {
    path: ['applicable_item_ids'],
    message: 'Pick at least one product',
  });

type CouponInput = z.input<typeof CouponSchema>;
type CouponOutput = z.output<typeof CouponSchema>;

const EMPTY: CouponInput = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  max_discount_amount: '',
  min_order_value: 0,
  applicable_to: 'all_items',
  applicable_category_ids: [],
  applicable_item_ids: [],
  excluded_item_ids: [],
  usage_limit_per_user: 1,
  total_usage_limit: '',
  // Most products sell below MRP; when off, the coupon skips every discounted product.
  stackable_with_item_discount: true,
  valid_from: null,
  valid_until: null,
  is_active: true,
};

const toForm = (c: ApiCoupon): CouponInput => ({
  code: c.code,
  description: c.description ?? '',
  discount_type: c.discount_type,
  discount_value: c.discount_value,
  max_discount_amount: c.max_discount_amount ?? '',
  min_order_value: c.min_order_value,
  applicable_to: c.applicable_to,
  applicable_category_ids: c.applicable_category_ids.map(String),
  applicable_item_ids: c.applicable_item_ids.map(String),
  excluded_item_ids: c.excluded_item_ids.map(String),
  usage_limit_per_user: c.usage_limit_per_user,
  total_usage_limit: c.total_usage_limit ?? '',
  stackable_with_item_discount: c.stackable_with_item_discount,
  valid_from: c.valid_from ?? null,
  valid_until: c.valid_until ?? null,
  is_active: c.is_active,
});

const toPayload = (d: CouponOutput): CouponPayload => ({
  ...d,
  code: d.code.toUpperCase(),
  // null clears the value on the server; undefined would leave the old one.
  max_discount_amount: d.discount_type === 'percentage' ? (d.max_discount_amount ?? null) : null,
  total_usage_limit: d.total_usage_limit ?? null,
  applicable_category_ids:
    d.applicable_to === 'specific_categories' ? d.applicable_category_ids : [],
  applicable_item_ids: d.applicable_to === 'specific_items' ? d.applicable_item_ids : [],
});

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiCoupon;
  onSaved: () => void;
};

export function CouponFormDialog({ open, onClose, current, onSaved }: Props) {
  const methods = useForm<CouponInput, unknown, CouponOutput>({
    resolver: zodResolver(CouponSchema),
    defaultValues: EMPTY,
  });

  const [discountType, applicableTo] = useWatch({
    control: methods.control,
    name: ['discount_type', 'applicable_to'],
  });

  // Options for the category/product pickers (loaded once the dialog opens).
  const categories = useApiQuery(open ? 'coupon-categories' : 'closed', () =>
    open ? categoryService.list() : Promise.resolve([])
  );
  const items = useApiQuery(open ? 'coupon-items' : 'closed', () =>
    open
      ? itemService.list({
          limit: 100,
          include_inactive: true,
          sort_by: 'title_name',
          order: 'asc',
        })
      : Promise.resolve(undefined)
  );

  const categoryNames = Object.fromEntries(
    (categories.data ?? []).map((c) => [c._id, c.category_name])
  );
  const itemNames = Object.fromEntries((items.data?.data ?? []).map((i) => [i._id, i.title_name]));

  useEffect(() => {
    if (open) methods.reset(current ? toForm(current) : EMPTY);
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      const payload = toPayload(data);
      if (current) await couponService.update(current._id, payload);
      else await couponService.create(payload);
      toast.success(current ? 'Coupon updated' : 'Coupon created');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  const idPicker = (
    name: string,
    label: string,
    names: Record<string, string>,
    loading: boolean,
    placeholder: string
  ) => (
    <Field.Autocomplete
      name={name}
      label={label}
      placeholder={placeholder}
      multiple
      disableCloseOnSelect
      loading={loading}
      options={Object.keys(names)}
      getOptionLabel={(id: string) => names[id] ?? id}
      isOptionEqualToValue={(option: string, value: string) => option === value}
      sx={fullRowSx}
    />
  );

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={current ? `Edit coupon ${current.code}` : 'New coupon'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
      maxWidth={760}
    >
      <Box sx={formGridSx}>
        <Field.Text
          name="code"
          label="Code"
          placeholder="e.g. DIWALI20"
          slotProps={{ htmlInput: { style: { textTransform: 'uppercase' } } }}
        />
        <Field.Switch name="is_active" label="Active" />
        <Field.Text name="description" label="Description" multiline rows={2} sx={fullRowSx} />

        <SectionTitle>Discount</SectionTitle>

        <Field.RadioGroup
          row
          name="discount_type"
          label="Type"
          options={DISCOUNT_TYPE_OPTIONS}
          sx={fullRowSx}
        />
        <Field.Text
          name="discount_value"
          label="Discount"
          type="number"
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  {discountType === 'percentage' ? '%' : '₹'}
                </InputAdornment>
              ),
            },
          }}
        />
        {discountType === 'percentage' ? (
          <Field.Text
            name="max_discount_amount"
            label="Max discount (₹)"
            type="number"
            helperText="Optional cap"
          />
        ) : (
          <Box />
        )}
        <Field.Text
          name="min_order_value"
          label="Minimum order (₹)"
          type="number"
          helperText="0 = no minimum"
        />
        <Field.Switch
          name="stackable_with_item_discount"
          label="Also apply to items already on sale"
          helperText="Turn off to discount only full-price items (selling price = MRP)"
        />

        <SectionTitle>Applies to</SectionTitle>

        <Field.Select name="applicable_to" label="Applies to" sx={fullRowSx}>
          {APPLICABLE_TO_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Field.Select>

        {applicableTo === 'specific_categories' &&
          idPicker(
            'applicable_category_ids',
            'Categories',
            categoryNames,
            categories.loading,
            'Select categories'
          )}

        {applicableTo === 'specific_items' &&
          idPicker('applicable_item_ids', 'Products', itemNames, items.loading, 'Select products')}

        {idPicker(
          'excluded_item_ids',
          'Excluded products (optional)',
          itemNames,
          items.loading,
          'Never discount these'
        )}

        <SectionTitle>Usage & validity</SectionTitle>

        <Field.Text name="usage_limit_per_user" label="Uses per customer" type="number" />
        <Field.Text
          name="total_usage_limit"
          label="Total uses"
          type="number"
          helperText="Empty = unlimited"
        />
        <Field.DateTimePicker
          name="valid_from"
          label="Valid from"
          slotProps={{ field: { clearable: true }, textField: { helperText: 'Empty = now' } }}
        />
        <Field.DateTimePicker
          name="valid_until"
          label="Valid until"
          slotProps={{
            field: { clearable: true },
            textField: { helperText: 'Empty = never expires' },
          }}
        />

        {current && (
          <Typography variant="body2" sx={{ ...fullRowSx, color: 'text.secondary' }}>
            Used {current.used_count} time{current.used_count === 1 ? '' : 's'}.
          </Typography>
        )}
      </Box>
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ ...fullRowSx, mt: 1 }}>
      <Typography variant="overline" sx={{ color: 'text.secondary' }}>
        {children}
      </Typography>
      <Divider sx={{ borderStyle: 'dashed' }} />
    </Box>
  );
}
