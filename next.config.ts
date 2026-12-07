import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

/**
 * Configuration retenue après l'essai Cloudflare (phase A, docs/ARCHITECTURE.md) :
 * - Next.js 16.4.x (16.5.0 échoue avec OpenNext 1.20.19) ;
 * - Cache Components DÉSACTIVÉ : avec lui, la publication sans redéploiement échouait.
 *   Le cache classique (unstable_cache + étiquettes invalidées par l'administration) est utilisé.
 */
const nextConfig: NextConfig = {
  // Images servies telles quelles : le logo et les affiches ne sont jamais recompressés,
  // et aucun service de transformation d'images n'est nécessaire.
  images: { unoptimized: true },
  async redirects() {
    // Ancienne adresse de la rubrique (« participants » → « intervenants »).
    return [
      { source: "/participants", destination: "/intervenants", permanent: true },
      { source: "/participants/:slug", destination: "/intervenants/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Administration et aperçus : jamais indexés, jamais mis en cache partagé.
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Donne accès aux liaisons Cloudflare locales (base D1, stockage R2 simulés dans .wrangler/)
// pendant `next dev`. Sans effet en production.
initOpenNextCloudflareForDev();
