/* ---------- 14.11 (24-poll 4/23): Profil — Telegram hisobiga Google ulash. Keyin Google bilan kirish shu hisobga olib boradi.
   Tugma: st3o.js dagi GIS yuklovchi (GGID3, ggLoad3). Veb-hisobda (Google bilan kirgan, Telegramsiz) bu karta chiqmaydi. ---------- */
const _pfG=V.profil;V.profil=a=>{const h=_pfG(a);if(guest||!GGID3)return h;setTimeout(ggLink3,0);
 return `${h}<section class="gi9 gs8" id="gglk3"><p>Google hisobingizni ulang — keyingi safar Google bilan ham kirasiz, natijalar shu profilda qoladi.</p><div id="ggb3"></div><p class="sub2" id="ggs3" aria-live="polite"></p></section>`};
const ggLink3=()=>{if(!document.getElementById('gglk3'))return;const run=()=>{google.accounts.id.initialize({client_id:GGID3,callback:r=>api({a:'web.google.link',token:SES,cred:r.credential}).then(x=>{const e=document.getElementById('ggs3');if(e)e.textContent=x?.ok?`Ulandi: ${x.email}`:x?.err==='tg'?'Bu hisob Google orqali ochilgan — ulash Telegram hisobidan qilinadi.':'Ulab bo‘lmadi. Qayta urinib ko‘ring.'})});
 google.accounts.id.renderButton(document.getElementById('ggb3'),{theme:'outline',size:'large',shape:'pill',text:'continue_with',locale:'uz'})};
 if(window.google?.accounts?.id)run();else{ggLoad3();document.getElementById('ggjs3')?.addEventListener('load',run)}};
if(SES)api({a:'web.google.cfg'}).then(r=>{GGID3=r?.id||'';if(/^#\/profil/.test(location.hash))route()}).catch(()=>{});
