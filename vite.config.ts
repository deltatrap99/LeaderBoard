import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const appsScriptUrl = env.APPS_SCRIPT_URL || env.VITE_APPS_SCRIPT_URL
  // Live JSON source for local dev: LEADERBOARD_JSON_URL (e.g. raw GitHub api_response.json), else Apps Script
  const liveUrl = env.LEADERBOARD_JSON_URL || (appsScriptUrl ? `${appsScriptUrl}?action=leaderboard` : '')
  return {
  plugins: [
    react(),
    tailwindcss(),
    // Serve api_response.json on /api/leaderboard for local dev
    {
      name: 'local-api',
      configureServer(server) {
        server.middlewares.use('/api/leaderboard', async (_req, res) => {
          // Live data: proxy to LEADERBOARD_JSON_URL / Apps Script when set in .env.local
          if (liveUrl) {
            try {
              const r = await fetch(liveUrl, { redirect: 'follow', cache: 'no-store' });
              const text = await r.text();
              if (r.ok && text.trim().startsWith('{')) {
                res.setHeader('Content-Type', 'application/json');
                res.end(text);
                return;
              }
              console.warn('[local-api] live source returned non-JSON, falling back to api_response.json');
            } catch (err) {
              console.warn('[local-api] live fetch failed, falling back:', err);
            }
          }
          const filePath = path.resolve(__dirname, 'api_response.json');
          if (fs.existsSync(filePath)) {
            res.setHeader('Content-Type', 'application/json');
            res.end(fs.readFileSync(filePath, 'utf8'));
          } else {
            res.statusCode = 404;
            res.end('{}');
          }
        });
      },
    },
  ],
  }
})
