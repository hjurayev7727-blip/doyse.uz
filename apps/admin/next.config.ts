import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @doyse/api TypeScript manbasini (".ts" kengaytmali importlar bilan) to'g'ridan-to'g'ri eksport qiladi
  transpilePackages: ["@doyse/api"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
