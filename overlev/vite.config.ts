import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * API:t för granskningssidan /admin (se admin-api.ts). Finns bara när
 * `npm run dev` körs och kommer aldrig med i bygget.
 */
function adminApi(): Plugin {
  return {
    name: 'overlev-admin-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/admin-api', async (req, res) => {
        const mod = (await server.ssrLoadModule('/admin-api.ts')) as typeof import('./admin-api');
        await mod.handleAdminApi(req, res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), adminApi()],
  server: {
    // Historiken skrivs från /admin och ska inte ladda om sidan.
    watch: { ignored: ['**/src/data/historik.json'] },
  },
  test: { environment: 'node' },
});
