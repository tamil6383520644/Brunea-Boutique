import type {
  ApiOrder,
  ApiPayment,
  ApiDelivery,
  OrderStatus,
  ApiHistoryEntry,
} from 'src/admin/services/order-service';

import { useState } from 'react';
import { useParams } from 'react-router';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Timeline from '@mui/lab/Timeline';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TimelineDot from '@mui/lab/TimelineDot';
import TextField from '@mui/material/TextField';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import CircularProgress from '@mui/material/CircularProgress';
import TimelineItem, { timelineItemClasses } from '@mui/lab/TimelineItem';

import { RouterLink } from 'src/admin/routes/components';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fCurrency } from 'src/admin/utils/format-number';
import { fDate, fDateTime } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import { getErrorMessage } from 'src/admin/lib/api-client';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import {
  humanize,
  orderService,
  canTransition,
  orderCustomer,
  ORDER_STATUSES,
  PAYMENT_MODE_LABEL,
  ORDER_STATUS_COLOR,
  PAYMENT_STATUS_COLOR,
} from 'src/admin/services/order-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { Iconify } from 'src/admin/components/iconify';
import { Scrollbar } from 'src/admin/components/scrollbar';
import { CustomBreadcrumbs } from 'src/admin/components/custom-breadcrumbs';

import {
  RefundDialog,
  DeliveryDialog,
  OrderStatusDialog,
  VerifyPaymentDialog,
} from '../order-dialogs';

// ----------------------------------------------------------------------

