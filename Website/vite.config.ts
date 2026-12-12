import type { Plugin, Connect } from 'vite';

import path from 'path';
import checker from 'vite-plugin-checker';
import { loadEnv, defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// ----------------------------------------------------------------------

// One project, two pages:
//   index.html        the customer website (React + Bootstrap, src/)
//   admin/index.html  the admin panel      (React + MUI,       src/admin/), for every /admin/* URL
// Each page has its own bundle and CSS, so the two never style each other.

const PORT = 3000;

const isAdminPage = (url = '') => {
  const pathname = url.split('?')[0];
  // /admin, /admin/, /admin/orders/123 … but not the admin's own JS/CSS/assets requests.
  return /^\/admin(\/|$)/.test(pathname) && !path.extname(pathname);
};

/** Serve admin/index.html for every /admin/* route (the admin panel routes on the client). */
function adminPageFallback(): Plugin {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    if ((req.method === 'GET' || req.method === 'HEAD') && isAdminPage(req.url)) {
      req.url = '/admin/index.html';
    }
    next();
  };
  return {
    name: 'admin-page-fallback',
    configureServer: (server) => {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:5000';

  // Forward API calls and uploaded images to the Express backend (no CORS needed).
  const proxy = {
    '/api': { target: apiTarget, changeOrigin: true },
    '/uploads': { target: apiTarget, changeOrigin: true },
  };

  return {
    plugins: [
      adminPageFallback(),
      react(),
      // Type-checks the admin panel (TypeScript) while developing.
      mode === 'development' && checker({ typescript: true, overlay: { initialIsOpen: false } }),
    ],
    resolve: {
      // "src/…" imports (used by the admin panel) resolve from the project root.
      alias: [{ find: /^src(.+)/, replacement: path.resolve(process.cwd(), 'src/$1') }],
    },
    build: {
      outDir: 'build',
      // Not "assets": public/assets holds the admin panel's icons and images.
      assetsDir: 'static',
      rollupOptions: {
        input: {
          main: path.resolve(process.cwd(), 'index.html'),
          admin: path.resolve(process.cwd(), 'admin/index.html'),
        },
      },
    },
    server: { port: PORT, host: true, proxy },
    preview: { port: PORT, host: true, proxy },
  };
});
