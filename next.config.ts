import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // Hanya aktifkan export statis saat build produksi (next build)
  // Saat mode dev (next dev), hilangkan 'export' agar rute dinamis UUID berjalan normal tanpa terblokir generateStaticParams
  ...(isProd ? { output: "export" } : {}),
  images: {
    unoptimized: true,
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
