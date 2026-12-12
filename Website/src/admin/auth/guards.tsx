import { Navigate, useLocation } from 'react-router';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useAuth } from './use-auth';

// ----------------------------------------------------------------------

function SplashScreen() {
  return (
    <Box
      sx={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}
    >
      <CircularProgress color="inherit" />
    </Box>
  );
}

/** Only signed-in staff/admin can see the children; others go to the login page (/admin/login). */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { authenticated, loading } = useAuth();
  const { pathname, search } = useLocation();

  if (loading) return <SplashScreen />;

  if (!authenticated) {
    const returnTo = encodeURIComponent(`${pathname}${search}`);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  return <>{children}</>;
}

/** Signed-in users skip the sign-in page. */
export function GuestGuard({ children }: { children: React.ReactNode }) {
  const { authenticated, loading } = useAuth();
  const { search } = useLocation();

  if (loading) return <SplashScreen />;

  if (authenticated) {
    const returnTo = new URLSearchParams(search).get('returnTo');
    // Only allow in-app paths to avoid open redirects.
    const target =
      returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}

/** Shows a "no access" message instead of the page for roles that are not allowed. */
export function RoleGuard({
  roles,
  children,
}: {
  roles: ('admin' | 'staff')[];
  children: React.ReactNode;
}) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return (
      <Box sx={{ py: 10, px: 3, textAlign: 'center' }}>
        <Typography variant="h5" sx={{ mb: 1 }}>
          No access
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          This page is only available to {roles.join(' / ')} accounts.
        </Typography>
      </Box>
    );
  }

  return <>{children}</>;
}
