import packageJson from '../../package.json';

// ----------------------------------------------------------------------

export type ConfigValue = {
  appName: string;
  appVersion: string;
  apiUrl: string;
  assetsDir: string;
};

export const CONFIG: ConfigValue = {
  appName: 'Boutique Admin',
  appVersion: packageJson.version,
  assetsDir: import.meta.env.VITE_ASSETS_DIR ?? '',
  apiUrl: (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, ''),
};
