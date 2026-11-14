process.loadEnvFile(".env.local");
const T = process.env.TELEGRAM_BOT_TOKEN;
const call = async (m: string, p: object) => (await (await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(p) })).json());
const r = await call("setWebhook", { url: "https://aplushuquq.vercel.app/api/bot", secret_token: process.env.TELEGRAM_WEBHOOK_SECRET,
  allowed_updates: ["message", "my_chat_member", "callback_query", "inline_query", "pre_checkout_query", "poll_answer", "chat_member"] });
console.log("setWebhook:", r.ok, r.description);
const info = await call("getWebhookInfo", {});
console.log("allowed:", JSON.stringify(info.result.allowed_updates), "pending:", info.result.pending_update_count, "last_error:", info.result.last_error_message ?? "-");
const inv = await call("createInvoiceLink", { title: "Test", description: "test", payload: "test", currency: "XTR", prices: [{ label: "Test", amount: 1 }] });
console.log("invoice link:", inv.ok ? "OK" : inv.description);
