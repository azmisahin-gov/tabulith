import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: process.env["VITE_BASE"] ?? "/",
  define: {
    __APP_VERSION__: JSON.stringify(process.env["npm_package_version"] ?? "0.1.0"),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        name: "Tabulith Kayıtlar",
        short_name: "Tabulith",
        description:
          "Dosyaları cihazınızda yapılandırılmış ve doğrulanabilir kayıtlara dönüştürür. Converts files into structured, verifiable records on your device.",
        lang: "tr-TR",
        start_url: ".",
        scope: ".",
        id: ".",
        display: "standalone",
        background_color: "#f8fafc",
        theme_color: "#0f766e",
        icons: [
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,mjs,css,html,svg,png,ico,webmanifest,json,pfb,wasm}"],
        globIgnores: ["**/ocr/core/**", "**/ocr/lang/**", "**/ocr/worker.min.js"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: false,
        skipWaiting: false,
        runtimeCaching: [
          {
            urlPattern: /\/ocr\/(?:.*\/)?[^/]+\.(?:js|wasm|traineddata)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "tabulith-ocr-varliklari-v1",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  worker: {
    format: "es",
  },
  server: {
    allowedHosts: [".all-hands.dev", "localhost", "127.0.0.1"],
  },
});
