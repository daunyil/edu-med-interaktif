import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      viteSingleFile(),
      {
        name: 'dev-download-singlefile',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const pathname = req.url?.split('?')[0];
            if (pathname !== '/__dev/download-singlefile') {
              next();
              return;
            }
            const distHtmlPath = path.resolve(__dirname, 'dist/index.html');
            if (!fs.existsSync(distHtmlPath)) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end(
                'Berkas dist/index.html belum tersedia. Jalankan npm run build terlebih dahulu.',
              );
              return;
            }
            const html = fs.readFileSync(distHtmlPath);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader(
              'Content-Disposition',
              'attachment; filename="galeri-pid-tahap-0.html"',
            );
            res.setHeader('Cache-Control', 'no-store');
            res.end(html);
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      assetsInlineLimit: 100000000,
      cssCodeSplit: false,
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
