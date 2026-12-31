import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {buildRobotsTxt} from './src/seo/seoGenerators.ts';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        manifestFilename: 'manifest.json',
        includeAssets: [
          'favicon.ico',
          'favicon-32x32.png',
          'brand-logo.webp',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'dream-sw-notify.js',
        ],
        manifest: {
          id: '/',
          name: 'J Pool Pro',
          short_name: 'J Pool Pro',
          description:
            'Play J Pool Pro free in your browser. Features 60fps physics, 8-Ball, 9-Ball, Blitz 60s, 150 trick-shot stages, smart AI, and online multiplayer.',
          lang: 'en',
          dir: 'ltr',
          theme_color: '#070d1f',
          background_color: '#070d1f',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          importScripts: ['dream-sw-notify.js'],
          navigateFallbackDenylist: [/^\/api\//, /\/sitemap\.xml$/, /\/robots\.txt$/, /^\/\.well-known\//],
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['**/assets/aistudio/**', '**/three-*.js', '**/src/assets/**'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^\/api(\/|$)/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      {
        name: 'disable-hmr-websocket-when-hmr-off',
        apply: 'serve' as const,
        transform(code: string, id: string) {
          if (id.includes('vite/dist/client/client.mjs')) {
            return code.replace(
              /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
              'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
            );
          }
          return null;
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'jpool-standalone-build-finalize',
        enforce: 'post' as const,
        apply: 'build' as const,
        closeBundle: {
          sequential: true,
          order: 'post' as const,
          handler(error?: Error): void {
            if (error) {
              return;
            }
            const distDir = path.resolve(import.meta.dirname, 'dist');
            const baseIndexPath = path.resolve(distDir, 'index.html');
            if (!fs.existsSync(baseIndexPath)) {
              return;
            }
            const rawBaseHtml = fs.readFileSync(baseIndexPath, 'utf8');
            const buildVersion = `2026.12.30.${Date.now().toString(36)}`;
            const updatedHtml = rawBaseHtml.replace(
              /var APP_VERSION = '[^']+';/,
              `var APP_VERSION = '${buildVersion}';`
            );
            fs.writeFileSync(baseIndexPath, updatedHtml, 'utf8');

            fs.writeFileSync(path.resolve(distDir, 'robots.txt'), buildRobotsTxt(), 'utf8');

            const publicSwPath = path.resolve(import.meta.dirname, 'public/sw.js');
            if (fs.existsSync(publicSwPath)) {
              fs.copyFileSync(publicSwPath, path.resolve(distDir, 'sw.js'));
            }

            // Ensure no .well-known folder exists in the final build artifact
            const distWellKnown = path.resolve(distDir, '.well-known');
            if (fs.existsSync(distWellKnown)) {
              fs.rmSync(distWellKnown, {recursive: true, force: true});
            }
          },
        },
      },
  ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'three'],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/three')) return 'three';
            if (id.includes('node_modules/@supabase')) return 'vendor-supabase';
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      hmr: false as const,
      ws: false as const,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
