import type { ApiMaterial } from 'src/admin/services/material-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { materialService } from 'src/admin/services/material-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

import { FormDialog } from '../common';

// ----------------------------------------------------------------------

const MaterialSchema = z.object({
  material_name: z.string().trim().min(1, 'Material name is required'),
});

type MaterialSchemaType = z.infer<typeof MaterialSchema>;

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiMaterial;
  onSaved: () => void;
};

export function MaterialFormDialog({ open, onClose, current, onSaved }: Props) {
  const methods = useForm<MaterialSchemaType>({
    resolver: zodResolver(MaterialSchema),
    defaultValues: { material_name: '' },
  });

  useEffect(() => {
    if (open) methods.reset({ material_name: current?.material_name ?? '' });
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      if (current) await materialService.update(current._id, data);
      else await materialService.create(data);
      toast.success(current ? 'Material updated' : 'Material created');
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
      title={current ? 'Edit material' : 'New material'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
      maxWidth={480}
    >
      <Field.Text name="material_name" label="Material name" placeholder="e.g. Silk" autoFocus />
    </FormDialog>
  );
}
