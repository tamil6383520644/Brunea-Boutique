import type { ApiTestimonial } from 'src/admin/services/testimonial-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { testimonialService } from 'src/admin/services/testimonial-service';

import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';

import { zNumber, fullRowSx, FormDialog, formGridSx, zOptionalUrl, ImageUrlField } from '../common';

// ----------------------------------------------------------------------

const TestimonialSchema = z.object({
  customer_name: z.string().trim().min(1, 'Customer name is required').max(100),
  designation: z.string().trim().max(100),
  message: z.string().trim().min(10, 'At least 10 characters').max(1000),
  rating: z.number().int().min(1, 'Pick a rating').max(5),
  image: zOptionalUrl,
  sort_order: zNumber('Display order', { int: true }),
  is_active: z.boolean(),
});

type TestimonialInput = z.input<typeof TestimonialSchema>;
type TestimonialOutput = z.output<typeof TestimonialSchema>;

const EMPTY: TestimonialInput = {
  customer_name: '',
  designation: '',
  message: '',
  rating: 5,
  image: '',
  sort_order: 0,
  is_active: true,
};

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiTestimonial;
  onSaved: () => void;
};

export function TestimonialFormDialog({ open, onClose, current, onSaved }: Props) {
  const methods = useForm<TestimonialInput, unknown, TestimonialOutput>({
    resolver: zodResolver(TestimonialSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    methods.reset(
      current
        ? {
            customer_name: current.customer_name,
            designation: current.designation ?? '',
            message: current.message,
            rating: current.rating,
            image: current.image ?? '',
            sort_order: current.sort_order ?? 0,
            is_active: current.is_active,
          }
        : EMPTY
    );
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      if (current) await testimonialService.update(current._id, data);
      else await testimonialService.create(data);
      toast.success(current ? 'Testimonial updated' : 'Testimonial created');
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
      title={current ? 'Edit testimonial' : 'New testimonial'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
    >
      <Box sx={formGridSx}>
        <Field.Text name="customer_name" label="Customer name" placeholder="e.g. Priya Raman" />
        <Field.Text
          name="designation"
          label="Designation / place"
          placeholder="e.g. Bridal client, Chennai"
        />
        <Field.Text
          name="message"
          label="Testimonial"
          multiline
          rows={4}
          placeholder="What the customer said"
          sx={fullRowSx}
        />
        <Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Rating
          </Typography>
          <Field.Rating name="rating" />
        </Box>
        <Field.Text
          name="sort_order"
          label="Display order"
          type="number"
          helperText="Lower numbers are shown first"
        />
        <ImageUrlField name="image" label="Customer photo (optional)" sx={fullRowSx} />
        <Field.Switch name="is_active" label="Show on website" sx={fullRowSx} />
      </Box>
    </FormDialog>
  );
}
