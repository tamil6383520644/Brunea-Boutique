import type { ApiContactMessage } from 'src/admin/services/contact-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useState } from 'react';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { fDate, fTime, fDateTime } from 'src/admin/utils/format-time';

import { getErrorMessage } from 'src/admin/lib/api-client';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { contactService, notifyContactChanged } from 'src/admin/services/contact-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { Iconify } from 'src/admin/components/iconify';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  runBulk,
  CrudTable,
  ActionIcon,
  ListHeader,
  toastError,
  ListToolbar,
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
  { value: 'unread', label: 'New (unread)' },
  { value: 'read', label: 'Read' },
];

const mailto = (m: ApiContactMessage) =>
  `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`;

/** WhatsApp chat link; 10-digit numbers are treated as Indian (+91). */
const whatsapp = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
};

/** Messages from the website's contact form: read, mark read/unread, reply by email, delete. */
export function ContactListView() {
  const drawer = useBoolean();
  const [open, setOpen] = useState<ApiContactMessage | null>(null);

  const list = useServerList<ApiContactMessage, Filters>({
    defaults: DEFAULTS,
    fetch: contactService.list,
    toParams: (f) => ({ is_read: f.status === ALL ? undefined : f.status === 'read' }),
  });
  const { table, filters: f, update, reset } = list;

  const setRead = async (m: ApiContactMessage, isRead: boolean, quiet = false) => {
    try {
      await contactService.setRead(m._id, isRead);
      if (!quiet) toast.success(isRead ? 'Marked as read' : 'Marked as unread');
      list.reload();
      notifyContactChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const openMessage = (m: ApiContactMessage) => {
    setOpen(m);
    if (!m.is_read) setRead(m, true, true);
  };

  const handleDelete = async (m: ApiContactMessage) => {
    try {
      const res = await contactService.remove(m._id);
      toast.success(res.message);
      list.reload();
      notifyContactChanged();
    } catch (error) {
      toastError(error);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, contactService.remove);
    list.reload();
    notifyContactChanged();
  };

  const bold = (m: ApiContactMessage) => (m.is_read ? 'fontWeightRegular' : 'fontWeightBold');

  const columns: CrudColumn<ApiContactMessage>[] = [
    {
      id: 'name',
      label: 'From',
      width: 260,
      render: (m) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: bold(m) }}>
            {m.name}
          </Typography>
          <Typography variant="caption" component="div" noWrap sx={{ color: 'text.secondary' }}>
            {m.email}
            {m.phone && ` · ${m.phone}`}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'subject',
      label: 'Message',
      render: (m) => (
        <Box
          role="button"
          tabIndex={0}
          onClick={() => openMessage(m)}
          onKeyDown={(e) => e.key === 'Enter' && openMessage(m)}
          sx={{ cursor: 'pointer', maxWidth: 560 }}
        >
          <Typography variant="body2" noWrap sx={{ fontWeight: bold(m) }}>
            {m.subject}
          </Typography>
          <Typography variant="caption" component="div" noWrap sx={{ color: 'text.secondary' }}>
            {m.message}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'is_read',
      label: 'Status',
      width: 100,
      render: (m) => (
        <Label color={m.is_read ? 'default' : 'info'}>{m.is_read ? 'Read' : 'New'}</Label>
      ),
    },
    {
      id: 'createdAt',
      label: 'Received',
      width: 140,
      render: (m) => (
        <Box>
          <Typography variant="body2">{fDate(m.createdAt)}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {fTime(m.createdAt)}
          </Typography>
        </Box>
      ),
    },
  ];

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [
          {
            label: 'Status:',
            value: f.status === 'unread' ? 'New' : 'Read',
            onRemove: () => update({ status: ALL }),
          },
        ]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Received:'),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  return (
    <DashboardContent>
      <ListHeader heading="Contact messages" />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search name, email, subject or message..."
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
              label="Received"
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
          getRowId={(m) => m._id}
          getRowLabel={(m) => `the message from ${m.name}`}
          rowActions={(m) => (
            <>
              <ActionIcon title="Open" icon="solar:eye-bold" onClick={() => openMessage(m)} />
              <ActionIcon
                title={m.is_read ? 'Mark as unread' : 'Mark as read'}
                icon={m.is_read ? 'solar:letter-unread-bold' : 'solar:letter-bold'}
                onClick={() => setRead(m, !m.is_read)}
              />
            </>
          )}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          minWidth={900}
        />
      </Card>

      <Dialog fullWidth maxWidth="sm" open={!!open} onClose={() => setOpen(null)}>
        {open && (
          <>
            <DialogTitle sx={{ pb: 1 }}>{open.subject}</DialogTitle>
            <DialogContent>
              <Typography variant="subtitle2">{open.name}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {open.email}
                {open.phone && ` · ${open.phone}`} · {fDateTime(open.createdAt)}
              </Typography>
              <Divider sx={{ my: 2, borderStyle: 'dashed' }} />
              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {open.message}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button
                color="inherit"
                onClick={() => {
                  setRead(open, false);
                  setOpen(null);
                }}
              >
                Mark as unread
              </Button>
              <Box sx={{ flexGrow: 1 }} />
              <Button variant="outlined" color="inherit" onClick={() => setOpen(null)}>
                Close
              </Button>
              {open.phone && (
                <Button
                  variant="outlined"
                  color="success"
                  href={whatsapp(open.phone)}
                  target="_blank"
                  rel="noopener"
                  startIcon={<Iconify icon="solar:chat-round-dots-bold" />}
                >
                  WhatsApp
                </Button>
              )}
              <Button
                variant="contained"
                href={mailto(open)}
                startIcon={<Iconify icon="solar:reply-bold" />}
              >
                Reply by email
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DashboardContent>
  );
}
