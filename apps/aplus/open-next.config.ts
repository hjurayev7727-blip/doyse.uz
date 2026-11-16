import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

// ISR / unstable_cache keshi Cloudflare KV da (NEXT_INC_CACHE_KV). KV namespace yaratilib wrangler.jsonc ga yozilgach yoqiladi:
// APLUS_KV_CACHE=1 bilan yig'ing. Binding'siz yoqilsa deploy (populate-cache) yiqiladi — shuning uchun standart o'chiq.
export default defineCloudflareConfig(process.env.APLUS_KV_CACHE === "1" ? { incrementalCache: kvIncrementalCache } : {});
