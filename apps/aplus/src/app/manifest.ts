import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DOYSE — huquqdan milliy sertifikatga tayyorgarlik",
    short_name: "DOYSE",
    description: "Huquq fanidan milliy sertifikat: mashq, sinov imtihoni, izoh va qonun moddalari.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#F6F5F2",
    lang: "uz",
    categories: ["education"],
    icons: [
      { src: "/doyse/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/doyse/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/doyse/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Kunlik test", url: "/api/kunlik" },
      { name: "Mashq", url: "/app/mashq" },
      { name: "Takrorlash", url: "/app/takrorlash" },
    ],
  };
}
