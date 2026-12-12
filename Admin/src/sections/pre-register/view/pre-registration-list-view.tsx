import type { CrudColumn, ListFilters, ActiveFilter } from 'src/sections/common';
import type { ApiPreRegistration, PreRegistrationStatus } from 'src/services/pre-register-service';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useBoolean } from 'minimal-shared/hooks';

import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { useApiQuery } from 'src/hooks/use-api-query';

import { fCurrency } from 'src/utils/format-number';
import { fDate, fTime } from 'src/utils/format-time';

import { getErrorMessage } from 'src/lib/api-client';
import { DashboardContent } from 'src/layouts/dashboard';
import {
  NEXT_STATUSES,
  preRegisterCover,
  preRegisterService,
  PRE_REGISTRATION_STATUSES,
} from 'src/services/pre-register-service';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { FiltersDrawer } from 'src/components/filters-drawer';

import {
  ALL,
  CrudTable,
  ActionIcon,
  ListHeader,
  ProductCell,
  ListToolbar,
  CustomerCell,
  SelectFilter,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string; item: string };

const statusInfo = (status: PreRegistrationStatus) =>
  PRE_REGISTRATION_STATUSES.find((s) => s.value === status)!;

const COLUMNS: CrudColumn<ApiPreRegistration>[] = [
  {
    id: 'contact_name',
    label: 'Customer',
    width: 240,
    render: (row) => (
      <Box>
        <CustomerCell customer={row.customer_id} />
        <Typography variant="caption" sx={{ color: 'text.secondary', pl: 6 }}>
          {row.contact_mobile}
        </Typography>
      </Box>
    ),
  },
  {
    id: 'title_name',
    label: 'Item',
    render: (row) => (
      <Box>
        <ProductCell
          product={{ _id: row.item_id?._id ?? row._id, title_name: row.title_name }}
          image={preRegisterCover(row.item_id, row.color)}
          caption={
            [row.color, row.size && `Size ${row.size}`].filter(Boolean).join(' · ') || undefined
          }
        />
        {row.notes && (
          <Typography
            variant="caption"
            component="div"
            sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 280 }}
          >
            “{row.notes}”
          </Typography>
        )}
      </Box>
    ),
  },
  { id: 'qty', label: 'Qty', width: 70, align: 'center', render: (row) => row.qty },
  {
    id: 'price',
    label: 'Amount',
    width: 110,
    sortable: false,
    render: (row) => fCurrency(row.price * row.qty),
  },
  {
    id: 'status',
    label: 'Status',
    width: 140,
    render: (row) => {
      const s = statusInfo(row.status);
      return <Label color={s.color}>{s.label}</Label>;
    },
  },
  {
    id: 'createdAt',
    label: 'Registered',
    width: 130,
    render: (row) => (
      <Box>
        <Typography variant="body2">{fDate(row.createdAt)}</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {fTime(row.createdAt)}
        </Typography>
      </Box>
    ),
  },
];

// ----------------------------------------------------------------------

function StatusDialog({
  current,
  onClose,
  onSaved,
}: {
  current: ApiPreRegistration | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<PreRegistrationStatus>('pending');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!current) return;
    setStatus(current.status);
    setNote(current.staff_note ?? '');
  }, [current]);

  if (!current) return null;
  const choices = [current.status, ...NEXT_STATUSES[current.status]];

  const save = async () => {
    setSaving(true);
    try {
      await preRegisterService.updateRegistration(current._id, {
        status: status !== current.status ? status : undefined,
        staff_note: note,
      });
      toast.success('Pre-registration updated');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog fullWidth maxWidth="xs" open onClose={onClose}>
      <DialogTitle>Update pre-registration</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2.5 }}>
          {current.contact_name} · {current.qty} × {current.title_name}
          {(current.color || current.size) &&
            ` (${[current.color, current.size].filter(Boolean).join(' / ')})`}
        </Typography>
        <TextField
          select
          fullWidth
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as PreRegistrationStatus)}
          disabled={choices.length === 1}
          helperText={
            status === 'cancelled' && current.status !== 'cancelled'
              ? `Frees ${current.qty} slot${current.qty > 1 ? 's' : ''} for other customers`
              : choices.length === 1
                ? 'This pre-registration is closed'
                : 'Stock arrived → send the order to the customer, then mark Delivered'
          }
          sx={{ mb: 2.5 }}
        >
          {choices.map((s) => (
            <MenuItem key={s} value={s}>
              {statusInfo(s).label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          fullWidth
          multiline
          rows={3}
          label="Staff note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Called customer, will pick up in store"
        />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" onClick={save} loading={saving}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ----------------------------------------------------------------------

/** Customers' reservations of pre-register items; staff move them along as the stock arrives. */
export function PreRegistrationListView() {
  const [searchParams] = useSearchParams();
  const drawer = useBoolean();
  const [editing, setEditing] = useState<ApiPreRegistration | null>(null);
  const items = useApiQuery('pre-register-items', preRegisterService.options);

  const list = useServerList<ApiPreRegistration, Filters>({
    defaults: {
      search: '',
      status: ALL,
      item: searchParams.get('item') ?? ALL,
      startDate: null,
      endDate: null,
    },
    fetch: preRegisterService.listRegistrations,
    toParams: (f) => ({
      status: f.status === ALL ? undefined : f.status,
      item_id: f.item === ALL ? undefined : f.item,
    }),
  });
  const { table, filters: f, update, reset, reload } = list;

  const itemOptions = [
    { value: ALL, label: 'All items' },
    ...(items.data ?? []).map((i) => ({ value: i._id, label: i.title_name })),
  ];

  const activeFilters: ActiveFilter[] = [
    ...(f.item !== ALL
      ? [
          {
            label: 'Item:',
            value: itemOptions.find((o) => o.value === f.item)?.label ?? '…',
            onRemove: () => update({ item: ALL }),
          },
        ]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  return (
    <DashboardContent>
      <ListHeader heading="Pre-registrations" />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <Tabs
          value={f.status}
          onChange={(_, value) => update({ status: value })}
          variant="scrollable"
          sx={(theme) => ({
            px: 2.5,
            boxShadow: `inset 0 -2px 0 0 ${theme.vars.palette.divider}`,
          })}
        >
          <Tab value={ALL} label="All" />
          {PRE_REGISTRATION_STATUSES.map((s) => (
            <Tab key={s.value} value={s.value} label={s.label} />
          ))}
        </Tabs>

        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search customer, mobile or item..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.item !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ item: ALL, startDate: null, endDate: null })}
          >
            <SelectFilter
              label="Item"
              value={f.item}
              options={itemOptions}
              onChange={(item) => update({ item })}
            />
            <DateRangeFilter startDate={f.startDate} endDate={f.endDate} onChange={update} />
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
          getRowLabel={(row) => row.title_name}
          rowActions={(row) => (
            <ActionIcon
              title="Update status"
              icon="solar:pen-bold"
              onClick={() => setEditing(row)}
            />
          )}
          minWidth={1000}
        />
      </Card>

      <StatusDialog current={editing} onClose={() => setEditing(null)} onSaved={reload} />
    </DashboardContent>
  );
}
