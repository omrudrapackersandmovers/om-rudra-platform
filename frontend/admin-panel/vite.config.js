import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.ico", "brand/symbol-red.svg", "brand/apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "Om Rudra Packers and Movers - Admin",
        short_name: "Om Rudra Admin",
        description: "Mobile Admin Panel & Invoicing for Om Rudra Packers and Movers",
        theme_color: "#b51b35",
        background_color: "#faf6f7",
        display: "standalone",
        orientation: "any",
        start_url: "/leads",
        scope: "/",
        categories: ["business", "productivity"],
        shortcuts: [
          { name: "New enquiries", short_name: "Leads", url: "/leads", icons: [{ src: "/brand/symbol-red-192.png", sizes: "192x192" }] },
          { name: "Create a quote", short_name: "New quote", url: "/quotes/new", icons: [{ src: "/brand/symbol-red-192.png", sizes: "192x192" }] },
          { name: "Contact and support", short_name: "Support", url: "/support", icons: [{ src: "/brand/symbol-red-192.png", sizes: "192x192" }] },
        ],
        icons: [
          {
            src: "/brand/symbol-red-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          { src: "/brand/symbol-red-512.png", sizes: "512x512", type: "image/png" },
          { src: "/brand/app-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/brand/app-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/],
        importScripts: ["/push-worker.js"],
        cleanupOutdatedCaches: true,
        skipWaiting: false,
        clientsClaim: true,
        // Cache the static app shell only. Never cache customer/admin API data.
        runtimeCaching: [],
      },
    }),
  ],
});
