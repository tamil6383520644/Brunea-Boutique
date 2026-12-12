import type { ApiCategory } from 'src/admin/services/category-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { categoryService } from 'src/admin/services/category-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

import {
  fullRowSx,
  FormDialog,
  formGridSx,
  zOptionalUrl,
  zOptionalSlug,
  ImageUrlField,
} from '../common';

// ----------------------------------------------------------------------

const CategorySchema = z.object({
  category_name: z.string().trim().min(1, 'Category name is required'),
  slug: zOptionalSlug,
  image: zOptionalUrl,
  is_active: z.boolean(),
});

type CategorySchemaType = z.infer<typeof CategorySchema>;

const EMPTY: CategorySchemaType = { category_name: '', slug: '', image: '', is_active: true };

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiCategory;
  onSaved: () => void;
};

export function CategoryFormDialog({ open, onClose, current, onSaved }: Props) {
  const methods = useForm<CategorySchemaType>({
    resolver: zodResolver(CategorySchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    methods.reset(
      current
        ? {
            category_name: current.category_name,
            slug: current.slug,
            image: current.image ?? '',
            is_active: current.is_active,
          }
        : EMPTY
    );
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    // Empty slug lets the backend generate one from the name (create only).
    const payload = { ...data, slug: data.slug || undefined };
    try {
      if (current) await categoryService.update(current._id, payload);
      else await categoryService.create(payload);
      toast.success(current ? 'Category updated' : 'Category created');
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
      title={current ? 'Edit category' : 'New category'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
    >
      <Box sx={formGridSx}>
        <Field.Text name="category_name" label="Category name" placeholder="e.g. Sarees" />
        <Field.Text
          name="slug"
          label="Slug"
          placeholder="auto from name"
          helperText="Used in URLs. Leave empty to generate."
        />
        <ImageUrlField name="image" label="Image" sx={fullRowSx} />
        <Field.Switch name="is_active" label="Active (visible in the shop)" sx={fullRowSx} />
      </Box>
    </FormDialog>
  );
}
