import type { ApiOrder, ApiPayment, OrderStatus, ApiDelivery } from 'src/services/order-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';

import { getErrorMessage } from 'src/lib/api-client';
import {
  humanize,
  orderService,
  canTransition,
  ORDER_STATUSES,
  DELIVERY_STATUSES,
} from 'src/services/order-service';

import { toast } from 'src/components/snackbar';
import { Field } from 'src/components/hook-form';

import { fullRowSx, FormDialog, formGridSx, zOptionalDate } from '../common';

// ----------------------------------------------------------------------

type BaseProps = { open: boolean; onClose: () => void; onDone: () => void };

const STATUS_HINT: Partial<Record<OrderStatus, string>> = {
  cancelled: 'Stock is put back and the coupon is released.',
  returned: 'Stock is put back. Refund the payment separately if needed.',
  shipped: 'The delivery record is marked shipped too.',
  delivered: 'The delivery record is marked delivered and items can be reviewed.',
};

// ----------------------------------------------------------------------

const StatusSchema = z.object({ status: z.string().min(1, 'Choose a status'), note: z.string() });

export function OrderStatusDialog({
  open,
  onClose,
  onDone,
  order,
}: BaseProps & { order: ApiOrder }) {
  const options = ORDER_STATUSES.filter((s) => canTransition(order.order_status, s));

  const methods = useForm<z.infer<typeof StatusSchema>>({
    resolver: zodResolver(StatusSchema),
    defaultValues: { status: '', note: '' },
  });
  const status = methods.watch('status') as OrderStatus | '';

  useEffect(() => {
    if (open) methods.reset({ status: options[0] ?? '', note: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, order.order_status]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      await orderService.updateStatus(
        order._id,
        data.status as OrderStatus,
        data.note || undefined
      );
      toast.success(`Order ${data.status}`);
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={`Change status of ${order.order_number}`}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel="Update status"
      maxWidth={480}
    >
      {options.length ? (
        <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
          <Field.Select name="status" label="New status">
            {options.map((s) => (
              <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>
                {s}
              </MenuItem>
            ))}
          </Field.Select>
          {status && STATUS_HINT[status] && <Alert severity="info">{STATUS_HINT[status]}</Alert>}
          <Field.Text name="note" label="Note (optional)" multiline rows={2} />
        </Box>
      ) : (
        <Alert severity="info">
          This order is {order.order_status}; its status can no longer change.
        </Alert>
      )}
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

const PaymentSchema = z.object({ transaction_ref: z.string() });

export function VerifyPaymentDialog({
  open,
  onClose,
  onDone,
  payment,
  outcome,
}: BaseProps & { payment: ApiPayment; outcome: 'paid' | 'failed' }) {
  const methods = useForm<z.infer<typeof PaymentSchema>>({
    resolver: zodResolver(PaymentSchema),
    defaultValues: { transaction_ref: '' },
  });

  useEffect(() => {
    if (open) methods.reset({ transaction_ref: payment.transaction_ref ?? '' });
  }, [open, payment, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      await orderService.verifyPayment(payment._id, outcome, data.transaction_ref.trim());
      toast.success(outcome === 'paid' ? 'Payment marked as paid' : 'Payment marked as failed');
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={outcome === 'paid' ? 'Mark payment as received' : 'Mark payment as failed'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={outcome === 'paid' ? 'Mark paid' : 'Mark failed'}
      maxWidth={480}
    >
      <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
        {outcome === 'paid' && (
          <Alert severity="info">
            A placed order moves to confirmed when its payment is received.
          </Alert>
        )}
        <Field.Text
          name="transaction_ref"
          label="Transaction reference (optional)"
          placeholder="UPI / bank reference"
        />
      </Box>
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

const RefundSchema = z.object({ note: z.string() });

export function RefundDialog({
  open,
  onClose,
  onDone,
  payment,
}: BaseProps & { payment: ApiPayment }) {
  const methods = useForm<z.infer<typeof RefundSchema>>({
    resolver: zodResolver(RefundSchema),
    defaultValues: { note: '' },
  });

  useEffect(() => {
    if (open) methods.reset({ note: '' });
  }, [open, methods]);

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      await orderService.refundPayment(payment._id, data.note.trim() || undefined);
      toast.success('Payment marked as refunded');
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Refund payment"
      methods={methods}
      onSubmit={onSubmit}
      submitLabel="Mark refunded"
      maxWidth={480}
    >
      <Box sx={{ gap: 3, display: 'flex', flexDirection: 'column' }}>
        <Alert severity="warning">
          This only records the refund. Send the money back to the customer separately.
        </Alert>
        <Field.Text name="note" label="Note (optional)" multiline rows={2} />
      </Box>
    </FormDialog>
  );
}

// ----------------------------------------------------------------------

const DeliverySchema = z.object({
  status: z.enum(DELIVERY_STATUSES),
  courier_name: z.string(),
  tracking_id: z.string(),
  estimated_delivery_date: zOptionalDate,
  location: z.string(),
  note: z.string(),
});

export function DeliveryDialog({
  open,
  onClose,
  onDone,
  orderId,
  delivery,
}: BaseProps & { orderId: string; delivery: ApiDelivery }) {
  const methods = useForm<z.infer<typeof DeliverySchema>>({
    resolver: zodResolver(DeliverySchema),
    defaultValues: {
      status: 'pending',
      courier_name: '',
      tracking_id: '',
      estimated_delivery_date: null,
      location: '',
      note: '',
    },
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    methods.reset({
      status: delivery.status,
      courier_name: delivery.courier_name ?? '',
      tracking_id: delivery.tracking_id ?? '',
      estimated_delivery_date: delivery.estimated_delivery_date ?? null,
      location: '',
      note: '',
    });
  }, [open, delivery, methods]);

  // const onSubmit = methods.handleSubmit(async (data) => {
  //   try {
  //     await orderService.updateDelivery(orderId, {
  //       status: data.status,
  //       courier_name: data.courier_name.trim(),
  //       tracking_id: data.tracking_id.trim(),
  //       estimated_delivery_date: data.estimated_delivery_date,
  //       location: data.location.trim() || undefined,
  //       note: data.note.trim() || undefined,
  //     });
  //     toast.success('Delivery updated');
  //     onDone();
  //     onClose();
  //   } catch (error) {
  //     toast.error(getErrorMessage(error));
  //   }
  // });

  const onSubmit = methods.handleSubmit(async (data) => {
    try {
      await orderService.updateDelivery(orderId, {
        status: data.status,
        courier_name: data.courier_name.trim(),
        tracking_id: data.tracking_id.trim(),
        estimated_delivery_date: data.estimated_delivery_date,
        location: data.location.trim() || undefined,
        note: data.note.trim() || undefined,
      });

      toast.success('Delivery updated');

      onDone();
      onClose();

      // Navigate only when delivery changes to packed
      if (delivery.status !== 'packed' && data.status === 'packed') {
        navigate(`/orders/${orderId}/invoice`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title="Update delivery"
      methods={methods}
      onSubmit={onSubmit}
      submitLabel="Save"
      maxWidth={640}
    >
      <Box sx={formGridSx}>
        <Field.Select
          name="status"
          label="Delivery status"
          helperText="Packed, shipped and delivered also move the order forward"
          sx={fullRowSx}
        >
          {DELIVERY_STATUSES.map((s) => (
            <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>
              {humanize(s)}
            </MenuItem>
          ))}
        </Field.Select>
        <Field.Text name="courier_name" label="Courier" placeholder="e.g. DTDC" />
        <Field.Text name="tracking_id" label="Tracking number" />
        <Field.DatePicker
          name="estimated_delivery_date"
          label="Expected delivery"
          slotProps={{ field: { clearable: true } }}
        />
        <Field.Text
          name="location"
          label="Current location (optional)"
          placeholder="e.g. Chennai hub"
        />
        <Field.Text name="note" label="Note for the order history (optional)" sx={fullRowSx} />
      </Box>
    </FormDialog>
  );
}
