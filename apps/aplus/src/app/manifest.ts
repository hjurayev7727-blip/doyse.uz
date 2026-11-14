import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "A+ Huquq — milliy sertifikatga tayyorgarlik",
    short_name: "A+ Huquq",
    description: "Huquq fanidan milliy sertifikat: mashq, sinov imtihoni, izoh va qonun moddalari.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#1f5bff",
    lang: "uz",
    categories: ["education"],
    icons: [
      { src: "/brand/v6/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/v6/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/v6/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Kunlik test", url: "/api/kunlik" },
      { name: "Mashq", url: "/app/mashq" },
      { name: "Takrorlash", url: "/app/takrorlash" },
    ],
  };
}
