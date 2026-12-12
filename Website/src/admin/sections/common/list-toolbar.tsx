import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/admin/components/iconify';

// ----------------------------------------------------------------------

type Props = {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  /** Usually the <FiltersDrawer>. */
  children?: React.ReactNode;
};

export function ListToolbar({ search, onSearch, placeholder = 'Search...', children }: Props) {
  return (
    <Box
      sx={{
        p: 2.5,
        gap: 2,
        display: 'flex',
        alignItems: 'center',
        pr: { xs: 2.5, md: 1 },
      }}
    >
      <TextField
        fullWidth
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder={placeholder}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            ),
          },
        }}
        sx={{ maxWidth: { md: 400 } }}
      />

      <Box sx={{ flexGrow: 1 }} />

      {children}
    </Box>
  );
}
