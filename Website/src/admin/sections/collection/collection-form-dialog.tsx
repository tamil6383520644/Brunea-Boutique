import type { ApiCollection } from 'src/admin/services/collection-service';

import * as z from 'zod';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';

import { fIsAfter } from 'src/admin/utils/format-time';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { collectionService } from 'src/admin/services/collection-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

import {
  fullRowSx,
  FormDialog,
  formGridSx,
  zOptionalUrl,
  zOptionalDate,
  zOptionalSlug,
  ImageUrlField,
} from '../common';

// ----------------------------------------------------------------------

const CollectionSchema = z
  .object({
    collection_name: z.string().trim().min(1, 'Collection name is required'),
    slug: zOptionalSlug,
    banner_image: zOptionalUrl,
    start_date: zOptionalDate,
    end_date: zOptionalDate,
    is_active: z.boolean(),
  })
  .refine((data) => !fIsAfter(data.start_date, data.end_date), {
    path: ['end_date'],
    message: 'End date must be after the start date',
  });

type CollectionSchemaType = z.infer<typeof CollectionSchema>;

const EMPTY: CollectionSchemaType = {
  collection_name: '',
  slug: '',
  banner_image: '',
  start_date: null,
  end_date: null,
  is_active: true,
};

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiCollection;
  onSaved: () => void;
};

export function CollectionFormDialog({ open, onClose, current, onSaved }: Props) {
  const methods = useForm<CollectionSchemaType>({
    resolver: zodResolver(CollectionSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    methods.reset(
      current
        ? {
            collection_name: current.collection_name,
            slug: current.slug,
            banner_image: current.banner_image ?? '',
            start_date: current.start_date ?? null,
            end_date: current.end_date ?? null,
            is_active: current.is_active,
          }
        : EMPTY
    );
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    const payload = {
      ...data,
      slug: data.slug || undefined,
      // Whole days: live from the start of the start date until the end of the end date.
      start_date: data.start_date ? dayjs(data.start_date).startOf('day').toISOString() : null,
      end_date: data.end_date ? dayjs(data.end_date).endOf('day').toISOString() : null,
    };
    try {
      if (current) await collectionService.update(current._id, payload);
      else await collectionService.create(payload);
      toast.success(current ? 'Collection updated' : 'Collection created');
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
      title={current ? 'Edit collection' : 'New collection'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
    >
      <Box sx={formGridSx}>
        <Field.Text name="collection_name" label="Collection name" placeholder="e.g. Bridal" />
        <Field.Text
          name="slug"
          label="Slug"
          placeholder="auto from name"
          helperText="Used in URLs. Leave empty to generate."
        />
        <ImageUrlField name="banner_image" label="Banner image" sx={fullRowSx} />

        <Field.DatePicker
          name="start_date"
          label="Start date"
          slotProps={{
            field: { clearable: true },
            textField: { helperText: 'Empty = starts now' },
          }}
        />
        <Field.DatePicker
          name="end_date"
          label="End date"
          slotProps={{ field: { clearable: true }, textField: { helperText: 'Empty = no end' } }}
        />

        <Field.Switch name="is_active" label="Active" sx={fullRowSx} />
      </Box>
    </FormDialog>
  );
}
