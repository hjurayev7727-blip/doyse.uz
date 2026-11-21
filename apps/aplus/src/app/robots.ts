import type { MetadataRoute } from "next";

// 21.11 (egasi, 4 poll): platforma yopiq — hech bir krauler indekslamasin
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
