/* eslint-disable @typescript-eslint/no-explicit-any -- bir martalik skript */
// So'rovnomalarni yopib natijani olish: npx tsx scripts/guruh/sorovnoma-natija.mts <sorovnoma-*.json>
import { readFileSync, writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const f = process.argv[2];
const s = JSON.parse(readFileSync(f, "utf8"));
const res: any[] = [];
for (const p of s.polls) {
  const b = (await (await fetch(`https://api.telegram.org/bot${TOKEN}/stopPoll`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: s.chat_id, message_id: p.message_id }) })).json()) as any;
  if (!b.ok) { console.log(p.q, b.description); continue; }
  const r = b.result;
  res.push({ q: r.question, voters: r.total_voter_count, o: r.options.map((o: any) => [o.text, o.voter_count]) });
  console.log(`\n${r.question} — ${r.total_voter_count} kishi`);
  for (const o of r.options) console.log(`  ${String(o.voter_count).padStart(2)}  ${o.text}`);
}
writeFileSync(f.replace(".json", "-natija.json"), JSON.stringify(res, null, 1));
