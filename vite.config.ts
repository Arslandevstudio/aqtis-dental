import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

// Dev-only helper: lets the page POST a canvas capture (data URL) to save a static
// WebGL fallback frame into /public. Open the site with ?capture to trigger it.
function captureEndpoint(): Plugin {
  return {
    name: 'aqtis-capture',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__capture', (req, res) => {
        let body = '';
        req.on('data', (c) => (body += c));
        req.on('end', () => {
          try {
            const { name, data } = JSON.parse(body) as { name: string; data: string };
            const safe = name.replace(/[^a-z0-9_.-]/gi, '');
            const out = resolve(__dirname, 'scratch', safe);
            mkdirSync(dirname(out), { recursive: true });
            writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
            res.end('ok');
          } catch (e) {
            res.statusCode = 500;
            res.end(String(e));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), captureEndpoint()],
  // relative base: works at a domain root and under a sub-path such as GitHub Pages /aqtis-dental/
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
  },
});
