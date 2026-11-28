// 28.11 (DOY-0034): chat uchun signal xonasi. Xabar matni WebSocket'dan o'tMAYDI — faqat «yangi» va «yozmoqda» belgisi;
// mijoz xabarni y9.chat orqali (autentifikatsiya bilan) o'qiydi. Xona nomi — tiket: faqat xonani o'qiy oladigan biladi.
import { DurableObject } from 'cloudflare:workers';

export class ChatHub extends DurableObject {
  async fetch(req) {
    if (new URL(req.url).pathname === '/poke') {
      this.cast('new');
      return new Response('ok');
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    this.online();
    return new Response(null, { status: 101, webSocket: client });
  }
  cast(m, not) {
    for (const ws of this.ctx.getWebSockets())
      if (ws !== not)
        try {
          ws.send(m);
        } catch {}
  }
  webSocketMessage(ws, msg) {
    if (msg !== 'typing') return;
    const t = Date.now();
    if (t - (ws.deserializeAttachment()?.t || 0) < 2000) return; // bir ulanishdan 2 s da bir marta
    ws.serializeAttachment({ t });
    this.cast('typing', ws);
  }
  online(gone) {
    this.cast('on:' + this.ctx.getWebSockets().filter(w => w !== gone).length, gone);
  }
  webSocketClose(ws) {
    try {
      ws.close();
    } catch {}
    this.online(ws);
  }
}
