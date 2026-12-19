import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// Адреса этого компьютера в сети. Без них Next блокирует скрипты, когда сайт в разработке открывают с телефона.
const lanAddresses = Object.values(networkInterfaces()).flatMap((list) =>
  (list ?? []).filter((item) => item.family === "IPv4" && !item.internal).map((item) => item.address),
);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: lanAddresses,
  experimental: {
    // Фото объявления сжимает браузер: до 6 файлов по 650 КБ, см. lib/listing-rules.ts.
    serverActions: { bodySizeLimit: "4.2mb" },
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
