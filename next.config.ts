import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg", "exceljs"],
  experimental: {
    // Leave/overtime/reimburse attachments are stored as data URLs in JSON bodies.
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