export function OrderDetailsView() {
  const { id = '' } = useParams();

  const order = useApiQuery(`order:${id}`, () => orderService.get(id));
  const history = useApiQuery(`order-history:${id}`, () => orderService.history(id));

  const reload = () => {
    order.reload();
    history.reload();
  };

  if (order.error) {
    return (
      <DashboardContent>
        <Alert severity="error" sx={{ mb: 3 }}>
          {order.error}
        </Alert>
        <Button
          component={RouterLink}
          href="/orders"
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
        >
          Back to orders
        </Button>
      </DashboardContent>
    );
  }

  if (!order.data) {
    return (
      <DashboardContent sx={{ alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </DashboardContent>
    );
  }

  return <OrderDetails order={order.data} history={history.data ?? []} onChanged={reload} />;
}

// ----------------------------------------------------------------------

type DetailsProps = { order: ApiOrder; history: ApiHistoryEntry[]; onChanged: () => void };

function OrderDetails({ order, history, onChanged }: DetailsProps) {
  const statusDialog = useBoolean();
  const canChange = ORDER_STATUSES.some((s) => canTransition(order.order_status, s));

  const payment = typeof order.payment_id === 'object' ? order.payment_id : null;
  const delivery = typeof order.delivery_id === 'object' ? order.delivery_id : null;

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={order.order_number}
        links={[
          { name: 'Dashboard', href: '/' },
          { name: 'Orders', href: '/orders' },
          { name: order.order_number },
        ]}
        action={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Label
              variant="soft"
              color={ORDER_STATUS_COLOR[order.order_status]}
              sx={{ textTransform: 'capitalize', height: 32, px: 1.5, fontSize: 14 }}
            >
              {order.order_status}
            </Label>
            <Button
              variant="contained"
              disabled={!canChange}
              startIcon={<Iconify icon="solar:pen-bold" />}
              onClick={statusDialog.onTrue}
            >
              Change status
            </Button>
          </Stack>
        }
        sx={{ mb: 1 }}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: { xs: 3, md: 5 } }}>
        Placed {fDateTime(order.createdAt)}
        {order.legacy_order_number && ` · previously ${order.legacy_order_number}`}
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            <ItemsCard order={order} />
            <HistoryCard order={order} history={history} onChanged={onChanged} />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={3}>
            <CustomerCard order={order} />
            <PaymentCard payment={payment} onChanged={onChanged} />
            <DeliveryCard order={order} delivery={delivery} onChanged={onChanged} />
          </Stack>
        </Grid>
      </Grid>

      <OrderStatusDialog
        open={statusDialog.value}
        onClose={statusDialog.onFalse}
        onDone={onChanged}
        order={order}
      />
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------

function ItemsCard({ order }: { order: ApiOrder }) {
  const taxOf = (line: ApiOrder['items'][number]) => line.cgst_amt + line.sgst_amt + line.igst_amt;
  const interstate = order.items.some((l) => l.igst_amt > 0);

  const summary: [string, string, boolean?][] = [
    ['Items subtotal', fCurrency(order.items_subtotal)],
    ...(order.coupon_discount_amount
      ? [
          [
            `Coupon ${order.coupon_code ?? ''}`.trim(),
            `− ${fCurrency(order.coupon_discount_amount)}`,
          ] as [string, string],
        ]
      : []),
    ['Shipping', order.shipping_fee ? fCurrency(order.shipping_fee) : 'Free'],
    [`GST included (${interstate ? 'IGST' : 'CGST + SGST'})`, fCurrency(order.total_tax_amount)],
    ['Total', fCurrency(order.grand_total), true],
  ];

  return (
    <Card>
      <CardHeader
        title="Items"
        subheader={`${order.items.reduce((n, l) => n + l.qty, 0)} pieces`}
      />
      <Scrollbar>
        <Table sx={{ minWidth: 640, mt: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell align="center">Qty</TableCell>
              <TableCell align="right">Price</TableCell>
              <TableCell align="right">GST</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {order.items.map((line) => (
              <TableRow key={line._id}>
                <TableCell>
                  <Box sx={{ gap: 2, display: 'flex', alignItems: 'center' }}>
                    <Avatar
                      variant="rounded"
                      src={mediaUrl(line.image)}
                      alt={line.title_name}
                      sx={{ width: 56, height: 56, flexShrink: 0 }}
                    >
                      <Iconify icon="solar:gallery-wide-bold" width={22} />
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Link
                        component={RouterLink}
                        href={`/products/${line.item_id}`}
                        variant="subtitle2"
                        color="inherit"
                      >
                        {line.title_name}
                      </Link>
                      <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                        {[line.color, line.size].filter(Boolean).join(' · ') || '—'}
                        {line.delivered && ' · delivered'}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell align="center">{line.qty}</TableCell>
                <TableCell align="right">
                  {fCurrency(line.selling_price_at_order)}
                  {!!line.mrp_at_order && line.mrp_at_order > line.selling_price_at_order && (
                    <Typography
                      variant="caption"
                      component="div"
                      sx={{ color: 'text.disabled', textDecoration: 'line-through' }}
                    >
                      {fCurrency(line.mrp_at_order)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  {fCurrency(taxOf(line))}
                  {line.tax_rate !== undefined && (
                    <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                      {line.tax_rate}%
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">{fCurrency(line.line_subtotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Scrollbar>

      <Stack spacing={1.5} sx={{ p: 3, ml: 'auto', width: { xs: 1, sm: 360 } }}>
        {summary.map(([label, value, strong]) => (
          <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography
              variant={strong ? 'subtitle1' : 'body2'}
              sx={{ color: strong ? 'text.primary' : 'text.secondary' }}
            >
              {label}
            </Typography>
            <Typography variant={strong ? 'subtitle1' : 'body2'}>{value}</Typography>
          </Box>
        ))}
      </Stack>
    </Card>
  );
}

// ----------------------------------------------------------------------

function CustomerCard({ order }: { order: ApiOrder }) {
  const customer = orderCustomer(order);
  const a = order.shipping_address;

  return (
    <Card>
      <CardHeader title="Customer" />
      <Stack spacing={1} sx={{ p: 3, typography: 'body2' }}>
        {customer ? (
          <>
            <Link component={RouterLink} href={`/customers/${customer._id}`} variant="subtitle2">
              {customer.customer_name}
            </Link>
            <InfoLine icon="solar:letter-bold" text={customer.customer_email} />
            <InfoLine icon="solar:phone-bold" text={customer.customer_number} />
          </>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.disabled' }}>
            Deleted customer
          </Typography>
        )}
      </Stack>

      <Divider sx={{ borderStyle: 'dashed' }} />

      <CardHeader title="Ship to" sx={{ pt: 2 }} />
      <Stack spacing={0.5} sx={{ p: 3, pt: 1.5, typography: 'body2' }}>
        <Typography variant="subtitle2">
          {a.name}
          {a.label && (
            <Label sx={{ ml: 1 }} color="default">
              {a.label}
            </Label>
          )}
        </Typography>
        <span>{a.line1}</span>
        {a.line2 && <span>{a.line2}</span>}
        <span>
          {a.city}, {a.state} {a.pincode}
        </span>
        {a.country && <span>{a.country}</span>}
        <InfoLine icon="solar:phone-bold" text={a.phone} />
      </Stack>
    </Card>
  );
}

function InfoLine({
  icon,
  text,
}: {
  icon: 'solar:letter-bold' | 'solar:phone-bold';
  text: string;
}) {
  return (
    <Box sx={{ gap: 1, display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
      <Iconify icon={icon} width={16} />
      <Typography variant="body2" noWrap>
        {text}
      </Typography>
    </Box>
  );
}

// ----------------------------------------------------------------------

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ gap: 2, display: 'flex', justifyContent: 'space-between', typography: 'body2' }}>
      <Box component="span" sx={{ color: 'text.secondary', flexShrink: 0 }}>
        {label}
      </Box>
      <Box component="span" sx={{ textAlign: 'right', wordBreak: 'break-word' }}>
        {children}
      </Box>
    </Box>
  );
}

function PaymentCard({
  payment,
  onChanged,
}: {
  payment: ApiPayment | null;
  onChanged: () => void;
}) {
  const [verify, setVerify] = useState<'paid' | 'failed' | null>(null);
  const refund = useBoolean();

  return (
    <Card>
      <CardHeader title="Payment" />
      {payment ? (
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Row label="Status">
            <Label
              color={PAYMENT_STATUS_COLOR[payment.status]}
              sx={{ textTransform: 'capitalize' }}
            >
              {payment.status}
            </Label>
          </Row>
          <Row label="Method">{PAYMENT_MODE_LABEL[payment.mode_of_payment]}</Row>
          <Row label="Amount">{fCurrency(payment.amount)}</Row>
          <Row label="Reference">{payment.transaction_ref || '—'}</Row>
          {payment.paid_at && <Row label="Paid on">{fDateTime(payment.paid_at)}</Row>}

          {payment.status === 'pending' && (
            <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
              <Button
                fullWidth
                variant="contained"
                color="success"
                onClick={() => setVerify('paid')}
              >
                Mark paid
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="error"
                onClick={() => setVerify('failed')}
              >
                Mark failed
              </Button>
            </Stack>
          )}
          {payment.status === 'paid' && (
            <Button variant="outlined" color="inherit" onClick={refund.onTrue} sx={{ mt: 1 }}>
              Refund
            </Button>
          )}

          <VerifyPaymentDialog
            open={!!verify}
            onClose={() => setVerify(null)}
            onDone={onChanged}
            payment={payment}
            outcome={verify ?? 'paid'}
          />
          <RefundDialog
            open={refund.value}
            onClose={refund.onFalse}
            onDone={onChanged}
            payment={payment}
          />
        </Stack>
      ) : (
        <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
          No payment recorded.
        </Typography>
      )}
    </Card>
  );
}

// ----------------------------------------------------------------------

function DeliveryCard({
  order,
  delivery,
  onChanged,
}: {
  order: ApiOrder;
  delivery: ApiDelivery | null;
  onChanged: () => void;
}) {
  const dialog = useBoolean();
  const closed = order.order_status === 'cancelled' || order.order_status === 'returned';

  return (
    <Card>
      <CardHeader
        title="Delivery"
        action={
          delivery && (
            <Button
              size="small"
              disabled={closed}
              startIcon={<Iconify icon="solar:pen-bold" />}
              onClick={dialog.onTrue}
            >
              Update
            </Button>
          )
        }
      />
      {delivery ? (
        <Stack spacing={1.5} sx={{ p: 3 }}>
          <Row label="Status">
            <Label
              color={
                delivery.status === 'delivered'
                  ? 'success'
                  : delivery.status === 'failed'
                    ? 'error'
                    : 'info'
              }
              sx={{ textTransform: 'capitalize' }}
            >
              {humanize(delivery.status)}
            </Label>
          </Row>
          <Row label="Courier">{delivery.courier_name || '—'}</Row>
          <Row label="Tracking no.">{delivery.tracking_id || '—'}</Row>
          <Row label="Expected">
            {delivery.estimated_delivery_date ? fDate(delivery.estimated_delivery_date) : '—'}
          </Row>
          {delivery.delivered_at && <Row label="Delivered">{fDateTime(delivery.delivered_at)}</Row>}

          {!!delivery.status_updates.length && (
            <Box sx={{ pt: 1 }}>
              <Typography variant="overline" sx={{ color: 'text.secondary' }}>
                Tracking updates
              </Typography>
              <Stack spacing={1} sx={{ mt: 1 }}>
                {[...delivery.status_updates].reverse().map((u, i) => (
                  <Box key={i} sx={{ typography: 'body2' }}>
                    <Box
                      component="span"
                      sx={{ textTransform: 'capitalize', fontWeight: 'fontWeightMedium' }}
                    >
                      {humanize(u.status)}
                    </Box>
                    {u.location && ` · ${u.location}`}
                    <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }}>
                      {fDateTime(u.updated_at)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          <DeliveryDialog
            open={dialog.value}
            onClose={dialog.onFalse}
            onDone={onChanged}
            orderId={order._id}
            delivery={delivery}
          />
        </Stack>
      ) : (
        <Typography variant="body2" sx={{ p: 3, color: 'text.secondary' }}>
          No delivery record.
        </Typography>
      )}
    </Card>
  );
}

// ----------------------------------------------------------------------

function HistoryCard({
  order,
  history,
  onChanged,
}: {
  order: ApiOrder;
  history: ApiHistoryEntry[];
  onChanged: () => void;
}) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const addNote = async () => {
    if (!note.trim()) return;
    setSaving(true);
    try {
      await orderService.addNote(order._id, order.order_status, note.trim());
      setNote('');
      toast.success('Note added');
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const newestFirst = [...history].reverse();

  return (
    <Card>
      <CardHeader title="History" />

      <Box sx={{ px: 3, pt: 2, gap: 1, display: 'flex', alignItems: 'flex-start' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Add a note to this order (e.g. customer called)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addNote();
            }
          }}
        />
        <Button
          variant="outlined"
          color="inherit"
          loading={saving}
          disabled={!note.trim()}
          onClick={addNote}
        >
          Add
        </Button>
      </Box>

      <Timeline
        sx={{
          m: 0,
          p: 3,
          [`& .${timelineItemClasses.root}:before`]: { flex: 0, padding: 0 },
        }}
      >
        {newestFirst.map((entry, index) => (
          <TimelineItem key={entry._id}>
            <TimelineSeparator>
              <TimelineDot
                color={
                  (ORDER_STATUSES as readonly string[]).includes(entry.status)
                    ? dotColor(entry.status as OrderStatus)
                    : 'grey'
                }
              />
              {index < newestFirst.length - 1 && <TimelineConnector />}
            </TimelineSeparator>
            <TimelineContent>
              <Typography variant="subtitle2" sx={{ textTransform: 'capitalize' }}>
                {entry.status}
              </Typography>
              {entry.note && (
                <Typography variant="body2" sx={{ mt: 0.25 }}>
                  {entry.note}
                </Typography>
              )}
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {fDateTime(entry.updated_at)}
                {entry.updated_by?.name ? ` · ${entry.updated_by.name}` : ' · customer / system'}
              </Typography>
            </TimelineContent>
          </TimelineItem>
        ))}
        {!history.length && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            No history yet.
          </Typography>
        )}
      </Timeline>
    </Card>
  );
}

function dotColor(status: OrderStatus) {
  const color = ORDER_STATUS_COLOR[status];
  return color === 'default' ? 'grey' : color;
}
