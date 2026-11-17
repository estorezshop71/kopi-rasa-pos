import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  // Hanya aktifkan export statis saat build produksi (next build)
  ...(isProd ? { output: "export" } : {
    async redirects() {
      return [
        {
          source: '/cashier/payment/:orderId',
          destination: '/cashier/payment?orderId=:orderId',
          permanent: false,
        },
        {
          source: '/cashier/receipt/:id',
          destination: '/cashier/receipt?id=:id',
          permanent: false,
        },
        {
          source: '/order/status/:orderId',
          destination: '/order/status?orderId=:orderId',
          permanent: false,
        },
      ];
    },
  }),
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
