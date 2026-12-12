import 'dayjs/locale/en-gb';

import dayjs from 'dayjs';

import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider as Provider } from '@mui/x-date-pickers/LocalizationProvider';

// ----------------------------------------------------------------------

// en-gb gives DD/MM/YYYY in the date pickers, which matches Indian usage.
const ADAPTER_LOCALE = 'en-gb';

dayjs.locale(ADAPTER_LOCALE);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider dateAdapter={AdapterDayjs} adapterLocale={ADAPTER_LOCALE}>
      {children}
    </Provider>
  );
}
