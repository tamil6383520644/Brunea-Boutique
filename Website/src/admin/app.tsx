import 'src/admin/global.css';

import { useEffect } from 'react';

import { usePathname } from 'src/admin/routes/hooks';

import { AuthProvider } from 'src/admin/auth';
import { LocalizationProvider } from 'src/admin/locales';
import { ThemeProvider } from 'src/admin/theme/theme-provider';

import { Snackbar } from 'src/admin/components/snackbar';

// ----------------------------------------------------------------------

type AppProps = {
  children: React.ReactNode;
};

export default function App({ children }: AppProps) {
  useScrollToTop();

  return (
    <AuthProvider>
      <LocalizationProvider>
        <ThemeProvider>
          <Snackbar />
          {children}
        </ThemeProvider>
      </LocalizationProvider>
    </AuthProvider>
  );
}

// ----------------------------------------------------------------------

function useScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
