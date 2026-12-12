import type { ApiReview, ReviewStatus } from 'src/admin/services/review-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { useBoolean } from 'minimal-shared/hooks';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Rating from '@mui/material/Rating';
import Typography from '@mui/material/Typography';

import { fDate } from 'src/admin/utils/format-time';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { reviewService, REVIEW_STATUS_COLOR } from 'src/admin/services/review-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { Field } from 'src/admin/components/hook-form';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  CrudTable,
  FormDialog,
  ActionIcon,
  toastError,
  ListToolbar,
  ProductCell,
  CustomerCell,
  OptionFilter,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string; rating: string };

const DEFAULTS: Filters = { search: '', status: ALL, rating: ALL, startDate: null, endDate: null };

const STATUS_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const RATING_OPTIONS = [
  { value: ALL, label: 'All' },
  ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? 's' : ''}` })),
];

type Props = {
  customerId?: string;
  /** Only this product's reviews (product page); hides the product column. */
  itemId?: string;
  /** Called after a review is approved, rejected or deleted (ratings may change). */
  onChanged?: () => void;
  /** Status filter to open with (e.g. from a dashboard link). */
  initialStatus?: string;
};

/** Moderation: approve / reject (only approved reviews show in the shop and count in ratings), reply, delete. */
export function ReviewList({ customerId, itemId, initialStatus, onChanged }: Props) {
  const drawer = useBoolean();
  const [replyTo, setReplyTo] = useState<ApiReview | null>(null);
  const [busyId, setBusyId] = useState('');

  const list = useServerList<ApiReview, Filters>({
    defaults: {
      ...DEFAULTS,
      status: STATUS_OPTIONS.some((o) => o.value === initialStatus) ? initialStatus! : ALL,
    },
    fetch: reviewService.list,
    toParams: (f) => ({
      status: f.status === ALL ? undefined : f.status,
      rating: f.rating === ALL ? undefined : Number(f.rating),
      customer_id: customerId,
      item_id: itemId,
    }),
  });
  const { table, filters: f, update, reset } = list;

  const setStatus = async (row: ApiReview, status: ReviewStatus) => {
    setBusyId(row._id);
    try {
      await reviewService.setStatus(row._id, status);
      toast.success(`Review ${status}`);
      list.reload();
      onChanged?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (row: ApiReview) => {
    try {
      const res = await reviewService.remove(row._id);
      toast.success(res.message);
      list.reload();
      onChanged?.();
    } catch (error) {
      toastError(error);
    }
  };

  const columns: CrudColumn<ApiReview>[] = [
    ...(itemId
      ? []
      : [
          {
            id: 'item',
            label: 'Product',
            width: 220,
            sortable: false,
            render: (row: ApiReview) => (
              <ProductCell
                product={row.item_id}
                caption={[row.color, row.size].filter(Boolean).join(' · ') || undefined}
              />
            ),
          },
        ]),
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            width: 200,
            sortable: false,
            render: (row: ApiReview) => <CustomerCell customer={row.customer_id} />,
          },
        ]),
    {
      id: 'rating',
      label: 'Rating',
      width: 130,
      render: (row) => <Rating value={row.rating} readOnly size="small" />,
    },
    {
      id: 'comment',
      label: 'Review',
      sortable: false,
      render: (row) => (
        <Box sx={{ maxWidth: 420 }}>
          {row.title && <Typography variant="subtitle2">{row.title}</Typography>}
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {row.comment}
          </Typography>
          {!!row.images.length && (
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              {row.images.length} photo{row.images.length > 1 ? 's' : ''}
            </Typography>
          )}
          {row.admin_reply && (
            <Typography
              variant="caption"
              component="div"
              sx={{
                mt: 0.5,
                pl: 1,
                borderLeft: (theme) => `2px solid ${theme.vars.palette.primary.main}`,
              }}
            >
              <strong>Reply:</strong> {row.admin_reply}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      width: 110,
      render: (row) => (
        <Label color={REVIEW_STATUS_COLOR[row.status]} sx={{ textTransform: 'capitalize' }}>
          {row.status}
        </Label>
      ),
    },
    { id: 'createdAt', label: 'Date', width: 120, render: (row) => fDate(row.createdAt) },
  ];

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...(f.rating !== ALL
      ? [{ label: 'Rating:', value: `${f.rating} stars`, onRemove: () => update({ rating: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Date:'),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search review text..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.status !== ALL || f.rating !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ status: ALL, rating: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <OptionFilter
              label="Rating"
              value={f.rating}
              options={RATING_OPTIONS}
              onChange={(rating) => update({ rating })}
            />
            <DateRangeFilter
              label="Date"
              startDate={f.startDate}
              endDate={f.endDate}
              onChange={update}
            />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => `this ${row.rating}-star review`}
          rowActions={(row) => (
            <>
              <ActionIcon
                title="Approve"
                icon="solar:check-circle-bold"
                color="success"
                disabled={row.status === 'approved' || busyId === row._id}
                onClick={() => setStatus(row, 'approved')}
              />
              <ActionIcon
                title="Reject (hide from shop)"
                icon="solar:forbidden-circle-bold"
                color="warning"
                disabled={row.status === 'rejected' || busyId === row._id}
                onClick={() => setStatus(row, 'rejected')}
              />
              <ActionIcon
                title={row.admin_reply ? 'Edit reply' : 'Reply'}
                icon="solar:reply-bold"
                onClick={() => setReplyTo(row)}
              />
            </>
          )}
          onDelete={handleDelete}
          deleteHint="The product's rating is recalculated."
          minWidth={1100}
        />
      </Card>

      <ReplyDialog review={replyTo} onClose={() => setReplyTo(null)} onDone={list.reload} />
    </>
  );
}

// ----------------------------------------------------------------------

const ReplySchema = z.object({
  admin_reply: z.string().max(1000, 'Keep it under 1000 characters'),
});

function ReplyDialog({
  review,
  onClose,
  onDone,
}: {
  review: ApiReview | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const methods = useForm<z.infer<typeof ReplySchema>>({
    resolver: zodResolver(ReplySchema),
    defaultValues: { admin_reply: '' },
  });

  useEffect(() => {
    if (review) methods.reset({ admin_reply: review.admin_reply ?? '' });
  }, [review, methods]);

  const onSubmit = methods.handleSubmit(async ({ admin_reply }) => {
    if (!review) return;
    try {
      await reviewService.reply(review._id, admin_reply.trim());
      toast.success(admin_reply.trim() ? 'Reply saved' : 'Reply removed');
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  return (
    <FormDialog
      open={!!review}
      onClose={onClose}
      title="Reply to review"
      methods={methods}
      onSubmit={onSubmit}
      submitLabel="Save reply"
    >
      {review && (
        <Box sx={{ mb: 3, p: 2, borderRadius: 1, bgcolor: 'background.neutral' }}>
          <Rating value={review.rating} readOnly size="small" />
          {review.title && <Typography variant="subtitle2">{review.title}</Typography>}
          <Typography variant="body2">{review.comment}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {review.customer_id?.customer_name} · {review.item_id?.title_name}
          </Typography>
        </Box>
      )}
      <Field.Text
        name="admin_reply"
        label="Your reply (shown under the review)"
        multiline
        rows={4}
        helperText="Leave empty to remove the reply."
      />
    </FormDialog>
  );
}
