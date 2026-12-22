import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { handleNodeActivity } from './src/features/activity/server/vercelActivityBridge.mjs';
import { handleNodeChat } from './src/features/assistant/server/vercelNodeBridge.mjs';

function assistantApiMiddlewarePlugin(): Plugin {
  const mount = (middlewares: { use: (path: string, fn: (req: any, res: any, next: () => void) => void) => void }) => {
    middlewares.use('/api/v2-chat', (req, res, next) => {
      if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
        next();
        return;
      }
      handleNodeChat(req, res).catch((err: unknown) => {
        console.error('Assistant V2 local handler error:', err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Internal server error.', code: 'INTERNAL_ERROR' }));
        }
      });
    });

    middlewares.use('/api/v2-activity', (req, res, next) => {
      if (req.url && req.url !== '/' && !req.url.startsWith('/?')) {
        next();
        return;
      }
      handleNodeActivity(req, res).catch((err: unknown) => {
        console.error('Activity V2 local handler error:', err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Internal server error.', code: 'INTERNAL_ERROR' }));
        }
      });
    });
  };

  return {
    name: 'v2-assistant-api-middleware',
    configureServer(server) {
      mount(server.middlewares);
    },
    configurePreviewServer(server) {
      mount(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwind(), assistantApiMiddlewarePlugin()],
  server: { fs: { allow: ['..'] } },
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three-vendor';
          }
          if (id.includes('node_modules/chess.js')) {
            return 'chess-rules';
          }
        },
      },
    },
  },
});
