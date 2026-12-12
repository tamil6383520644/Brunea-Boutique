import type { ApiCustomer } from 'src/admin/services/customer-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { useRouter } from 'src/admin/routes/hooks';

import { fDate } from 'src/admin/utils/format-time';
import { fCurrency } from 'src/admin/utils/format-number';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { customerService } from 'src/admin/services/customer-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { Iconify } from 'src/admin/components/iconify';
import { ConfirmDialog } from 'src/admin/components/custom-dialog';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  CrudTable,
  ActionIcon,
  ListToolbar,
  CustomerCell,
  OptionFilter,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string };

const DEFAULTS: Filters = { search: '', status: ALL, startDate: null, endDate: null };

const STATUS_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'blocked', label: 'Blocked' },
];

const COLUMNS: CrudColumn<ApiCustomer>[] = [
  {
    id: 'customer_name',
    label: 'Customer',
    render: (row) => <CustomerCell customer={row} />,
  },
  { id: 'customer_number', label: 'Mobile', width: 140, render: (row) => row.customer_number },
  {
    id: 'orders_count',
    label: 'Orders',
    width: 90,
    align: 'center',
    sortable: false,
    render: (row) => row.orders_count,
  },
  {
    id: 'total_spent',
    label: 'Spent',
    width: 130,
    sortable: false,
    render: (row) => (
      <Box>
        <Typography variant="subtitle2">{fCurrency(row.total_spent)}</Typography>
        {row.last_order_at && (
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            last {fDate(row.last_order_at)}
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
      <Label color={row.status ? 'success' : 'error'}>{row.status ? 'Active' : 'Blocked'}</Label>
    ),
  },
  { id: 'createdAt', label: 'Joined', width: 130, render: (row) => fDate(row.createdAt) },
];

export function CustomerList() {
  const router = useRouter();
  const drawer = useBoolean();

  const list = useServerList<ApiCustomer, Filters>({
    defaults: DEFAULTS,
    fetch: customerService.list,
    toParams: (f) => ({ status: f.status === ALL ? undefined : f.status === 'active' }),
  });
  const { table, filters: f, update, reset } = list;

  const [toggle, setToggle] = useState<ApiCustomer | null>(null);

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Joined:'),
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
          placeholder="Search name, email or mobile..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.status !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ status: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <DateRangeFilter
              label="Joined"
              startDate={f.startDate}
              endDate={f.endDate}
              onChange={update}
            />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={COLUMNS}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.customer_name}
          rowActions={(row) => (
            <>
              <ActionIcon
                title="View customer"
                icon="solar:eye-bold"
                onClick={() => router.push(`/customers/${row._id}`)}
              />
              <ActionIcon
                title={row.status ? 'Block' : 'Unblock'}
                icon={row.status ? 'solar:forbidden-circle-bold' : 'solar:shield-check-bold'}
                color={row.status ? 'error' : 'success'}
                onClick={() => setToggle(row)}
              />
            </>
          )}
          minWidth={950}
        />
      </Card>

      <BlockDialog customer={toggle} onClose={() => setToggle(null)} onDone={list.reload} />
    </>
  );
}

// ----------------------------------------------------------------------

/** Confirm blocking / unblocking a customer. */
export function BlockDialog({
  customer,
  onClose,
  onDone,
}: {
  customer: Pick<ApiCustomer, '_id' | 'customer_name' | 'status'> | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const blocking = !!customer?.status;

  const confirm = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      await customerService.setStatus(customer._id, !customer.status);
      toast.success(blocking ? 'Customer blocked' : 'Customer unblocked');
      onDone();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog
      open={!!customer}
      onClose={() => !saving && onClose()}
      title={blocking ? 'Block customer' : 'Unblock customer'}
      content={
        <>
          {blocking ? 'Block' : 'Unblock'} <strong>{customer?.customer_name}</strong>?
          <Box component="span" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
            {blocking
              ? 'They will be signed out and cannot sign in or place orders. Existing orders are not affected.'
              : 'They will be able to sign in and order again.'}
          </Box>
        </>
      }
      action={
        <Button
          variant="contained"
          color={blocking ? 'error' : 'success'}
          loading={saving}
          startIcon={
            <Iconify icon={blocking ? 'solar:forbidden-circle-bold' : 'solar:shield-check-bold'} />
          }
          onClick={confirm}
        >
          {blocking ? 'Block' : 'Unblock'}
        </Button>
      }
    />
  );
}
