import type { ApiUser } from 'src/admin/services/user-service';

import * as z from 'zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';

import { useAuth } from 'src/admin/auth';
import { getErrorMessage } from 'src/admin/lib/api-client';
import { userService } from 'src/admin/services/user-service';

import { toast } from 'src/admin/components/snackbar';
import { Field, schemaUtils } from 'src/admin/components/hook-form';

import { fullRowSx, FormDialog, formGridSx } from '../common';

// ----------------------------------------------------------------------

const makeSchema = (isEdit: boolean) =>
  z.object({
    name: z.string().trim().min(1, 'Name is required'),
    email: schemaUtils.email(),
    mobile: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{7,15}$/, 'Enter a valid mobile number'),
    role: z.enum(['admin', 'staff']),
    status: z.boolean(),
    password: isEdit
      ? z.union([z.literal(''), z.string().min(6, 'At least 6 characters')])
      : z.string().min(6, 'At least 6 characters'),
  });

type UserSchemaType = z.infer<ReturnType<typeof makeSchema>>;

const EMPTY: UserSchemaType = {
  name: '',
  email: '',
  mobile: '',
  role: 'staff',
  status: true,
  password: '',
};

type Props = {
  open: boolean;
  onClose: () => void;
  current?: ApiUser;
  onSaved: () => void;
};

export function UserFormDialog({ open, onClose, current, onSaved }: Props) {
  const { user: me } = useAuth();
  const isSelf = !!current && current._id === me?._id;

  const methods = useForm<UserSchemaType>({
    resolver: zodResolver(makeSchema(!!current)),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (!open) return;
    methods.reset(
      current
        ? {
            name: current.name,
            email: current.email,
            mobile: current.mobile,
            role: current.role,
            status: current.status,
            password: '',
          }
        : EMPTY
    );
  }, [open, current, methods]);

  const onSubmit = methods.handleSubmit(async ({ password, ...data }) => {
    // Only send a password when one was typed (edit keeps the old one otherwise).
    const payload = password ? { ...data, password } : data;
    try {
      if (current) await userService.update(current._id, payload);
      else await userService.create(payload);
      toast.success(current ? 'User updated' : 'User created');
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
      title={current ? 'Edit user' : 'New user'}
      methods={methods}
      onSubmit={onSubmit}
      submitLabel={current ? 'Save changes' : 'Create'}
      maxWidth={640}
    >
      <Box sx={formGridSx}>
        <Field.Text name="name" label="Full name" />
        <Field.Text name="mobile" label="Mobile" />
        <Field.Text name="email" label="Email address" sx={fullRowSx} />

        <Field.Select
          name="role"
          label="Role"
          disabled={isSelf}
          helperText={isSelf ? 'You cannot change your own role' : undefined}
        >
          <MenuItem value="staff">Staff</MenuItem>
          <MenuItem value="admin">Admin</MenuItem>
        </Field.Select>

        <Field.Text
          name="password"
          type="password"
          label={current ? 'New password' : 'Password'}
          autoComplete="new-password"
          helperText={
            current ? 'Leave empty to keep the current password' : 'At least 6 characters'
          }
        />

        <Field.Switch name="status" label="Active (can sign in)" disabled={isSelf} sx={fullRowSx} />
      </Box>
    </FormDialog>
  );
}
