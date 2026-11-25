import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CF_ONLY, CRONS } from "../cf-crons";

describe("Cloudflare cron", () => {
  it("vercel.json dagi har bir cron CRONS da, wrangler.jsonc triggers bilan bir xil", () => {
    const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
    for (const c of vercel.crons) expect(CRONS[c.schedule]).toBe(c.path);
    expect(Object.keys(CRONS).filter((k) => !CF_ONLY.has(k)).sort()).toEqual(vercel.crons.map((c) => c.schedule).sort());
    const wrangler = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
    expect([...wrangler.triggers.crons].sort()).toEqual(Object.keys(CRONS).sort());
  });
});
