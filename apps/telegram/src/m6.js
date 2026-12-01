/* Doyse Mini App v6 (16.11.2026) — tasdiqlangan prototip docs/maket/mini-app-prototip.html, uslub «1 · O‘yinsimon».
   Rejа: docs/MINI6-REJA.md. index.html dagi mavjud bootstrap (tg.auth → ME, TGW, api(), progId) tayyor bo‘lgach
   bootMain()/go() → m6Mount() chaqiriladi; eski v33 render ishlamaydi. Ranglar faqat m6.css tokenlarida (JS da qattiq rang yo‘q).
   Backend bermagan ma’lumot — bo‘sh holat, soxta son yo‘q. */

/* ---------- Lotin → Kirill (qoida bo‘yicha). Node testida ham ishlaydi (test.mjs) ---------- */
(function(G){
 const M={a:'а',b:'б',c:'с',d:'д',f:'ф',g:'г',h:'ҳ',i:'и',j:'ж',k:'к',l:'л',m:'м',n:'н',o:'о',p:'п',q:'қ',r:'р',s:'с',t:'т',u:'у',v:'в',w:'в',x:'х',z:'з'};
 const AP=/['‘’ʻʼ`]/,VOW='aeiou',YV={o:'ё',a:'я',u:'ю',e:'е'};
 const KEEP=new Set(['Doyse','Doysecha','Payme','VIP','XP','ID','QR','AI','Telegram','PDF','URL']);
 const ROM=/^(?=[IVXLCDM])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;   // «VI bo‘lim» — rim raqami o‘girilmaydi
 // ts → ц: ts+e (protsess, litsenziya), ts+i (retsidiv, sotsial), lekin -siz/-sin qo‘shimchasi emas (ehtiyotsiz, ketsin); -tskiy
 const TSC=/^(e|i(?![zn])|kiy)/i,TSW=/(medi|vak)tsin/i;
 function word(w){
  if(KEEP.has(w)||ROM.test(w))return w;
  let o='';
  for(let i=0;i<w.length;i++){
   const ch=w[i],lo=ch.toLowerCase(),up=ch!==lo,nx=(w[i+1]||'').toLowerCase(),cs=x=>up?x.toUpperCase():x;
   if((lo==='o'||lo==='g')&&AP.test(w[i+1]||'')){o+=cs(lo==='o'?'ў':'ғ');i++;continue}
   if(lo==='s'&&nx==='h'){o+=cs('ш');i++;continue}
   if(lo==='c'&&nx==='h'){o+=cs('ч');i++;continue}
   if(lo==='t'&&nx==='s'&&(TSC.test(w.slice(i+2))||TSW.test(w.slice(Math.max(0,i-4),i+4)))){o+=cs('ц');i++;continue}   // konstitutsiya → конституция (ketsa → кетса)
   if(lo==='y'&&YV[nx]){if(nx==='o'&&AP.test(w[i+2]||'')){o+=cs('й');continue}o+=cs(YV[nx]);i++;continue}   // yo‘l → йўл
   if(lo==='y'){o+=cs('й');continue}
   if(lo==='e'){const p=(w[i-1]||'').toLowerCase();o+=cs(i===0||VOW.includes(p)?'э':'е');continue}
   if(AP.test(ch)){o+=i>0&&i<w.length-1?'ъ':ch;continue}   // tutuq belgisi: ma’no → маъно
   o+=M[lo]?cs(M[lo]):ch;
  }
  return o}
 // URL, @nik, e-pochta va domenlar o‘zgarmaydi; raqamlar va «JK 4-m. 2-q.» → «ЖК 4-м. 2-қ.» (o‘qiladi)
 G.m6cyr=s=>String(s).replace(/(https?:\/\/\S+|[\w.-]+@[\w.-]+|@\w+|\b[\w-]+\.(?:uz|com|me|org|ru)\b\S*)|([A-Za-z][A-Za-z'‘’ʻʼ`]*)/g,(m,skip,w)=>skip?m:word(w));
 /* Kirish havolasi (index.html start_param → ?room/duel/hub/cert/prem/paid/sp) → v6 dagi joy.
    room — jonli seminar xonasi (25.11: m6xona.js; ?room=KOD&eski=1 — eski interfeys, zaxira); duel/cert — m6 ekrani; tab — bo‘lim (+ amal).
    24.11: noma’lum hub (uyga vazifa, maqsad — v6 da yo‘q) eski oqimga emas, Boshga */
 const HUB={chat:[2],shop:[0,'y9shop'],kz:[0,'y8kz'],daily:[0,'daily'],dt:[0,'daily'],contest:[2],top:[2,'reyting'],nz:[1],blitz:[1,'blits'],diag:[1,'diag'],smart:[1,'aqlli'],badges:[4],var:[1],modes:[1]};
 G.m6route=s=>{const q=new URLSearchParams(s),sp=q.get('sp')||'',h=q.get('hub')||'',id=x=>String(x).replace(/[^A-Za-z0-9]/g,'').slice(0,16);
  if(q.get('room'))return {k:'room',id:id(q.get('room')).toUpperCase().slice(0,6)};   // spd dan oldin: seminar o‘rtasida sahifa qayta yuklansa — xonaga qaytadi
  if(q.get('spd'))return null;   // bu havola allaqachon ishlangan (sahifa qayta yuklangan)
  if(q.get('cert'))return {k:'cert',id:id(q.get('cert'))};
  if(q.get('duel'))return {k:'duel',id:id(q.get('duel'))};
  if(q.get('paid'))return {k:'paid',id:id(q.get('paid'))};
  if(q.get('prem'))return {k:'pay'};
  if(/^ch(jh|dhn|sert)$/.test(h))return {k:'chemp',f:h.slice(2)};   // 29.11 chempionat havolasi (startapp=hub_chjh|hub_chdhn|hub_chsert)
  if(h){const x=HUB[h]||[0];return {k:'tab',tab:x[0],a:x[1]||''}}
  if(/^(j|pair)_[A-Za-z0-9]{4,16}$/.test(sp)||/^pas_[a-f0-9]{20}$/.test(sp)||/^u_[a-z0-9]{4,24}$/.test(sp)||/^lv_\d{6}$/.test(sp)||sp==='hub_kz')return {k:'sp',sp};
  return null};
 /* 25.11 (TELEFON-BITTA-ILOVA): ikki rejim — «sert» (Milliy sertifikat, A+) va «fan» (Yuridik fanlar, bugungi Mini App).
    Tartib: kirish havolasi (?rejim=sert|fan yoki startapp=sert…/fan…) → Telegram ichida qaysi bot ochgani (A+ bot → sert, Doyse bot → fan)
    → brauzerda oxirgi tanlov (localStorage) → «fan». o = {tg: Telegram ichida, ap: tg.auth «ap:1» (A+ bot), ls: saqlangan tanlov} */
 const MODE={sert:'sert',milliy:'sert',aplus:'sert',ap:'sert',fan:'fan',yuridik:'fan',doyse:'fan'};
 G.m6mode=(s,o)=>{o=o||{};const q=new URLSearchParams(s||''),ch=/^ch(jh|dhn|sert)$/.exec(String(q.get('hub')||''));if(ch)return ch[1]==='sert'?'sert':'fan';const r=MODE[String(q.get('rejim')||'').toLowerCase()],sp=/^([a-z]+)(?:_|$)/.exec(String(q.get('sp')||'').toLowerCase());
  if(r)return r;if(sp&&MODE[sp[1]])return MODE[sp[1]];if(o.tg)return o.ap?'sert':'fan';return o.ls==='sert'||o.ls==='fan'?o.ls:'fan'};
 /* To‘lov oynasi tariflari (16.11 qarori 7): narx faqat serverdan (sub.status plans, m6.tier vip) — narxsiz tarif chiqmaydi.
    «Tavsiya» — VIP (egasi 16.11). Yillik faqat aksiyada (reja yr_on=1) keladi, tejami oylik × 12 ga nisbatan. VIP foydalanuvchiga faqat VIP (uzaytirish).
    «Bugungi narx» (16.11, NARX-SPEC): was — odatiy (chizilgan) narx serverdan; was yo‘q/0 yoki narxdan katta emas — chizilgan narx, foiz va muhr yo‘q. off — chegirma foizi. */
 G.m6plans=(P,T,t)=>{const pl=k=>((P&&P.plans)||[]).find(x=>x.k===k&&+x.price>0),m=pl('m'),q=pl('q'),y=pl('y'),v=T&&T.vip&&+T.vip.price>0?T.vip:null,L=[],
   was=(x,pr)=>+x.aks_until>Date.now()&&+x.was>pr?+x.was:0,off=(pr,w)=>w?Math.round((1-pr/w)*100):0;
  if(t!=='vip'){
   const save=y&&m?Math.round((1-y.price/(m.price*12))*100):0;
   if(y){const w=was(y,+y.price);L.push({k:'y',price:+y.price,days:+y.days||365,pm:+y.perMonth||0,t:'Yillik Premium',who:'Butun o‘quv yili — imtihon va sertifikatga tayyorlanuvchilar uchun',save,was:w,off:w?off(+y.price,w):save})}
   if(q){const w=was(q,+q.price),sv=m?Math.round((1-q.price/(m.price*3))*100):0;L.push({k:'q',price:+q.price,days:+q.days||90,pm:+q.perMonth||0,t:'3 oylik Premium',who:'Imtihongacha tayyorlanish uchun',save:sv,was:w,off:w?off(+q.price,w):sv})}
   if(m){const w=was(m,+m.price);L.push({k:'m',price:+m.price,days:+m.days||30,t:'Oylik Premium',who:'Bir oy sinab ko‘rish yoki bitta sessiyaga tayyorlanish uchun',was:w,off:off(+m.price,w)})}}
  if(v){const w=was(v,+v.price);L.push({k:'vip',price:+v.price,days:+v.days||30,t:'VIP',who:'Eng ko‘p mashq qiluvchilar uchun — mavzudagi hamma savol bir urinishda',rec:1,was:w,off:off(+v.price,w)})}
  return L};
 /* Taymer: Toshkent (UTC+5, yozgi vaqt yo‘q) bo‘yicha bugungi 23:59:59 gacha qolgan vaqt «HH:MM:SS»; 23:59:59 dan keyin — yangi kun, yana 23:59:59 */
 G.m6left=now=>{const s=86399-(Math.floor(now/1e3)+18e3)%86400;return [s/3600|0,s/60%60|0,s%60].map(n=>String(n).padStart(2,'0')).join(':')};
})(typeof globalThis!=='undefined'?globalThis:window);

if(typeof document!=='undefined')(function(){
'use strict';
const W=window,D=document;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LSG=k=>{try{return JSON.parse(localStorage.getItem('m6_'+k))}catch(e){return null}},LSS=(k,v)=>{try{localStorage.setItem('m6_'+k,JSON.stringify(v))}catch(e){}};
const RM=W.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const MK={salom:'mk-salom',oylayapti:'mk-oylaydi',golib:'mk-golib',togri:'mk-sakraydi',hayrat:'mk-sakraydi',hechqisi:'mk-oylaydi',lupa:'mk-lupa',uxlaydi:'mk-uxlaydi'};
const XDs=(m,s)=>'<img class="dz3" src="img/'+(MK[m]||'mk-salom')+'.webp" height="'+s+'" alt="">';   // 16.11: salom — 3D Doysecha; boshqa kayfiyatlarning 3D si hali yo'q
const fmt=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');
const pad=n=>String(n).padStart(2,'0');
// index.html dagi ME/TGW/TGP/KO — global let/const (window xossasi emas), shuning uchun typeof bilan
const me=()=>(typeof ME!=='undefined'&&ME)||{};
const ID=()=>{const m=me();return {gr:m.gr,name:m.name,stok:m.stok}};
const tgw=()=>typeof TGW!=='undefined'?TGW:null;
const KOM=()=>typeof KO!=='undefined'&&!!KO;
const LNG=()=>typeof LANG!=='undefined'?LANG:'uz';
const DK=[1,3,5,6,7,8],dk=k=>'c'+DK[k%DK.length];   // oq matnli to‘q fonlar (AA)
async function call(a,o,ms){try{const r=await W.api(Object.assign({a},ID(),o||{}),ms||9000,0,true);return r||{err:'net'}}catch(e){return {err:'net'}}}
// natija yuborish: tarmoq xatosida yana 2 marta (1,5 va 3 s dan keyin) — natija jim yo‘qolmasin
async function callR(a,o,ms){let r=await call(a,o,ms);for(let k=1;k<=2&&ER(r)==='net';k++){await new Promise(z=>setTimeout(z,1500*k));r=await call(a,o,ms)}return r}
const SAVE_NET='Natija saqlanmadi: internet yo‘q. Aloqa tiklangach shu mashqni qayta ishlang.';
const ER=r=>r&&(r.e||r.err);
const ERRT={net:'Internet sekin yoki yo‘q — qayta urinib ko‘ring.',slow:'Juda tez — bir oz kutib, qayta bosing.',ko:'Demo talaba: bu amal o‘chirilgan.',auth:'Kirish eskirgan — ilovani qayta oching.',unknown:'Bu bo‘lim hali ishga tushmagan — tez orada.',srv:'Serverda xato — birozdan keyin qayta urining.',tgonly:'Bu amal faqat Telegram orqali kirgan profilga.',coin:'Coin yetmaydi.',pro:'Bu imkoniyat Premium’da.',fan:'Bu fan uchun hali tayyor emas.',nosess:'Sessiya eskirdi — qaytadan boshlang.',old:'Vaqt o‘tib ketdi — qaytadan boshlang.',gr:'Bu fanga guruh orqali qo‘shilasiz — ustozingizdan havola so‘rang.',limit:'Bugungi bepul chegara tugadi.',soon:'Bu fan tez orada ochiladi.',noreg:'Avval ro‘yxatdan o‘ting — botni oching.',sess:'Sessiya eskirdi — qaytadan boshlang.',bad:'Natija qabul qilinmadi — mashqni qaytadan boshlang.',full:'Ro‘yxat to‘lgan.',friend:'Bu talaba do‘stlaringiz ro‘yxatida yo‘q — duelga havola bilan chaqiring.'};
const errT=r=>ERRT[ER(r)]||'Nimadir ishlamadi — birozdan keyin qayta urinib ko‘ring.';
function openL(u){const t=tgw();try{if(/^https:\/\/doyse\.uz\//.test(u)&&t&&t.initData&&!t.web){const x=new URL(u);x.searchParams.set('tgi',t.initData);u=x.href}}catch(e){}   // 18.11 (egasi): Mini App'dan saytga — Telegram ID bilan avto-kirish (initData 1 kun amal qiladi)
 try{if(/^https:\/\/t\.me\//.test(u)&&t&&t.openTelegramLink&&!t.web)return t.openTelegramLink(u);if(t&&t.openLink&&!t.web)return t.openLink(u)}catch(e){}W.open(u,'_blank','noopener')}
function hap(k){try{const H=W.Telegram&&Telegram.WebApp&&Telegram.WebApp.HapticFeedback;if(H&&!S.lite&&LSG('nohap')!==1){k==='ok'||k==='no'?H.notificationOccurred(k==='ok'?'success':'error'):H.impactOccurred('light')}}catch(e){}}
const botU=()=>'https://t.me/'+((typeof TG!=='undefined'&&TG.bot)||'doyse_uz_bot');
function share(url,text){openL('https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(text||''))}
/* ikonkalar (16.11 qarori 2a): ikonka o‘rnidagi emoji o‘rniga — chiziqli SVG, rangi currentColor (matn ichidagi emoji qoladi) */
const I={gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',coin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 fire:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .5 2 1.5 3 2.5 3 0-3-1-5 0-8z"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
 redo:'<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M17 9.5h4M3 14.5h4M17 14.5h4"/>',
 scale:'<path d="M12 4v16M8 20h8M5 8h14"/><path d="M5 8l-2.5 5a2.7 2.7 0 0 0 5 0zM19 8l-2.5 5a2.7 2.7 0 0 0 5 0z"/>',news:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
 crown:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',check:'<path d="m5 12.5 4.5 4.5L19 7"/>',book:'<path d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M9 9h6M9 13h6"/>',
 flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 swords:'<path d="M4 4l10 10M20 4L10 14M7 17l-3 3M17 17l3 3M6 14l4 4M18 14l-4 4"/>',bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',gift:'<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',
 share:'<path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',abc:'<path d="M3 18 7 6l4 12M4.5 14h5M14 18v-6.5a2.5 2.5 0 0 1 5 0V18M14 15h5"/>',
 win:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',user:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
 link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',tap:'<path d="M9 11V5a2 2 0 0 1 4 0v5l4 1a2 2 0 0 1 1.5 2.4L17 20H9l-3-5a1.5 1.5 0 0 1 2.5-1.5z"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v5"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
 cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5 20 18M8.5 16.5 20 6"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01"/>',
 list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',checks:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',hash:'<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',medal:'<circle cx="12" cy="15" r="5"/><path d="M8.5 11 6 3h4l2 4 2-4h4l-2.5 8"/>',spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
 hundred:'<path d="M4 8l2-1v10M10 7h3v10h-3zM16 7h3v10h-3z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'};
const i3=n=>'<img class="i3" src="img/'+n+'.webp" alt="" aria-hidden="true">';   // 30.11: emoji o'rniga 3D ikonka (egasi QAT'IY)
const ic=(n,c)=>n==='coin'?'<img class="i ci'+(c?' '+c:'')+'" src="img/coin3.svg" alt="coin">':'<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(I[n]||'')+'</svg>';

/* ---------- holat ---------- */
// 25.11 (DOY-0025, egasi): «Milliy sertifikat» rejimi — sert_* bazasi prodga ko'chdi (GIPER + tekshirilgan A+ banki, 526 savol).
// Bazani yopish kerak bo'lsa false: rejim tugmasi yo'qoladi, hamma «Yuridik fanlar» da.
const SERT=true;
const S={tab:0,H:null,T:null,nz:null,tl:null,news:[],near:null,sud:null,grp:undefined,ml:null,cal:null,fr:null,st:null,hub:undefined,live:'',fans:LSG('fans')||null,
 tp:LSG('tp')||{},diag:LSG('diag'),blits:LSG('blits')||0,seen:LSG('seen')||[],cyr:LSG('cyr')===1,lite:LSG('lite')===1,sub:null,mounted:false,mode:'fan'};
const fanId=()=>(S.H&&S.H.fan)||me().fan||'jh';   // talaba o‘z (joriy) fanida ishlaydi; boshqa fan — javon orqali (fan.use / fan.join)
const tier=()=>(S.T&&S.T.tier)||(S.H&&S.H.prem?'pro':'free');
const pro=()=>tier()!=='free',vip=()=>tier()==='vip';
const coins=()=>S.H?Number(S.H.coins)||0:0;
const fanOf=id=>(S.fans||[]).find(f=>f.id===id)||null;
const fic=f=>f.ic&&f.ic!=='📘'?E(f.ic):ic('book');   // server bermagan yoki umumiy kitob — chiziqli ikonka
const fanName=()=>{const f=fanOf(fanId());return f?f.n:(fanId()==='jh'?'Jinoyat huquqi':(typeof TGP!=='undefined'&&TGP&&TGP.label)||'Fan')};
const firstName=()=>{const p=String(me().name||'').trim().split(/\s+/);return p.find(w=>!/(ov|ev|ova|eva|zoda)$/i.test(w))||p[0]||'talaba'};
const ini=n=>{const p=String(n||'').trim().split(/\s+/);return ((p[0]||'?')[0]+((p[1]||'')[0]||'')).toUpperCase()};

/* mavzular: m6.topics (har fan — bitta yo‘l: id, nom, savollar soni, turlar), aniqlik nz.my dan va shu qurilmadagi natijalardan */
function topics(){
 const NZ=S.nz&&Array.isArray(S.nz.topics)?S.nz.topics:[],tp=S.tp[fanId()]||{};
 return (S.tl||[]).map((t,i)=>{const z=NZ.find(x=>String(x.t)===t.id)||{};let a=Number(z.acc);if(a>0&&a<=1)a*=100;const p=Math.round(Math.max(+tp[t.id]||0,+z.n>0&&a>0?a:0));return {id:t.id,name:t.name,cnt:+t.cnt||0,ty:t.ty,i,no:pad(i+1),p,st:p>=90?3:p>=60?2:p>0?1:0}});
}
/* do‘kon kosmetikasi: own — v33.home.own va m6.tier.owned */
const owns=k=>[].concat((S.H&&S.H.own)||[],(S.T&&S.T.owned)||[]).includes(k);
const XH=(m,s)=>XDs(owns('hat')?'lupa':m,s);   // shlyapa egasida — detektiv shapkali poza
function setTp(t,pct){const f=fanId();S.tp[f]=S.tp[f]||{};S.tp[f][t]=Math.max(+S.tp[f][t]||0,pct);LSS('tp',S.tp)}

/* ---------- ildiz, sarlavha, tablar ---------- */
let R,SCR;
const IC=['<path d="M12 3.2 2.8 10.6a1 1 0 0 0 1.25 1.56L5 11.4V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-8.6l.95.76a1 1 0 0 0 1.25-1.56z"/>','<path d="M7 6h10a5 5 0 0 1 4.9 6l-.8 4.2a3 3 0 0 1-5.2 1.4L14 15.5h-4l-1.9 2.1a3 3 0 0 1-5.2-1.4L2.1 12A5 5 0 0 1 7 6zm0 3.2a.9.9 0 0 0-.9.9v1H5.2a.9.9 0 0 0 0 1.8h.9v.9a.9.9 0 0 0 1.8 0v-.9h.9a.9.9 0 0 0 0-1.8h-.9v-1A.9.9 0 0 0 7 9.2zm9.5.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm-2 2.6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"/>','<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>','<path d="M4 5h16a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2zm11 2v2h1.5V7zm0 4v2h1.5v-2zm0 4v2h1.5v-2z"/>','<circle cx="12" cy="8" r="4.2"/><path d="M3.5 20.2C4.6 16.4 8 14 12 14s7.4 2.4 8.5 6.2a.8.8 0 0 1-.8 1H4.3a.8.8 0 0 1-.8-1z"/>'];   // 28.11: namunadagi to'liq (filled) tab ikonkalari
const TN=['Bosh','Mashq','Chat','Dars','Profil'];
function notes(){const H=S.H||{},L=[];
 if(H.streak&&H.streak.streak&&!H.streak.today)L.push(['fire','Seriyangiz '+H.streak.streak+' kun — bugun ham vazifani bajaring, uzilmasin.',1,'daily']);
 if(H.dt&&!H.dt.done)L.push(['target','Bugungi vazifa: '+(H.dt.answered||0)+' / '+(H.dt.n||10)+' bajarildi.',1,'daily']);
 if(H.xk&&H.xk.due)L.push(['redo','Aqlli mashq: '+H.xk.due+' ta savol takrorlashni kutyapti.',1,'aqlli']);
 if(H.ser&&H.ser.ready&&!H.ser.done)L.push(['film','Kunlik serialning yangi qismi tayyor.',1,'serial']);
 if(W.m6unread)L.unshift(['news',W.m6unread+' ta o‘qilmagan chat xabari',1,'tab2']);
 const pz=W.m6yPrizeName&&W.m6yPrizeName();if(pz)L.push(['medal','Bosh sovrin: '+pz+' — mashq qiling va qatnashing',0,'y9shop']);
 const sd=H.sud;if(sd&&sd.open&&sd.open>Date.now()&&sd.open-Date.now()<864e5)L.push(['scale','Sud zali '+tm(sd.open)+' da boshlanadi.',1,'tab2']);
 S.news.filter((n,k)=>!S.seen.includes(n.id||k)).slice(0,3).forEach(n=>L.push([n.ic||'news',n.t,0,'story',S.news.indexOf(n)]));
 if(LSG('ntr')===new Date().toDateString())L.forEach(n=>{n[2]=0});   // «Hammasi o‘qildi» — bugun uchun
 return L}
// 26.11 (egasi, v8 4-poll): bitta qatorli sariq tepa — avatar · «Salom» + rejim ▾ · coin (+) · qo'ng'iroq; rejim pastdan oynada
// 26.11 (egasi 8-poll): 5 tab qaytdi — Bosh · Mashq · Doyse (markazda, sariq doira) · Dars · Profil; generator Doyse tepasida
const DT=()=>3;
const TT=t=>TN[t];
// 29.11 (DOY-0035, namuna): Boshda sariq rejim tugmasi; tab nomi; o'ngda seriya, qo'ng'iroq (Bosh), sozlama (Profil), coin
function hdr(){const unread=notes().filter(n=>n[2]).length,sk=S.H&&S.H.streak&&+S.H.streak.streak;
 R.querySelector('.k-hdr').innerHTML=(S.tab?'<b class="n-tt">'+E(TT(S.tab))+'</b><span class="grow"></span>':'<button type="button" class="k-mpill" data-a="modesheet" aria-label="Rejimni almashtirish: '+(S.mode==='sert'?'Milliy sertifikat':'Yuridik fanlar')+'">'+(S.mode==='sert'?'Milliy sertifikat':'Yuridik fanlar')+'<span aria-hidden="true">⌄</span></button><span class="grow"></span>')+
  (S.tab&&S.tab!==3&&sk?'<button type="button" class="n-bell n-fire" data-a="v15st" aria-label="Seriya: '+sk+' kun"><img src="img/i-olov.webp" alt="">'+sk+'</button>':'')+(S.tab===0?'<button type="button" class="n-bell" data-a="notif" aria-label="Bildirishnomalar"><img src="img/i-qongiroq.webp" alt="">'+(unread?'<em>'+unread+'</em>':'')+'</button>':'')+(S.tab===4?'<button type="button" class="n-bell" data-a="ptab" data-p="set" aria-label="Sozlamalar"><img src="img/i-sozlama.webp" alt=""></button>':'')+
  '<button type="button" class="n-coin" data-a="wallet" aria-label="Coinlar: '+fmt(coins())+'"><i aria-hidden="true"></i><span data-coin>'+fmt(coins())+'</span></button>'}
// 30.11 (egasi 15-poll): rol oynasi — 2 katta karta yonma-yon (muqova rasm), stiker va «Oddiy rejim» yo'q (u Sozlamalarda)
function modeSheet(){const o=(m,img,t,d)=>'<button type="button" class="k-mo2'+(S.mode===m?' on':'')+'" data-a="mode" data-m="'+m+'" role="radio" aria-checked="'+(S.mode===m)+'"><span class="cv"><img src="'+img+'" alt="" loading="lazy"></span><b>'+t+'</b><small>'+d+'</small></button>';
 sheet('<b class="k-st">Rejimni tanlang</b><div class="k-mo2s" role="radiogroup" aria-label="Rejim">'+o('fan','img/mq/b-fanlar.webp','Yuridik fanlar','Universitet fanlari')+(SERT?o('sert','img/mq/b-tezkor.webp','Milliy sertifikat','4 darslik · 40 qonun'):'')+'</div>')}
// 29.11 (DOY-0035, namuna): 3D ikonkali tablar — faol tab rangli, qolganlari kulrang
const TBI=['i-tarozi','rn-kazus','i-megafon','i-kitob','i-medal'];
function tabs(){R.querySelector('.k-tab').innerHTML=TN.map((n,i)=>'<button type="button" data-tab="'+i+'"'+(S.tab===i?' aria-current="page"':'')+'><img src="img/'+TBI[i]+'.webp" alt="" aria-hidden="true">'+n+(i===2?'<em class="k-unr" data-unread'+(W.m6unread?'':' hidden')+'>'+(W.m6unread||'')+'</em>':'')+'</button>').join('')}
function coinSet(v){if(S.H)S.H.coins=v;R.querySelectorAll('[data-coin]').forEach(e=>e.textContent=fmt(v))}
function render(keep){R.classList.toggle('pr',pro());if(W.m6yRoomsLoad)W.m6yRoomsLoad();['th_tungi','th_konst','th_oltin'].forEach(t=>D.documentElement.classList.toggle(t,!!S.H&&S.H.th===t));R.classList.toggle('lite',S.lite);hdr();tabs();const y=SCR.scrollTop;
 R.classList.toggle('sx',S.mode==='sert');
 if(S.mode==='sert'){if(S.tab>4)S.tab=3;SCR.innerHTML=[sxBosh,sxMashq,vChat,sxDars,vProfil][S.tab]();if(keep)SCR.scrollTop=y;sxLazy();if(S.tab===1)requestAnimationFrame(drawMap);if(S.tab===1&&W.m6yYaratOn)W.m6yYaratOn();if(S.tab===0||S.tab===2||S.tab===4)lazy();return}
 if(S.tab>4)S.tab=3;SCR.innerHTML=[vBosh,vMashq,vChat,vDars,vProfil][S.tab]();if(keep)SCR.scrollTop=y;
 if(S.tab===1)requestAnimationFrame(drawMap);if(S.tab===2){sudTick()}if(S.tab===3&&W.m6yYaratOn)W.m6yYaratOn();if(W.m6yBezRedraw)W.m6yBezRedraw();R.querySelectorAll('.k-car').forEach(c=>{const d=c.nextElementSibling;if(!d||!d.classList.contains('k-dots'))return;c.addEventListener('scroll',()=>{const k=Math.round(c.scrollLeft/Math.max(1,c.firstElementChild.offsetWidth+12));[...d.children].forEach((x,j)=>x.classList.toggle('on',j===k))},{passive:true})});lazy()}
function liteSet(v){S.lite=v;LSS('lite',v?1:0);R.classList.toggle('lite',v);R.querySelectorAll('[data-a="lite"]').forEach(e=>e.setAttribute('aria-checked',String(v)))}
// 17.11 o'lchov, 28.11 (DOY-0035): sekin telefonda oddiy rejim so'ramasdan yoqiladi; ⚡ bilan qaytariladi (tanlov saqlanadi).
function liteProbe(){if(S.lite||LSG('lite')!==null||RM.matches)return;
 let n=0,t0=0;const f=t=>{if(!t0)t0=t;n++;if(t-t0<2000)return requestAnimationFrame(f);const fps=n*1000/(t-t0),mem=navigator.deviceMemory||8;
  if((fps<35||mem<=2)&&D.visibilityState==='visible'){liteSet(true);toast('Oddiy rejim yoqildi — chaqmoq tugmasi bilan qaytarasiz')}};
 requestAnimationFrame(f)}
// v15 tungi tema: Profil kaliti (auto|light|dark), auto — Telegram colorScheme (brauzerda tizim sozlamasi)
function themeSet(){const m=LSG('theme')||'auto',t=tgw(),dk=m==='dark'||(m==='auto'&&(t&&!t.web?t.colorScheme==='dark':W.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches));
 D.documentElement.classList.toggle('m6dk',!!dk);try{typeof miniTheme==='function'&&miniTheme()}catch(e){}}
// v15 Telegram, 28.11 (DOY-0035): to'liq ekran va surib yopmaslik FAQAT test, jonli xona va storyda (Bot API 7.7 / 8.0)
let fullOn=false;
function tgFull(){const t=tgw();if(!t||t.web||!t.isVersionAtLeast)return;const on=!!R.querySelector('#k-quiz,.sv,.xn,.sxtm,#k-cg');if(on===fullOn)return;fullOn=on;
 try{t.isVersionAtLeast('7.7')&&t[on?'disableVerticalSwipes':'enableVerticalSwipes']()}catch(e){}
 try{t.isVersionAtLeast('8.0')&&/android|ios/.test(String(t.platform))&&t[on?'requestFullscreen':'exitFullscreen']()}catch(e){}}
function toast(t){R.querySelectorAll('.toast').forEach(x=>x.remove());const d=D.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;R.append(d);setTimeout(()=>d.remove(),2600)}

/* ---------- qoplamalar ---------- */
let lastF=null;
function sheet(h){closeSheet();lastF=D.activeElement;const d=D.createElement('div');d.className='dim';d.innerHTML='<div class="sh" role="dialog" aria-modal="true">'+h+'</div>';d.addEventListener('click',e=>{if(e.target===d)closeSheet()});R.append(d);const f=d.querySelector('button,input');f&&f.focus({preventScroll:true})}
function closeSheet(){R.querySelectorAll(':scope>.dim').forEach(x=>x.remove());try{lastF&&lastF.isConnected&&lastF.focus({preventScroll:true})}catch(e){}}
let ovF=null;
let mbFn=null;   // Telegram MainButton: bor bo'lsa «Keyingi» doim ko'rinadi, ichki tugma yashiriladi
function mainBtn(text,fn){const t=tgw(),b=t&&t.initData&&!t.web&&t.MainButton;if(!b||!b.show)return false;
 try{if(mbFn){b.offClick(mbFn);mbFn=null}if(!text){b.hide();return false}mbFn=fn;const cs=getComputedStyle(D.documentElement);b.setParams&&b.setParams({color:cs.getPropertyValue('--k-brand').trim(),text_color:cs.getPropertyValue('--k-black').trim()});b.setText(text);b.onClick(fn);b.show();return true}catch(e){return false}}
function over(title,h,id){mainBtn(null);if(!R.querySelector('.ov'))ovF=D.activeElement;closeOver(id,1);const d=D.createElement('div');d.className='ov';if(id)d.id='k-'+id;d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',String(title||(id==='quiz'?'Savol':'Oyna')).replace(/<[^>]*>/g,''));d.tabIndex=-1;setTimeout(()=>{if(d.isConnected&&!d.contains(D.activeElement)){const f=d.querySelector('.k-x,button,input');(f||d).focus({preventScroll:true})}},0);d.innerHTML=(title!==null?'<div class="top"><b>'+title+'</b><button type="button" class="k-x" data-a="closeov" aria-label="Yopish">×</button></div>':'')+h;R.append(d);backBtn();return d}
function closeOver(id,keep){mainBtn(null);R.querySelectorAll(id?'#k-'+id:'.ov').forEach(x=>x.remove());backBtn();if(!keep&&!R.querySelector('.ov'))ovBack()}
function ovBack(){try{ovF&&ovF.isConnected&&ovF.focus({preventScroll:true})}catch(e){}ovF=null}
function backBtn(){const t=tgw();if(!t||!t.BackButton)return;try{R.querySelector('.ov,.dim,.sv,#k-xn')?t.BackButton.show():t.BackButton.hide()}catch(e){}}
function back(){if(R.querySelector('#k-cg'))return;if(R.querySelector('.sv'))return A.sclose();if(R.querySelector(':scope>.dim'))return closeSheet();if(R.querySelector('#k-xn'))return W.m6RoomBack();if(R.querySelector('#k-quiz'))return A.qexit();const o=[...R.querySelectorAll('.ov')].pop();if(o){o.remove();backBtn();render(1);if(!R.querySelector('.ov'))ovBack()}}
const shh=(n,cls,t,s)=>'<div class="shh">'+(n?'<span class="ic '+cls+'" aria-hidden="true">'+(I[n]?ic(n):n)+'</span>':'')+'<div class="tx"><h3>'+t+'</h3>'+(s?'<span class="sm">'+s+'</span>':'')+'</div><button type="button" class="k-x" data-a="close" aria-label="Yopish">×</button></div>';

/* ---------- Bosh ---------- */
const WD=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'],MO=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
const tm=t=>{const d=new Date(t);return WD[d.getDay()]+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const DTC=10;   // Bugungi vazifa sandig‘i — v33.mjs COIN.dt
// «▲ N o‘rin bu hafta»: shu haftada shu qurilmada birinchi ko‘rilgan o‘ringa nisbatan (shortcut: server haftalik o‘rin tarixini saqlamaydi — kerak bo‘lsa m6.near ga qo‘shiladi)
// ---- v15 (27.11): Apple Today uslubi — umumiy bo'laklar ----
const dayW=['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'],monW=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];
// Today karta: k — ustki yorliq, t — sarlavha, s — izoh, img, btn — tugma matni, at — data-a va boshqa atributlar, dk — qora variant
function today(o){return '<button type="button" class="v15t'+(o.dk?' dk':'')+'" '+o.at+'><span class="k">'+(o.live?'<i class="ld" aria-hidden="true"></i>':'')+o.k+'</span><b class="t'+(String(o.t).replace(/<[^>]*>/g,'').split(/\s+/).some(w=>w.length>12)||String(o.t).length>22?' tl':'')+'">'+o.t+'</b>'+(o.s?'<span class="s">'+o.s+'</span>':'')+'<img src="'+o.img+'" alt="" aria-hidden="true"><span class="btn">'+o.btn+'</span></button>'}
// 28.11 (egasi 24-poll): Bosh tartibi — storylar → bugungi reja → takrorlash → sprint
const nextMs=n=>[3,7,30,100,365].find(x=>x>n)||n+1;
// story qatori: jonli/serial/sovg'a + yangiliklar (ko'rilgani kulrang)
// 28.11 (egasi): storylar rasmli — muqova yorliq/sarlavhadagi so'zdan; admin yozgan emoji o'rniga rasm
const SCOV=[[/sertifikat|milliy/i,'sertifikat'],[/imtihon|test|sinov/i,'imtihon'],[/seminar|jonli/i,'seminar'],[/dars|ustoz/i,'dars'],[/duel/i,'duel'],[/musobaqa|sovrin|yutuq|tanlov/i,'musobaqa'],[/reyting|liga/i,'reyting'],[/hamkor|taklif|do.st/i,'taklif'],[/kitob|konspekt|kodeks/i,'konspekt'],[/o.yin|yarat/i,'yarat'],[/narx|premium|chegirma|aksiya/i,'narx']];
const scov=n=>{const t=String((n.tag||'')+' '+(n.t||''));const m=SCOV.find(x=>x[0].test(t));const k=m?m[1]:'kashf';return (['musobaqa','duel','taklif','yarat'].includes(k)?'img/r17/b-':'r17/b-')+k+'.webp'};   // eski maskotsiz nusxalar Mini App'da
function stories(x){const it=(cls,a,ini,lbl,extra)=>'<button type="button" class="v15s'+(cls?' '+cls:'')+'" '+a+'><span class="rg"><span class="in">'+ini+'</span></span>'+(extra||'')+'<small>'+lbl+'</small></button>';
 let h=(x||[]).join('');
 h+=S.news.map((n,k)=>it(S.seen.includes(n.id||k)?'seen':'','data-a="story" data-k="'+k+'"','<img src="'+scov(n)+'" alt="" loading="lazy">',E(String(n.tag||n.t||'Yangilik')))).join('');
 return h?'<div class="v15st" role="list" aria-label="Storylar">'+h+'</div>':''}
const stIt=(a,img,lbl,cls)=>'<button type="button" class="v15s'+(cls?' '+cls:'')+'" '+a+'><span class="rg"><span class="in"><img src="'+img+'" alt=""></span></span>'+(cls==='live'?'<em>JONLI</em>':'')+'<small>'+lbl+'</small></button>';
// 28.11 (egasi 10-poll): Bosh namunadek — storylar · rol kaliti · Bugungi vazifa · halqalar · AI qatori · Davom etish (rasmli karusel)
// 28.11 (egasi 20-poll): bezaklar boshqalarga ko'rinadi — ramka (fr), ism rangi (nc), unvon (un), Doysecha kiyimi (dk)
const UNV={un_tergovchi:'Tergovchi',un_advokat:'Advokat',un_prokuror:'Prokuror',un_sudya:'Sudya',un_raisi:'Sud raisi',un_100kun:'100 kun'};
const lkA=lk=>lk?(lk.fr?' lk-'+E(lk.fr):'')+(lk.dk?' lk-'+E(lk.dk):''):'';   // avatar klasslari
const lkN=(nm,lk)=>'<span class="lkn'+(lk&&lk.nc?' lk-'+E(lk.nc):'')+'">'+nm+'</span>'+(lk&&lk.un&&UNV[lk.un]?'<span class="unv">'+UNV[lk.un]+'</span>':'');
const myLk=()=>{const H=S.H||{};return {fr:H.fr,nc:H.nc,un:H.un,dk:H.dk}};
W.m6lk={a:lkA,n:lkN};
// 29.11 (DOY-0035): eski papka-maskotsiz muqovalar Mini App'ning o'zida (img/mq), qolganlari sayt muqovasi
const MQ=['dhn','fh','ih','jh','kh','mh','mol','xoh'],mq=id=>{const k=String(id).toLowerCase();return MQ.includes(k)?'img/mq/'+k+'.webp':'muqova/'+E(k)+'.webp'};
const cover=()=>mq(fanId());
// «Hafta»: shu haftada (Du–bugun) faol bo'lgan kunlar / 7 — m6.cal dan (namuna 28.11)

// 29.11 (DOY-0035, namuna): seriya kartasi — maskot + 7 kun + bitta sariq tugma (bugungi vazifa shu yerda)
const WK=['Du','Se','Ch','Pa','Ju','Sh','Ya'];
function strk(H,n,N,done,cta){const st=H.streak||{},s=+st.streak||0,td=(new Date().getDay()+6)%7,end=st.today?td:td-1;
 const day=(d,k)=>{const on=k<=end&&end-k<s,now=k===td&&!st.today;return '<span><i class="'+(on?'on':now?'now':'')+'">'+(on?'<img src="img/i-olov.webp" alt="">':'')+'</i>'+d+'</span>'};
 const lbl=done?nextLbl():'Bugungi vazifa ▶';
 return '<div class="k-strk"><span class="ava"><img class="hop" src="img/'+(done?'mk-golib':'mk-salom')+'.webp" alt=""><b><img src="img/i-olov.webp" alt="">'+s+'</b></span><div class="tx"><div class="dys" aria-label="Seriya '+s+' kun">'+WK.map(day).join('')+'</div></div>'+(cta||'<button type="button" class="cta" data-a="'+(done?'nextstep':'daily')+'">'+lbl+'</button>')+'</div>'}
function vBosh(){const H=S.H;if(!H)return skel(4);if(NE.home)return netE('home',NE.home);
 const dt=H.dt||{},N=dt.n||10,n=dt.done?N:Math.min(N,dt.answered||0),done=!!dt.done,se=H.ser,P=H.pair;
 const serOk=se&&se.ready!==0&&se.ready!==false;
 const C=(a,img,l,cls)=>'<button type="button" class="k-ci'+(cls?' '+cls:'')+'" '+a+'><i><img src="'+img+'" alt="" fetchpriority="high"></i>'+l+'</button>';
 let h=say()+'<div class="k-cir">'+(S.live?C('data-a="joinlive"','img/mq/b-seminar.webp','Seminar','live'):C(S.news.length?'data-a="story" data-k="0"':'data-a="notif"','img/mq/b-akademiya.webp','Yangi'))+
  C('data-a="y9shop"','img/sovrin-iphone2.webp','Sovrin')+C('data-a="y9ann"','img/mq/b-fanlar.webp','Afsonalar')+C('data-a="invite"','img/mq/b-seminar.webp','Hamkor')+'</div>';
 if(S.mode==='sert')return h;   // 30.11 (egasi 12-poll): sert Bosh shu skeletdan — doiralar umumiy
 h+=strk(H,n,N,done)+mis(n,N);
 const DV=[];
 if(se){const ok=serOk&&!se.done;DV.push([ok?'serial':'mashq',null,'#2F7BF0',(se.ep?se.ep+'-qism':'Kunlik serial'),ok?E(se.t||'Kunlik serial'):(se.nextAt?'Keyingisi '+tm(se.nextAt):'Tez orada'),cover()])}
 DV.push(['juft',null,'#E0569A',P?E(P.name)+' · '+(P.n||0)+' kun':'Do‘st bilan birga',P?(P.me&&!P.them?'Do‘stingiz kutilmoqda':'Ikkalangiz bugun bajaring'):'Juft seriya','img/g2-juft.webp']);
 if(!S.diag)DV.push(['diag',null,'#2FB866','Darajangizni aniqlang','Diagnostika · 5 daqiqa','img/g/dars.webp']);
 h+='<div class="h2">Davom etish</div>'+gcar(DV.map(x=>[x[0],x[5],x[2],x[3],x[4]])).replace(/▶ O‘ynash/g,'Boshlash');
 h+=grid6([['data-a="y8kz"','rn-kazus','Kazus','g3'],['data-a="duel"','rn-jang','Jang','g6'],['data-a="blits"','t2-mix','Blits','g4'],['data-a="y9mk"','i-kitob','Kutubxona','g5'],['data-a="liga" data-t="w"','rn-liga','Liga','g1'],['data-a="deco"','mk-lupa','Garderob','g4']]);
 return h+(W.m6yPrize?W.m6yPrize():'')+(W.m6yPass?W.m6yPass():'')}
// 6 katak — ikkala rolda bir xil; ikonkalar darhol yuklanadi (loading=eager)
function grid6(L){const T6=(a,img,t,bg)=>'<button type="button" class="n-app" '+a+'><span class="n-ico '+bg+'"><img src="img/'+img+'.webp" alt="" fetchpriority="high"></span>'+t+'</button>';
 return '<div class="n-apps k-t3">'+L.map(x=>T6(...x)).join('')+'</div>'}
// 29.11 (DOY-0035, namuna): Doysecha gapi — har tab tepasida bitta gap, × bilan shu kunga yopiladi
const SAYT=[()=>LSG('sayr')?(S.H&&S.H.dt&&S.H.dt.done?'Bugun zo‘r! Ertaga yangi vazifa.':'Seriyangni uzma — bugun ham bir qadam.'):'Fanlar yoki Sertifikat — sariq tugmadan almashtirasiz.',()=>'Uch hokimiyat seni kutyapti.',()=>'Do‘stingni Jangga chaqir.',()=>S.live?'Seminar boshlandi — kir!':'Seminar kodi ustoz ekranida.',()=>'Garderobda yangi kiyim bor.'];
function say(){const d=new Date().toDateString(),o=LSG('sayx')||{};if(S.tab!==0||o[S.tab]===d)return '';LSS('sayr',1);
 return '<div class="k-say"><img src="img/mk-salom.webp" alt=""><p>'+SAYT[S.tab]()+'</p><button type="button" data-a="sayx" aria-label="Yopish">×</button></div>'}
// kunlik missiyalar: vazifa (server), kazus va jang (shu qurilmada, bugun)
function mis(n,N){const m=(LSG('mis')||{}).d===new Date().toDateString()?LSG('mis'):{},kz=m.kz?1:0,jg=m.jang?1:0,dn=(n>=N?1:0)+kz+jg;
 const row=(img,t,v,mx)=>'<div class="mi"><img src="img/'+img+'.webp" alt=""><span><b>'+t+'</b><span class="pb" aria-hidden="true"><i style="width:'+Math.round(v/mx*100)+'%"></i></span></span>'+(v>=mx?'<img class="ok" src="img/i-medal.webp" alt="Bajarildi">':'<small>'+v+'/'+mx+'</small>')+'</div>';
 return '<div class="k-mis"><div class="hd"><b>Bugungi missiyalar</b><span class="chipx"><img src="img/i-sandiq.webp" alt="">'+dn+'/3</span></div>'+row('t2-mc',N+' ta savol',n,N)+row('rn-kazus','1 ta kazus',kz,1)+row('rn-jang','1 ta jang',jg,1)+'</div>'}
W.m6mis=k=>{const d=new Date().toDateString(),L=LSG('mis')||{},m=L.d===d?L:{d};m[k]=1;LSS('mis',m)};
// vazifa bajarilgach: yangi serial qismi bo‘lsa — serial, aks holda keyingi mavzu
function nextStep(){const se=(S.H||{}).ser;return se&&!se.done&&se.ready!==0&&se.ready!==false?['serial','▶ Serialni ochish']:['mashq','▶ Mashqni davom ettirish']}
const nextLbl=()=>nextStep()[1];
const skel=n=>Array.from({length:n},()=>'<div class="skel" aria-hidden="true"></div>').join('')+'<span class="sm" role="status" style="text-align:center">Yuklanmoqda…</span>';

/* ---------- Mashq ---------- */
// 28.11 (egasi 10-poll): Mashq namunadek — rol kaliti · Tezkor o'yin · O'yinlar (4×2 3D) · Yarat · Fanlar javoni · Mavzular va mashqlar 3D panjarada · AI mashg'ulotlar
const APP=(a,img,t,g,b,lbl)=>'<button type="button" class="n-app" '+a+(lbl?' aria-label="'+lbl+'"':'')+'><span class="n-ico '+g+'"><img src="'+img+'" alt="" loading="lazy">'+(b?'<em>'+b+'</em>':'')+'</span>'+t+'</button>';
const hasTy=(t,k)=>!t.ty||t.ty.includes(k);
const TYG={mc:'g1',tf:'g2',ev:'g3',sort:'g4',num:'g5',err:'g6',multi:'g7'},TYS={mc:'Test',tf:'To‘g‘ri',ev:'Dalil',sort:'Saralash',num:'Son',err:'Xato',multi:'Bir nechta'};
// 29.11 (DOY-0035, namuna): katta rasmli o'yin kartalari karuseli — rasm + rangli pastki panel + «O'ynash»
const GCI={sxap:'i-kalendar',sxq:'i-kitob',sxr:'i-kubok',sxo:'t2-mix',deco:'i-toj',serial:'i-kitob',mashq:'i-kitob',juft:'i-olov',diag:'t2-num',team:'rn-liga',jang:'rn-jang',y8sud:'i-tarozi',y8kz:'rn-kazus',y8huj:'i-kitob',y8qonun:'i-megafon'};
const gcar=(L,lk)=>'<div class="k-car" role="list">'+L.map((x,i)=>'<button type="button" class="k-gc" role="listitem" style="--gc:'+x[2]+'" data-a="'+x[0]+'"><span class="art"><img src="'+(x[1].includes('/')?x[1]:'img/g/'+x[1]+'.webp')+'" alt="" loading="lazy">'+(x[5]?'<b>'+x[3]+'</b>':'')+'</span><span class="gbar"><span class="ic"><img src="img/'+(GCI[x[0]]||'i-kubok')+'.webp" alt=""></span><span class="t"><b>'+(x[5]||x[3])+'</b><small>'+x[4]+'</small></span><span class="play">'+(lk&&i?ic('lock')+' Premium':'▶ O‘ynash')+'</span></span></button>').join('')+'</div><div class="k-dots" aria-hidden="true">'+L.map((x,i)=>'<i'+(i?'':' class="on"')+'></i>').join('')+'</div>';
const MN=(a,img,t,sm,ico)=>'<button type="button" class="k-mini" '+a+'><span class="art"><img src="img/g/'+img+'.webp" alt="" loading="lazy" onerror="this.closest(\'.k-mini\').classList.add(\'noart\')"></span><span class="row"><span class="ic"><img src="img/'+ico+'.webp" alt=""></span><span><b>'+t+'</b><small>'+sm+'</small></span></span></button>';   // «Eng ko‘p o‘ynalgan» kartasi — ikkala rolda
function vMashq(){const T=topics(),cur=Math.max(0,T.findIndex(t=>t.p<60)),mt=S.mt===1?1:0;   // 0 — O'yinlar, 1 — Mavzular
 const top=say()+'<div class="k-mtabs" role="tablist">'+[[1,'Mavzular'],[0,'O‘yinlar']].map(x=>'<button type="button" role="tab" data-a="mtab" data-k="'+x[0]+'" aria-selected="'+(mt===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
 let h=gcar([['jang','img/mq/b-duel.webp','#F0483C','Kim tezroq javob beradi?','Duel · Liga','Jang'],['y8sud','g-sud','#2F7BF0','Sud zali','AI sudya'],['y8kz','img/mq/jh.webp','#6C4BE8','Kazus','60 soniya']],!pro());

 h+='<div class="h2">Eng ko‘p o‘ynalgan</div><div class="k-car">'+MN('data-a="y8huj"','../mq/fh','Hujjat tuzish','Da’vo · shartnoma','i-kitob')+MN('data-a="y8qonun"','g-qonun','Qonun o‘zgardi','Yangi tahrirlar','i-megafon')+MN('data-a="blits"','blits','Blits','60 soniya','t2-mix')+'</div>';
 const TYL=['mc','tf','ev','sort','num','err','multi'].filter(k=>!T.length||T.some(t=>hasTy(t,k)));
 h+='<div class="h2">Barcha o‘yinlar <small>'+(TYL.length+1)+'</small></div><div class="k-list">'+TYL.map(k=>'<button type="button" class="k-li" data-a="gty" data-k="'+k+'"><span class="ic '+TYG[k]+'"><img src="img/t2-'+k+'.webp" alt="" loading="lazy"></span><b>'+TYS[k]+'</b><span class="pp">O‘ynash</span></button>').join('')+'<button type="button" class="k-li" data-a="reyting"><span class="ic g0"><img src="img/rn-liga.webp" alt=""></span><b>Rekordlar</b><span class="pp">Ko‘rish</span></button></div>';
 const play=h;h='';
 const done=T.filter(t=>t.p>=60).length;
 h+='<div class="h2">Fanlar javoni</div><div class="n-shelf">'+
  '<button type="button" class="n-book" data-a="topic" data-i="'+cur+'"><span class="cv" style="background-image:url('+cover()+')">'+(T.length?'<em>'+done+'/'+T.length+'</em>':'')+'</span><b>'+E(fanName())+'</b>'+(T.length?'<span class="pb" aria-hidden="true"><i style="width:'+Math.round(done/T.length*100)+'%"></i></span>':'')+'</button>'+
  '<button type="button" class="n-book" data-a="'+(fanId()==='jh'?'sinov':'diag')+'"><span class="cv y"><em class="k">15 daq</em><strong>Darajam qanday?</strong></span><b>Darajam</b></button>'+
  '<button type="button" class="n-book" data-a="fans"><span class="cv k"><strong>Boshqa fanlar</strong></span><b>Hamma fanlar ›</b></button></div>';
 if(!T.length)h+='<div class="emp">'+XDs('oylayapti',110)+'<b>'+E(fanName())+'</b><span class="sm">'+(NE.tl&&!S.tl?'Internet sekin — mavzular yuklanmadi.</span>'+netE('tl')+'<span>':S.tl?'Bu fanning mavzular xaritasi hali tayyor emas. Aqlli mashq, Diagnostika va o‘yinlar ishlaydi.':'Mavzular yuklanmoqda…')+'</span></div>';
 else{const stars=T.reduce((a,t)=>a+t.st,0),X=[50,74,58,30,22,44,70,62,36];
  h+='<div class="h2">Mavzular <small>'+done+'/'+T.length+' · ★ '+stars+'/'+T.length*3+'</small></div><div class="k-map">'+T.map((t,i)=>{const st=t.p>=60?'done':i===cur?'now':i>cur?'lock':'';
   return '<button type="button" class="stop '+st+'" style="--x:'+X[i%X.length]+'%" data-a="topic" data-i="'+i+'" aria-label="'+t.no+'-mavzu: '+E(t.name)+', '+(t.p?t.p+'%':'boshlanmagan')+'">'+(st==='now'?'<img class="who hop" src="img/'+(owns('hat')?'mk-lupa':'mk-sakraydi')+'.webp" alt="">':'')+'<img class="pl" src="img/'+(st==='done'?'p-yashil':st==='now'?'p-oltin':'p-qulf')+'.webp" alt=""><span class="lbl">'+t.no+' · '+E(String(t.name).split(/\s+/).slice(0,2).join(' '))+'</span>'+(t.st?'<i class="st3" aria-hidden="true">'+'★'.repeat(t.st)+'</i>':'')+'</button>'}).join('')+'<div class="stop fin" style="--x:50%"><img class="pl" src="img/i-kubok.webp" alt=""></div></div>'}
 const topicsH=h;h='';
 const xk=S.H&&S.H.xk,due=xk?(+xk.due||0):0;
 h+='<div class="h2">Takrorlash</div><div class="n-apps">'+APP('data-a="aqlli"','img/rn-kazus.webp','Aqlli mashq','g3',due||'')+APP('data-a="'+(fanId()==='jh'?'sinov':'diag')+'"','img/rn-imtihon.webp',fanId()==='jh'?'Sinov':'Diagnostika','g1')+'</div>';
 return top+(mt?topicsH:play+h)}
/* «O‘zingizni sinab ko‘ring» — JH 500 test (Diagnostika o‘rnida). Bepul: 5 ta namuna; Premium 20/30/50; VIP yana «Hammasi» */
function svSheet(){const n=b=>'<button type="button" class="btn '+(b===20?'yl':'wh')+'" data-a="svgo" data-k="'+b+'">'+b+' savol</button>';
 sheet(shh('flask','y','O‘zingizni sinab ko‘ring','500 ta JH testi · 10 bo‘lim × 3 daraja')+'<p style="font-weight:600">Savollar oson → o‘rta → qiyin tartibida, hamma bo‘limlardan teng ulushda. Natijada har daraja va bo‘lim bo‘yicha foiz chiqadi.</p>'+
 (pro()?'<div class="two">'+n(20)+n(30)+'</div>'+n(50)+(vip()?'<button type="button" class="btn yl" data-a="svgo" data-k="all">'+ic('crown')+' Hammasi · cheklovsiz</button>':'<button type="button" class="lkh" data-a="pay">'+ic('crown')+' Hammasi — VIP’da (cheklovsiz)</button>')
 :'<button type="button" class="btn yl" data-a="svgo" data-k="sample">▶ 5 ta namuna</button><span class="sm">'+ic('lock')+' 20 / 30 / 50 savol — Premium’da, hammasi — VIP’da.</span><button type="button" class="btn wh" data-a="pay">'+ic('star')+' Premium haqida</button>')+'<span class="err" id="k-svE" hidden></span>')}
async function startSinov(k){const r=await call('m6.sinov',{n:k==='all'?'all':k==='sample'?'sample':+k},15000);
 if(ER(r)==='tier')return paySheet('Hamma savollar bir urinishda — VIP’da (cheklovsiz).');
 if(!r||!r.ok||!r.qs||!r.qs.length){const e=R.querySelector('#k-svE');if(e){e.textContent=errT(r);e.hidden=false}else toast(errT(r));return}
 if(r.best)S.svb=r.best;
 quiz({kind:'sv',k,qs:r.qs,sample:!!r.sample,no:'SV',jk:false,again:1,title:'O‘zingizni sinab ko‘ring'+(r.sample?' · namuna':' · '+r.qs.length+' savol')})}
// daraja va bo‘lim bo‘yicha foiz (server javob bermasa ham — masalan demo talaba)
function svStats(res){const L={o:[0,0],or:[0,0],q:[0,0]},B={};res.forEach(x=>{const q=Z.qs.find(y=>y.id===x.id);if(!q)return;const l=L[q.lv]||(L[q.lv]=[0,0]);l[0]++;l[1]+=x.ok;const g=B[q.bo]||(B[q.bo]=[0,0]);g[0]++;g[1]+=x.ok});const p=g=>g[0]?Math.round(g[1]*100/g[0]):null,o={};for(const k in B)o[k]=p(B[k]);return {byLvl:{oson:p(L.o),orta:p(L.or),qiyin:p(L.q)},byBo:o}}
function svBlock(v){if(!v)return '';const row=(t,p)=>p==null?'':'<div class="row sm" style="font-weight:800"><span style="width:62px;text-align:left">'+t+'</span><div class="bar" style="flex:1"><i style="width:'+p+'%"></i></div><span style="width:40px;text-align:right">'+p+'%</span></div>';
 const lv=row('Oson',v.byLvl.oson)+row('O‘rta',v.byLvl.orta)+row('Qiyin',v.byLvl.qiyin),bo=Object.keys(v.byBo||{}).length>1;if(!lv&&!bo)return '';   // hech bir qator yo‘q — bo‘sh karta chizilmaydi
 return '<div class="cd" style="width:100%;display:flex;flex-direction:column;gap:6px;text-align:left">'+(lv?'<b style="font-size:.9375rem">Daraja bo‘yicha</b>'+lv:'')+
 (bo?'<b style="font-size:.9375rem;margin-top:4px">Bo‘lim bo‘yicha</b>'+Object.keys(v.byBo).sort((a,b)=>a-b).map(k=>row(k+'-bo‘lim',v.byBo[k])).join(''):'')+'</div>'}
function gauge(d){const LV=['D','C','B','A','A+'],k=d?LV.indexOf(d.lv):-1,ang=(k<0?-90:-90+k*45)*Math.PI/180,nx=48+34*Math.sin(ang),ny=50-34*Math.cos(ang);
 return '<button type="button" class="cd st2" data-a="diag"><div class="row"><div class="gauge"><svg viewBox="0 0 96 56" aria-hidden="true"><defs><linearGradient id="k-gg"><stop offset="0" stop-color="var(--k-red)"/><stop offset=".5" stop-color="var(--k-brand)"/><stop offset="1" stop-color="var(--k-grn)"/></linearGradient></defs><path d="M10 50 A38 38 0 0 1 86 50" fill="none" stroke="var(--k-chip)" stroke-width="10" stroke-linecap="round"/><path d="M10 50 A38 38 0 0 1 86 50" fill="none" stroke="url(#k-gg)" stroke-width="10" stroke-linecap="round" opacity="'+(k>=0?1:.35)+'"/>'+(k>=0?'<line x1="48" y1="50" x2="'+nx.toFixed(1)+'" y2="'+ny.toFixed(1)+'" stroke="var(--k-ink)" stroke-width="3.5" stroke-linecap="round"/><circle cx="48" cy="50" r="4.5" fill="var(--k-ink)"/>':'')+'</svg></div><div class="tx"><b style="font-size:1rem">Diagnostika</b><span class="sm">'+(k>=0?'Oxirgi natija: <span data-nl>'+E(d.lv)+'</span> daraja'+(d.pc!=null?' · '+d.pc+'%':''):'Hali o‘tilmagan — darajangizni aniqlaymiz')+'</span></div></div><span class="btn wh sm2">'+(k>=0?'↻ Qayta tekshirish':'▶ Boshlash')+(pro()?'':' · 1/kun')+'</span></button>'}
function drawMap(){R.querySelectorAll('.map').forEach(drawTrail)}
function drawTrail(m){const o=m.querySelector('svg.trail');o&&o.remove();const r0=m.getBoundingClientRect(),P=[...m.querySelectorAll('.node')].map(n=>{const r=n.getBoundingClientRect();return[r.left-r0.left+r.width/2,r.top-r0.top+r.height/2]});if(P.length<2)return;
 let d='M'+P[0];for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k];d+=' C'+a[0]+','+(a[1]+70)+' '+b[0]+','+(b[1]-70)+' '+b[0]+','+b[1]}
 const v=D.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('class','trail');v.setAttribute('aria-hidden','true');v.innerHTML='<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" opacity=".28"/>';m.prepend(v)}

/* mavzu oynasi: slayder 5…cap, 7 tur */
const TY={mc:'Test',tf:'To‘g‘ri / noto‘g‘ri',err:'Xato bo‘lak',multi:'Bir nechta to‘g‘ri',num:'Son',sort:'Saralash',ev:'Dalil'};
const TYE={mc:'list',tf:'check',err:'cut',multi:'checks',num:'hash',sort:'layers',ev:'doc'};
const TS=new Set();let PK=10,TI=0,GK='';
const gameHd=(k,T,i)=>'<div class="shh"><span class="ic" aria-hidden="true"><img src="img/t2-'+k+'.webp" alt="" style="width:40px;height:40px"></span><div class="tx"><h3>'+TY[k]+'</h3><span class="sm">Mavzuni tanlang</span></div><button type="button" class="k-x" data-a="close" aria-label="Yopish">×</button></div><div class="k-tch" role="radiogroup" aria-label="Mavzu">'+T.map((x,n)=>hasTy(x,k)?'<button type="button" role="radio" data-a="gtop" data-i="'+n+'" aria-checked="'+(n===i)+'"><b>'+x.no+'</b>'+E(x.name)+'</button>':'').join('')+'</div>';
let TYK=Object.keys(TY);   // ochiq mavzudagi bor turlar (m6.topics ty)
const tyTxt=()=>TS.size?'Tanlangan: '+[...TS].map(t=>TY[t]).join(', '):TYK.length>1?'Aralash — '+TYK.length+' turdan: '+TYK.map(k=>TY[k].toLowerCase()).join(', '):'Savollar: '+TY[TYK[0]].toLowerCase();
const tq=k=>{const T=S.T||{};return +(T[k]!=null?T[k]:(T.tq||{})[k])||0};
const capN=()=>vip()?0:(tq('cap')||(pro()?proN():10));   // 0 — VIP: cheklovsiz
const proN=()=>tq('pro')||(pro()&&tq('cap'))||20;   // bepul kunlik mashq / Premium savol chegarasi
// 30.11 (egasi 4-poll): gk — O'yinlar tabidan: o'yin oynasi (o'yin nomi, mavzu chip, son); mavzu rasmi va savol turi qayta chiqmaydi
function topicSheet(i,gk){const T=topics(),t=T[i];if(!t)return;TI=i;GK=gk||'';const cap=capN(),MX=Math.max(6,Math.min(40,t.cnt||40));PK=Math.min(10,cap||10);   // slayder oxiri «hammasi» (VIP’da son yozilmaydi)
 TYK=Object.keys(TY).filter(k=>!t.ty||t.ty.includes(k));[...TS].forEach(k=>{if(!TYK.includes(k))TS.delete(k)});
 sheet((gk?gameHd(gk,T,i):'<div class="tpc" aria-hidden="true"><img src="tm/'+E(String(fanId()).toLowerCase())+'-'+E(t.id)+'.webp" alt="" onerror="this.parentNode.remove()"></div><div class="shh"><span class="ic c'+(i%9)+'" style="background:var(--cc);color:var(--tc,var(--k-white));font-family:var(--f-d);font-weight:800;font-size:1.125rem" aria-hidden="true">'+t.no+'</span><div class="tx"><h3>'+E(t.name)+'</h3><span class="sm">'+(t.p?t.p+'% o‘zlashtirildi':'Hali boshlanmagan')+'</span></div><button type="button" class="k-x" data-a="close" aria-label="Yopish">×</button></div><div class="bar"><i style="width:'+t.p+'%"></i></div>')+
 '<div class="sld"><div class="row" style="justify-content:center;gap:12px"><span id="k-sldX" data-m="salom">'+XDs('salom',70)+'</span><div><div class="num"><span id="k-pkN">10</span> <small id="k-pkU">savol</small></div><div class="meta" id="k-pkM"></div></div></div>'+
 '<input class="rng" id="k-pkR" type="range" min="5" max="'+MX+'" step="1" value="10" aria-label="Savol soni" aria-describedby="k-pkM" data-mx="'+MX+'">'+
 '<div class="ends"><span>5</span><span>hammasi</span></div></div>'+
 (gk?'':'<b style="font-size:.9375rem">Savol turi</b><div class="tyc" role="group" aria-label="Savol turi"><button type="button" class="mix" data-a="ty" data-k="all" aria-pressed="'+!TS.size+'"><span class="e" aria-hidden="true"><img src="img/t2-mix.webp" alt=""></span><span><b>Aralash — '+TYK.length+' tur</b><small aria-hidden="true">'+TYK.map(k=>ic(TYE[k])).join('')+'</small></span></button>'+
 TYK.map(k=>'<button type="button" class="ty'+k.toUpperCase()+'" data-a="ty" data-k="'+k+'" aria-pressed="'+TS.has(k)+'"><span class="e" aria-hidden="true"><img src="img/t2-'+k+'.webp" alt=""></span>'+TY[k]+'</button>').join('')+'</div><span class="sm" id="k-tyT">'+tyTxt()+'</span>')+
 '<span class="err" id="k-tqE" hidden></span><button type="button" class="btn yl" data-a="go" data-i="'+i+'">▶ Boshlash · <span id="k-pkT">10</span> savol</button>');pkSet(PK)}
function pkSet(n){const R2=R.querySelector('#k-pkR');if(!R2)return;const MX=+R2.dataset.mx,cap=capN(),v=Math.max(5,Math.min(n,cap||MX,MX));PK=v;R2.value=v;
 R2.style.setProperty('--f',((v-5)/(MX-5)*100)+'%');R2.style.setProperty('--lk',(cap?Math.min(100,(cap-5)/(MX-5)*100):100)+'%');
 const all=!cap&&v>=MX;R.querySelector('#k-pkN').textContent=all?'Hammasi':v;R.querySelector('#k-pkU').textContent=all?'':'savol';R.querySelector('#k-pkT').textContent=all?'hammasi':v;
 R.querySelector('#k-pkM').textContent=all?'mavzudagi hamma savol · har 10 to‘g‘ri javobga coin':'≈ '+Math.max(2,Math.round(v*0.6))+' daqiqa · +'+(Math.floor(v/10)+5)+' coin gacha';   // to‘g‘ri javob 1 coin + yakun bonusi 5 (mini6 TQ.bonus)
 const m=v<=10?'salom':v<=20?'golib':'hayrat',X=R.querySelector('#k-sldX');if(X.dataset.m!==m){X.dataset.m=m;X.innerHTML=XDs(m,70)}}

// faqat ilovaning o'z aylanuvchi qatlamini suradi; scrollIntoView Telegram oynasini ham surib, sarlavha yo'qolardi
function inScroll(el,near){let p=el.parentElement;while(p&&p.id!=='m6'&&!(p.scrollHeight>p.clientHeight&&/auto|scroll/.test(getComputedStyle(p).overflowY)))p=p.parentElement;if(!p||p.id==='m6')return;
 const a=el.getBoundingClientRect(),b=p.getBoundingClientRect(),d=near?Math.min(a.top-b.top,Math.max(0,a.bottom-b.bottom)):a.top-b.top;p.scrollBy({top:d,behavior:RM.matches?'auto':'smooth'})}
W.m6Scroll=inScroll;
// coin sahifasidagi maqsad: hali olinmagan, hozirgi balansdan keyingi eng arzon bezak
W.m6Goal=yb=>{const H=S.H||{},own=new Set(H.own||[]),L=(H.shop||[]).filter(x=>x.cos==='fr'&&!x.ach&&x.left!==0&&!own.has(x.id)&&!SHOP_OLD.has(x.id)).sort((a,b)=>a.p-b.p);return L.find(x=>x.p>yb)||L[0]||null};

/* ---------- savol: normallashtirish ---------- */
function nq(q,src){if(typeof q.q==='string')return {id:q.id,typ:'mc',t:q.q,o:q.o||[],c:q.c,iz:q.e||'',s:q.s,top:q.t,why:q.why};return Object.assign({},q,{typ:q.typ||'mc'})}
function manba(q){const s=String(q.s||'');
 if(/Manba/.test(s))return s.replace(/^\W*Manba:\s*/,'');
 if(/^\d/.test(s))return (fanId()==='jh'?'JK ':'')+s.split(';').map(p=>{const[a,b]=p.split(':');return a+'-m.'+(b?' '+b+'-q.':'')}).join(', ');
 const m=String(q.iz||'').match(/\b[A-ZʼА-Я]{1,5}\s*\d+(?:¹)?-m\.(?:\s*\d+-q\.)?/);return m?m[0]:''}
const isOk=(q,a)=>q.typ==='multi'?(Array.isArray(a)&&Array.isArray(q.c)&&a.length===q.c.length&&q.c.every(x=>a.includes(x))):q.typ==='num'?Number(String(a).replace(',','.'))===Number(q.c):a===q.c;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- test ---------- */
let Z=null,tmrI=null;
function quiz(o){closeSheet();if(!o.qs||!o.qs.length){toast('Savollar topilmadi — keyinroq urinib ko‘ring');return}
 Z={qs:o.qs.map(nq),i:0,ok:0,o,ans:null,sel:[],combo:0,res:[],al:[],hide:null,hint:false,hp:(o.kind==='blitz'||o.kind==='duel')?3:null,t0:Date.now(),qt0:Date.now()};qDraw()}
function qDraw(){const q=Z.qs[Z.i],a=Z.ans,done=a!==null,L='ABCDE',dis=done?' disabled':'',show=done||Z.hint,mb=manba(q);
 const dots='<span class="bar" style="flex:1;min-width:80px"><i style="width:'+Math.round((Z.i+(done?1:0))*100/Z.qs.length)+'%"></i></span>';
 let h='<div class="top"><button type="button" class="k-x" data-a="qexit" aria-label="Chiqish">×</button><div class="qd" role="img" aria-label="'+(Z.i+1)+'-savol, jami '+Z.qs.length+'">'+dots+'</div>'+(Z.o.sec?'<span class="pill" id="k-tmr" aria-live="off">⏱</span>':'')+(Z.hp!=null?'<span class="pill" aria-label="Jon: '+Z.hp+'">'+ic('heart','on').repeat(Z.hp)+ic('heart').repeat(3-Z.hp)+'</span>':'')+(Z.combo>=2?'<span class="pill combo">'+i3('i-olov')+' '+Z.combo+'x</span>':'')+'</div><div class="qz" id="k-qz"><span class="sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+E(Z.o.title)+' · '+(Z.i+1)+' / '+Z.qs.length+'</span>';
 h+='<div class="paper'+(S.mode==='sert'||Z.o.kind==='sx'||Z.o.bank==='sert'?'':' oq')+'"><div class="ph2"><span>'+ic('doc')+' Ish №'+E(Z.o.no||'00')+'-'+(Z.i+1)+'</span><span class="stamp">'+(TY[q.typ]||'Test')+'</span></div>';
 if(q.ttl)h+='<span class="sm">'+E(q.ttl)+'</span>';
 if(q.typ==='err'){let k=-1;h+='<div class="qt">'+E(q.t).replace(/\[\[(.+?)\]\]/g,(m,x)=>{k++;let c='seg';if(done&&k===q.c)c+=' no';else if(done&&k===a)c+=' ok';return '<button type="button" class="'+c+'" data-a="ans" data-k="'+k+'"'+dis+'>'+x+'</button>'})+'</div>'+(done?'':'<span class="sm">Gapdagi noto‘g‘ri bo‘lakni bosing</span>')}
 else h+='<div class="qt">'+E(q.t)+'</div>';
 if(show&&mb)h+='<span class="mnb">'+ic('book')+' Manba: '+E(mb)+(Z.hint&&!done?' · joker':'')+'</span>';
 else if(Z.hint&&!done)h+='<span class="mnb">'+ic('book')+' '+E(String(q.iz||'').split(/[.;]/)[0].slice(0,140))+'</span>';
 h+='</div>';
 if(!done&&Z.o.jk!==false){const can50=['mc','sort','ev'].includes(q.typ)&&q.o&&q.o.length>=3;h+='<div class="jk">'+(can50?'<button type="button" data-a="j50"'+(Z.hide?' class="used" disabled':coins()<20?' class="kam"':'')+'>'+ic('cut')+' 50/50 · 20 coin</button>':'')+'<button type="button" data-a="jmod"'+(Z.hint?' class="used" disabled':coins()<30?' class="kam"':'')+'>'+ic('book')+' Modda · 30 coin</button><span class="cn">'+ic('coin')+' <span data-coin>'+fmt(coins())+'</span></span></div>'}
 if(['mc','tf','sort','ev'].includes(q.typ))(q.o||[]).forEach((x,k)=>{let c='';if(done){if(k===q.c)c=' ok';else if(k===a)c=' no'}else if(Z.hide&&Z.hide.includes(k))c=' gone';const lb=q.typ==='ev'?'Dalil '+String(x).replace(/^m(\d\d)e(\d)$/,'$1·$2'):x;h+='<button type="button" class="op'+c+'" data-a="ans" data-k="'+k+'"'+(done||(Z.hide&&Z.hide.includes(k))?' disabled':'')+'><i>'+L[k]+'</i><span>'+E(lb)+'</span>'+(done&&q.pc?'<b class="opc" aria-label="'+(+q.pc[k])+'% talaba tanlagan">'+(+q.pc[k])+'%</b>':'')+'</button>'});
 if(q.typ==='multi'){(q.o||[]).forEach((x,k)=>{const on=Z.sel.includes(k);let c='';if(done){if(q.c.includes(k))c=' ok';else if(on)c=' no'}else if(on)c=' on';h+='<button type="button" class="op'+c+'" data-a="mtog" data-k="'+k+'"'+dis+' aria-pressed="'+on+'"><i>'+(on||(done&&q.c.includes(k))?'✓':L[k])+'</i><span>'+E(x)+'</span></button>'});if(!done)h+='<span class="err" id="k-mE" hidden>Kamida bitta javobni belgilang.</span><button type="button" class="btn yl" data-a="mchk">Tekshirish</button>'}
 if(q.typ==='num'){h+='<form id="k-numF" class="row" novalidate><label for="k-numIn" class="sm" style="position:absolute;left:-9999px">Javob</label><input class="in" id="k-numIn" inputmode="decimal" autocomplete="off" placeholder="Son yozing" value="'+(done?E(a):'')+'"'+dis+'>'+(q.u?'<span class="pill">'+E(q.u)+'</span>':'')+'</form>';if(!done)h+='<span class="err" id="k-numE" hidden></span><button type="submit" form="k-numF" class="btn yl">Tekshirish</button>';else if(!isOk(q,a))h+='<span class="sm">To‘g‘ri javob: <b style="color:var(--k-ink)">'+E(q.c)+' '+E(q.u||'')+'</b></span>'}
 if(done){const g=Z.res[Z.i],G=['Zo‘r! Davom etamiz.','Aynan shunday!','To‘ppa-to‘g‘ri! Davom etamiz.'],B=['Hechqisi, bu mavzuni yana bir o‘qib chiqing.','Yaqin edi! Izohga e’tibor bering.','Bu savol Aqlli mashqqa tushadi — yana uchrashamiz.'],end=Z.i+1>=Z.qs.length||Z.hp===0;
  h+='<div class="ex ex1 '+(g?'ok':'no')+'">'+XDs(g?'togri':'hechqisi',44)+'<b>'+(g?'To‘g‘ri!':'Xato')+' <span>'+E((g?G:B)[Z.i%3])+(Z.combo>=3&&g?' '+Z.combo+' ta ketma-ket!':'')+(a===-1?' Vaqt tugadi.':'')+(Z.hp===0?' Jonlar tugadi.':'')+'</span></b>'+(q.iz?'<div>'+E(q.iz)+'</div>':'')+'</div>'+'<button type="button" class="btn yl" data-a="next">'+(end?'Natijani ko‘rish':'Keyingi →')+'</button>'+(['mc','tf','sort','ev'].includes(q.typ)?'<button type="button" class="btn wh" data-a="qask">'+i3('i-megafon')+' Chatda so‘rash</button>':'')}
 h+='</div>';const was=R.querySelector('#k-quiz');const d=over(null,h,'quiz');if(was)d.style.animation='none';
 if(done){const nb=d.querySelector('[data-a="next"]');if(nb&&mainBtn(nb.textContent,()=>A.next()))nb.hidden=true;const ex=d.querySelector('.ex');ex&&inScroll(ex,1)}else{Z.qt0=Date.now();const f=d.querySelector('.op:not([disabled]),.seg,#k-numIn');f&&f.focus({preventScroll:true})}
 tick()}
function tick(){clearInterval(tmrI);const o=Z.o;if(!o.sec)return;
 const per=o.kind==='duel',end=per?Z.qt0+o.sec*1000:Z.t0+o.sec*1000;
 const f=()=>{if(!Z){clearInterval(tmrI);return}const s=Math.max(0,Math.ceil((end-Date.now())/1000)),el=R.querySelector('#k-tmr');if(el)el.textContent='⏱ '+s;
  if(s<=0){clearInterval(tmrI);if(per){if(Z.ans===null)answer(-1)}else{Z.timeUp=1;result()}}};
 f();if(per&&Z.ans!==null)return;tmrI=setInterval(f,500)}
function answer(a){if(!Z||Z.ans!==null)return;const q=Z.qs[Z.i],g=a!==-1&&isOk(q,a);Z.ans=a;Z.res[Z.i]=g;Z.al[Z.i]=a;
 if(Z.o.kind==='contest'){Z.res[Z.i]=null;hap('ok');return A.next()}   // 29.11: musobaqada to‘g‘ri javob mijozda yo‘q — «xato» ko‘rsatilmaydi, ball serverdan
 if(g){Z.ok++;Z.combo++}else{Z.combo=0;if(Z.hp!=null)Z.hp=Math.max(0,Z.hp-1)}
 if(Z.o.kind==='dt'&&!KOM())callR('dt.ans',{i:Z.o.idx[Z.i],j:typeof a==='number'?a:-1}).then(r=>{if(r&&r.res)Z&&(Z.dtRes=r.res),S.dtRes=r.res});
 hap(g?'ok':'no');qDraw();fx(g)}
function fx(g){if(RM.matches||S.lite)return;const qv=R.querySelector('#k-quiz');if(!qv)return;
 if(g){const c=D.createElement('div');c.className='cf2';for(let k=0;k<16;k++){const i=D.createElement('i');i.style.setProperty('--dx',(Math.random()*240-120)+'px');i.style.setProperty('--dy',(Math.random()*-160-20)+'px');i.style.setProperty('--r',(Math.random()*540-270)+'deg');c.append(i)}qv.append(c);setTimeout(()=>c.remove(),950);if(Z&&Z.o.kind==='sx')return;   // sertifikat o‘yini coin bermaydi
  const o=qv.querySelector('.op.ok,.seg.no,.ex.ok')||qv,f=D.createElement('span');f.className='fly';f.textContent='+1 coin';const rq=qv.getBoundingClientRect(),ro=o.getBoundingClientRect();f.style.left=Math.max(10,ro.right-rq.left-70)+'px';f.style.top=(ro.top-rq.top)+'px';qv.append(f);setTimeout(()=>f.remove(),950)}
 else{const e=qv.querySelector('.op.no,.ex.no');e&&e.classList.add('shk')}}

/* natija: yakunlovchi amallar (har tur o‘z API si bilan) */
async function finish(o,res,ok,tot){setTimeout(homeAsk,2500);
 const R0={},al=()=>o.qs.map((_,i)=>typeof Z.al[i]==='number'?Z.al[i]:-1),net=r=>{if(ER(r)==='net')R0.err=SAVE_NET;return r},
  ans=Z.qs.map((q,i)=>Z.res[i]===undefined?null:{id:q.id,a:Z.al[i]}).filter(Boolean);   // server baholaydi (16.11)
 try{
  if(o.kind==='tq'){const loc=tpLocal(res),r=KOM()?null:net(await callR('m6.tq.done',Object.assign({fan:o.fan,res:ans},o.topics?{topics:o.topics}:{topic:o.topic})));
   if(r&&r.ok){R0.coin=r.coin;R0.xp=r.xp;R0.right=r.right;R0.list=r.res;if(r.left!=null&&S.T&&S.T.tq)S.T.tq.left=r.left}else if(r&&ER(r)&&ER(r)!=='net')R0.err=errT(r);
   const P=r&&r.ok&&r.tp||loc;Object.keys(P).forEach(t=>setTp(t,P[t]))}
  else if(o.kind==='xk'||o.kind==='blitz'){if(o.kind==='blitz')W.m6mis('jang');if(!o.bank)net(await callR('xk.ans',{res}));else if(o.kind==='xk')net(await callR('act.add',{n:tot,ok}));if(o.kind==='blitz'){const r=o.sid?net(await callR('blitz.done',{sid:o.sid,ans:al()})):null;if(r&&r.ok)R0.right=r.right;if(ok>S.blits){S.blits=ok;LSS('blits',ok);R0.rec=1}}}
  else if(o.kind==='sv'){R0.sv=svStats(res);const r=KOM()?null:net(await callR('m6.sinov.done',{res:ans}));if(r&&r.ok){R0.sv={byLvl:r.byLvl,byBo:r.byBo};R0.right=r.right;R0.coin=r.coin;R0.xp=r.xp;if(r.best)S.svb=r.best}else if(r&&ER(r)!=='net')R0.err=errT(r)}
  else if(o.kind==='diag'){const r=net(await callR('diag.finish',Object.assign({res},o.bank?{bank:o.bank}:{})));if(r&&!r.err){if(!o.bank){S.diag={lv:r.level,pc:r.pct};LSS('diag',S.diag)}R0.lv=r.level;R0.weak=r.weak}}
  else if(o.kind==='duel'){W.m6mis('jang');const r=net(await callR('m6.duel.rand.done',{id:o.id,ans:al()}));if(r&&r.ok){R0.duel=r;R0.coin=r.coin}else if(!R0.err)R0.err=errT(r)}
  else if(o.kind==='ser'){const r=net(await callR('ser.done',{ep:o.ep,ans:al()}));if(r&&r.ok)R0.coin=r.coins}
  else if(o.kind==='contest'){const r=net(await callR('contest.submit',o.fan?{ans:al(),fan:o.fan}:{ans:al()}));if(r&&r.ok)R0.score=r.score;else if(r&&!r.dup&&!R0.err)R0.err=errT(r)}
  else if(o.kind==='dt'){if(S.dtRes)R0.coin=S.dtRes.coins}
  else if(o.kind==='ug')net(await callR('ug.res',{id:o.id,n:tot,ok}))
 }catch(e){}
 return R0}
// har savol o‘z mavzusiga (q.m): {mavzu: foiz}
function tpLocal(res){const by={};res.forEach(x=>{const q=Z.qs.find(y=>y.id===x.id),t=q&&q.m||Z.o.topic;if(!t)return;const g=by[t]||(by[t]=[0,0]);g[0]++;g[1]+=x.ok});const o={};for(const t in by)o[t]=Math.round(by[t][1]*100/by[t][0]);return o}
let RQ=null;
async function result(){clearInterval(tmrI);if(!Z)return;const o=Z.o,tot=o.sec&&o.kind==='blitz'?Math.max(1,Z.i+(Z.ans!==null?1:0)):Z.qs.length;let ok=Z.ok,pc=Math.round(ok/Math.max(1,tot)*100);
 const res=Z.qs.map((q,i)=>Z.res[i]===undefined?null:{id:q.id,ok:Z.res[i]?1:0}).filter(Boolean);
 RQ={qs:Z.qs,res:Z.res,al:Z.al,ok,tot,pc,o};const zz=Z;
 over('Natija','<div class="qz" style="align-items:center;justify-content:center">'+XDs('oylayapti',110)+'<span class="sm" role="status">Natija saqlanmoqda…</span></div>','res');closeOver('quiz');Z=zz;
 const X=await finish(o,res,ok,tot);Z=null;RQ.X=X;
 // m6.tq.done / m6.sinov.done: to‘g‘riligini server baholaydi — ekran va yulduzlar server javobidan (mijoz hisobi faqat zaxira)
 if(X.list){const by=new Map(X.list.map(x=>[String(x.id),!!x.ok]));RQ.res=RQ.qs.map((q,i)=>by.has(String(q.id))?by.get(String(q.id)):RQ.res[i])}
 if(o.kind==='contest'&&X.score!=null){ok=+X.score;pc=Math.round(ok*100/Math.max(1,tot));RQ.ok=ok;RQ.pc=pc}
 if(X.right!=null){ok=+X.right;pc=Math.round(ok*100/Math.max(1,tot));RQ.ok=ok;RQ.pc=pc}
 if(o.kind==='dt'||o.kind==='ser'||o.kind==='tq'||o.kind==='sv'||o.kind==='diag'||o.kind==='duel'||o.kind==='blitz')refresh();
 const T=topics(),nextT=o.kind==='tq'&&o.ti!=null&&o.ti<T.length-1;
 // 29.11 (egasi: «sokin oq» namunasi, 36-poll R11): halqa + 3 ko‘rsatkich + xatolar; qolgani «Tafsilot» ichida
 const title=String(o.title).split(' · ')[0],bad=tot-ok,sec=Math.round((Date.now()-zz.t0)/1000),btn=(a,t,c,d)=>'<button type="button" class="btn '+c+'" data-a="'+a+'"'+(d||'')+'>'+t+'</button>';
 const note=(o.kind==='duel'&&X.duel?(X.duel.win?'G‘alaba! ':'Raqib kuchliroq. ')+'Raqib: '+(+X.duel.opp)+' ta to‘g‘ri.':X.lv?'Darajangiz: '+E(X.lv):X.rec?'Yangi rekord!':'');
 const next=nextT?['topic','Keyingi mavzu →',' data-i="'+(o.ti+1)+'"']:o.kind==='tq'||o.again?['again',o.kind==='tq'?'Yana shu mavzu':'Yana bir marta','']:['home','Bosh sahifa',''];
 over('Natija','<div class="qz nt">'+
  '<div class="nt-ring" role="img" aria-label="'+tot+' savoldan '+ok+' tasi to‘g‘ri"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>'+(ok?'<circle class="f" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="'+pc+' 100"/>':'')+'</svg><span><b>'+ok+'</b> / '+tot+'</span></div>'+
  '<h3>'+E(title)+'</h3>'+(note?'<p>'+note+'</p>':'')+
  '<div class="nt-m"><span><b>'+pc+'%</b>aniqlik</span><span><b>'+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'</b>vaqt</span><span><b>+'+(+X.coin||0)+'</b>coin</span></div>'+
  (X.err?'<span class="err" role="alert">'+E(X.err)+'</span>':'')+svBlock(X.sv)+(o.sample?btn('pay',ic('star')+' To‘liq test — 20 / 30 / 50 savol, Premium','yl'):'')+
  (bad>0?btn('rxato','Xatolarni mashq qil · '+bad,'yl'):'')+btn(next[0],next[1],bad>0?'wh':'yl',next[2])+
  '<details class="nt-d"><summary>Tafsilot</summary><div class="qstrip">'+RQ.qs.map((_,k)=>'<button type="button" class="'+(RQ.res[k]===true?'k1':RQ.res[k]===false?'k0':'kn')+'" data-a="rq" data-k="'+k+'" aria-label="'+(k+1)+'-savol: '+(RQ.res[k]===true?'to‘g‘ri':RQ.res[k]===false?'xato':'javobsiz')+'">'+(k+1)+'</button>').join('')+'</div>'+
  btn('rstory',ic('share')+' Storyga joylash','wh')+btn('rchat','Chatga ulashish','wh',' data-t="'+E(title)+'" data-ok="'+ok+'" data-n="'+tot+'"')+btn('share','Do‘stga yuborish','wh')+
  (nextT?btn('again','Yana shu mavzu','wh'):'')+(next[0]!=='home'?btn('home','Bosh sahifa','wh'):'')+(W.m6yPrize?W.m6yPrize():'')+'</details></div>','res');render(1);
 if(o.kind==='dt'){LSS('dt1',1);setTimeout(askAfterDaily,1200);setTimeout(chnGate,1600)}
 if(o.sample)setTimeout(()=>{if(R.querySelector('#k-res'))paySheet('Namuna tugadi: '+ok+' / '+tot+'. To‘liq test — 20, 30 yoki 50 savol, daraja va bo‘limlar bo‘yicha tahlil bilan.')},900)}

/* ---------- boshlovchilar ---------- */
async function busy(el,f){if(el&&el.dataset.busy)return;if(el){el.dataset.busy=1;el.setAttribute('aria-busy','true')}try{return await f()}finally{if(el){delete el.dataset.busy;el.removeAttribute('aria-busy')}}}
async function startTopic(i,btn){const t=topics()[i];if(!t)return;
 const all=!capN()&&PK>=+(R.querySelector('#k-pkR')||{dataset:{mx:999}}).dataset.mx;
 const r=await call('m6.tq',{fan:fanId(),topic:t.id,n:all?999:PK,types:[...TS],lang:LNG()},15000);const er=R.querySelector('#k-tqE');
 if(ER(r)==='limit'){if(S.T&&S.T.tq)S.T.tq.left=0;return moreSheet('tq','',null)}
 if(ER(r)==='cap'){return paySheet('Bu tarifda '+(r.cap||capN())+' tagacha savol. Ko‘prog‘i — '+(pro()?'VIP’da (cheklovsiz)':'Premium va VIP’da')+'.')}
 if(!r||!r.ok){if(er){er.textContent=errT(r);er.hidden=false}else toast(errT(r));return}
 if(!r.qs.length){if(er){er.textContent=TS.size?'Bu turdagi savol bu mavzuda yo‘q — boshqa tur tanlang.':'Bu mavzuning savollari hali tayyor emas.';er.hidden=false}return}
 if(S.T&&S.T.tq&&r.left!=null)S.T.tq.left=r.left;
 quiz({kind:'tq',fan:r.fan||fanId(),topic:t.id,ti:i,no:t.no,qs:r.qs,title:t.name+(TS.size?' · '+[...TS].map(k=>TY[k]).join(', '):' · aralash')})}
async function startDaily(){const r=await call('dt.get',{},12000);if(!r||!r.ok)return toast(errT(r));if(r.done)return toast('Bugungi vazifa bajarilgan — ertaga yangisi');
 S.dtq=r.qs;S.dtRes=null;const idx=[],qs=[];r.qs.forEach((q,i)=>{if(!r.a||r.a[i]===null||r.a[i]===undefined){idx.push(i);qs.push(q)}});if(!qs.length)return toast('Bugungi vazifa bajarilgan');
 quiz({kind:'dt',qs,idx,no:'DT',title:'Bugungi vazifa · aralash'})}
async function startXk(){if(S.mode==='sert'){const r=await call('sert.xk',{},12000);if(!r||!r.ok)return toast(errT(r));if(!r.qs.length)return toast('Hali xatolar yo‘q — sertifikat testlarini ishlang, xatolar shu yerga yig‘iladi');return quiz({kind:'xk',bank:'sert',qs:r.qs,no:'AQ',title:'Aqlli mashq · sertifikat xatolari',again:1})}
 const H=S.H||{};if(!(H.xk&&H.xk.due)){
  return sheet(shh('target','o','Aqlli mashq','Xatolar va zaif mavzular')+'<div class="emp" style="padding:6px">'+XDs('salom',90)+'<b>'+(H.xk&&H.xk.total?'Bugun takrorlash yo‘q':'Hali xatolar yo‘q')+'</b><span class="sm">'+(H.xk&&H.xk.total?'Xatolar 1, 3 va 7 kundan keyin qayta beriladi — kerakli kuni shu yerda chiqadi.':'Biror mavzuni ishlang — xato qilgan savollaringiz shu yerga yig‘iladi va kerakli vaqtda qayta beriladi.')+'</span></div><button type="button" class="btn yl" data-a="tab" data-tab="1">Mavzularga</button>')}
 const r=await call('xk.due',{n:10},12000);if(!r||!r.ok||!r.qs||!r.qs.length)return toast(r&&r.ok?'Takrorlash uchun savol yo‘q':errT(r));
 quiz({kind:'xk',qs:r.qs,no:'AQ',title:'Aqlli mashq · xatolaringiz',again:1})}
async function startDiag(){const sb=S.mode==='sert',bk=sb?{bank:'sert'}:{};const r=await call('diag.start',bk,12000);if(ER(r)==='kam')return toast('Sertifikat bankida savol hali kam');if(ER(r)==='limit')return moreSheet('fu','d',startDiag);if(!r||!r.qs)return toast(errT(r));quiz({kind:'diag',bank:sb?'sert':'',qs:r.qs,no:'DG',title:sb?'Sertifikat diagnostikasi · 40 qonun':'Diagnostika'})}
async function startBlitz(sp){const sb=S.mode==='sert';sp=sp===1;const r=await call('blitz.start',Object.assign(sp?{sprint:1}:{},sb?{bank:'sert'}:{}),12000);if(ER(r)==='kam')return toast('Sertifikat bankida savol hali kam');if(ER(r)==='limit')return moreSheet('fu','b',startBlitz);if(!r||!r.qs)return toast(errT(r));quiz({kind:'blitz',bank:sb?'sert':'',sid:r.sid,qs:r.qs,sec:r.sec||30,no:'BL',title:sp?'Kazus sprint · 3 daqiqa':(sb?'Sertifikat blitsi · ':'Blits · ')+(r.sec||30)+' soniya',jk:false,again:1})}
async function startDuel(){const sb=S.mode==='sert',bk=sb?{bank:'sert'}:{};const r=await call('m6.duel.rand',bk,12000);if(ER(r)==='kam')return toast('Sertifikat bankida savol hali kam');if(!r||!r.ok||!r.qs)return toast(errT(r));
 const o=r.opp||{};quiz({kind:'duel',id:r.id,qs:r.qs,sec:r.per||12,no:'DU',jk:false,title:'Duel · raqib: '+(o.name||'talaba'),again:1})}
async function startSer(){const r=await call('ser.get',{},12000);if(ER(r)==='locked')return toast('Keyingi qism '+(r.nextAt?tm(r.nextAt):'tez orada')+' ochiladi');if(!r||!r.ok)return toast(errT(r));
 if(r.done)return sheet(shh('film','o',E((r.info&&r.info.t)||r.t||'Kunlik serial'),(r.ep?r.ep+'-qism':'')+' · ko‘rildi')+'<p style="font-weight:600">'+E(r.cliff||'Bugungi qism tugadi. Keyingi qism ertaga ochiladi.')+'</p><button type="button" class="btn wh" data-a="close">Yopish</button>');
 sheet(shh('film','o',E(r.t||'Kunlik serial'),(r.ep?r.ep+'-qism · ':'')+r.qs.length+' savol')+(r.s?'<p style="font-weight:600">'+E(r.s)+'</p>':'')+'<button type="button" class="btn yl" data-a="sergo">▶ Boshlash</button>');S.serR=r}

/* ---------- Doyse tabi ---------- */
const CTF={klassik:'«Klassik»: 20 ta test savoli',tasnif:'«Tasnif marafoni»: 20 ta holatni toifaga ajrating',aralash:'«Aralash duel»: test + tasnif + juftlash'};   // center.mjs CT_FMTS, v33.js CTF bilan bir xil; davomiylik — center.mjs CT_MIN (16), sovrin — TOP-10 ga coin
// 28.11 (egasi 10-poll): Doyse namunadek — Duel · Chatlar · Liga; Yarat → Mashq; Musobaqa, Sud zali, Ekotizim pastda (3D panjara)
// 28.11 (16-poll): Chat tabi — suhbatlar; Duel va Liga Mashq tabiga ko'chdi
function vChat(){const F=(S.fr||[]).slice(0,12);return say()+(W.m6yChatSeg?W.m6yChatSeg():'')+(W.m6yLiveSahna?W.m6yLiveSahna():'')+(S.fr&&!S.fr.length?'<div class="cd"><b>Do‘stlaringiz hali yo‘q</b><span class="sm">Taklif qiling — duel, juft seriya va shaxsiy chat ochiladi.</span><button type="button" class="btn yl sm2" data-a="invite">Do‘st taklif qilish</button></div>':'')+(F.length?'<div class="k-frrow">'+F.map(f=>'<button type="button" data-a="y9chat" data-room="f:'+E(f.id)+'" data-t="'+E(f.name)+'"><span class="a2'+(f.today?' on':'')+'" aria-hidden="true">'+E(f.ini)+'</span><small>'+E(String(f.name).split(' ')[0])+'</small></button>').join('')+'</div>':'')+gcar([['team','chat','#E0569A','Do‘stlar jamoasi','5 kishigacha']]).replace('▶ O‘ynash','Ochish')+(W.m6yRooms?W.m6yRooms():'')+'<button type="button" class="cd row k-spr" data-a="y9sh"><span class="ic o" aria-hidden="true">'+ic('spark')+'</span><div class="tx"><b>Sahna</b><span class="sm">Ustoz efirlari va talabalar chiqishi</span></div><span class="chev" aria-hidden="true">›</span></button>'}
// 29.11 (DOY-0035, egasi): Duel, Blits, Liga — bitta «Jang» kartasi va bitta oyna (ilgari 3–4 joyda takrorlanardi)
function duelCard(){const H=S.H;if(!H)return skel(1);const rk=H.rank||{},NR=S.near;
 return '<button type="button" class="k-gc w" style="--gc:#6C4BE8" data-a="jang"><span class="art"><img src="img/g/jang.webp" alt=""><b>Jang</b></span><span class="gbar"><small>'+E(rk.name||'Bronza')+' liga'+(NR&&NR.place?' · #'+NR.place:'')+(S.dn>0?' · '+S.dn+' kishi kutyapti':' · Duel · Blits · Liga')+'</small><span class="play">'+ic('swords')+' Boshlash</span></span></button>'}
function jangOpen(){const o=(a,img,t,d)=>'<button type="button" class="k-mo" '+a+'><img src="'+img+'" alt=""><span><b>'+t+'</b><small>'+d+'</small></span></button>';
 sheet(shh('swords','o','Jang','')+o('data-a="duel"','img/rn-jang.webp','Duel','Tasodifiy raqib yoki do‘st · stavka')+o('data-a="blits"','img/t2-mix.webp','Blits','60 soniya'+(S.blits?' · rekord '+S.blits:''))+o('data-a="liga" data-t="w"','img/rn-liga.webp','Liga','Haftalik · fan reytingi · OTM'))}
/* 28.11 (egasi 16-poll, 7–8): alohida Liga ekrani — Haftalik (ko'tarilish zonasi), Fan Elo, OTM */
let LGT='w';
async function ligaOpen(t){LGT=t||LGT;const seg='<div class="k-shseg k-lg">'+[['w','Haftalik'],['e','Fan Elo'],['o','OTM']].map(x=>'<button type="button" data-a="liga" data-t="'+x[0]+'" aria-pressed="'+(LGT===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
 const put=h=>over('Liga','<div class="qz">'+seg+h+'</div>','lg');
 if(LGT==='w'){put(vDoyse());if(!S.near){const r=await call('m6.near',{fan:''},12000);if(r&&r.ok){S.near=r;if(LGT==='w'&&R.querySelector('#k-lg'))put(vDoyse())}}return}
 put(skel(3));const r=await call(LGT==='e'?'elo.home':'y8.liga',LGT==='e'?{fan:fanId()}:{},12000);if(!R.querySelector('#k-lg'))return;if(!r||!r.ok)return put('<div class="emp"><b>Yuklanmadi</b><span class="sm">'+errT(r)+'</span></div>');
 const row=(i,a,b,me)=>'<div class="n-cell'+(me?' me':'')+'"><span class="si p'+Math.min(i,4)+'">'+i+'</span><span class="tx"><b>'+E(a)+'</b></span><b>'+E(b)+'</b></div>';
 if(LGT==='e')put('<div class="h2">'+E(fanName())+' <small>duel reytingi</small></div>'+(r.top.length?'<div class="n-grp">'+r.top.map(x=>row(x.place,x.me?'Siz':x.name,x.r,x.me)).join('')+'</div>':'<div class="cd"><span class="sm">Bu fanda hali duel o‘ynalmagan. Birinchi duel reytingni boshlaydi (1000 dan).</span></div>')+duelCard());
 else put('<div class="h2">OTM ligasi <small>shu hafta</small></div>'+((r.rows||[]).length?'<div class="n-grp">'+r.rows.map((x,i)=>row(i+1,x.name+' · '+x.n+' kishi',fmt(x.xp),x.u===r.my)).join('')+'</div>':'<div class="cd"><span class="sm">Hali natija yo‘q.</span></div>')+'<button type="button" class="btn wh" data-a="y8liga">'+(r.my?'OTM ni o‘zgartirish':'OTM ni tanlash')+'</button>')}
function vDoyse(){const H=S.H;if(!H)return skel(3);const rk=H.rank||{},NR=S.near;let h='';
 h+='<div class="h2">Liga</div>';
 if(!NR)h+=NE.near?netE('near'):'<div class="skel" aria-hidden="true"></div>';
 else if(!((NR.top3&&NR.top3.length)||(NR.near&&NR.near.length)))h+='<div class="n-empty"><img src="img/mk-salom.webp" alt=""><b>Bu hafta hali natija yo‘q</b><p>Birinchi o‘yindan keyin reytingga tushasiz</p><button type="button" class="btn yl" data-a="tab" data-tab="1">▶ Birinchi o‘yin</button></div>';
 else{const row=(pl,nm,sub,xp,me,lk)=>'<div class="n-cell'+(me?' me':'')+'"><span class="si p'+Math.min(pl,4)+lkA(lk)+'">'+pl+'</span><span class="tx"><b>'+lkN(nm,lk)+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><b>'+fmt(xp)+'</b></div>';
  h+='<div class="n-grp"><div class="n-lh"><span class="shd">'+E(String(rk.name||'B').slice(0,1))+'</span><span><b>'+E(rk.name||'Bronza')+' liga</b><small>Haftalik reyting</small></span></div>'+
   (NR.top3||[]).map((x,k)=>row(k+1,E(x.name),'',x.xp,0,x.lk)).join('')+'<div class="k-up">▲ Ko‘tarilish zonasi — TOP-7</div>'+
   (NR.near||[]).filter(n=>n.place>3).map(n=>row(n.place,n.me?'Siz':E(n.name),'','',n.me,n.me?myLk():n.lk)).join('')+
   '<button type="button" class="n-cell" data-a="reyting"><span class="si ln">'+ic('trophy')+'</span><span class="tx"><b>To‘liq reyting</b></span><span class="chev">›</span></button></div>'}
 const TP=S.tops,tl=(t,L,u)=>L&&L.length?'<div class="h2">'+t+'</div><div class="n-grp">'+L.slice(0,5).map((x,k)=>'<div class="n-cell"><span class="si p'+Math.min(k+1,4)+lkA(x.lk)+'">'+(k+1)+'</span><span class="tx"><b>'+lkN(E(x.name),x.lk)+'</b></span><b>'+fmt(x.v)+u+'</b></div>').join('')+'</div>':'';
 if(TP)h+=tl('Boylar',TP.boy,' coin')+tl('Kolleksionerlar',TP.kol,' bezak');   // 28.11: raqobat
 if(W.m6yGrid)h+=W.m6yGrid();
 const sd=H.sud||{},sz=S.sud||{},now=Date.now(),live=sd.live||(sd.open&&now>=sd.open&&now<sd.close),L=sudLeft(sd.open);
 const na=!live&&!sd.open&&!H.err;   // musobaqa hali e’lon qilinmagan — tugmalarsiz matn
 h+='<div class="dk2 sud" style="gap:9px"><div class="row"><span class="gold" style="font-size:1.25rem;flex:1">'+ic('scale')+' Sud zali</span><span class="sm">'+(sd.open?tm(sd.open):'')+'</span></div><span style="font-weight:700;font-size:.9375rem">'+E(CTF[sd.fmt]||sd.fmt||'Haftalik musobaqa')+' · 16 daqiqa · TOP-10 ga coin'+'</span>'+
  (na?'<span class="sm">Keyingi musobaqa hali e’lon qilinmagan — e’lon qilinganda shu yerda chiqadi va bot eslatadi.</span>':live?'<span class="pill redp" style="align-self:flex-start">● JONLI — hozir davom etmoqda</span>':L?'<div class="cd3" id="k-sudc" role="timer" aria-label="Boshlanishigacha">'+['kun','soat','daq'].map((u,k)=>'<div><b>'+L[k]+'</b><span>'+u+'</span></div>').join('')+'</div>':'')+
  (na?'':sz.n?'<div class="row"><span class="avs">'+(sz.faces||[]).slice(0,5).map(f=>'<i>'+E(typeof f==='string'?f:f.ini||'')+'</i>').join('')+'</span><span class="sm" style="flex:1">'+sz.n+' ishtirokchi yozildi</span></div>':NE.sud?netE('sud'):S.sud===null?'':'<span class="sm">Hali hech kim yozilmagan — birinchi bo‘ling</span>')+
  '<span class="sm">O‘tgan hafta: '+(sz.last&&sz.last.length?sz.last.slice(0,3).map((x,k)=>(k+1)+'. '+E(x.name)).join(' · '):S.sud?'g‘oliblar hali yo‘q — birinchi musobaqa shu yakshanba':'…')+'</span>'+
  (na?'</div>':'<div class="two"><button type="button" class="btn dkb sm2" data-a="sudrem" aria-pressed="'+!!sz.rem+'">'+(sz.rem?'✓ Eslatiladi':ic('bell')+' Eslatma')+'</button><button type="button" class="btn yl sm2" data-a="'+(live?'contest':'join')+'" aria-pressed="'+!!sz.joined+'">'+(live?'▶ Kirish':sz.joined?'✓ Ro‘yxatdasiz':'Qatnashaman')+'</button></div></div>');
 h+='<div class="h2">Ekotizim <small>bir profil — hamma tizim</small></div><div class="y4grid">'+ORB.map((p,i)=>'<button type="button" class="y4t" data-a="orbp" data-i="'+i+'"><img src="'+p[0]+'" alt="" loading="lazy"><b>'+p[1]+'</b></button>').join('')+'</div>';
 return h}
const ORB=[['img/o-studiya.webp','Studiya','Video darslar va kontent yaratish','img/l-doyse.webp','https://doyse.uz/#/yarat'],['img/l-doyse.webp','doyse.uz sayti','Kompyuterda to‘liq platforma','','https://doyse.uz/'],['img/l-aplus.webp','A+ sertifikat','Milliy sertifikatga tayyorlov','','https://t.me/aplushuquq_bot?startapp=src_doyse'],['img/m-ilmbek.svg','Ilmiy agent','Ilmbek — dissertatsiya va maqola yordamchisi','','https://t.me/ilmiyagentbot?startapp=src_doyse']];
function podium(t,u){t=t||S.near.top3;return '<div class="pod">'+[1,0,2].map(k=>{const x=t[k];if(!x)return '<div></div>';return '<div><span class="pa p'+(k+1)+(k===0?' g1':'')+'">'+E(ini(x.name))+'</span><b>'+E(x.name)+'</b>'+(u?'<small>'+fmt(x.xp)+' '+u+'</small>':'')+'<span class="blk p'+(k+1)+'" style="height:'+[62,46,34][k]+'px" aria-hidden="true">'+(k+1)+'</span></div>'}).join('')+'</div>'}
function neigh(){const N=S.near;return (N.near||[]).map(n=>'<div class="nb'+(n.me?' me':'')+'"><u>'+n.place+'</u><span class="tx">'+(n.me?'Siz':E(n.name))+'</span>'+(n.me?' ◀':'')+'</div>').join('')+(N.place>50&&N.toTop50>0?'<div class="row sm" style="margin-top:4px"><span>TOP-50 gacha</span><div class="bar" style="flex:1"><i style="width:'+Math.max(4,Math.min(96,100-N.toTop50/10))+'%"></i></div></div>':'')}
function sudLeft(t){if(!t||t<=Date.now())return null;let m=Math.floor((t-Date.now())/60000);const d=Math.floor(m/1440);m-=d*1440;const h=Math.floor(m/60);return [d,h,m-h*60].map(pad)}
let sudI;function sudTick(){clearInterval(sudI);const f=()=>{const e=R.querySelector('#k-sudc');if(!e||S.tab!==2){clearInterval(sudI);return}const v=sudLeft(S.H&&S.H.sud&&S.H.sud.open);if(!v)return render(1);e.textContent=v[0]+' kun';e.nextElementSibling&&(e.nextElementSibling.textContent=v[1]+' soat '+v[2]+' daq')};sudI=setInterval(f,15000)}
let SV=0,SVt;
function storyOpen(k){clearTimeout(SVt);const o=R.querySelector('.sv');o&&o.remove();if(k<0)k=0;const L=S.news;if(k>=L.length)return A.sclose();SV=k;const x=L[k],key=x.id||k;if(!S.seen.includes(key)){S.seen.push(key);LSS('seen',S.seen.slice(-60))}
 const d=D.createElement('div');d.className='sv '+dk(k);d.setAttribute('role','dialog');d.setAttribute('aria-label','Yangilik: '+x.t);
 d.innerHTML='<div class="bars" aria-hidden="true">'+L.map((_,i)=>'<i class="'+(i<k?'done':i===k?'run':'')+'"><b></b></i>').join('')+'</div><div class="row" style="margin-top:10px"><span style="font-weight:800;flex:1">'+E(x.tag||'Yangilik')+'</span><button type="button" class="k-x" data-a="sclose" aria-label="Yopish">×</button></div><div class="body"><img class="svim" src="'+scov(x)+'" alt=""><h4>'+E(x.t)+'</h4>'+(x.d?'<p>'+E(x.d)+'</p>':'')+'</div>'+(x.go?'<button type="button" class="btn yl" data-a="sgo">'+E(x.b||'Ko‘rish')+'</button>':'<button type="button" class="btn yl" data-a="sclose">Yopish</button>')+'<button type="button" class="nav" style="left:0" data-a="sprev" aria-label="Oldingi"></button><button type="button" class="nav" style="right:0" data-a="snext" aria-label="Keyingi"></button>';
 R.append(d);backBtn();d.querySelector('.k-x').focus({preventScroll:true});if(!RM.matches&&!S.lite)SVt=setTimeout(()=>storyOpen(SV+1),5000)}
// news.list «go»: tab:<bo‘lim>, pl:<ilova>, prem, https://…
const TABK={bosh:0,home:0,mashq:1,tayyorlov:1,doyse:2,doy:2,dars:3,cls:3,seminar:3,profil:4,stat:4};
function goLink(u){u=String(u||'');if(!u)return;if(/^https?:/.test(u))return openL(u);
 const m=u.match(/^(?:tab:|#\/?)?([a-z]+)$/i);if(u.startsWith('pl:')){const o=ORB.find(x=>x[4].includes(u.slice(3)));return openL(o?o[4]:'https://doyse.uz/')}
 if(u==='prem'||u==='pay')return paySheet('');
 if(m&&TABK[m[1].toLowerCase()]!=null){S.tab=TABK[m[1].toLowerCase()];closeOver();closeSheet();render();SCR.scrollTop=0;return}openL('https://doyse.uz/'+u.replace(/^[#\/]+/,'#/'))}

/* ---------- Dars tabi ---------- */
const GOLD={vik:'mc',juft:'multi',tas:'sort',xot:'mc',mil:'mc'};   // eski saqlangan darslar (16.11 gacha «o‘yin» kalitlari) → savol turi
const gty=k=>GOLD[k]||k;
// 28.11 (egasi 10-poll): Dars namunadek — qora dars kartasi (jonli bo'lmasa shu kartada QR) · Boshqa dars kodi · qora AI yordamchi · Guruh
function vDars(){const g=S.grp,H=S.H||{},gr=E((me().sgr||me().gr||(g&&g.gid)||'')+'');let h=say();
 const HERO=(a,t,inner)=>'<div class="k-gc w" style="--gc:#2F7BF0"'+(a?' role="button" tabindex="0" '+a:'')+'><span class="art"><img src="img/mq/b-seminar.webp" alt=""><b>'+t+'</b></span>'+inner+'</div>';
 if(S.live)h+=HERO('data-a="joinlive"','Seminar boshlandi','<span class="gbar"><span class="t"><b>'+(gr?gr+'-guruh':'Seminar')+'</b><small>Xona kodi '+E(S.live)+'</small></span><span class="play">Kirish</span></span>');
 else if(H.lv&&H.lv.code)h+=HERO('data-a="lvj" data-c="'+E(H.lv.code)+'"',E(H.lv.title||'Jonli o‘yin'),'<span class="gbar"><span class="t"><b>Jonli o‘yin</b><small>Ustozingiz ochdi</small></span><span class="play">Qo‘shilish</span></span>');
 else h+=HERO('','Seminar yoki jonli o‘yin','<form class="gbar n-kod" id="k-kodF" novalidate><button type="button" class="ic" data-a="qr" aria-label="QR skanerlash"><img src="img/i-kamera.webp" alt=""></button><label class="vh" for="k-kodIn">Dars kodi</label><input id="k-kodIn" maxlength="6" placeholder="000000" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text"><button type="submit" class="play">Kirish</button><span class="err" id="k-kodE" hidden></span></form>');
 const T6=(a,img,t,bg)=>'<button type="button" class="n-app" '+a+'><span class="n-ico '+bg+'"><img src="img/'+img+'.webp" alt="" loading="lazy"></span>'+t+'</button>';
 h+='<div class="h2">Kutubxona</div><div class="k-car"><button type="button" class="k-mini" data-a="y9mk"><span class="art"><img src="img/g/dars.webp" alt="" loading="lazy" onerror="this.closest(\'.k-mini\').classList.add(\'noart\')"></span><span class="row"><span class="ic"><img src="img/i-kitob.webp" alt=""></span><span><b>Konspektlar</b><small>Talabalar yozgan</small></span></span></button></div>';
 h+='<div class="n-apps k-t3">'+T6('data-a="mkopen"','t2-sort','Yaratish','g3')+T6('data-a="y9sh"','i-megafon','Sahna','g2')+T6('data-a="y8ustoz"','mk-salom','Ustoz AI','g5')+'</div>';
 const ai=(q,t,sm)=>'<button type="button" class="n-cell" data-a="y8ustoz" data-q="'+q+'"><span class="tx"><b>'+t+'</b><small>'+sm+'</small></span><span class="chev">›</span></button>';
 h+='<div class="n-aib dk"><div class="n-aih"><span class="ava"><img src="img/mk-oylaydi.webp" alt=""></span><span><b>AI yordamchi <span class="star">'+ic('spark')+'</span></b><small>'+E(fanName())+'</small></span></div><div class="n-aigrp">'+
  ai('Bugungi seminar mavzusini 5 daqiqada tushuntir','Mavzuni tushuntir','5 daqiqada asosiy tushunchalar')+ai('Esse uchun reja tuz','Essega reja','Kirish · asosiy qism · xulosa')+
  '<button type="button" class="n-cell" data-a="mkopen"><span class="tx"><b>O‘zingiz uchun dars'+(pro()?'':' <span class="n-lk">Premium</span>')+'</b><small>Mavzu, o‘yin va savol sonini tanlang</small></span><span class="chev">›</span></button></div></div>';
 if(pro()&&S.ml&&S.ml.length)h+='<div class="h2">Mening darslarim</div><div class="n-grp">'+S.ml.map((l,k)=>'<button type="button" class="n-cell" data-a="mkplay" data-k="'+k+'"><span class="si ln">▶</span><span class="tx"><b>'+E(l.name)+'</b><small>'+l.n+' savol · '+(l.topics||[]).length+' mavzu</small></span><span class="chev">›</span></button>').join('')+'</div>';
 if(W.m6yYarat)h+='<div id="k-gen">'+W.m6yYarat()+'</div>';
 h+='<div class="h2">Guruh</div>';
 if(g){const WD2=['Du','Se','Ch','Pa','Ju','Sh','Ya'],dd=Array.isArray(g.days)?WD2.filter((dn,k)=>g.days.includes(k)||g.days.includes(dn)):[];
  h+='<div class="n-grp"><div class="n-cell"><span class="si ln">'+ic('cap')+'</span><span class="tx"><b>'+E(g.gid)+'-guruh</b><small>'+(g.n||0)+' talaba'+(g.rank?' · liga #'+g.rank:'')+'</small></span></div>'+
   (g.teacher?'<div class="n-cell"><span class="si ln">'+ic('user')+'</span><span class="tx"><b>Ustoz</b><small>'+E(g.teacher)+'</small></span></div>':'')+
   (dd.length?'<div class="n-cell"><span class="si ln">'+ic('cal')+'</span><span class="tx"><b>Seminar kunlari</b><small>'+dd.join(' · ')+'</small></span></div>':'')+'</div>'}
 else if(g===null)h+='<div class="n-empty"><img src="img/mk-salom.webp" alt=""><b>Doimiy guruhingiz hali yo‘q</b><p>Ustozingiz havola yuboradi → havolani bosasiz → ustoz tasdiqlaydi</p></div>';
 else h+=NE.grp?netE('grp'):'<div class="skel" aria-hidden="true"></div>';
 return h+premCard()+aGroupsFan()}
const DB={t:new Set(),g:new Set(['mc']),n:12};
function mkName(){const T=topics(),t=T.filter(x=>DB.t.has(x.id)).map(x=>x.no),g=[...DB.g].map(k=>TY[k]);return 'Mavzu '+t.slice(0,3).join(', ')+(t.length>3?' +'+(t.length-3):'')+' · '+g.slice(0,2).join(' + ')}
const mkMax=()=>vip()?40:Math.max(6,capN());
function mkOpen(){const T=topics();if(!T.length)return toast('Bu fan mavzulari hali yuklanmagan');if(!DB.t.size)DB.t.add(T[0].id);DB.n=Math.min(DB.n,mkMax());
 over('O‘z darsingiz','<div class="qz"><div class="stepn"><i>1</i>Mavzular</div><div class="tch" role="group" aria-label="Mavzular">'+T.map(t=>'<button type="button" data-a="mkt" data-k="'+E(t.id)+'" aria-pressed="'+DB.t.has(t.id)+'" aria-label="'+E(t.name)+'">'+t.no+'</button>').join('')+'</div><span class="sm" id="k-mkT"></span>'+
 '<div class="stepn"><i>2</i>Savol turi <span class="sm">1–4 ta</span></div><div class="gch" role="group" aria-label="Savol turi">'+Object.keys(TY).map(k=>'<button type="button" data-a="mkg" data-k="'+k+'" aria-pressed="'+DB.g.has(k)+'"><span aria-hidden="true">'+ic(TYE[k])+'</span>'+TY[k]+'</button>').join('')+'</div>'+
 '<div class="stepn"><i>3</i>Savollar soni <span class="sm">'+(vip()?'cheklovsiz':proN()+' tagacha')+'</span></div><div class="sld" style="padding:10px 12px"><div class="num"><span id="k-mkN">'+DB.n+'</span> <small>savol</small></div><input class="rng" id="k-mkR" type="range" min="5" max="'+mkMax()+'" step="1" value="'+DB.n+'" aria-label="Savollar soni"><div class="ends"><span>5</span><span>'+mkMax()+'</span></div></div>'+
 '<span class="err" id="k-mkE" hidden></span><div class="cd row" style="padding:9px 12px"><span class="sm" style="flex:1">Nomi: <b id="k-mkNm" style="color:var(--k-ink)"></b></span></div><button type="button" class="btn yl" data-a="mkgo">▶ Darsni boshlash</button><button type="button" class="btn wh sm2" data-a="link" data-u="https://doyse.uz/#/yarat">Ko‘proq sozlamalar — Studiyada ↗</button></div>','mk');mkSync()}
function mkSync(){const e=R.querySelector('#k-mkT');if(!e)return;const T=topics();e.textContent=DB.t.size?'Tanlangan: '+T.filter(x=>DB.t.has(x.id)).map(x=>x.no).join(', '):'Kamida bitta mavzu tanlang';R.querySelector('#k-mkNm').textContent=mkName();const r=R.querySelector('#k-mkR');r.style.setProperty('--f',((DB.n-5)/(mkMax()-5)*100)+'%');R.querySelector('#k-mkN').textContent=DB.n}
// bitta so‘rov: server savollarni mavzularga teng bo‘ladi, yakunda har savol o‘z mavzusiga yoziladi
async function mkRun(L){const ty=[...new Set((L.types||[]).map(gty).filter(k=>TY[k]))],tp=L.topics||[];if(!tp.length)return;
 const r=await call('m6.tq',{fan:fanId(),topics:tp,n:vip()?L.n:Math.min(L.n,capN()||L.n),types:ty,lang:LNG()},15000);
 if(ER(r)==='limit'){if(S.T&&S.T.tq)S.T.tq.left=0;return moreSheet('tq','',null)}
 if(!r||!r.ok)return toast(errT(r));if(!r.qs.length)return toast('Tanlangan mavzularda savol topilmadi');
 quiz({kind:'tq',fan:r.fan||fanId(),topic:tp[0],topics:r.topics||tp,ti:null,no:'OD',qs:r.qs,title:'O‘z darsingiz · '+L.name,mk:1})}

/* ---------- Profil ---------- */
const LG=[['bronza','','Bronza'],['kumush','','Kumush'],['oltin','','Oltin'],['olmos','','Olmos']];
const SHOP_OLD=new Set(['hn','h5']);   // 28.11: «Tungi sud» endi m6 bezak mavzusi   // eski interfeys jokerlari va «Tungi sud» mavzusi — m6 da ishlatilmaydi
// 17.11 (egasi 6-poll): Sozlamalar — ixcham ro'yxat, on/off; Bildirishnomalar olib tashlandi
const ls_=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
function szList(){const sw=(k,ik,b,on)=>'<button type="button" class="szr" data-a="'+k+'" role="switch" aria-checked="'+on+'"><img src="img/sz-'+ik+'.webp" alt="" loading="lazy"><b>'+b+'</b><i class="tg2" aria-hidden="true"></i></button>',
 ln=(a,ik,b,v,u)=>'<button type="button" class="szr" data-a="'+a+'"'+(u?' data-u="'+u+'"':'')+'><img src="img/sz-'+ik+'.webp" alt="" loading="lazy"><b>'+b+'</b>'+(v?'<span class="sm">'+v+'</span>':'')+'<span class="chev" aria-hidden="true">›</span></button>';
 return '<div class="h2">Sozlamalar</div><div class="cd szl">'+ln('theme','kor','Tema',THM[LSG('theme')||'auto'])+ln('fsz','lot','Matn o‘lchami',FSZ[LSG('fsz')||0][0])+sw('lot','lot','Kirill yozuv',S.cyr)+sw('lite','kor','Oddiy rejim',S.lite)+sw('hapsw','kor','Vibratsiya',LSG('nohap')!==1)+sw('sndsw','kor','O‘yin ovozlari',ls_('dy_mute')!=='1')+ln('link','yor','Yordam','botda',botU())+
  (tgw()&&tgw().web?ln('site','kor','Kompyuter ko‘rinishi','↗'):'')+(me().staff?ln('link','ust','Ustoz paneli','↗','https://doyse.uz/panel'):'')+(me().adm?ln('link','adm','Admin','↗','https://admin.doyse.uz/'):'')+'</div>'}
// ---- v15 4-bosqich: Telegram profili ----
const tgU=()=>{const t=tgw();return (t&&t.initDataUnsafe&&t.initDataUnsafe.user)||{}};
const avSrc=()=>S.av||(/^https:\/\/t\.me\//.test(tgU().photo_url||'')?tgU().photo_url:'');
function pHead(){const a=avSrc(),n=me().name||'',it=(at,i,t,b)=>'<button type="button" '+at+'>'+i3(i)+'<span>'+t+'</span>'+(b||'')+'</button>';
 if(S.av===undefined){S.av=null;call('m6.av',{}).then(r=>{if(r&&r.ok){S.av=r.url||null;if(S.tab===4)render(1)}})}
 const L=myLk();return '<div class="v15p"><span class="cv" aria-hidden="true">'+(a?'<img src="'+E(a)+'" alt="">':'')+'</span><div class="av2'+lkA(L)+'">'+(a?'<img src="'+E(a)+'" alt="">':L.dk&&DKI.has(L.dk)?'<img src="'+dkSrc(L.dk)+'" alt="">':'')+'<label class="cam" for="k-avf" aria-label="Rasm qo‘yish">'+ic('cam')+'</label></div><input type="file" id="k-avf" accept="image/*" hidden>'+
  '<b class="nm">'+lkN(E(n),L)+'</b><span class="sm">'+E(fanName())+(me().sgr?' · '+E(me().sgr)+'-guruh':'')+'</span>'+
  '<div class="v15pa">'+it('data-a="y9chat"','i-megafon','Chat')+'<label for="k-avf">'+i3('i-kamera')+'<span>Rasm</span></label>'+it('data-a="deco"','i-medal','Ramka')+it('data-a="pshare"','i-telefon','Ulashish')+'</div></div>'}
// rasm → 256×256 WebP (markazdan kesiladi) → m6.av.set
async function avUp(f){if(!f||!/^image\//.test(f.type))return toast('Rasm tanlang');
 const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const c=D.createElement('canvas'),s=Math.min(im.naturalWidth,im.naturalHeight);c.width=c.height=256;
  c.getContext('2d').drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,256,256);
  const r=await call('m6.av.set',{img:c.toDataURL('image/webp',0.86)},20000);if(!r||!r.ok)return toast(r&&r.err==='slow'?'Juda tez — keyinroq urinib ko‘ring':errT(r));S.av=r.url;hap('ok');render(1);toast('Rasm qo‘yildi')}
 catch(e){toast('Rasmni ochib bo‘lmadi')}finally{URL.revokeObjectURL(u)}}
// Telegram story (Bot API 7.8): rasm ochiq https manzil bo'lishi shart
// 28.11 (egasi): story'ga cho'zilgan logo emas — 1080×1920 natija kartasi (canvas), serverga yuklanib ulashiladi
const CARDS={natija:['#1C1C1E','#000000','img/mk-oylaydi.webp'],seriya:['#FF5A4E','#8B0F0A','img/mk-salom.webp'],bezak:['#0A84FF','#062D66','img/mk-salom.webp']};
async function storyCard(o){const c=D.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d'),P=CARDS[o.k]||CARDS.natija,F='Nunito, system-ui, sans-serif';
 const g=x.createLinearGradient(0,0,0,1920);g.addColorStop(0,P[0]);g.addColorStop(1,P[1]);x.fillStyle=g;x.fillRect(0,0,1080,1920);
 const text=(t,y,px,col,w)=>{x.font=(w||900)+' '+px+'px '+F;while(px>28&&x.measureText(t).width>920){px-=6;x.font=(w||900)+' '+px+'px '+F}x.fillStyle=col;x.textAlign='center';x.fillText(t,540,y)};
 try{const im=new Image();im.src=P[2];await im.decode();x.drawImage(im,290,420,500,500)}catch(e){}
 x.fillStyle='#FFC800';x.fillRect(390,150,300,110);text('doyse',232,76,'#111111');
 text(String(o.kicker||'').toUpperCase(),370,48,'#FFC800');text(String(o.big),1160,220,'#FFFFFF');text(String(o.sub||''),1270,56,'#FFFFFF',700);
 text(String(me().name||''),1460,60,'#FFFFFF');x.fillStyle='#FFFFFF';x.fillRect(190,1640,700,130);text('Sen ham sinab ko‘r · doyse.uz',1722,44,'#111111');
 return c.toDataURL('image/jpeg',0.86)}
async function tgStory(o,text){call('y9.shr',{k:o.k||'natija'}).then(r=>{if(r&&r.coin){coinSet(coins()+r.coin);toast('+'+r.coin+' coin — ulashganingiz uchun')}});   // 28.11: ulashish bonusi
const t=tgw();if(t&&!t.web&&t.shareToStory&&t.isVersionAtLeast&&t.isVersionAtLeast('7.8')){toast('Karta tayyorlanmoqda…');
 try{const r=await call('m6.card',{img:await storyCard(o)},20000);if(r&&r.url){t.shareToStory(location.origin+r.url,{text:String(text).slice(0,200)});return}}catch(e){}}
 share(botU()+'?startapp',text)}
// «Bosh ekranga qo'shish» (Bot API 8.0) — birinchi yakunlangan mashqdan keyin bir marta, o'rnatilmagan bo'lsa
function homeAsk(){const t=tgw();if(!t||t.web||LSG('homeAsk')||!t.addToHomeScreen||!t.isVersionAtLeast||!t.isVersionAtLeast('8.0'))return;LSS('homeAsk',1);
 const ask=()=>sheet(shh('','','Zo‘r ishladingiz!','Doyse ni telefon ekraniga qo‘yasizmi? Keyingi safar bitta bosishda ochiladi.')+'<button type="button" class="btn yl" data-a="homeadd">Ekranga qo‘shish</button><button type="button" class="btn wh" data-a="close">Keyinroq</button>');
 try{t.checkHomeScreenStatus?t.checkHomeScreenStatus(s=>{if(s!=='added'&&s!=='unsupported')ask()}):ask()}catch(e){}}
// seriya oynasi: bosqich, storyga ulashish
function streakSheet(){const st=(S.H||{}).streak||{},s0=+st.streak||0,ms=nextMs(s0); 
 sheet(shh('fire','r','Seriya · '+s0+' kun','Keyingi bosqich: '+ms+' kun · rekord '+(+st.best||s0)+' kun')+'<div class="bar"><i style="width:'+Math.round(s0/ms*100)+'%"></i></div>'+
  '<button type="button" class="btn yl" data-a="stshare">Storyga ulashish</button>'+'<button type="button" class="btn wh" data-a="close">Yopish</button>')}
const FSZ=[['Odatiy','100%'],['Katta','112.5%'],['Juda katta','125%']];
function fszSet(){D.documentElement.style.fontSize=FSZ[+LSG('fsz')||0][1]}
// sarlavha balandligi o'zgarsa (katta matn, uzun ism) — kontent tepasi unga ergashadi
function hdrFit(){const h=R&&R.querySelector('.k-hdr');if(!h||!W.ResizeObserver)return;new ResizeObserver(()=>R.style.setProperty('--hh',Math.ceil(h.getBoundingClientRect().bottom)+'px')).observe(h)}
// 29.11 (DOY-0035): garderob — Shop · Bezak oynasida; Doysecha kiyimlari yangi maskotda chizilguncha «Tez orada»
function bezakBody(){const H=S.H||{}; const own=new Set([].concat(H.own||[],(S.T&&S.T.owned)||[])),inv=H.inv||{};
 const SH=(H.shop||[]).filter(x=>!SHOP_OLD.has(x.id));let h='';
 const RAR={o:'Oddiy',n:'Noyob',e:'Epik',a:'Afsonaviy'},GRP=[['fr','Ramkalar'],['nc','Ism rangi'],['un','Unvonlar'],['dk','Doysecha kiyimi'],['gb','Guvohnoma'],['th','Ilova mavzusi'],['','Foydali']];
 const eqd=x=>x.cos&&H[x.cos]===x.id;
 if(SH.length){h+='<div class="h2">Garderob <small id="k-deco">'+ic('coin')+' <span data-coin>'+fmt(coins())+'</span></small></div>';
  const W7=SH.filter(x=>TRY6.has(x.cos)&&!own.has(x.id)&&!x.ach&&x.left!==0),wk=W7[Math.floor(Date.now()/6048e5)%(W7.length||1)];
  if(wk)h+='<button type="button" class="shhero r-'+E(wk.r||'o')+'" data-a="shtry" data-k="'+E(wk.id)+'">'+shPrev(wk,myLk())+'<span class="tx"><em>HAFTA TANLOVI · '+RAR[wk.r||'o']+'</em><b>'+E(wk.n)+'</b><small>'+ic('coin')+' '+fmt(wk.p)+' · o‘lchab ko‘rish ›</small></span></button>';
  GRP.forEach(([g,t])=>{const L=SH.filter(x=>g?x.cos===g:!x.cos||x.cos==='m6');if(!L.length)return;
   h+='<div class="sm n-sg">'+t+'</div><div class="shop">'+L.map(x=>{const o=own.has(x.id),cnt=inv[x.id],sold=x.left===0&&!o;
    return '<button type="button" class="'+(o?'own':'')+(eqd(x)?' eq':'')+(x.r?' r-'+x.r:'')+'" data-a="'+(TRY6.has(x.cos)?'shtry':'buy')+'" data-k="'+E(x.id)+'"'+(sold||x.ach&&!o||x.cos==='dk'&&!DKI.has(x.id)?' aria-disabled="true"':'')+'>'+(x.r?'<em class="rar">'+RAR[x.r]+'</em>':'')+shPrev(x,myLk())+'<b>'+E(x.n)+'</b><small>'+(x.cos==='dk'&&!DKI.has(x.id)?'Tez orada':eqd(x)?'✓ Taqilgan':o?(x.cos&&x.cos!=='m6'?'Taqish':'✓ Sizda'):x.ach?'Yutuq bilan':sold?'Tugadi':(cnt?'×'+cnt+' · ':'')+(x.was?'<s>'+fmt(x.was)+'</s> ':'')+ic('coin')+' '+fmt(x.p)+(x.left!=null?' · qoldi '+x.left:''))+'</small>'+(x.was?'<em class="n-bon">-30%</em>':x.bay?'<em class="n-bon y">Bayram</em>':'')+'</button>'}).join('')+'</div>'})}
 return h}
W.m6bez=bezakBody;
const THM={auto:'Avto (Telegram)',light:'Yorug‘',dark:'Qora'};
function vProfil(){const H=S.H;if(!H)return skel(4);const eb=NE.home?netE('home',NE.home):'';
 const rk=H.rank||{},lgI=Math.max(0,LG.findIndex(x=>x[0]===rk.k)),fr=H.fr==='fr_oltin',hb=S.hub&&S.hub.profile_no,T=topics().filter(t=>t.p>0),best=T.slice().sort((a,b)=>b.p-a.p)[0],worst=T.slice().sort((a,b)=>a.p-b.p)[0];
 const xp=+H.xp||0,nx=rk.next&&rk.next.at,pc=nx?Math.min(100,Math.round(xp/nx*100)):100,stt=H.stats||{};
  
 // 28.11 (egasi 10-poll): Profil namunadek — qora guvohnoma (story'ga) + Faollik xaritasi
 const PT=S.ptab||'yutuq',pl=S.near&&S.near.place,tab=(k,t)=>'<button type="button" data-a="ptab" data-p="'+k+'" aria-pressed="'+(PT===k)+'">'+t+'</button>';
 let h=eb+pHead()+say()+'<div class="k-p3"><div><b>'+fmt(stt.total||0)+'</b><span>javob</span></div><div><b>'+(pl?'#'+E(pl):'—')+'</b><span>ligada</span></div></div>'+'<button type="button" class="n-pass'+(H.gb?' '+E(H.gb):'')+'" data-a="pshare"><span class="k">Doyse · TALABA GUVOHNOMASI'+(vip()?' · VIP':pro()?' · PREMIUM':'')+'</span><span class="num">'+E(rk.name||LG[lgI][2])+' liga</span>'+(nx?'<span class="pb" aria-hidden="true"><i style="width:'+pc+'%"></i></span>':'')+'<span class="r"><span>'+(hb?'ID <span data-nl>'+E(hb)+'</span>':'')+'</span><span class="y">Story’ga ↗</span></span></button>';

 h+='<div class="k-ptabs">'+tab('yutuq','Yutuqlar')+tab('sert','Sertifikat')+tab('dost','Do‘stlar')+'</div>'+gcar([['deco','img/mk-lupa.webp','#8E6BEF','Garderob','Doysecha · ramka · unvon']]).replace('▶ O‘ynash','Ochish').replace('class="k-gc"','class="k-gc w mk"');
 if(PT==='set')h+=szList()+'<button type="button" class="btn wh" data-a="modesheet">O‘qish rejimi</button>';
 if(PT==='sert')h+=(W.m6yProfil?W.m6yProfil():'')+(S.mode==='sert'?mis(S.H&&S.H.dt&&S.H.dt.answered||0,10)+'<div class="two"><button type="button" class="btn wh" data-a="deco">Garderob</button><button type="button" class="btn wh" data-a="y9shop">Sovrin</button></div>'+(W.m6yPrize?W.m6yPrize():'')+(W.m6yPass?W.m6yPass():''):'')+'<div class="cd"><div class="row"><b style="flex:1">Liga zinapoyasi</b>'+(rk.next?'<span class="sm">Keyingisi: '+E(rk.next.name)+'</span>':'')+'</div><div class="stairs">'+LG.map((m,k)=>'<div class="stp'+(k===lgI?' me':'')+'">'+(k===lgI?'<span class="you">Siz</span>':'')+'<span class="medal'+(k<=lgI?'':' lk')+'" aria-hidden="true">'+ic('medal')+'</span><b>'+m[2]+'</b><i style="height:'+(26+k*26)+'px"></i></div>').join('')+'</div></div>';
 const st=S.st,BG=badges(st);

 if(PT==='yutuq')h+='<button type="button" class="btn wh" data-a="wrapped">30 kunlik yakunim — story</button>';
 if(PT==='yutuq')h+='<div class="h2">Yutuqlar <small>'+(st?BG.filter(b=>b[2]).length+' / '+BG.length:'')+'</small></div>'+(st?'<div class="shelf">'+BG.map(b=>'<div class="bx'+(b[2]?'':' off')+'"><span aria-hidden="true">'+(MD6[b[0]]?'<img src="r17/n-'+MD6[b[0]]+'.webp" alt="" loading="lazy">':ic(b[0]))+'</span><small>'+b[1]+(b[2]?'':'<i class="vh"> — hali olinmagan</i>')+'</small></div>').join('')+'</div>':'<div class="skel" aria-hidden="true"></div>');
 const F=S.fr;if(PT==='dost')h+='<div class="h2">Do‘stlar <small>'+(F?F.length+' ta':'')+'</small></div><div class="cd" style="padding:4px 12px">'+(F?F.map(f=>'<div class="fr2"><span class="a2" aria-hidden="true">'+E(f.ini)+'</span><div class="tx"><b style="font-size:.9375rem">'+E(f.name)+(f.pair?' · juft':'')+'</b><span class="sm">'+(f.streak?ic('fire')+' '+f.streak+' kun':'seriya yo‘q')+'</span></div><button type="button" class="btn wh sm2 au" data-a="fduel" data-f="'+E(f.id||'')+'">'+ic('swords')+' Duel</button></div>').join('')+(F.length?'':'<div class="sm" style="padding:10px 2px">Hali do‘st yo‘q — juft seriya yoki duel orqali qo‘shiladi.</div>'):(NE.prof?netE('prof'):'<div class="sm" style="padding:10px 2px">Yuklanmoqda…</div>'))+'<button type="button" class="btn yl sm2" data-a="invite" style="margin:6px 0 8px">+ Do‘st qo‘shish</button></div>';
 const until=S.T&&S.T.until||(H.pp&&H.pp.until),days=until?Math.max(0,Math.ceil((until-Date.now())/864e5)):0;
 h+=pro()?'<div class="dk2"><div class="row"><span style="font-size:1.5rem" aria-hidden="true">'+ic('crown')+'</span><div class="tx"><span class="gold" style="font-size:1.25rem;display:block">'+(vip()?'VIP':'Premium')+(until?' · '+days+' kun qoldi':'')+'</span>'+(until?'<span class="sm">'+new Date(until).toLocaleDateString('ru-RU')+' gacha</span>':'')+'</div><button type="button" class="btn yl sm2 au" data-a="pay">'+(vip()?'Uzaytirish':'VIP ga o‘tish')+'</button></div><div class="gl"></div></div>'
  :'<button type="button" class="dk2" data-a="pay"><div class="row"><span style="font-size:1.5rem" aria-hidden="true">'+ic('crown')+'</span><div class="tx"><span class="gold" style="font-size:1.25rem;display:block">Doyse Premium</span><span class="sm">Cheksiz mashq, '+proN()+' tagacha savol, o‘z darsingiz</span></div><span class="chev" style="color:var(--k-gold1)">›</span></div><div class="gl"></div></button>';
  return h}
// prototipdagi 8 nishon — haqiqiy ma’lumotdan (me.stats nishonlari, seriya, reyting, mavzular, tarif)
// 17.11: nishon va do'kon uchun saytdagi 3D rasmlar (build.mjs → r17/); rasmi yo'q nishon — ikonka
// 29.11 (egasi 16-poll): do'kon vitrinasi — katta ko'rinish, profilda o'lchab ko'rish, haftalik tanlov
const TRY6=new Set(['fr','nc','un','dk']);
// 30.11 (egasi 12-poll): har bezak jonli namunada — o'z avatar/ismingiz ustida; Doysecha kiyimi — maskot shu kiyimda (img/dk/)
const DKI=new Set(['dk_kozoynak','dk_bolga','dk_mantiya','dk_toj']);   // rasmi chizilgan Doysecha kiyimlari — shu ro'yxatdagilar sotuvga ochiq
const dkSrc=id=>DKI.has(id)?'img/dk/'+id+'.webp':'img/mk-salom.webp';
function shPrev(x,lk){const c=x.cos,L=Object.assign({},lk,{[c]:x.id}),nm=E(firstName()),av='<img src="'+E(avSrc()||(L.dk&&DKI.has(L.dk)?dkSrc(L.dk):'img/mk-salom.webp'))+'" alt="">',mini='<i class="shav">'+av+'</i>';
 if(c==='fr')return '<span class="shpv frp lk-'+E(x.id)+'">'+av+'</span>';
 if(c==='dk')return '<span class="shpv"><img src="'+dkSrc(x.id)+'" alt=""></span>';
 if(c==='nc')return '<span class="shpv tx col">'+mini+'<span class="lkn lk-'+E(x.id)+'">'+nm+'</span></span>';
 if(c==='un')return '<span class="shpv tx col">'+mini+'<span class="lkn">'+nm+'</span><span class="unv">'+(UNV[L.un]||E(x.n))+'</span></span>';
 if(c==='gb')return '<span class="shpv tx mpass '+E(x.id)+'"><small>DOYSE · GUVOHNOMA</small><b>'+nm+'</b></span>';
 if(c==='th')return '<span class="shpv tx mscr '+E(x.id)+'"><i></i><i></i><i class="y"></i></span>';
 return '<span class="shpv" aria-hidden="true">'+(SHI6.has(x.id)?'<img src="r17/d-'+E(x.id)+'.webp" alt="" loading="lazy">':'<img src="img/'+(/prem|vip/.test(x.id)?'i-toj':'i-sandiq')+'.webp" alt="" loading="lazy">')+'</span>'}   // emoji o'rniga 3D (egasi: stikerlar yo'q)
function trySheet(k){const H=S.H||{},x=(H.shop||[]).find(y=>y.id===k);if(!x)return;const own=(H.own||[]).includes(k),on=H[x.cos]===k,L=Object.assign(myLk(),{[x.cos]:k});
 sheet(shh('','',E(x.n),'Profilingizda shunday ko‘rinadi')+'<div class="shtry r-'+E(x.r||'o')+'"><span class="shpv frp'+(L.fr?' lk-'+E(L.fr):'')+'"><span class="'+(L.dk?'lk-'+E(L.dk):'')+'"><img src="'+E(avSrc()||dkSrc(L.dk))+'" alt=""></span></span>'+lkN(E(firstName()),L)+'</div>'+
  (x.ach&&!own?'<span class="sm">'+E(x.d)+' bilan olinadi</span>':'<button type="button" class="btn yl'+(own?' own':'')+'" data-a="buy" data-k="'+E(k)+'">'+(on?'Yechish':own?'Taqish':ic('coin')+' '+fmt(x.p)+' — olish')+'</button>'))}
// hamyondagi qisqa vitrina: to'rt bezak, bosilsa do'kon ochiladi
W.m6Vitrina=()=>{const H=S.H||{},own=new Set(H.own||[]),L=(H.shop||[]).filter(x=>TRY6.has(x.cos)&&!own.has(x.id)&&!x.ach&&x.left!==0).slice(0,4);
 return L.length?'<div class="h2">Bezaklar</div><div class="shop">'+L.map(x=>'<button type="button" class="'+(x.r?'r-'+E(x.r):'')+'" data-a="deco">'+shPrev(x,myLk())+'<b>'+E(x.n)+'</b><small>'+ic('coin')+' '+fmt(x.p)+'</small></button>').join('')+'</div>':''};
const MD6={target:'first',hundred:'q100',flask:'exam',compass:'exam',fire:'streak7',swords:'duel',trophy:'top3',book:'q500'},SHI6=new Set(['bg','hat','fz','fr_oltin','hn','h5','th_tungi']);
function badges(st){const H=S.H||{},got=new Set(((st&&st.badges)||[]).map(b=>b.b)),tot=+((H.stats||{}).total||(st&&st.total)||0),NR=S.near;
 return [['target','Birinchi mashq',got.has('first')||tot>0],['hundred','100 javob',got.has('q100')||tot>=100],fanId()==='jh'?['flask','500 test sinovi',!!S.svb]:['compass','Diagnostika',!!(S.diag||(S.H&&S.H.lv&&S.H.lv.code))],['fire','7 kunlik seriya',got.has('streak7')||((H.streak&&H.streak.best)||0)>=7],
  ['swords','Duel g‘olibi',got.has('duel')],['trophy','TOP-50',!!(NR&&NR.place&&NR.place<=50&&tot>0)],['book','15 mavzu',topics().filter(t=>t.p>=60).length>=15],['crown','Premium',pro()]]}

function qrSvg(t){try{if(!W.QRCode)return '';const div=D.createElement('div'),q=new QRCode(div,{text:t,width:64,height:64,correctLevel:QRCode.CorrectLevel.M}),m=q._oQRCode,n=m.getModuleCount();let p='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(m.isDark(r,c))p+='M'+c+' '+r+'h1v1h-1z';return '<svg viewBox="-1 -1 '+(n+2)+' '+(n+2)+'" shape-rendering="crispEdges" aria-hidden="true"><path d="'+p+'"/></svg>'}catch(e){return ''}}

/* ---------- to‘lov ---------- */
let PSEL='',PWHY='';
// 28.11 (egasi: «coinga hamma narsa»): limitga urilganda — coin bilan yana bir marta yoki Premium
const MORE={ai:60,tq:120,fu:120};let MOREF=null;
function moreSheet(k,m,again){if(KOM())return toast(ERRT.ko);MOREF=again||null;
 const pr=(S.H&&S.H.more&&S.H.more[k])||MORE[k];sheet(shh('coin','y','Yana bir marta?','')+'<button type="button" class="btn yl" data-a="more" data-k="'+k+'" data-m="'+(m||'')+'">'+ic('coin')+' '+pr+' coin bilan davom</button><button type="button" class="btn wh" data-a="pay">Premium — cheklovsiz</button>')}
W.m6more=moreSheet;
async function paySheet(why){if(KOM())return toast(ERRT.ko);PWHY=why||'';
 if(!(S.sub&&S.sub.ok)){sheet(shh('crown','y','Tariflar','yuklanmoqda…')+'<div class="skel" aria-hidden="true"></div>');
  const [r,T]=await Promise.all([call('sub.status',{}),S.T?null:call('m6.tier',{})]);if(T&&T.ok)S.T=T;
  if(!(r&&r.ok))return sheet(shh('crown','y','Tariflar','')+'<span class="err" role="alert">'+E(errT(r))+'</span><button type="button" class="btn yl" data-a="pay">Qayta urinish</button><button type="button" class="btn wh" data-a="close">Yopish</button>');
  S.sub=r}
 payDraw()}
// narxlar faqat serverdan (sub.status tariflari, m6.tier vip); narxi kelmagan tarif ko‘rsatilmaydi.
// «Sud muhri va hujjat» (16.11, NARX-SPEC 5): har tarif — bir xil tuzilishdagi hujjat varag‘i; odatiy narx kelganda — chizilgan narx, foiz, «BUGUNGI NARX» muhri, ustida taymer, ostida izoh
let PT=0;
const plan=x=>'<button type="button" class="plan'+(x.rec?' rec':'')+'" role="radio" aria-checked="'+(x.k===PSEL)+'" data-a="psel" data-k="'+x.k+'">'+
 (x.rec?'<span class="rib">Tavsiya etamiz</span>':'')+
 '<span class="pn"><i class="rd" aria-hidden="true"></i>'+E(x.t)+'</span>'+
 (x.was?'<span class="pw"><s>'+fmt(x.was)+' so‘m</s> <span>odatiy narx</span></span>':'')+
 '<span class="pp"><b>'+fmt(x.price)+'</b> so‘m / '+(x.days>=365?'yil':x.days+' kun')+(x.pm?' · oyiga ≈ '+fmt(x.pm):'')+(x.off>0?' <span class="off">−'+x.off+'%</span>':'')+'</span>'+
 (x.was?'<span class="pseal" aria-hidden="true"><span>Bugungi</span><span>narx</span></span>':'')+
 '<small>'+x.who+'</small></button>';
function payDraw(keep){const L=m6plans(S.sub,S.T,tier());
 if(!L.length)return sheet(shh('crown','y','Tariflar','')+'<span class="err" role="alert">Tarif narxlari yuklanmadi — birozdan keyin qayta oching.</span><button type="button" class="btn wh" data-a="close">Yopish</button>');
 if(!L.some(p=>p.k===PSEL))PSEL=((pro()&&L.find(p=>p.k==='vip'))||L.find(p=>p.rec)||L[0]).k;   // sukut — VIP (Tavsiya etamiz)
 const p=L.find(x=>x.k===PSEL),isV=p.k==='vip',aks=L.some(x=>x.was);
 const h='<div class="dk2 pay"><div class="row"><span class="gi" aria-hidden="true">'+ic(isV?'crown':'star')+'</span><div class="tx"><h2 class="gold" id="k-payT">'+(isV?'Doyse VIP':'Doyse Premium')+'</h2>'+(PWHY?'<span class="sm">'+E(PWHY)+'</span>':'')+'</div><button type="button" class="k-x" data-a="close" aria-label="Yopish">×</button></div>'+
 (isV?['Mavzudagi hamma savol bir urinishda — cheklovsiz','Premium’dagi hamma imkoniyat']:['Cheksiz mavzu mashqi, '+proN()+' tagacha savol','Aqlli mashq, Diagnostika va «O‘zingiz uchun dars»']).map(t=>'<div class="row bn">'+ic('check')+'<div class="tx">'+t+'</div></div>').join('')+
 (aks?'<div class="tmr" role="timer">Bugungi narx · tugashiga <b id="k-tmr">'+m6left(Date.now())+'</b></div>':'')+
 '<div class="plans" role="radiogroup" aria-label="Tarif">'+L.map(plan).join('')+'</div>'+
 (aks?'<span class="sm lgl">Odatiy narx — kurs va material qiymati asosida belgilangan. Bugungi narx Toshkent vaqti bilan 23:59 gacha amal qiladi.</span>':'')+
 '<button type="button" class="btn yl" data-a="paygo" data-k="'+p.k+'">'+(isV&&vip()?'VIP ni uzaytirish':p.t)+' — '+fmt(p.price)+' so‘m</button>'+
 '<span class="err" id="k-payE" hidden role="alert"></span><span class="sm">'+ic('check')+' Pul avtomatik yechilmaydi: muddat tugagach o‘zingiz uzaytirasiz. To‘lov Payme orqali.</span><button type="button" class="btn dkb sm2" data-a="close">Hozir emas</button></div>';
 clearInterval(PT);
 // oyna yopilsa yoki boshqa oyna ochilsa #k-tmr yo‘qoladi — interval o‘zi to‘xtaydi
 if(aks)PT=setInterval(()=>{const e=R.querySelector('#k-tmr');if(!e)return clearInterval(PT);e.textContent=m6left(Date.now())},1000);
 const sh=keep&&R.querySelector('.dim .sh');if(sh){sh.innerHTML=h;const f=sh.querySelector('[aria-checked="true"]');f&&f.focus({preventScroll:true});return}
 sheet(h);const d=R.querySelector('.dim .sh');d&&d.setAttribute('aria-labelledby','k-payT')}
let payWatch=null;
W.m6pay=r=>{payWatch={id:r.id,vip:false,t:Date.now()};openL(r.url);toast('To‘lov oynasi ochildi — to‘lagach shu yerga qayting')};   // 26.11: coin paketi (y9.coin.buy)
async function payGo(k){const e=R.querySelector('#k-payE'),vipK=k==='vip';const r=vipK?await call('m6.vip.buy',{},15000):await call('pay.new',{method:'payme',plan:k==='y'||k==='q'?k:'m'},15000);
 if(r&&r.url){payWatch={id:r.id,vip:vipK,t:Date.now()};openL(r.url);closeSheet();toast('To‘lov oynasi ochildi — to‘lagach shu yerga qayting');return}
 if(e){e.textContent=r&&r.pending?'So‘rov qabul qilindi — tasdiqlanishini kuting.':errT(r);e.hidden=false}}
// paid_<id> bilan qaytganda Payme tasdig‘i bir necha soniya kechikishi mumkin — 8 marta, 2,5 s oralig‘ida
async function payPoll(n){await payCheck();if(payWatch&&n<8)setTimeout(()=>payPoll(n+1),2500);else if(payWatch&&n>=8)toast('To‘lov hali tasdiqlanmadi — bir necha daqiqadan keyin Profilda tarifni tekshiring')}
async function payCheck(){if(SX.pw){SX.pw=0;sxRe()}if(!payWatch||Date.now()-payWatch.t>30*60e3)return;
 if(!payWatch.vip&&payWatch.id){const payWatch0=payWatch.id,T_=/^T/.test(payWatch0),r=await call('pay.check',{id:payWatch.id});if(r&&r.status==='paid'){payWatch=null;toast(T_?'Coinlar hisobingizga qo‘shildi!':/^P/.test(payWatch0)?'Sertifikat Pass ochildi!':'Premium faollashdi!');await refresh();return}if(T_)return}
 const T=await call('m6.tier',{});if(T&&T.ok){const was=tier();S.T=T;if(T.tier!==was){payWatch=null;toast(T.tier==='vip'?'VIP faollashdi!':'Premium faollashdi!');render(1)}}}

/* birinchi kunlik vazifa tugagach (16.11 qarori 2c, F1): bot yozish ruxsati — sababi bilan, natijasi tekshiriladi; ustoz kanali */
const CHN='https://t.me/huquq_juraev';
function askAfterDaily(){const t=tgw();if(KOM()||LSG('ask1')||!t||t.web||!R.querySelector('#k-res'))return;
 const wa=!LSG('wa')&&t.requestWriteAccess&&t.isVersionAtLeast&&t.isVersionAtLeast('6.9'),ch=false;if(!wa)return;LSS('ask1',1);   // 29.11: kanal — majburiy darvozada (chnGate)
 sheet(shh('bell','y','Bir qadam qoldi','birinchi vazifa bajarildi')+(wa?'<p style="font-weight:600">Seriya eslatmasi uchun bot sizga yozishi kerak: vazifa bajarilmagan kuni bitta eslatma keladi.</p><button type="button" class="btn yl" data-a="wa">Botga ruxsat berish</button>':'')+
  (ch?'<p style="font-weight:600">Ustoz kanalida yangiliklar va kunlik savollar chiqadi.</p><button type="button" class="btn '+(wa?'wh':'yl')+'" data-a="chn">Kanalga a’zo bo‘lish</button>':'')+'<button type="button" class="btn dkb sm2" data-a="close">Keyinroq</button>')}

/* 29.11 (DOY-0039, egasi): @huquq_juraev ga majburiy a'zolik — Telegram'dagi har bir talabaga (30.11: Premium va VIP ham), birinchi faollikdan keyin.
   Yopilmaydi: Orqaga/Esc ishlamaydi, surib yopish o'chiq. Tasdiq 1 soat eslab qolinadi; bonusni olib chiqib ketganga — coinsiz matn. */
const CG_TTL=36e5;
function cgNeed(){const t=tgw();return !!(t&&!t.web&&t.initData&&!KOM()&&(LSG('dt1')||+((S.H||{}).xp)>0)&&Date.now()-(+LSG('chnOk')||0)>CG_TTL)}
async function chnGate(){if(!cgNeed()||R.querySelector('#k-cg')||chnGate.b)return;chnGate.b=1;
 try{const r=await call('chn.sub',{});if(!r||!r.ok)return;   // tarmoq xatosi — to'smaymiz
  if(r.sub){LSS('chnOk',Date.now());if(r.bonus)toast('+'+r.bonus+' kun Premium — kanal a’zoligi uchun');return}
  cgShow(r.left)}finally{chnGate.b=0}}
function cgShow(left){const d=D.createElement('div');d.id='k-cg';d.className='cg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Kanalga a’zo bo‘lish');
 d.innerHTML='<div class="cg-p"><img class="cg-i" src="img/i-megafon.webp" alt=""><h2>'+(left?'Kanaldan chiqib ketdingizmi?':'Kanalga qo‘shiling')+'</h2><p>'+
  (left?'Biz har bir a’zomizni ko‘rib turamiz — bizni tark etmang. Arzimas bir bosish bilan kanalimiz rivojiga hissa qo‘shing.':'Yangi testlar va sovrinlar birinchi kanalda e’lon qilinadi')+'</p>'+
  '<div class="cg-c"><span class="cg-a" aria-hidden="true">SJ</span><span class="cg-n"><b>Sulton Juraev | Huquq · AI</b><small>@huquq_juraev</small></span>'+(left?'':'<span class="cg-g"><img src="img/coin-3d.webp" alt="">+50</span>')+'</div>'+
  '<button type="button" class="btn yl" data-a="cggo">'+(left?'Kanalga qaytish':'Kanalga o‘tish')+'</button><button type="button" class="btn wh" data-a="cgchk">A’zo bo‘ldim</button></div>';
 R.append(d);tgFull();try{d.querySelector('button').focus({preventScroll:true})}catch(e){}}
async function cgCheck(b){if(!b||b.dataset.busy)return;b.dataset.busy=1;const t0=b.textContent;b.textContent='Tekshirilmoqda…';
 const r=await call('chn.sub',{});delete b.dataset.busy;if(b.isConnected)b.textContent=t0;
 if(r&&r.ok&&r.sub){LSS('chnOk',Date.now());return cgDone(r.bonus)}
 toast(r&&r.ok?'Hali a’zo emassiz — kanalda «Qo‘shilish» ni bosing':'Tarmoq xatosi — qayta urinib ko‘ring')}
function cgEnd(){const d=R.querySelector('#k-cg');if(d)d.remove();tgFull();render(1)}
function cgDone(bonus){const p=R.querySelector('#k-cg .cg-p');if(!p)return;if(!bonus){cgEnd();return toast('Rahmat — kanalga qaytdingiz')}
 p.innerHTML='<img class="cg-i cg-m" src="img/mk-golib.webp" alt=""><h2>Rahmat, a’zo bo‘ldingiz!</h2><p>Premium hozir ochildi, coin 7-kuni tushadi</p>'+
  '<div class="cg-r"><span>+'+(+bonus)+' kun Premium</span><span><img src="img/coin-3d.webp" alt="">+50 · 7-kuni</span></div><button type="button" class="btn yl" data-a="cgend">Davom etish</button>';
 try{p.querySelector('button').focus({preventScroll:true})}catch(e){}refresh()}

/* ---------- boshqalar ---------- */
function fanSheet(q){q=q||'';const ql=q.toLowerCase(),F=S.fans||[];
 if(!F.length){if(S.fansTry)return sheet(shh('','','Fanlar javoni','')+'<div class="emp"><span class="sm">Fanlar ro‘yxati yuklanmadi — internetni tekshirib, qayta oching.</span></div>');S.fansTry=1;sheet(shh('','','Fanlar javoni','yuklanmoqda…')+'<div class="skel" aria-hidden="true"></div>');return loadFans().then(()=>{S.fansTry=(S.fans||[]).length?0:1;fanSheet(q)})}
 const list=F.filter(f=>!ql||String(f.n).toLowerCase().includes(ql)),rec=(LSG('rec')||[]).map(fanOf).filter(Boolean);
 const bk=f=>{const k=F.indexOf(f),cur=f.id===fanId(),c=k%9;if(f.st&&f.st!=='open'){const on=bellOn(f.id);return '<button type="button" style="--im:url('+mq(f.id)+')" class="book soon '+dk(c)+'" data-a="fbell" data-f="'+E(f.id)+'" aria-pressed="'+on+'" aria-label="'+E(f.n)+', tez kunda — ochilganda xabar berish"><span class="e" aria-hidden="true">'+fic(f)+'</span><b>'+E(f.n)+'</b><span class="tz">'+(on?'✓ Xabar beramiz':ic('bell')+' Tez kunda')+'</span></button>'}const pg=cur?Math.round(topics().filter(t=>t.p>=60).length/Math.max(1,topics().length)*100):0;return '<button type="button" style="--im:url('+mq(f.id)+')" class="book '+dk(c)+(cur?' cur':'')+'" data-a="setfan" data-f="'+E(f.id)+'" aria-label="'+E(f.n)+(cur?', tanlangan':'')+'"><span class="e" aria-hidden="true">'+fic(f)+'</span><b>'+E(f.n)+'</b><span class="pg" aria-hidden="true"><i style="width:'+pg+'%"></i></span></button>'};
 const shelves=a=>{let o='';for(let k=0;k<a.length;k+=3)o+='<div class="shelfb">'+a.slice(k,k+3).map(bk).join('')+'</div>';return o};
 sheet(shh('','','Fanlar javoni',F.length+' ta fan · lenta — o‘zlashtirilgan qism')+'<input class="in" id="k-fanQ" type="search" placeholder="Fan nomini yozing" value="'+E(q)+'" aria-label="Fan qidirish">'+
  (q||!rec.length?'':'<div class="h2" style="margin:0">Oxirgi</div>'+shelves(rec.slice(0,3)))+'<div class="h2" style="margin:0">'+(q?'Topildi: '+list.length:'Hamma fanlar')+'</div>'+(list.length?shelves(list):'<div class="sm" style="padding:12px 4px">Bunday fan topilmadi. Boshqa so‘z bilan qidiring.</div>'));
 const inp=R.querySelector('#k-fanQ');if(q){inp.focus();inp.setSelectionRange(q.length,q.length)}inp.addEventListener('input',()=>fanSheet(inp.value))}
// «Tez kunda» fan — ochilganda bot xabar beradi (fan.bell, v30.js v3Bell bilan bir xil kalit bell_<fan>)
const bellOn=f=>typeof ld==='function'&&!!ld('bell_'+f,0);
async function loadFans(){const t=tgw();if(!t||!t.initData)return;const r=await call('fan.list',{init:t.initData},10000);if(r&&r.ok&&Array.isArray(r.fans)){S.fans=r.fans.map(f=>({id:f.id,n:f.n,ic:f.ic,st:f.st}));if(S.fans.length)LSS('fans',S.fans)}}
async function setFan(f){if(f===fanId())return closeSheet();if(KOM())return toast(ERRT.ko);const t=tgw();if(!t||!t.initData)return toast(ERRT.auth);
 toast('Fan almashtirilmoqda…');
 // call() emas: u gr ni ham qo‘shadi, fan.use esa «fan YOKI gr» bo‘yicha qidiradi — joriy fan qaytib, almashmay qolardi (v30.js kabi faqat init+fan)
 const raw=async a=>{try{return await W.api({a,init:t.initData,fan:f},12000,0,true)||{err:'net'}}catch(e){return {err:'net'}}};
 let r=await raw('fan.use');if(ER(r)==='gr')r=await raw('fan.join');   // bu fanga hali yozilmagan (guruhsiz) — avval qo‘shiladi
 if(r&&r.ok){LSS('rec',[f].concat((LSG('rec')||[]).filter(x=>x!==f)).slice(0,3));try{ME=meFrom(r,ME);sv('me',ME)}catch(e){}location.reload();return}toast(errT(r))}
// bo'limlar amaldan aniqlanadi
const NCAT={tab2:'Chat',y9shop:'Sovrin',daily:'Mashq',aqlli:'Mashq',serial:'Mashq',story:'Yangilik'};
let NF='';
function notifOpen(){const all=notes(),cats=[...new Set(all.map(n=>NCAT[n[3]]||'Dars'))],L=NF&&cats.includes(NF)?all.filter(n=>(NCAT[n[3]]||'Dars')===NF):all;over('Bildirishnomalar','<div class="qz">'+(all.some(n=>n[2])?'<button type="button" class="btn wh sm2" data-a="ntall">Hammasi o‘qildi</button>':'')+(cats.length>1?'<div class="sxjg">'+['',...cats].map(c=>'<button type="button" class="chip" data-a="ncat" data-c="'+c+'" aria-pressed="'+(NF===c)+'">'+(c||'Hammasi')+'</button>').join('')+'</div>':'')+(L.length?'<div class="cd lst">'+L.map(n=>'<button type="button" class="row" data-a="nt" data-go="'+(n[3]||'')+'" data-k="'+(n[4]||0)+'"><span class="ic '+({Chat:'o',Sovrin:'y',Mashq:'g',Yangilik:'r'}[NCAT[n[3]]]||'n')+'" aria-hidden="true">'+(I[n[0]]?ic(n[0]):E(n[0]))+'</span><div class="tx"><b style="font-size:.9375rem">'+E(n[1])+'</b></div>'+(n[2]?'<span class="bdg">yangi</span>':'')+'</button>').join('')+'</div><span class="sm">Eslatmalar Telegram bot orqali ham keladi.</span>':'<div class="emp">'+XDs('salom',100)+'<b>Yangi xabar yo‘q</b><span class="sm">Seriya, serial va musobaqa haqidagi eslatmalar shu yerda chiqadi.</span></div>')+'</div>','ntf')}
async function joinCode(v){const er=R.querySelector('#k-kodE'),sh=m=>{if(er){er.textContent=m;er.hidden=false}else toast(m)};v=String(v||'').trim().toUpperCase();
 if(!/^[A-Z0-9]{4,6}$/.test(v))return sh('Kod 4–6 ta belgi. Ustoz ekranidagi kodni kiriting.');
 const r=await call('room',{room:v},8000);if(r&&r.ok)return goRoom(v);
 if(/^\d{6}$/.test(v))return W.m6yLive(v);   // 26.11: jonli o'yin — Mini App ichida
 sh(r&&r.err==='net'?ERRT.net:'Bunday dars topilmadi. Kodni tekshiring.')}
function goRoom(code){W.m6Room(code)}   // 25.11: jonli seminar — m6 ichida (m6xona.js)
async function scanned(s){let m=s.match(/startapp=([A-Za-z0-9_-]+)/)||s.match(/^([A-Za-z0-9_-]+)$/),p=m?m[1]:'';const rq=s.match(/[?&]room=([A-Za-z0-9]{4,6})/i);if(rq)p='r_'+rq[1];
 if(/^r_[A-Za-z0-9]{4,6}$/.test(p)){goRoom(p.slice(2));return true}
 if(/^\d{6}$/.test(p)){joinCode(p);return true}
 if(/^j_[A-Za-z0-9]{4,16}$/.test(p)){const t=tgw();const r=await call('tg.join',{init:t&&t.initData,code:p.slice(2)},12000);toast(r&&r.ok?(r.pending?'So‘rov yuborildi — ustoz tasdiqlaydi':'Guruhga qo‘shildingiz!'):errT(r));if(r&&r.ok&&!r.pending){try{ME=meFrom(r,ME);sv('me',ME)}catch(e){}location.reload()}return true}
 if(/^pas_/.test(p)){W.m6yPub&&W.m6yPub(p.slice(4));return true}
 if(/^u_[a-z0-9]{4,24}$/.test(p)){ugPlay(p.slice(2));return true}
 if(/^lv_\d{6}$/.test(p)){W.m6yLive(p.slice(3));return true}
 if(/^pair_/.test(p)){const r=await call('pair.join',{code:p});toast(r&&r.ok?'Juft seriya boshlandi!':errT(r));refresh();return true}
 if(/^team_[a-z0-9]{8}$/.test(p)){teamOpen(p.slice(5));return true}
 if(/^hub_/.test(p)){go6('?hub='+encodeURIComponent(p.slice(4)));return true}
 if(/^duel_[A-Za-z0-9]{4,16}$/.test(p)){duelJoin(p.slice(5));return true}
 if(/^paid_[A-Za-z0-9]{4,16}$/.test(p)){go6('?paid='+p.slice(5));return true}
 return false}

/* ---------- jonli duel (?duel=, duel_ QR, «Do‘stni chaqirish»): duel.join/state/ans/cancel — eski center.js duelLoop bilan bir xil.
   Ilovadan chiqish (cheat, server qoidasi): 2-chiqish — joriy savol 0 ball, 3-chiqish — qolgan savollar javobsiz ---------- */
let DU=null,DUG=0;
const DUE={busy:'Bu duel band — boshqa raqib qo‘shilgan.',old:'Duel muddati o‘tgan (24 soat).',cancel:'Duel bekor qilingan.',fan:'Bu duel boshqa fandan — avval o‘sha fanga o‘ting.',none:'Duel topilmadi.',auth:ERRT.auth};
async function duelJoin(id){if(KOM())return toast(ERRT.ko);const r=await call('duel.join',{id},10000);
 if(ER(r)==='coins')return sheet(shh('swords','o','Stavka · '+fmt(r.stake||r.need||0)+' coin','')+'<button type="button" class="btn yl" data-a="coinplus">Coin olish</button><button type="button" class="btn wh" data-a="close">Yopish</button>');
 if(!r||!r.ok)return sheet(shh('swords','o','Jonli duel','Do‘st bilan 1 ga 1')+'<p style="font-weight:600">'+E(DUE[ER(r)]||errT(r))+'</p><button type="button" class="btn wh" data-a="close">Yopish</button>');
 liveDuel(id)}
function liveDuel(id){duStop();closeSheet();DU={id,shown:-1,sent:-1,n:0,w:0};D.addEventListener('visibilitychange',duVis);duKick()}
function duStop(){DUG++;if(DU)clearTimeout(DU.t);DU=null;D.removeEventListener('visibilitychange',duVis)}
function duKick(){if(!DU)return;clearTimeout(DU.t);duLoop(++DUG)}
function duDraw(h){let o=R.querySelector('#k-ld');if(!o){o=over('Jonli duel','<div class="qz" id="k-ldB"></div>','ld');DU.ov=1}o.querySelector('#k-ldB').innerHTML=h}
const duBar=(my,op)=>'<div class="dub" id="k-dub"><span class="lvm">'+ic('swords')+' JONLI</span><div class="sc"><b>'+(my?my.s:0)+'</b><span class="sm">Siz</span></div><em>:</em><div class="sc"><b>'+(op?op.s:0)+'</b><span class="sm">'+(op?E(op.name):'kutilmoqda…')+'</span></div></div>';
async function duLoop(g){if(!DU||g!==DUG)return;
 const nx=ms=>{if(DU&&g===DUG){clearTimeout(DU.t);DU.t=setTimeout(()=>duLoop(g),ms)}};
 const r=await call('duel.state',{id:DU.id},8000);if(!DU||g!==DUG)return;
 if(DU.ov&&!R.querySelector('#k-ld'))return duStop();   // foydalanuvchi oynani yopdi — so‘rov to‘xtaydi (kutilayotgan duel bekor bo‘lmaydi, eski oqim kabi)
 if(ER(r)==='net')return nx(1500);
 if(!r.ok){duDraw('<div class="emp">'+XDs('hechqisi',90)+'<b>'+E(DUE[ER(r)]||errT(r))+'</b></div>');return duStop()}
 const me=r.me,op=me==='a'?r.b:r.a,my=me==='a'?r.a:r.b,bar=duBar(my,op);
 if(r.st==='cancel'){duDraw(bar+'<div class="emp">'+XDs('hechqisi',90)+'<b>Duel bekor qilingan</b></div><button type="button" class="btn wh" data-a="closeov">Yopish</button>');return duStop()}
 if(r.st==='wait'){if(DU.w!==1){DU.w=1;duDraw(bar+'<div class="emp">'+XDs('oylayapti',96)+'<b>Raqib kutilmoqda…</b><span class="sm">Havolani do‘stingizga yuboring. U kirishi bilan duel boshlanadi: 10 savol, har biriga '+(r.per||12)+' soniya.</span></div><button type="button" class="btn wh" data-a="ducancel">Bekor qilish</button>')}return nx(1500)}
 if(r.st==='end'){const w=r.res&&r.res.win,won=w===me,o=me==='a'?'b':'a';hap(won?'ok':'no');
  duDraw(duBar(my,op)+'<div class="emp">'+XDs(won?'golib':w?'hechqisi':'togri',110)+'<b style="font-family:var(--f-d);font-size:1.5rem">'+(w?(won?'G‘alaba!':'Mag‘lubiyat'):'Durang')+'</b><b class="dres">'+(r.res?Number(r.res[me])+' : '+Number(r.res[o]):'')+'</b>'+(r.elo?'<span class="sm">Duel reytingingiz: '+Number(r.elo)+'</span>':'')+'</div><button type="button" class="btn yl" data-a="duagain">Yana duel</button><button type="button" class="btn wh" data-a="closeov">Yopish</button>');
  return duStop()}
 const per=r.per||12,el=(r.now-r.t0)/1000,N=r.n||10;
 if(el<0){duDraw(bar+'<div class="emp"><b class="dct">'+Math.ceil(-el)+'</b><span class="sm">Duel boshlanmoqda</span></div>');DU.w=3;return nx(500)}
 const i=my?my.n:0;
 if(DU.out||i>=N||!r.qs){if(DU.w!==2){DU.w=2;duDraw(bar+'<div class="emp">'+XDs('oylayapti',90)+'<b>'+(DU.out?'Siz ilovadan 3 marta chiqdingiz — qolgan savollar javobsiz.':'Raqib tugatishi kutilmoqda…')+'</b></div>')}else{const b=R.querySelector('#k-dub');if(b)b.outerHTML=bar}return nx(1000)}
 const q=r.qs[i],left=Math.max(0,(i+1)*per-el);
 if(DU.shown!==i){DU.shown=i;DU.w=0;
  duDraw(bar+'<div class="paper"><div class="ph2"><span>'+(i+1)+' / '+N+'</span><span class="pill" id="k-duT" aria-live="off">⏱ '+Math.ceil(left)+'</span></div><div class="qt">'+E(q.q)+'</div>'+(q.s?'<span class="mnb">'+ic('book')+' '+E(q.s)+'</span>':'')+'</div>'+
   (q.o||[]).map((o,k)=>'<button type="button" class="op" data-a="duans" data-i="'+i+'" data-k="'+k+'"><i>'+'ABCDE'[k]+'</i><span>'+E(o)+'</span></button>').join(''))}
 else{const t=R.querySelector('#k-duT');if(t)t.textContent='⏱ '+Math.ceil(left);const b=R.querySelector('#k-dub');if(b)b.outerHTML=bar}
 if(left<=0&&DU.sent!==i)return duAns(i,-1);
 nx(1000)}
async function duAns(i,v){if(!DU||DU.sent===i)return;DU.sent=i;const id=DU.id,B=[...R.querySelectorAll('#k-ld .op')];B.forEach(b=>{b.disabled=true});
 const r=await call('duel.ans',{id,i,v},8000);
 if(r&&r.ok&&!r.dup&&DU&&DU.shown===i){if(B[r.c])B[r.c].classList.add('ok');if(v>=0&&v!==r.c&&B[v])B[v].classList.add('no');if(v>=0)hap(r.right?'ok':'no')}
 if(DU&&DU.id===id)setTimeout(()=>{if(DU&&DU.id===id)duKick()},700)}
function duVis(){if(!DU)return;
 if(!D.hidden){if(DU.msg){toast(DU.msg);DU.msg=''}return}
 const i=DU.shown;if(i<0||DU.sent===i||DU.out||DU.w)return;   // faqat ochiq savol paytida
 DU.n=Math.min(3,DU.n+1);call('cheat',{kind:'duel',id:DU.id,q:i,n:DU.n});
 if(DU.n===1)DU.msg='Savol paytida ilovadan chiqmang — 2-marta savol 0 ball bo‘ladi.';
 if(DU.n===2){DU.msg='2-chiqish: bu savol 0 ball.';duAns(i,-1)}
 if(DU.n>=3){DU.out=1;DU.msg='3-chiqish: qolgan savollarga javob berolmaysiz.'}}

/* ---------- sertifikat (?cert=ID — tekshirish, profilsiz ham; &print=1 — chop etiladigan A4 sahifa): cert.get (ochiq) ---------- */
const certDs=ts=>{const d=new Date(ts);return pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+d.getFullYear()};
const certGr=r=>r.gr&&r.gr!=='MEHMON'?' ('+E(r.gr)+')':'';
const certCard=(r,id)=>r&&r.ok?'<div class="k-ct"><span class="ok">'+ic('check')+' Haqiqiy sertifikat</span><b class="nm">'+E(r.name)+'<span class="sm">'+certGr(r)+'</span></b><span>Imtihon rejimi: <b>'+Number(r.pct)+'%</b> · «<b>'+E(r.grade)+'</b>»</span>'+(r.ex?'<span class="no">Testdan chiqishlar: '+Number(r.ex)+'</span>':'')+'<span class="sm">Sana: '+certDs(r.ts)+' · ID: '+E(id)+'</span></div><button type="button" class="btn yl" data-a="certpr" data-k="'+E(id)+'">Chop etish / PDF</button>'
 :'<div class="emp">'+XDs('hechqisi',90)+'<b>Sertifikat topilmadi</b><span class="sm">ID noto‘g‘ri yoki sertifikat bekor qilingan: '+E(id)+'</span></div>';
async function certOpen(id){id=String(id||'').replace(/[^A-Za-z0-9]/g,'').slice(0,24);if(!id)return;
 const r=await call('cert.get',{id},10000);if(ER(r)==='net')return S.mounted?toast(ERRT.net):null;
 D.querySelectorAll('.k-cg').forEach(x=>x.remove());
 if(S.mounted)return over('Sertifikat','<div class="qz">'+certCard(r,id)+'</div>','ct');
 // profilsiz (onboarding ustida): alohida karta — ro‘yxatdan o‘tish ekranini buzmaydi
 const d=D.createElement('div');d.className='k-cg';d.setAttribute('role','dialog');d.setAttribute('aria-label','Sertifikat');
 d.innerHTML='<div class="in"><button type="button" class="k-x" aria-label="Yopish">×</button>'+certCard(r,id)+'</div>';
 d.querySelector('.k-x').onclick=()=>d.remove();const p=d.querySelector('[data-a=certpr]');if(p)p.onclick=()=>certPrint(id);D.body.append(d)}
function certPrint(id){const u=location.origin+location.pathname+'?cert='+encodeURIComponent(id)+'&print=1',t=tgw();
 try{if(t&&t.initData&&t.openLink)return t.openLink(u)}catch(e){}   // Telegram WebView chop etolmaydi — tashqi brauzerda
 location.href=u}
async function certPage(id){id=String(id||'').replace(/[^A-Za-z0-9]/g,'').slice(0,24);const r=await call('cert.get',{id},10000),L=D.querySelector('link[href^="m6.css"]');
 const h=r&&r.ok?'<div class="k-cert"><h1>Doyse</h1><div class="s">'+E(String(r.fan||'Jinoyat huquqi · Umumiy qism').toUpperCase())+'</div><h2>SERTIFIKAT</h2><div class="s">Ushbu sertifikat <b>'+E(r.name)+'</b>'+certGr(r)+'ga Doyse platformasida imtihon rejimini <b>'+Number(r.pct)+'%</b> natija bilan «<b>'+E(r.grade)+'</b>» bahoga topshirgani uchun berildi.</div><div class="f">Sana: '+certDs(r.ts)+' · ID: '+E(id)+' · Tekshirish: doyse.uz/talaba?cert='+E(id)+'</div></div>'
  :'<div class="k-cert no">Sertifikat topilmadi: '+E(id)+'</div>';
 D.open();D.write('<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Doyse sertifikat '+E(id)+'</title>'+(L?'<link rel="stylesheet" href="'+E(L.href)+'">':'')+'</head><body class="k-certp">'+h+(r&&r.ok?'<script>onload=()=>setTimeout(()=>print(),300)<\/script>':'')+'</body></html>');D.close()}
W.certOpen=certOpen;W.certPage=certPage;   // index.html boot: ?cert=…&print=1 va profilsiz ?cert=

/* ---------- harakatlar ---------- */
/* ---------- «Milliy sertifikat» rejimi (25.11, TELEFON-BITTA-ILOVA 3-qadam) ----------
   Mantiq saytdagi sert.js dan (sert.home/set/test/finish — apps/api/src/sert.mjs), ko‘rinish — m6 ekranlari.
   A+ ma’lumoti (bugungi qadam, reyting, guruh darslari) — web.aplus ko‘prigi; u sayt sessiyasini (token) so‘raydi:
   brauzerda dy_web (webTok), Telegram ichida web.login.init (initData → token, m6_wtok da saqlanadi). */
const SX={home:null,ms:undefined,ap:undefined,rt:undefined,dh:undefined,run:null,res:null,tm:0};
const SXB={1:'Davlat va huquq nazariyasi',2:'Konstitutsiyaviy huquq asoslari',3:'Huquq sohalari'};
const mmss=s=>pad(Math.floor(s/60))+':'+pad(s%60);
const sxN=q=>q.soni.y1+q.soni.y2+q.soni.o;
async function wtok(fresh){if(typeof webTok==='function'&&!(tgw()&&!tgw().web)){return webTok()||''}
 const t=tgw();if(!fresh&&LSG('wtok'))return LSG('wtok');if(!t||!t.initData)return '';
 const r=await call('web.login.init',{init:t.initData},10000);if(r&&r.token){LSS('wtok',r.token);return r.token}return ''}
async function apCall(x,o){let k=await wtok();if(!k)return {err:'auth'};let r=await call('web.aplus',Object.assign({token:k,x},o||{}),15000);
 if(ER(r)==='auth'&&tgw()&&!tgw().web){k=await wtok(1);if(k)r=await call('web.aplus',Object.assign({token:k,x},o||{}),15000)}return r}
function sxLazy(){const once=(k,f)=>{if(LZ[k])return;LZ[k]=1;f().then(e=>{if(e)NE[k]=1;else delete NE[k];if(S.mounted&&S.mode==='sert')render(1)},()=>{})};
 once('sxh',async()=>{const r=await call('sert.home',{},12000);if(bad(r))return 1;SX.home=r.ok?r:{err:ER(r)}});
 if(S.tab!==2&&S.tab!==4)once('sxa',async()=>{const r=await apCall('home');SX.ap=r&&r.ok?r:{err:ER(r)||'x'}});
 if(S.tab===1)once('sxct',async()=>{const r=await apCall('contests');SX.ct=r&&r.ok?r.list||[]:[]});
 if(S.tab<=1)once('sxms',async()=>{const r=await apCall('mashq.home');if(bad(r))return 1;SX.ms=r&&r.ok?r:{err:ER(r)||'x'}});
 if(S.tab===0)once('sxkun',async()=>{const r=await call('sert.kun',{},12000);SX.kun=r&&r.ok?r:{err:ER(r)||'x'}});
 if(S.tab===3)once('sxd',async()=>{const r=await apCall('dars.home');if(bad(r))return 1;SX.dh=r&&r.ok?r:{err:ER(r)||'x'}});
 if(S.tab===3&&SX.dh&&SX.dh.student)once('sxdx',async()=>{const r=await apCall('dars.extra');SX.dx=r&&r.ok?r:{err:ER(r)||'x'}})}
const sxWait=k=>NE[k]?netE(k):skel(2);
/* 25.11 (sert-kreativ): «Milliy sertifikat» ekranlari «Yuridik fanlar» komponentlarida — hero yo‘li, rasmli kartalar, qonunlar xaritasi (rasmlar mavjud: muqova/, r17/, img/) */
const SXC={1:'dhn',2:'kh',3:'fh'};   // bo‘lim muqovasi — saytdagi fan muqovalari
// 29.11: haftalik rejada qonunning tanish nomi («O'zbekiston Respublikasining Konstitutsiyasi» → «Konstitutsiyasi»)
const qShort=n=>String(n||'').replace(/[«»"]/g,'').replace(/^O[‘'ʻ’`]?zbekiston Respublikasi(ning)?\s*/i,'').trim().split(' ')[0];
const sxQ=()=>{const H=SX.home;return H&&!H.err?(H.qonunlar||[]):[]};
const sxP=q=>{const t=qT(q);return Math.max(+q.best||0,t&&t.answered>=5?sxDp(t):0)},sxSt=p=>p>=90?3:p>=75?2:p>=60?1:0;
const sxCur=L=>Math.max(0,L.findIndex(q=>sxN(q)>=5&&sxP(q)<60));
const sxEx=P=>P&&!P.err&&P.days_left!=null?new Date().setHours(0,0,0,0)+P.days_left*864e5:0;   // imtihon kuni boshlanishi (A+ days_left)

const sxDp=t=>t.answered?Math.round(t.correct*100/t.answered):0;
/* ---------- 01.12 (egasi 12-poll, DOY-0041): tayyorlov — yangi baza (A+ «hujjat-*» qonunlar, «sert-*» darslar), variantlar, Bugungi reja, bashorat, kun savoli, GIPER dasturi ---------- */
// sert_qonun.id → A+ «hujjat-N» (yangi bazadagi qonun savollari)
const QH={konst:1,bayroq:2,gerb:3,madhiya:4,partiya:6,vm:7,advokat:8,fk:10,fuqarolik:11,istemol:12,jk:13,jpk:14,mjtk:15,mk:16,milliymarkaz:17,muallif:18,nhh:19,notariat:20,ok:21,ombudsman:22,prokuratura:23,referendum:24,saylov:25,sudlar:27,adliya:28,xalqaro:29,tabiat:30,murojaat:32,jamoat:33,mahalliy:35,ksud:36,qp:37,senat:38,msiyk:43,mudofaa:50,sok:51,dxx:53,chetel:54,bandlik:55,bolaaxborot:56};
const apT=slug=>{const M=SX.ms;return M&&!M.err?(M.topics||[]).find(t=>t.slug===slug):null};
const qT=q=>QH[q.id]?apT('hujjat-'+QH[q.id]):null;
const GRD=s=>s>=70?'A+':s>=60?'B+':s>=46?'C':'';   // A+ readiness.ts GRADES bilan bir xil
const sxVars=()=>{const P=SX.ap;return P&&!P.err?(P.variants||[]).filter(v=>v.number>=21):[]};
const sxBest=v=>{const L=((SX.ap&&SX.ap.mocks)||[]).filter(m=>m.variant_id===v.id&&m.finished_at&&m.scaled_score!=null);return L.length?Math.max(...L.map(m=>+m.scaled_score)):null};
const sxFree=v=>v.is_free||(SX.ap&&SX.ap.premium);
// Bugungi reja: zaif 2 mavzu + xatolar takrori + haftada 1 variant; bajarilgani shu kun uchun eslab qolinadi
const PLK=()=>'sxplan:'+new Date().toLocaleDateString('en-CA');
let PLANK=null;
function sxPlan(){const M=SX.ms,P=SX.ap,dn=LSG(PLK())||[],st=[];
 if(M&&!M.err){const T=(M.topics||[]).filter(t=>/^(hujjat|sert)-/.test(t.slug)),w=T.filter(t=>t.answered>=5&&sxDp(t)<60).sort((a,b)=>sxDp(a)-sxDp(b));
  [...w,...T.filter(t=>!t.answered)].slice(0,2).forEach(t=>st.push({k:'t:'+t.slug,t:t.title,s:t.answered?'zaif mavzu · '+sxDp(t)+'%':'yangi mavzu'}));
  if(+M.review_due)st.push({k:'r',t:'Xatolarim',s:M.review_due+' ta savol takrori'})}
 if(P&&!P.err){const last=(P.mocks||[]).find(m=>m.finished_at),v=(!last||Date.now()-Date.parse(last.finished_at)>7*864e5)&&sxVars().find(x=>sxFree(x)&&sxBest(x)==null);
  if(v)st.push({k:'v:'+v.number,t:v.title,s:'haftalik variant'})}
 return st.map(x=>Object.assign(x,{done:dn.includes(x.k)}))}
function sxPlanCard(){const P=SX.ap,f=P&&!P.err?P.forecast:null;
 let h='<div class="cd sxplan" style="display:flex;flex-direction:column;gap:8px"><b style="font-size:1.25rem">Bugungi reja</b>'+(f!=null?'<span class="sm">Taxminiy ball: <b>'+(+f)+' / 75</b>'+(GRD(f)?' · '+GRD(f)+' daraja':'')+'</span>':'');
 if(SX.ms===undefined||P===undefined)return h+skel(1)+'</div>';
 const L=sxPlan(),nx=L.find(x=>!x.done);if(!L.length)return '';
 h+=L.map(x=>'<button type="button" class="row sxl" data-a="sxpl" data-k="'+E(x.k)+'"><span class="ic '+(x.done?'g':'y')+'" aria-hidden="true">'+(x.done?ic('check'):i3(x.k==='r'?'t2-sort':x.k[0]==='v'?'i-kubok':'t2-mc'))+'</span><div class="tx"><b>'+E(x.t)+'</b><span class="sm">'+(x.done?'bajarildi':x.s)+'</span></div></button>').join('');
 return h+(nx?'<button type="button" class="btn yl" data-a="sxpl" data-k="'+E(nx.k)+'">▶ Boshlash</button>':'<span class="sm">Bugungi reja bajarildi.</span>')+'</div>'}
function sxPlGo(e){const k=e.dataset.k;PLANK=k;if(k==='r')return busy(e,()=>apRun('review.start'));if(k[0]==='v')return A.apvar({dataset:{n:k.slice(2)}});return busy(e,()=>apRun('mashq.start',{slug:k.slice(2)}))}
function sxPlDone(){if(!PLANK)return;const d=LSG(PLK())||[];if(!d.includes(PLANK))d.push(PLANK);LSS(PLK(),d);PLANK=null}
// Kun savoli: hammaga bir xil, kuniga bitta javob; to'g'ri — coin, 7 kunlik seriya — bonus (server: sertplus.mjs)
function sxKun(){const K=SX.kun;if(!K||K.err)return '';const d=K.javob;
 return '<button type="button" class="cd row sxl" data-a="kun"><span class="ic o" aria-hidden="true">'+i3('i-olov')+'</span><div class="tx"><b>Kun savoli'+(K.seriya?' · '+K.seriya+' kun':'')+'</b><span class="sm">'+(d?(d.ok?'To‘g‘ri! Ertaga yangi savol':'Ertaga yangi savol'):E(K.q.tm||'Milliy sertifikat'))+'</span></div><span class="chev" aria-hidden="true">›</span></button>'}
function kunOpen(){const K=SX.kun;if(!K||K.err)return;const q=K.q,d=K.javob;
 over('Kun savoli','<div class="qz"><div class="paper sxtq">'+(q.context?'<div class="sm apctx">'+E(q.context)+'</div>':'')+'<div class="qt">'+E(q.stem)+'</div>'+(q.statements||[]).map(x=>'<div class="sm">'+E(x)+'</div>').join('')+
  q.options.map((o,j)=>'<button type="button" class="op'+(d&&j===d.i?' on':'')+'" data-a="kunj" data-j="'+j+'" aria-pressed="'+!!(d&&j===d.i)+'"'+(d?' disabled':'')+'><i>'+'ABCDEFGH'[j]+'</i><span>'+E(o)+'</span></button>').join('')+'</div>'+
  (d?'<div class="ex'+(d.ok?' ok':'')+'"><b>'+(d.ok?'To‘g‘ri!':'Noto‘g‘ri. To‘g‘ri javob: '+E(q.options[K.c]||''))+'</b>'+(K.iz?'<div>'+E(K.iz)+'</div>':'')+'</div>':'')+'</div>','kun')}
async function kunJav(e){const K=SX.kun;if(!K||K.javob)return;const j=+e.dataset.j,r=await call('sert.kunjav',{id:K.q.id,i:j},12000);
 if(!r||!r.ok){const x=ER(r);if(x==='takror'||x==='eski'){delete LZ.sxkun;closeOver('kun');render(1)}return toast(x==='auth'?'Javob berish uchun Telegram orqali kiring':x==='takror'?'Bugungi savolga javob berilgan':errT(r))}
 Object.assign(K,{javob:{i:j,ok:r.togri},c:r.c,iz:r.iz,seriya:r.seriya});hap(r.togri?'ok':'no');if(r.coin)toast('+'+r.coin+' coin');kunOpen();render(1)}
// GIPER dasturi (egasi: hozircha 28 kunlik material moduli) — statik sahifalar site/giper/NN/
let GPK;
function sxGiper(){if(GPK===undefined){GPK=null;fetch('giper/kunlar.json').then(r=>r.json()).then(j=>{GPK=j;render(1)},()=>{GPK=[]})}
 if(!GPK||!GPK.length)return '';
 return '<div class="h2">O‘qish materiallari</div><button type="button" class="cd row sxl" data-a="giperl"><span class="ic y" aria-hidden="true">'+ic('book')+'</span><div class="tx"><b>GIPER dasturi</b><span class="sm">'+GPK.length+' kunlik material · Premium</span></div><span class="chev" aria-hidden="true">›</span></button>'}
const giperL=()=>over('GIPER dasturi','<div class="qz"><div class="n-grp">'+(GPK||[]).map(k=>'<button type="button" class="n-cell" data-a="giper" data-n="'+(+k.n)+'"><span class="si ln"><b>'+(+k.n)+'</b></span><span class="tx"><b>'+E(k.t)+'</b><small>'+(+k.n)+'-kun</small></span><span class="chev">›</span></button>').join('')+'</div></div>','gpl');
// 01.12 (egasi): Premium bilan yopiq — material serverdan (sert.giper, R2), statik fayl yo'q
async function giperO(n){const r=await call('sert.giper',{n},15000);if(!r||!r.ok){const x=ER(r);return x==='premium'?paySheet(PREM_T):toast(x==='auth'?'Telegram orqali kiring':errT(r))}
 const d=over('GIPER · '+n+'-kun','<iframe title="GIPER '+n+'-kun materiali" sandbox style="flex:1;width:100%;min-height:80vh;border:0;background:#fff"></iframe>','gpr');d.querySelector('iframe').srcdoc=r.html}
// natija tahlili (variant va mock): xatolar to'g'ri javobi va izohi bilan + zaif mavzular («shu mavzuni mashq qil»)
async function sxTahlil(id,list){const [a,x]=await Promise.all([apCall('attempt',{id}),call('sert.apxato',{attempt:id},12000)]),box=R.querySelector('#k-apz');if(!box)return;
 const ok={},key={};((a&&a.answers)||[]).forEach(r=>{ok[r.question_id]=r.is_correct});((x&&x.list)||[]).forEach(r=>{key[r.id]=r});
 const bad=list.filter(q=>!ok[q.id]),cnt={};bad.forEach(q=>{const k=key[q.id];if(k&&k.slug)(cnt[k.slug]||(cnt[k.slug]={t:k.title,n:0})).n++});
 let z=Object.keys(cnt).sort((p,q)=>cnt[q].n-cnt[p].n).slice(0,3).map(s=>({slug:s,t:cnt[s].t}));
 if(!z.length&&SX.ms&&!SX.ms.err)z=(SX.ms.topics||[]).filter(t=>/^(hujjat|sert)-/.test(t.slug)&&t.answered>=5).sort((p,q)=>sxDp(p)-sxDp(q)).slice(0,3).map(t=>({slug:t.slug,t:t.title}));
 let h=z.length?'<div class="h2">Zaif mavzular</div><div class="n-grp">'+z.map(t=>'<button type="button" class="n-cell" data-a="sxdk" data-k="'+E(t.slug)+'"><span class="tx"><b>'+E(t.t)+'</b><small>Shu mavzuni mashq qilish</small></span><span class="chev">›</span></button>').join('')+'</div>':'';
 if(bad.length&&x&&x.ok)h+='<div class="h2">Xatolar ustida ishlash <small>'+bad.length+'</small></div><ol class="sxts">'+bad.map(q=>{const k=key[q.id]||{};return '<li class="paper sxtq">'+(q.context?'<div class="sm apctx">'+E(q.context)+'</div>':'')+'<div class="qt">'+E(q.stem||'')+'</div><div class="ex ok"><b>To‘g‘ri javob: '+E(apShow(q,k.answer))+'</b>'+(k.explanation?'<div>'+E(k.explanation)+'</div>':'')+'</div>'+(k.source_note?'<span class="mnb">'+ic('book')+' Manba: '+E(k.source_note)+'</span>':'')+'</li>'}).join('')+'</ol>';
 box.innerHTML=h||'<span class="sm">Barcha javoblar to‘g‘ri.</span>'}
/* ---------- 01.12 (egasi 20-poll, DOY-0041): toza Sertifikat roli — Bosh qisqa, Mashq 3 tab (Darsliklar · Qonunlar · O'yinlar), Notes, Dars tablari, chellenj, dastur xaritasi ---------- */
// statik ro'yxatlar: Notes bo'limlari (94 dars + 41 hujjat) va MS dastur bandlari → mavzular
const SXF={};
function sxFile(n){if(SXF[n]===undefined){SXF[n]=null;fetch('sert/'+n+'.json').then(r=>r.json()).then(j=>{SXF[n]=j;render(1);const o=R.querySelector('#k-nts');if(o)notesOpen(o.dataset.k)},()=>{delete SXF[n]})}return SXF[n]}
const sxRow=(a,no,t,sm,end)=>'<button type="button" class="n-cell" '+a+'><span class="si ln">'+no+'</span><span class="tx"><b>'+E(t)+'</b>'+(sm?'<small>'+sm+'</small>':'')+'</span><span class="chev">'+(end||'›')+'</span></button>';
const sxPct=t=>t&&t.answered?sxDp(t):0;
const sxStat=t=>!t?'':t.n+' savol'+(t.answered?' · '+sxDp(t)+'%':'');
const sxDone=t=>t&&t.answered>=5&&sxDp(t)>=60;
const sxBar=(p,l)=>'<span class="v15pb" role="img" aria-label="'+l+': '+p+'%"><i style="width:'+p+'%"></i></span>';
// Bosh: seriya · Bugungi reja (bashorat) · Kun savoli · imtihongacha kun · 4 tezkor tugma
function sxBosh(){const H=S.H;if(!H)return skel(4);
 const P=SX.ap,left=(sudLeft(sxEx(P))||[0])[0],dt=H.dt||{},N=dt.n||10,n=dt.done?N:Math.min(N,dt.answered||0),pn=sxPlan().find(x=>!x.done);
 const cta=(a,l)=>'<button type="button" class="cta" '+a+'>'+l+' ▶</button>';
 let h=strk(H,n,N,!!dt.done,pn?'<span></span>':cta('data-a="tab" data-tab="1"','Mashq'))+
  (left?'<div class="cd row"><span class="ic y" aria-hidden="true">'+ic('clock')+'</span><div class="tx"><b>Imtihongacha '+left+' kun</b></div></div>':'')+sxPlanCard()+sxKun()+sxMsCard();
 const B=(a,img,t)=>'<button type="button" class="n-app" '+a+'><span class="n-ico g5"><img src="img/'+img+'.webp" alt=""></span>'+t+'</button>';
 h+='<div class="n-apps" style="grid-template-columns:repeat(4,1fr)">'+B('data-a="sxsim"','i-kubok','Simulyatsiya')+B('data-a="notes"','i-kitob','Notes')+B('data-a="liga" data-t="w"','rn-liga','Liga')+B('data-a="chl"','rn-kazus','Chellenj')+'</div>';
 if(NE.sxh)h+=netE('sxh');return h}
// dastur xaritasi: MS bandi bo'yicha qamrov = o'rganilgan mavzular ulushi (javob ≥5 va ≥60%)
function sxMsList(){const L=sxFile('ms'),M=SX.ms;if(!L||!M||M.err)return null;const by={};(M.topics||[]).forEach(t=>{by[t.slug]=t});
 return L.map(b=>{const T=b.s.map(s=>by[s]).filter(Boolean),d=T.filter(sxDone).length,weak=T.filter(t=>!sxDone(t)).sort((a,c)=>sxPct(c)-sxPct(a))[0]||T[0];return {kod:b.kod,nom:b.nom,pct:T.length?Math.round(d*100/T.length):0,d,n:T.length,slug:weak&&weak.slug}})}
function sxMsCard(){const L=sxMsList();if(!L)return '';const p=Math.round(L.reduce((a,x)=>a+x.pct,0)/L.length);
 return '<button type="button" class="cd row sxl" data-a="msmap"><span class="ic y" aria-hidden="true">'+ic('target')+'</span><div class="tx"><b>Dastur xaritasi · '+p+'%</b>'+sxBar(p,'Dastur qamrovi')+'</div><span class="chev" aria-hidden="true">›</span></button>'}
function msOpen(){const L=sxMsList();if(!L)return toast('Yuklanmoqda…');
 over('Dastur xaritasi','<div class="qz"><div class="n-grp">'+L.map(x=>sxRow('data-a="sxdk" data-k="'+E(x.slug||'')+'"'+(x.slug?'':' disabled'),x.kod,x.nom,x.d+'/'+x.n+' mavzu · '+x.pct+'%')).join('')+'</div></div>','msm')}
// Mashq
const sxTabs=mt=>'<div class="k-mtabs" role="tablist">'+[[0,'Darsliklar'],[1,'Qonunlar'],[2,'O‘yinlar']].map(x=>'<button type="button" role="tab" data-a="mtab" data-k="'+x[0]+'" aria-selected="'+(mt===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
const sxSrch=l=>'<input class="in" id="k-sxsr" type="search" autocomplete="off" aria-label="'+l+'" placeholder="'+l+'" value="'+E(S.sxq||'')+'">';
const sxHit=t=>!S.sxq||String(t).toLowerCase().includes(S.sxq.toLowerCase().trim());
function sxFilter(v){S.sxq=v;R.querySelectorAll('[data-sxf]').forEach(e=>{e.hidden=!sxHit(e.dataset.sxf)})}
const sxF=(h,t)=>h.replace('<button ','<button data-sxf="'+E(t)+'"'+(sxHit(t)?' ':' hidden '));
function sxMashq(){const mt=[0,1,2].includes(S.mt)?S.mt:0,T=SX.run;
 const run=T&&T.end>Date.now()?'<button type="button" class="cd row sxl" data-a="sxcont"><span class="ic o" aria-hidden="true">'+ic('clock')+'</span><div class="tx"><b>'+E(T.title)+'</b><span class="sm">Test davom etmoqda · '+mmss(Math.round((T.end-Date.now())/1000))+' qoldi</span></div><span class="chev" aria-hidden="true">›</span></button>':'';
 return sxTabs(mt)+run+(mt===0?sxDarsliklar():mt===1?sxQonunlar():sxPlay())}
function sxDarsliklar(){const N=sxFile('notes');if(!N||SX.ms===undefined)return skel(4);const g=+S.sxg||0,sec=N[g];
 let h=sxSrch('Darsni qidiring')+'<div class="sxjg">'+N.slice(0,4).map((s,k)=>'<button type="button" class="chip" data-a="sxg" data-g="'+k+'" aria-pressed="'+(k===g)+'">'+E(s.t)+'</button>').join('')+'</div>';
 const d=sec.l.filter(x=>sxDone(apT(x.s))).length;
 h+='<div class="h2">'+E(sec.t)+' darsligi <small>'+d+'/'+sec.l.length+'</small></div>'+sxBar(Math.round(d*100/sec.l.length),sec.t)+
  '<div class="n-grp">'+sec.l.map((x,i)=>{const t=apT(x.s);return sxF(sxRow('data-a="sxm" data-m="'+E(x.m)+'"',i+1,x.t,sxStat(t),sxDone(t)?ic('check'):'›'),x.t)}).join('')+'</div>';
 return h}
function sxQonunlar(){const L=sxQ();if(!SX.home)return sxWait('sxh');if(SX.home.err)return sxErrBox(SX.home);
 let h=sxSrch('Qonunni qidiring');
 [1,2,3].forEach(b=>{const LS=L.filter(q=>q.bolim===b);if(!LS.length)return;
  h+='<div class="h2">'+SXB[b]+' <small>'+LS.filter(q=>sxP(q)>=60).length+'/'+LS.length+'</small></div><div class="n-grp">'+LS.map(q=>{const t=qT(q),p=sxP(q),nm=sxLawName(q);
   return sxF(sxRow('data-a="sxq" data-q="'+E(q.id)+'"',q.n,nm,(t?t.n:sxN(q))+' savol'+(p?' · '+p+'%':''),p>=60?ic('check'):'›'),nm+' '+q.nom)}).join('')+'</div>'});
 const pf=apT('hujjat-57');if(pf)h+='<div class="n-grp">'+sxF(sxRow('data-a="sxm41"',41,'Huquqbuzarliklar profilaktikasi',sxStat(pf),sxDone(pf)?ic('check'):'›'),'Huquqbuzarliklar profilaktikasi')+'</div>';
 return h}
const sxLawName=q=>{const N=SXF.notes,x=N&&N[4]&&N[4].l.find(l=>l.m===q.id);return x?x.t:qShort(q.nom)};
// O'yinlar: simulyatsiya, blits, xatolar, diagnostika, aqlli, musobaqalar
function sxPlay(){const M=SX.ms,due=M&&!M.err?+M.review_due||0:0;
 return '<div class="n-grp">'+sxRow('data-a="sxsim"',i3('i-kubok'),'Imtihon simulyatsiyasi',(sxVars().length||28)+' variant · rasmiy shartlar')+
  sxRow('data-a="aprev"',i3('t2-sort'),'Xatolarim',due?due+' ta savol takrori':'Hozircha xato yo‘q')+
  sxRow('data-a="apblitz"',i3('t2-mix'),'Blits','Tezkor savollar')+
  sxRow('data-a="apsmart"',i3('rn-kazus'),'Aqlli mashq','Zaif mavzulardan')+
  sxRow('data-a="apdiag"',i3('rn-imtihon'),'Diagnostika','Darajangizni aniqlang')+'</div>'+sxContests()}
function sxContests(){const C=SX.ct;if(!C||!C.length)return '';const now=Date.now();
 const L=C.filter(c=>Date.parse(c.ends_at)>now-7*864e5).slice(0,5);if(!L.length)return '';
 return '<div class="h2">A+ musobaqalar</div><div class="n-grp">'+L.map(c=>{const live=Date.parse(c.starts_at)<=now&&Date.parse(c.ends_at)>now,soon=Date.parse(c.starts_at)>now,done=c.my&&!live;
  return '<button type="button" class="n-cell"'+(live?' data-a="apct" data-id="'+(+c.id)+'"':' disabled')+'><span class="si ln">'+i3('i-kubok')+'</span><span class="tx"><b>'+E(c.title||'Musobaqa')+'</b><small>'+(live?'Hozir ochiq':soon?'Boshlanadi: '+new Date(c.starts_at).toLocaleDateString('ru-RU'):done&&c.my.rank?c.my.rank+'-o‘rin':'Tugagan')+(c.is_premium?' · Premium':'')+'</small></span>'+(live?'<span class="chev">›</span>':'')+'</button>'}).join('')+'</div>'}
// imtihon simulyatsiyasi: 28 variant + tasodifiy variant
function simOpen(){const V=sxVars();
 const vr=v=>{const s=sxBest(v),lk=!sxFree(v);return sxRow('data-a="apvar" data-n="'+(+v.number)+'"',i3('i-kubok'),v.title,(s!=null?'eng yaxshi '+Math.round(s)+' / 75'+(GRD(s)?' · '+GRD(s):''):'45 topshiriq')+(lk?' · Premium':''),lk?ic('lock'):'›')};
 over('Imtihon simulyatsiyasi','<div class="qz">'+(SX.ap===undefined?skel(3):'<div class="n-grp">'+sxRow('data-a="apmock"',i3('t2-mix'),'Tasodifiy variant','Har safar yangi to‘plam · Premium')+V.map(vr).join('')+'</div>')+'</div>','sim')}
// mavzu kartasi: Mashq · Vaqtli test · Notes
function sxSheet(id){const q=sxQ().find(x=>x.id===id);if(!q)return;const t=qT(q),p=sxP(q),off=sxN(q)<5;
 sheet(shh(String(q.n),'y',E(sxLawName(q)),(t?t.n:sxN(q))+' ta savol'+(p?' · '+p+'%':''))+sxBar(p,'Natija')+
  '<button type="button" class="btn yl" data-a="sxdk" data-k="hujjat-'+(QH[q.id]||'')+'"'+(t?'':' disabled')+'>Mashq · 10 savol ▶</button>'+
  '<div class="two"><button type="button" class="btn wh" data-a="sxt" data-q="'+E(q.id)+'"'+(off?' disabled':'')+'>Vaqtli test</button><button type="button" class="btn wh" data-a="note" data-m="'+E(q.id)+'">Notes</button></div>'+
  (/^https:\/\//.test(q.lex||'')?'<button type="button" class="btn wh sm2" data-a="apfile" data-u="'+E(q.lex)+'">Qonun matni — lex.uz ↗</button>':''))}
function sxDarsSheet(m){const N=SXF.notes;if(!N)return;const sec=N.slice(0,4).find(s=>s.l.some(x=>x.m===m)),x=sec&&sec.l.find(y=>y.m===m);if(!x)return;const t=apT(x.s);
 sheet(shh('book','y',E(x.t),E(sec.t)+' darsligi'+(t?' · '+sxStat(t):''))+sxBar(sxPct(t),'Natija')+
  '<button type="button" class="btn yl" data-a="sxdk" data-k="'+E(x.s)+'"'+(t?'':' disabled')+'>Mashq · 10 savol ▶</button><button type="button" class="btn wh" data-a="note" data-m="'+E(x.m)+'">Notes</button>')}
// Notes: 8–11-sinf · Qonunchilik hujjatlari · GIPER dasturi
const FREE=['darslik-8-1-2','darslik-9-1','darslik-10-1-2','darslik-11-1','konst'];
function notesCard(){return '<button type="button" class="cd row sxl" data-a="notes"><span class="ic y" aria-hidden="true">'+ic('book')+'</span><div class="tx"><b>Notes</b><span class="sm">Darsliklar · qonunlar · GIPER dasturi</span></div><span class="chev" aria-hidden="true">›</span></button>'}
function notesOpen(k){const N=sxFile('notes');k=k==null?'':String(k);
 let h='';
 if(!N)h=skel(3);
 else if(k==='')h='<div class="n-grp">'+N.map((s,i)=>sxRow('data-a="notes" data-k="'+i+'"',i<4?String(8+i):i3('i-kitob'),i<4?s.t+' darsligi':s.t,s.l.length+(i<4?' dars':' hujjat'))).join('')+sxRow('data-a="giperl"',i3('rn-imtihon'),'GIPER dasturi','Kunlik materiallar')+'</div>';
 else{const s=N[+k];h='<div class="n-grp">'+s.l.map((x,i)=>sxRow('data-a="note" data-m="'+E(x.m)+'"',i+1,x.t,FREE.includes(x.m)?'bepul namuna':'',pro()||FREE.includes(x.m)?'›':ic('lock'))).join('')+'</div>'}
 const d=over(k===''||!N?'Notes':N[+k].t,'<div class="qz">'+h+'</div>','nts');d.dataset.k=k}
async function noteView(m){const r=await call('sert.note',{m},15000);if(!r||!r.ok){const x=ER(r);return toast(x==='none'?'Bu material tayyorlanmoqda':errT(r))}
 closeSheet();const d=over('Notes','<iframe title="Dars materiali" sandbox style="flex:1;width:100%;min-height:'+(r.locked?'50vh':'80vh')+';border:0;background:#fffdf7"></iframe>'+(r.locked?sxQulf():''),'ntv');d.querySelector('iframe').srcdoc=r.html}
// yopiq joyda: Premium'da nima bor + bitta tugma (narx va tariflar paySheet'da)
const PREM_T='Premium’da: barcha Notes, 28 ta variant va GIPER dasturi';
const sxQulf=()=>'<div class="cd" style="display:flex;flex-direction:column;gap:8px;margin:10px"><b>'+ic('lock')+' Davomi Premium’da</b><span class="sm">'+PREM_T+'</span><button type="button" class="btn yl" data-a="sxprem">Premium olish</button></div>';
const sxErrBox=H=>'<div class="emp">'+XDs('oylayapti',110)+'<b>Ma’lumot yuklanmadi</b><span class="sm">'+errT(H)+'</span><button type="button" class="btn wh sm2" data-a="retry" data-k="sxh">Qayta urinish</button></div>';
const SXS={done:'✓',late:'!',live:'●'};
// 01.12 (egasi 20-poll): Dars — a'zoga ichki tablar (Bugun · Notes · Reyting · Guruh), a'zo bo'lmaganga Notes, bepul namuna va ochiq guruhlar
function sxDars(){const D_=SX.dh,s=D_&&!D_.err&&D_.student,g=s&&s.group;let h='';
 if(D_===undefined)return sxWait('sxd');
 if(D_.err)return sxErrBox(D_);
 if(D_.teacher&&D_.teacher.length)h+='<button type="button" class="btn wh" data-a="ustoz">Ustoz paneli — kim bajarmadi</button>';
 if(!g)return h+sxGuest(D_);
 const tb=['bugun','notes','reyting','guruh'].includes(S.dt)?S.dt:'bugun';
 h+='<div class="k-mtabs" role="tablist">'+[['bugun','Bugun'],['notes','Notes'],['reyting','Reyting'],['guruh','Guruh']].map(x=>'<button type="button" role="tab" data-a="dtab" data-k="'+x[0]+'" aria-selected="'+(tb===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
 return h+(tb==='bugun'?sxBugun(D_,s,g):tb==='notes'?notesCard():tb==='reyting'?sxReyting(s):sxGuruh(s,g))}
function sxGuest(D_){if(SXJ.form||(D_.join&&(D_.join.status==='pending'||D_.join.status==='rejected')))return sxJoin(D_.join,null);
 const ex=D_.exam_days!=null?+(sudLeft(sxEx({days_left:D_.exam_days}))||[0])[0]:null;
 return notesCard()+
  '<div class="h2">Bepul namuna dars</div><div class="n-grp">'+sxRow('data-a="giper" data-n="1"',i3('i-kitob'),'GIPER 1-kun materiali','Shaxs, jamiyat va davlat')+sxRow('data-a="sxdk" data-k="sert-darslik-8-1-2"',i3('t2-mc'),'Namuna test','10 savol')+'</div>'+
  '<div class="h2">Guruhlar'+(ex?' <small>imtihongacha '+ex+' kun</small>':'')+'</div>'+aGroups(D_.join||{status:'closed'})+
  '<button type="button" class="k-kaf" data-a="kafolat"><b>'+ic('check')+' Natija kafolati</b><span aria-hidden="true">›</span></button>'+premCard()}
function sxBugun(D_,s,g){const sp=s.steps||[],sd=sp.filter(x=>x.state==='done').length,X=SX.dx&&SX.dx.ok?SX.dx:null;
 let h=today({dk:1,at:'data-a="dtab" data-k="reyting"',k:'A+ · '+E(g.name||'guruh'),t:E(s.current?s.topic||'Dars':'Keyingi dars'),s:(s.current?(s.is_today?'Bugungi dars':'Oxirgi dars')+(s.current_label?' · '+E(s.current_label):''):s.next_label?E(s.next_label):'Topshiriqlar dars kuni 06:00 da ochiladi')+(s.my_place?' · guruhda '+s.my_place+'-o‘rin':'')+(D_.exam_days!=null?' · imtihongacha '+D_.exam_days+' kun':''),img:'img/mk-oylaydi.webp',btn:'Reyting'})+sxPaid(g,s.renew);
 if(s.current&&sp.length)h+='<div class="cd sxd"><span class="sm">'+sd+' / '+sp.length+' qadam bajarildi</span>'+sxBar(Math.round(sd/sp.length*100),'Dars qadamlari')+
  sp.map((x,k)=>'<div class="row sxs'+(x.state==='done'?' ok':'')+'"><span class="sxn" aria-hidden="true">'+(SXS[x.state]||k+1)+'</span><div class="tx"><b>'+E(x.title||'')+'</b>'+(x.sub||x.score?'<span class="sm">'+E(x.sub||'')+(x.score?' · '+E(x.score):'')+'</span>':'')+'</div>'+apStepBtn(x,s)+'</div>').join('')+'</div>';
 if(X&&(X.tasks||[]).length)h+='<div class="h2">Ustoz topshiriqlari</div><div class="n-grp">'+X.tasks.map(t=>sxRow(t.done?'disabled':'data-a="apgo" data-id="'+(+t.id)+'"',t.done?ic('check'):i3('i-kalendar'),t.title,(+t.question_count)+' savol'+(t.due_at?' · '+new Date(t.due_at).toLocaleDateString('ru-RU')+' gacha':'')+(t.done?' · bajarildi':''))).join('')+'</div>';
 if((s.debts||[]).length)h+='<div class="h2">Qarzlar <small>kechikkan</small></div><div class="cd">'+s.debts.map(t=>'<div class="row sxs"><span class="sxn no" aria-hidden="true">!</span><div class="tx"><b>'+E(t.title)+'</b><span class="sm">'+E(t.sub||'')+'</span></div>'+(t.id?'<button type="button" class="btn yl sm2" data-a="apgo" data-id="'+(+t.id)+'">Topshirish</button>':'')+'</div>').join('')+'</div>';
 if((s.past||[]).length)h+='<div class="h2">O‘tgan kunlar</div><div class="n-grp">'+s.past.map(p=>sxRow(p.material_id?'data-a="apmat" data-id="'+(+p.material_id)+'"':'disabled',(p.steps||[]).filter(x=>x.state==='done').length+'/'+(p.steps||[]).length,p.label||'',E(p.topic||'Dars')+(p.files?' · '+p.files+' PDF':''))).join('')+'</div>';
 return h}
function sxReyting(s){const L=s.rating||[],me=L.find(r=>r.me),up=me&&me.place>1?L.find(r=>r.place===me.place-1):null,X=SX.dx&&SX.dx.ok?SX.dx:null;
 let h=(s.week||[]).length?'<div class="cd"><div class="row" style="justify-content:space-between">'+s.week.map(d=>'<span class="sm" style="text-align:center"><b>'+E(d.label)+'</b><br>'+(d.state==='done'?ic('check'):d.state==='late'?'!':'·')+'</span>').join('')+'</div></div>':'';
 h+='<button type="button" class="cd row sxl" data-a="chl"><span class="ic o" aria-hidden="true">'+i3('rn-kazus')+'</span><div class="tx"><b>Guruh chellenji</b><span class="sm">Haftalik 30 savol · g‘olibga coin</span></div><span class="chev" aria-hidden="true">›</span></button>';
 h+='<div class="h2">Haftalik poyga</div>'+(up?'<span class="sm">'+(me.place-1)+'-o‘ringacha '+(Math.round((up.total-me.total)*10)/10)+' ball</span>':'')+(L.length?'<div class="n-grp">'+L.map(r=>'<div class="n-cell'+(r.me?' me':'')+'"><span class="si ln">'+(+r.place)+'</span><span class="tx"><b>'+E(r.name)+'</b></span><b>'+(+r.total)+'</b></div>').join('')+'</div>':'<div class="cd"><span class="sm">Hafta boshlandi — ballar hali yo‘q.</span></div>');
 if(!X)return h+(SX.dx===undefined?skel(2):'');
 if(X.quizzes.length)h+='<div class="h2">Jonli quiz tahlili</div><div class="n-grp">'+X.quizzes.map(q=>sxRow('data-a="dquiz" data-id="'+(+q.id)+'"',i3('t2-mc'),q.title||'Jonli quiz',new Date(q.started_at).toLocaleDateString('ru-RU')+' · '+(+q.total)+' savol')).join('')+'</div>';
 return h}
function sxGuruh(s,g){const X=SX.dx&&SX.dx.ok?SX.dx:null;if(!X)return SX.dx===undefined?skel(3):'<div class="cd"><span class="sm">Yuklanmadi.</span><button type="button" class="btn wh sm2" data-a="retry" data-k="sxdx">Qayta urinish</button></div>';
 let h=X.telegram?'<button type="button" class="btn yl" data-a="dtg">Telegram guruhga kirish</button>':'';
 const A_=X.attendance||[];if(A_.length)h+='<div class="h2">Davomat <small>'+A_.filter(x=>x.ok).length+'/'+A_.length+'</small></div><div class="cd sxjg">'+A_.map(x=>'<span class="chip" aria-label="'+E(x.day)+(x.ok?' qatnashgan':' qatnashmagan')+'">'+E(x.day)+' '+(x.ok?'✓':'—')+'</span>').join('')+'</div>';
 h+='<div class="h2">Ustozga savol</div><div class="cd" style="display:flex;flex-direction:column;gap:8px"><label class="vh" for="k-ask">Savolingiz</label><textarea class="in" style="font:inherit;font-size:1.0625rem" id="k-ask" rows="3" maxlength="800" placeholder="Savolingizni yozing"></textarea><label class="sm"><input type="checkbox" id="k-anon"> Anonim</label><button type="button" class="btn wh" data-a="dask">Yuborish</button></div>';
 if((X.questions||[]).length)h+='<div class="cd">'+X.questions.map(q=>'<div class="row sxs"><div class="tx"><b>'+E(q.body)+'</b><span class="sm">'+E(q.name)+(q.answered?' · javob berildi':'')+'</span></div><button type="button" class="chip" data-a="dvote" data-id="'+(+q.id)+'" aria-pressed="'+q.voted+'">▲ '+(+q.votes)+'</button></div>').join('')+'</div>';
 const lft=sxLeft(X.paid_until||g.paid_until);
 if(lft!=null&&lft<=10)h+='<button type="button" class="btn wh" data-a="dext"'+(X.ext_requested?' disabled':'')+'>'+(X.ext_requested?'Muddat so‘rovi yuborilgan':'Muddatni uzaytirish so‘rovi')+'</button>';
 return h}
async function dQuiz(id){const r=await apCall('dars.quiz',{id});if(!r||!r.ok)return toast(sxErr(r));
 over('Jonli quiz','<div class="qz"><div class="cd sxsc"><b class="dres">'+(r.my_place?r.my_place+'-o‘rin':'—')+'</b><span class="sm">'+E(r.title||'')+' · '+(+r.total)+' savol</span></div>'+
  (r.top.length?'<div class="n-grp">'+r.top.map((x,i)=>'<div class="n-cell'+(x.me?' me':'')+'"><span class="si ln">'+(i+1)+'</span><span class="tx"><b>'+E(x.name)+'</b></span><b>'+(+x.ok)+'</b></div>').join('')+'</div>':'')+
  '<div class="h2">Savollar</div><ol class="sxts">'+r.polls.map(p=>'<li class="paper sxtq"><div class="qt"><b>'+(+p.n)+'.</b> '+E(p.q)+'</div>'+(p.my!=null&&p.my!==p.c?'<span class="sm">Sizning javobingiz: '+E(p.o[p.my]||'')+'</span>':p.my==null?'<span class="sm">Javob bermagansiz</span>':'')+'<div class="ex ok"><b>To‘g‘ri javob: '+E(p.o[p.c]||'')+'</b>'+(p.e?'<div>'+E(p.e)+'</div>':'')+'</div></li>').join('')+'</ol></div>','dqz')}
const dReload=()=>{delete LZ.sxdx;SX.dx=undefined;render(1)};
async function dAsk(){const el=R.querySelector('#k-ask'),body=el?el.value.trim():'';if(body.length<5)return toast('Savol juda qisqa');
 const r=await apCall('dars.ask',{body,anon:R.querySelector('#k-anon').checked?1:0});
 if(!r||!r.ok)return toast(r&&r.reason==='limit'?'Bugun 3 ta savol yubordingiz':sxErr(r));toast('Savol ustozga yuborildi');dReload()}
async function dVote(id){const r=await apCall('dars.vote',{id});if(!r||!r.ok)return toast(sxErr(r));dReload()}
async function dTg(){const r=await apCall('dars.tg');if(!r||!r.ok||!r.url)return toast('Havola ochilmadi — ustozga yozing');openL(r.url)}
async function dExt(){const r=await apCall('dars.ext');if(!r||!r.ok)return toast(sxErr(r));toast(r.message||'So‘rov yuborildi');dReload()}
// Guruh chellenji: haftada bir xil 30 savol (server: sertplus.mjs)
let CHL=null;
async function chlOpen(){const r=await call('sert.chl',{},20000);if(!r||!r.ok){const x=ER(r);return toast(x==='no_group'?'Chellenj guruh a’zolari uchun':x==='auth'?'Telegram orqali kiring':errT(r))}
 CHL={r,a:{}};chlDraw()}
function chlDraw(){const r=CHL.r,done=!!r.mine;
 const top=(r.top||[]).length?'<div class="h2">Guruh reytingi</div><div class="n-grp">'+r.top.map((x,i)=>'<div class="n-cell'+(x.me?' me':'')+'"><span class="si ln">'+(i+1)+'</span><span class="tx"><b>'+E(x.name)+'</b></span><b>'+(+x.ok)+'</b></div>').join('')+'</div>':'';
 const q=(r.qs||[]).map((x,i)=>'<li class="paper sxtq" id="k-chq'+(+x.id)+'">'+(x.context?'<div class="sm apctx">'+E(x.context)+'</div>':'')+'<div class="qt"><b>'+(i+1)+'.</b> '+E(x.stem)+'</div>'+(x.statements||[]).map(v=>'<div class="sm">'+E(v)+'</div>').join('')+
  (done?'<div class="ex'+(x.my===x.c?' ok':'')+'"><b>'+(x.my===x.c?'To‘g‘ri: ':'To‘g‘ri javob: ')+E(x.options[x.c]||'')+'</b>'+(x.iz?'<div>'+E(x.iz)+'</div>':'')+'</div>':x.options.map((o,j)=>'<button type="button" class="op" data-a="chla" data-q="'+(+x.id)+'" data-j="'+j+'" aria-pressed="false"><i>'+'ABCDEFGH'[j]+'</i><span>'+E(o)+'</span></button>').join(''))+'</li>').join('');
 over('Guruh chellenji','<div class="qz"><div class="cd sxsc"><b class="dres">'+(done?r.mine.ok+' / '+r.mine.n:(r.qs||[]).length+' savol')+'</b><span class="sm">'+E(r.group||'')+' · hafta g‘olibiga +'+(+r.sovrin)+' coin</span></div>'+(done?top:'')+'<ol class="sxts">'+q+'</ol>'+(done?'':'<button type="button" class="btn yl" data-a="chlsend">Yakunlash</button>'+top)+'</div>','chl')}
function chlPick(e){const q=+e.dataset.q;CHL.a[q]=+e.dataset.j;R.querySelectorAll('#k-chq'+q+' .op').forEach(o=>{const on=o===e;o.classList.toggle('on',on);o.setAttribute('aria-pressed',String(on))})}
async function chlSend(){const n=CHL.r.qs.length,k=Object.keys(CHL.a).length;if(k<n&&!CHL.warn){CHL.warn=1;return toast((n-k)+' savol javobsiz — yana bir marta bosing')}
 const r=await call('sert.chljav',{a:CHL.a},20000);if(!r||!r.ok)return toast(ER(r)==='takror'?'Bu hafta yechgansiz':errT(r));hap('ok');chlOpen()}
/* ---------- A+ dars ilova ichida (28.11): material va topshiriq. Mantiq va baholash — A+ serverida (dars.*, attempt, mock.save/finish, answer/finish) ---------- */
function apStepBtn(x,s){const b=(a,t,id)=>'<button type="button" class="btn '+(x.state==='done'?'wh':'yl')+' sm2" data-a="'+a+'"'+(id?' data-id="'+(+id)+'"':'')+'>'+t+'</button>';
 if(x.key==='read')return s.material?b('apmat',x.state==='done'?'Ochish':'O‘qish',s.material.id):'';
 if(x.key==='live')return b('aplive','Guruh');
 return x.assignmentId&&!(x.score&&x.state==='done')?b('apgo',E(x.chip||'Boshlash'),x.assignmentId):''}
async function apMat(id){const s=SX.dh&&SX.dh.student;let m=s&&s.material&&+s.material.id===id?s.material:null;
 if(!m){const r=await apCall('dars.material',{id});if(!r||!r.ok)return toast(sxErr(r));m=r}
 sheet(shh('book','y',E(m.topic||'Dars materiali'),E(m.label||''))+((m.files||[]).map(f=>f.url?'<button type="button" class="btn wh" data-a="apfile" data-u="'+E(f.url)+'">'+E(f.title)+' ↗</button>':'<span class="sm">'+E(f.title)+' — havola ochilmadi</span>').join('')||'<span class="sm">Material yo‘q.</span>')+
  ((m.key_numbers||[]).length?'<b>Tayanch moddalar</b>'+m.key_numbers.map(k=>'<span class="sm"><b>'+E(k.n)+'</b> — '+E(k.l)+'</span>').join(''):''));
 if(m.read===false){m.read=true;apCall('dars.read',{id}).then(r=>{if(r&&r.ok)sxRe()})}}
const APE={overdue:'Muddat butunlay o‘tgan',not_found:'Topshiriq topilmadi',template:'Test hali tayyor emas',questions:'Test hali tayyor emas',limit:'Bugungi bepul limit tugadi',expired:'Vaqt tugadi',locked:'Vaqt tugadi',duplicate:'Bu savolga javob berilgan'};
const apErr=r=>APE[r&&r.reason]||sxErr(r);
let AT=null;
// 30.11: A+ mashq turlari (darslik mavzusi, aqlli, takror, diagnostika, blits, mock) — urinish A+ serverida, o'yinchi apOpen
async function apRun(x,o){const r=await apCall(x,o);if(r&&r.reason==='premium')return paySheet('Bu mashq — Premium’da');if(!r||!r.ok||!r.id)return toast(r&&r.reason==='no_questions'?'Bu yerda hali savol yo‘q':apErr(r));closeSheet();return apOpen(r.id)}
async function apGo(id){const r=await apCall('dars.start',{id});if(!r||!r.ok||!r.id)return toast(apErr(r));closeSheet();return apOpen(r.id)}
async function apOpen(id){const r=await apCall('attempt',{id});if(!r||!r.ok)return toast(apErr(r));
 const at=r.attempt,by={},ans={};(r.questions||[]).forEach(q=>{by[q.id]=q});(r.answers||[]).forEach(a=>{ans[a.question_id]={v:a.response,done:1}});
 const list=(at.plan&&at.plan.length?at.plan.map(p=>p.q):at.question_ids||[]).map(i=>by[i]).filter(Boolean),mock=at.mode==='mock'||at.mode==='contest';
 const first=list.findIndex(q=>!ans[q.id]);
 clearInterval(AT&&AT.tm);AT={at,list,ans,mock,i:first<0?0:first};
 if(at.finished_at)return apResult();
 if(!list.length)return toast('Test hali tayyor emas');
 if(first<0&&!mock)return apFinish();
 if(at.deadline_at)AT.tm=setInterval(apTick,1000);apDraw()}
const apLeft=()=>Math.max(0,Math.round((Date.parse(AT.at.deadline_at)-Date.now())/1000));
function apTick(){if(!AT||!R.querySelector('#k-apt'))return clearInterval(AT&&AT.tm);const s=apLeft(),el=R.querySelector('#k-aptm');if(el){el.textContent=mmss(s);el.classList.toggle('low',s<60)}if(!s){clearInterval(AT.tm);apFinish()}}
function apBody(q,v,lock){const p=q.payload||{},d=lock?' disabled':'';v=v||{};
 if(p.options){const multi=q.type==='multi',sel=multi?v.indexes||[]:v.index!=null?[v.index]:[];
  return (p.statements||[]).map(x=>'<div class="sm">'+E(x)+'</div>').join('')+p.options.map((o,j)=>'<button type="button" class="op'+(sel.includes(j)?' on':'')+'" data-a="apo" data-j="'+j+'" aria-pressed="'+sel.includes(j)+'"'+d+'><i>'+'ABCDEFGH'[j]+'</i><span>'+E(o)+'</span></button>').join('')+(multi?'<span class="sm">Bir nechta javob tanlanadi.</span>':'')}
 if(q.type==='matching')return p.left.map((l,i)=>'<label class="sm">'+E(l)+'<select class="in" data-apm="'+i+'"'+d+'><option value="-1">Tanlang</option>'+p.right.map((r,j)=>'<option value="'+j+'"'+(v.map&&v.map[i]===j?' selected':'')+'>'+E(r)+'</option>').join('')+'</select></label>').join('');
 if(q.type==='ordering')return (v.order||p.items.map((_,i)=>i)).map((k,i)=>'<div class="row apord"><b>'+(i+1)+'.</b><span class="tx">'+E(p.items[k])+'</span><button type="button" class="btn wh sm2" data-a="apmv" data-i="'+i+'" data-d="-1" aria-label="Yuqoriga"'+d+'>↑</button><button type="button" class="btn wh sm2" data-a="apmv" data-i="'+i+'" data-d="1" aria-label="Pastga"'+d+'>↓</button></div>').join('');
 return '<label class="sm" for="k-apin">Javob</label><input class="in" id="k-apin" data-apin maxlength="300" autocomplete="off" value="'+E(v.text||'')+'"'+d+'>'}
function apShow(q,a){const p=q.payload||{};if(!a)return '';if(a.index!=null)return (p.options||[])[a.index];if(a.indexes)return a.indexes.map(i=>p.options[i]).join('; ');
 if(a.map)return p.left.map((l,i)=>l+' → '+(p.right[a.map[i]]||'')).join('; ');if(a.order)return a.order.map(i=>p.items[i]).join(' → ');return a.show||a.text||''}
function apDraw(){const T=AT,q=T.list[T.i];if(T.at.mode==='contest'){T.seen=T.seen||{};if(!T.seen[q.id]){T.seen[q.id]=1;apCall('contest.seen',{attempt:T.at.id,q:q.id})}}const A_=T.ans[q.id]||{},f=A_.fb,last=T.i===T.list.length-1,lock=!T.mock&&!!A_.done;
 const nav=T.mock?'<div class="two">'+(T.at.variant_id?'':'<button type="button" class="btn wh" data-a="apnav" data-d="-1"'+(T.i?'':' disabled')+'>‹ Oldingi</button>')+(last?'<button type="button" class="btn yl" data-a="apfin">Yakunlash</button>':'<button type="button" class="btn yl" data-a="apnav" data-d="1">Keyingi ›</button>')+'</div>'
  :lock?'<button type="button" class="btn yl" data-a="'+(last?'apfin2':'apnav')+'" data-d="1">'+(last?'Natijani ko‘rish':'Keyingi ›')+'</button>':'<button type="button" class="btn yl" data-a="apsend">Javobni yuborish</button>';
 over(T.at.mode==='contest'?'Musobaqa':T.mock?'Sinov imtihoni':'Topshiriq','<div class="qz"><div class="row sxtm">'+(T.at.deadline_at?'<b id="k-aptm" role="timer">'+mmss(apLeft())+'</b>':'')+'<span class="sm">'+(T.i+1)+' / '+T.list.length+'</span></div><div class="paper sxtq">'+(q.context?'<div class="sm apctx">'+E(q.context)+'</div>':'')+'<div class="qt">'+E(q.stem||'')+'</div>'+apBody(q,A_.v,lock)+'</div>'+
  (f?'<div class="ex'+(f.correct?' ok':'')+'"><b>'+(f.correct?'To‘g‘ri!':'Noto‘g‘ri. To‘g‘ri javob: '+E(apShow(q,f.answer)))+'</b>'+(f.explanation?'<div>'+E(f.explanation)+'</div>':'')+'</div>':'')+nav+'</div>','apt')}
// javobni holatga yozish; sinov imtihonida darrov serverga saqlanadi
function apSet(v){const q=AT.list[AT.i];AT.ans[q.id]={v};if(AT.mock&&v)apCall(AT.at.mode==='contest'?'contest.save':'mock.save',{attempt:AT.at.id,q:q.id,response:v}).then(r=>{if(!r||!r.ok)toast(r&&r.reason?apErr(r):'Javob saqlanmadi — qayta tanlang')})}
async function apSend(){const T=AT,q=T.list[T.i];let v=(T.ans[q.id]||{}).v;
 if(q.type==='ordering'&&!v)v={order:q.payload.items.map((_,i)=>i)};
 if(!v||(v.indexes&&!v.indexes.length)||(v.map&&v.map.includes(-1))||v.text==='')return toast('Avval javobni tanlang');
 const r=await apCall('answer',{attempt:T.at.id,q:q.id,response:v,ms:5000});
 if(!r||!r.ok){if(r&&r.reason==='duplicate'){T.ans[q.id]={v,done:1};return apDraw()}return toast(apErr(r))}
 T.ans[q.id]={v,done:1,fb:r};hap(r.correct?'ok':'no');apDraw()}
async function apFinish(){const T=AT;if(!T||T.sending)return;T.sending=1;clearInterval(T.tm);closeSheet();
 const ct=T.at.mode==='contest',r=await apCall(ct?'contest.finish':T.mock?'mock.finish':'finish',{attempt:T.at.id});
 if(!r||r.ok===false||ER(r)){T.sending=0;return toast(apErr(r))}
 if(ct){closeOver('apt');AT=null;delete LZ.sxct;render(1);return toast('Javoblar qabul qilindi — natija musobaqa tugagach')}
 const a=await apCall('attempt',{id:T.at.id});if(a&&a.ok)T.at=a.attempt;apResult()}
function apResult(){const T=AT,at=T.at,n=T.list.length,tah=T.mock&&S.mode==='sert';closeOver('apt',1);sxPlDone();delete LZ.sxms;delete LZ.sxa;
 over('Natija','<div class="qz"><div class="cd sxsc">'+XDs('golib',90)+'<b class="dres">'+(T.mock?Math.round(at.scaled_score||0)+' / 75':(at.correct_count||0)+' / '+n)+'</b><span class="sm">'+(T.mock?(at.grade?'Daraja: '+E(at.grade)+' · ':'')+(at.correct_count||0)+' ta to‘g‘ri':'to‘g‘ri javob')+'</span></div>'+(tah?'<div id="k-apz">'+skel(2)+'</div>':'')+'<button type="button" class="btn yl" data-a="close">'+(S.mode==='sert'&&S.tab!==3?'Davom etish':'Darsga qaytish')+'</button></div>','apt');
 if(tah)sxTahlil(at.id,T.list);AT=null;sxRe()}
/* ---------- 28.11 (egasi 18-poll): natija kafolati, sovrin e'loni, do'stlar jamoasi, ustoz ko'rinishi ---------- */
const KAFOLAT=['Kafolat A+ milliy sertifikatga tayyorlov guruhining pulli ishtirokchisiga beriladi.','Ishtirokchi quyidagilarni bajargan bo‘lishi shart: topshiriqlarning kamida 80 foizini muddatida; barcha sinov imtihonlarini; rasmiy imtihonda qatnashishni.','Shartlar bajarilib, sertifikat olinmasa, ishtirokchi keyingi imtihon mavsumigacha guruhda bepul o‘qiydi.','To‘langan pul qaytarilmaydi.','Sertifikat olinmagani rasmiy natija bilan tasdiqlanadi. Murojaat natija e’lon qilingan kundan boshlab 15 kun ichida beriladi.','Kafolat boshqa shaxsga o‘tkazilmaydi.'];
const kafSheet=()=>sheet(shh('check','y','Natija kafolati shartlari','')+KAFOLAT.map((x,i)=>'<p class="sm">'+(i+1)+'. '+x+'</p>').join(''));
// 28.11 (egasi 16-poll, 9): chaqiruvchi start e'loni (bir marta) + 50 coin (server bir marta beradi)
async function annOnce(){if(LSG('ann_start')||KOM()||R.querySelector('.ov,.dim,.sv'))return;const r=await call('y9.start',{},12000);if(!r||!r.ok||R.querySelector('.ov,.dim,.sv'))return;LSS('ann_start',1);
 if(r.bonus)coinSet(r.coin);
 sheet(shh('crown','y','Yangi o‘yin boshlandi','')+'<img src="img/sovrin-iphone2.webp" alt="" style="width:140px;margin:0 auto;display:block"><p class="sm">Hamma bir xil chiziqdan start oldi. Endi kim ko‘p ishlasa, o‘sha oldinda: coin yig‘ing, ligada ko‘tariling, bosh sovrin — iPhone 18 Pro Max uchun kurashing.</p>'+
  (r.bonus?'<p class="sm"><b>Start bonusi: +'+(+r.bonus)+' coin.</b></p>':'')+(r.until?'<p class="sm">Mavsum '+new Date(r.until).toLocaleDateString('ru-RU')+' gacha.</p>':'')+'<p class="sm">Apple ushbu tanlov homiysi emas.</p><button type="button" class="btn yl" data-a="annhow">Poygaga qo‘shilish</button>')}
const TME={name:'Nom 3–24 belgi bo‘lsin, havolasiz',in:'Siz allaqachon jamoadasiz',full:'Jamoa to‘lgan (5 kishi)',none:'Jamoa topilmadi',slow:'Juda tez — keyinroq urining'};
function teamDraw(r){const t=r.team;
 over('Do‘stlar jamoasi','<div class="qz">'+(t?'<div class="cd"><b style="font-size:1.25rem">'+E(t.name)+'</b><span class="sm">Haftalik ball: '+(+t.xp)+(t.place?' · '+(+t.place)+'-o‘rin':'')+'</span>'+t.members.map(x=>'<div class="row sxs"><div class="tx"><b>'+E(x.name)+(x.me?' (siz)':'')+'</b></div></div>').join('')+'</div>'+
   (t.members.length<r.max?'<button type="button" class="btn yl" data-a="tminv" data-u="'+E(t.link)+'">Do‘st chaqirish</button>':'')+'<button type="button" class="btn wh" data-a="y9chat" data-room="t" data-t="'+E(t.name)+'">Jamoa chati</button><button type="button" class="btn wh sm2" data-a="tmleave">Jamoadan chiqish</button>'
  :'<div class="cd"><label class="sm" for="k-tmn">Jamoa nomi</label><input class="in" id="k-tmn" maxlength="24" autocomplete="off"><button type="button" class="btn yl" data-a="tmnew">Jamoa tuzish</button></div>')+
  ((r.top||[]).length?'<div class="h2">Haftalik reyting</div><div class="cd">'+r.top.map((x,i)=>'<div class="row sxs"><span class="sxn">'+(i+1)+'</span><div class="tx"><b>'+E(x.name)+'</b><span class="sm">'+(+x.n)+' kishi</span></div></div>').join('')+'</div>':'')+'</div>','tm')}
async function teamDo(a,o){const r=await call(a,o||{},12000);if(!r||!r.ok){toast(TME[ER(r)]||errT(r));return false}teamDraw(r);delete LZ.rooms;return true}
async function teamOpen(join){if(join)await teamDo('team.join',{id:join})||await teamDo('team.home');else await teamDo('team.home')}
async function ustozOpen(g){const r=await apCall('dars.teacher',g?{group:g}:{});if(!r||!r.ok)return toast(ER(r)==='not_teacher'?'Sizga guruh biriktirilmagan':sxErr(r));
 const miss=(r.students||[]).filter(x=>!x.done),row=(a,b)=>'<div class="row sxs"><div class="tx"><b>'+E(a)+'</b></div><span class="sm">'+E(b)+'</span></div>';
 over('Ustoz paneli','<div class="qz">'+((r.groups||[]).length>1?'<div class="sxjg">'+r.groups.map(x=>'<button type="button" class="chip" data-a="ustozg" data-g="'+(+x.id)+'" aria-pressed="'+(x.id===r.group.id)+'">'+E(x.name)+'</button>').join('')+'</div>':'')+
  '<div class="cd sxsc"><b class="dres">'+(+r.done_count||0)+' / '+(r.students||[]).length+'</b><span class="sm">'+E(r.group.name)+' · '+E(r.today_label||'')+' · bajarganlar</span></div>'+
  (r.has_tasks&&miss.length?'<div class="h2">Bajarmaganlar</div><div class="cd">'+miss.map(x=>row(x.name,x.in_tg?'':'Telegram guruhida yo‘q')).join('')+'</div>':'')+
  ((r.debts||[]).length?'<div class="h2">Qarzlar</div><div class="cd">'+r.debts.slice(0,30).map(x=>row(x.name,x.title)).join('')+'</div>':'')+
  ((r.rating||[]).length?'<div class="h2">Haftalik reyting</div><div class="cd">'+r.rating.slice(0,20).map(x=>row(x.place+'. '+x.name,Math.round(x.total))).join('')+'</div>':'')+
  ((r.materials||[]).length?'<div class="h2">Materiallar</div><div class="cd">'+r.materials.map(x=>'<b class="sm">'+E(x.label)+' · '+E(x.topic||'Dars')+'</b>'+(x.files||[]).filter(f=>f.url).map(f=>'<button type="button" class="btn wh sm2" data-a="apfile" data-u="'+E(f.url)+'">'+E(f.title)+' ↗</button>').join('')).join('')+'</div>':'')+
  '<span class="sm">Vazifa berish va tahrirlash — doyse.uz saytida.</span></div>','ustoz')}
/* ---------- A+ guruh to‘lovi (25.11, 5-qadam; docs/APLUS-TOLOV-USTOZ.md) ----------
   Narx, chek tekshiruvi, Payme buyurtmasi, a’zolik muddati — A+ serverida (dars.join / dars.payme); bu yerda faqat forma (saytdagi aplusdars.js bilan bir xil). */
const SXJ={g:null,o:null,n:null,p:'',img:null};
const som=n=>fmt(n)+' so‘m';
const SXE={ro:'Sinov rejimi: to‘lov yuborilmaydi.',off:'A+ hozir ulanmagan — birozdan keyin urining.',aplus:'A+ serveri javob bermadi — qayta urining.'};
const sxErr=r=>(r&&r.message)||SXE[ER(r)]||errT(r);
const sxLeft=d=>d?Math.ceil((Date.parse(d)-Date.now())/864e5):null;
function sxPaid(g,rn){const L=sxLeft(g.paid_until);if(L==null)return '';
 const warn=L<=3;let h='<div class="cd row'+(warn?' sxpw':'')+'"><span class="ic '+(warn?'o':'y')+'" aria-hidden="true">'+ic('clock')+'</span><div class="tx"><b>'+(L<0?'To‘lov muddati o‘tgan':L===0?'To‘lov muddati bugun tugaydi':L+' kun qoldi')+'</b><span class="sm">'+certDs(Date.parse(g.paid_until))+' gacha to‘langan</span></div></div>';
 if(!warn)return h;
 return h+(rn?sxPayForm(Object.assign({status:'open'},rn),1):'<div class="cd"><span class="sm">Uzaytirish uchun A+ adminiga yozing — to‘lov tasdiqlangach muddat avtomatik uzayadi.</span></div>')}
// 28.11 (egasi): avval vitrina, to'lov formasi faqat «Guruhga yozilish» bosilganda
// 30.11 (egasi 15-poll): har A+ guruh turi alohida karta (ochiq — narx va yozilish, yopiq — «Tez orada»); Premium tariflari ochiq kartada
// 01.12 (egasi 20-poll): faqat qabul ochiq guruhlar
function aGroups(J){const gs=J.status!=='closed'?J.groups||[]:[];if(!gs.length)return '<div class="cd"><span class="sm">Hozir qabul yopiq — ochilganda kanalda e’lon qilinadi.</span></div>';
 return '<div class="k-grps">'+gs.map(g=>{const os=(g.options||J.options||[]).slice().sort((a,b)=>(+a.months||1)-(+b.months||1));
  return '<div class="cd k-grp"><div class="row"><b class="nm">'+E(g.name)+'</b><em class="ok">Qabul ochiq</em></div>'+(g.teacher_name?'<span class="sm">Ustoz: '+E(g.teacher_name)+(g.members?' · '+g.members+' talaba':'')+'</span>':'')+
   (os.length?'<div class="k-gpr">'+os.map(o=>'<span><small>'+E(o.title||((+o.months||1)+' oy'))+'</small><b>'+som(o.price_uzs)+'</b></span>').join('')+'</div>':'')+
   '<button type="button" class="btn yl sm2" data-a="sxjg2" data-g="'+(+g.id)+'">Guruhga yozilish</button></div>'}).join('')+'</div>'}
function premCard(){if(pro())return '<div class="cd row"><span class="ic y" aria-hidden="true">'+ic('crown')+'</span><div class="tx"><b>'+(vip()?'VIP':'Premium')+' faol</b><span class="sm">Doyse va A+ mashqlari cheklovsiz</span></div></div>';
 if(!S.sub&&!LZ.sub){LZ.sub=1;call('sub.status',{}).then(r=>{if(r&&r.ok){S.sub=r;if(S.mounted&&S.tab===3)render(1)}},()=>{})}
 const L=S.sub&&S.sub.ok?m6plans(S.sub,S.T,tier()):[];
 return '<div class="h2">Premium <small>guruhsiz</small></div><div class="cd k-prem"><span class="sm">A+ kursi, mock va Doyse mashqlari bitta obunada</span>'+(L.length?L.map(x=>'<button type="button" class="k-pl'+(x.rec?' rec':'')+'" data-a="pplan" data-k="'+x.k+'"><b>'+E(x.t)+'</b><span>'+fmt(x.price)+' so‘m / '+(x.days>=365?'yil':x.days+' kun')+'</span>'+(x.off>0?'<em>−'+x.off+'%</em>':'')+'</button>').join(''):skel(1))+'<button type="button" class="btn yl" data-a="pay">Premium olish</button></div>'}
// Fanlar rolida Dars pastida: A+ guruhlari (yoki guruhingiz)
function aGroupsFan(){if(!SERT)return '';if(SX.dh===undefined&&!LZ.sxdf){LZ.sxdf=1;apCall('dars.home').then(r=>{SX.dh=r&&r.ok?r:{err:ER(r)||'x'};if(S.mounted&&S.tab===3&&S.mode==='fan')render(1)},()=>{})}
 const D_=SX.dh;if(!D_||D_.err)return '';const g=D_.student&&D_.student.group;
 return '<div class="h2">Milliy sertifikat guruhlari</div>'+(g?'<button type="button" class="cd row sxl" data-a="mode" data-m="sert"><span class="ic y" aria-hidden="true">'+ic('cap')+'</span><div class="tx"><b>'+E(g.name||'A+ guruh')+'</b><span class="sm">Guruhingiz darslari — Sertifikat rejimida</span></div><span class="chev" aria-hidden="true">›</span></button>':D_.join?aGroups(D_.join):'')}
function sxJoin(J,ex){
 if(SXJ.form||J.status==='pending'||J.status==='rejected')return '<button type="button" class="btn wh sm2" data-a="sxjback">‹ Guruhlar</button>'+sxPayForm(J,0);
 return '<div class="v15t k-hero"><span class="k">A+ · MILLIY SERTIFIKAT</span><b class="t">Ustoz bilan tayyorlaning</b><span class="sm">'+(ex!=null?'Imtihongacha '+ex+' kun':'Har kuni dars va reja')+'</span></div>'+
  '<div class="h2">Guruhlar</div>'+aGroups(J)+'<button type="button" class="k-kaf" data-a="kafolat"><b>'+ic('check')+' Natija kafolati</b><span aria-hidden="true">›</span></button>'+premCard()+
  '<button type="button" class="btn wh" data-a="tab" data-tab="1">Bepul — qonunlar xaritasi</button>'}
function sxPayForm(J,renew){
 if(J.status==='pending')return '<div class="cd sxj"><b>So‘rovingiz ko‘rib chiqilmoqda</b><span class="sm">'+(J.last_group?E(J.last_group)+' guruhi · ':'')+'To‘lov cheki admin tekshiruvida. Tasdiqlangach guruhga avtomatik qo‘shilasiz — botda xabar keladi.</span><button type="button" class="btn wh sm2" data-a="sxjre">Yangilash</button></div>';
 const gs=J.groups||[];if(J.status==='closed'||!gs.length)return '<div class="cd"><span class="sm">Hozir qabul ochiq guruh yo‘q. Yangi guruh ochilganda kanalda e’lon qilinadi.</span></div>';
 const g=gs.find(x=>x.id===SXJ.g)||gs[0];SXJ.g=g.id;
 const os=g.options||J.options||[],off=x=>x.list_price_uzs?1-x.price_uzs/x.list_price_uzs:0,best=os.reduce((b,x)=>!b||off(x)>=off(b)?x:b,null),o=os.find(x=>x.code===SXJ.o)||os.find(x=>SXJ.mo&&(+x.months||1)===SXJ.mo)||best;SXJ.o=o&&o.code;
 let h='<div class="cd sxj">'+(J.status==='rejected'?'<span class="err">Oldingi so‘rov rad etilgan — to‘g‘ri chekni qayta yuboring.</span>':'');
 if(!renew)h+='<b>1. Guruh</b><div class="sxjg">'+gs.map(x=>'<button type="button" class="chip" data-a="sxjg" data-g="'+x.id+'" aria-pressed="'+(x.id===g.id)+'">'+E(x.name)+(x.teacher_name?' · '+E(x.teacher_name):'')+'</button>').join('')+'</div>';
 h+='<b>'+(renew?'Uzaytirish':'2. Tarif')+'</b><div class="sxjo">'+os.map(x=>{const p=Math.round(off(x)*100);return '<button type="button" class="opt" data-a="sxjo" data-o="'+E(x.code)+'" aria-pressed="'+(o&&x.code===o.code)+'"><small>'+E(x.title||x.code)+(best&&x.code===best.code&&p?' · eng foydali':'')+'</small><b>'+som(x.price_uzs)+'</b>'+(x.list_price_uzs?'<s>'+som(x.list_price_uzs)+'</s> <em>−'+p+'%</em>':'')+'</button>'}).join('')+'</div>';
 if(J.credit)h+='<span class="sm">Premium qoldig‘ingiz ('+som(J.credit)+') narxdan ayirilgan.</span>';
 if(!renew||!J.hasPhone&&!J.has_phone)h+=(renew?'':'<b>3. Ma’lumotlar</b><label class="sm" for="k-sxjn">Ism-familiya</label><input class="in" id="k-sxjn" data-sxj="n" maxlength="120" autocomplete="name" value="'+E(SXJ.n!=null?SXJ.n:J.name||'')+'">')+
  (J.has_phone||J.hasPhone?'':'<label class="sm" for="k-sxjp">Telefon</label><input class="in" id="k-sxjp" data-sxj="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="90 123 45 67" value="'+E(SXJ.p)+'">');
 h+='</div>';
 // namuna: usul ro'yxati — Payme · ota-onam to'laydi · karta (Click A+ da yo'q)
 const WAYS=[...(J.payme?[['payme','Payme','Darhol tasdiqlanadi'],['parent','Ota-onam to‘laydi','Telegramda to‘lov havolasi yuboriladi']]:[]),...(J.card?[['card','Karta orqali','Chek bilan · admin tekshiradi']]:[])];
 const M=WAYS.some(w=>w[0]===SXJ.m)?SXJ.m:(WAYS[0]||[''])[0];
 h+='<div class="sxway" role="radiogroup" aria-label="To‘lov usuli">'+WAYS.map(w=>'<button type="button" role="radio" aria-checked="'+(M===w[0])+'" data-a="sxjm" data-m="'+w[0]+'"><span><b>'+w[1]+'</b><small>'+w[2]+'</small></span><i aria-hidden="true"></i></button>').join('')+'</div>';
 if(M==='payme')h+='<button type="button" class="btn yl" data-a="sxjpay">Payme orqali to‘lash · '+(o?som(o.price_uzs):'')+'</button>';
 if(M==='parent')h+='<button type="button" class="btn yl" data-a="sxpar">To‘lov havolasini yuborish · '+(o?som(o.price_uzs):'')+'</button>';
 if(J.card&&M==='card')h+='<div class="cd sxj"><b>Karta orqali (chek bilan)</b><span class="sm">'+(o?som(o.price_uzs)+' ni':'To‘lovni')+' kartaga o‘tkazing va chek rasmini yuklang.'+(J.card.note?' '+E(J.card.note):'')+'</span>'+
  '<button type="button" class="cd row sxcard" data-a="sxjcopy" data-n="'+E(J.card.number)+'"><div class="tx"><b>'+E(J.card.number)+'</b><span class="sm">'+E(J.card.holder||'')+' · nusxalash</span></div></button>'+
  '<label class="sxup'+(SXJ.img?' on':'')+'"><input type="file" accept="image/*" id="k-sxjf" hidden>'+(SXJ.img?'<img src="'+SXJ.img+'" alt="Tanlangan chek"><span class="sm">Chek tanlandi · almashtirish</span>':'<b>Chek rasmini tanlang</b><span class="sm">JPG, PNG · skrinshot ham bo‘ladi</span>')+'</label>'+
  '<button type="button" class="btn yl" data-a="sxjsend" data-r="'+(renew?1:0)+'">Chekni yuborish</button><span class="sm">Chekni admin tekshiradi. Soxta yoki takroriy chek qabul qilinmaydi.</span></div>';
 return h}
function sxRe(){delete LZ.sxd;SX.dh=undefined;render(1)}
/* chek: ≤1600 px JPEG, ≤2 MB data URL (A+ chegarasi 2,2 MB; Worker ruxsati 1,99 MB) */
function sxImg(f){if(!f)return;if(!/^image\//.test(f.type))return toast('Faqat rasm (JPG, PNG)');
 const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=D.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);let q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>19e5&&q>.4){q-=.15;d=c.toDataURL('image/jpeg',q)}
  if(d.length>19e5)return toast('Rasm juda katta');SXJ.img=d;render(1)};im.onerror=()=>toast('Rasmni o‘qib bo‘lmadi');im.src=fr.result};fr.readAsDataURL(f)}
const sxPayUrl=()=>apCall('dars.payme',{group:SXJ.g,option:SXJ.o});
async function sxJPay(){const r=await sxPayUrl();
 if(r&&r.url){SX.pw=1;openL(r.url);toast('To‘lov oynasi ochildi — to‘lagach shu yerga qayting');return}
 toast(r&&r.err?sxErr(r):'Payme hozir ishlamayapti — karta orqali to‘lang')}
async function sxJSend(el){const n=SXJ.n!=null?SXJ.n.trim():String((SX.dh&&SX.dh.join&&SX.dh.join.name)||'').trim(),ph=R.querySelector('#k-sxjp');
 if(el.dataset.r!=='1'&&n.length<2)return toast('Ism-familiyangizni yozing');
 if(ph&&SXJ.p.replace(/\D/g,'').length<9)return toast('Telefon raqamini to‘g‘ri kiriting');
 if(!SXJ.img)return toast('Avval chek rasmini tanlang');
 const o={group:SXJ.g,option:SXJ.o,data:SXJ.img};if(n)o.full_name=n;if(ph)o.phone=SXJ.p.trim();
 const r=await apCall('dars.join',o);if(!r||!r.ok)return toast(sxErr(r));
 SXJ.img=null;sheet(shh('check','y','Chek qabul qilindi',E(r.message||''))+'<button type="button" class="btn yl" data-a="close">Yaxshi</button>');sxRe()}
/* o‘yin: m6 test dvigateli (javoblar to‘plamda — natija serverga yozilmaydi, saytdagi O3S o‘yini kabi) */
async function sxOyin(id){const r=await call('sert.set',{qonun:id},12000);if(!r||!r.ok)return toast(errT(r));
 if((r.q||[]).length<3)return toast('Bu qonun bo‘yicha o‘yin savollari hali yetarli emas');
 quiz({kind:'sx',qid:id,qs:shuf(r.q).slice(0,10).map(x=>Object.assign({},x,{s:x.s?'Manba: '+x.s:''})),no:'MS',jk:false,again:1,title:r.title})}
/* 28.11 (egasi): Yarat o'yinlari o'z dvigatelida (saytdagi 18 tur, ug-engine.js); faqat oddiy test Mini App ko'rinishida */
const ugLoad=()=>window.DYUG?Promise.resolve():new Promise((ok,no)=>{const s=D.createElement('script');s.src='ug-engine.js?v=__UGV__';s.onload=ok;s.onerror=()=>{s.remove();no()};D.head.appendChild(s)});
async function ugPlay(id){id=String(id||'').replace(/^u-/,'').replace(/[^a-z0-9]/g,'');const r=await call('ug.get',{id},12000);
 if(!r||!r.ok)return toast(r&&r.err==='id'?'O‘yin topilmadi yoki o‘chirilgan.':errT(r));
 if(r.type&&r.type!=='quiz'){
  try{await ugLoad()}catch(e){return toast('O‘yin yuklanmadi — internetni tekshiring')}
  const t=tgw(),back=()=>window.DYUG.stop();try{t&&t.BackButton&&(t.BackButton.show(),t.BackButton.onClick(back))}catch(e){}
  return window.DYUG.play(r,{onResult:x=>call('ug.res',{id,n:x.n,ok:x.ok},12000).then(v=>!!(v&&v.ok)),onClose:()=>{try{t&&t.BackButton&&t.BackButton.offClick(back)}catch(e){}backBtn()}})}
 const it=r.items||[],qs=it.map((x,i)=>{const c=x.c|0,ok=(x.o||[])[c],o=shuf((x.o||[]).slice());return {id:'u'+i,typ:'mc',t:x.q,o,c:o.indexOf(ok),iz:x.e||'',s:x.m?String(x.m):''}}).filter(q=>q.t&&q.o.length>=2&&q.c>=0);
 if(!qs.length)return toast('Bu o‘yinda savol yo‘q.');
 quiz({kind:'ug',id,qs:r.set&&r.set.sh===0?qs:shuf(qs),no:'UG',jk:false,again:1,title:r.title||'O‘yin'})}
/* 29.11 yakshanba chempionati (DOY-0038): havoladan to‘g‘ri testga — fanlar contest.get {fan}, sertifikat sert.test {tur:'chemp'} */
async function chemp(f){
 if(f==='sert'){if(S.mode!=='sert')modeSet('sert',1);const r=await call('sert.test',{tur:'chemp'},15000);
  if(r&&r.ok){closeSheet();closeOver('sxr',1);SX.run=Object.assign({},r,{ans:r.savollar.map(()=>null),end:Date.now()+r.vaqt*1000,qonun:null});SX.res=null;return sxTest()}
  return chMsg(ER(r))}
 if(S.mode!=='fan')modeSet('fan',1);
 const r=await call('contest.get',{fan:f},12000);
 if(r&&r.qs&&r.qs.length&&!(r.my&&r.my.done))return quiz({kind:'contest',qs:r.qs,no:'SZ',jk:false,fan:f,title:r.title||'Yakshanba chempionati'});
 chMsg(r&&r.my&&r.my.done?'done':r&&r.st==='soon'?'soon':r&&r.st==='closed'?'closed':ER(r))}
function chMsg(k){toast({soon:'Chempionat bugun 21:00 da boshlanadi',done:'Siz bu chempionatda qatnashgansiz',closed:'Chempionat yakunlangan',auth:'Avval Telegram orqali kiring'}[k]||'Chempionatni ochib bo‘lmadi — qayta urinib ko‘ring')}
/* test: sert.test → savollar ro‘yxati (taymer) → sert.finish → natija va xatolar */
async function sxStart(o){const r=await call('sert.test',o,15000);
 if(ER(r)==='kam')return toast(o.tur==='rasmiy'?'Rasmiy sinov uchun savollar bazasi hali to‘lmagan':'Bu qonun bo‘yicha savollar hali kam');
 if(!r||!r.ok)return toast(errT(r));
 closeSheet();closeOver('sxr',1);SX.run=Object.assign({},r,{ans:r.savollar.map(()=>null),end:Date.now()+r.vaqt*1000,qonun:o.qonun||null});SX.res=null;sxTest()}
function sxTest(){const T=SX.run;if(!T)return;
 const qs=T.savollar.map((q,i)=>'<li class="paper sxtq" id="k-sx'+i+'"><div class="qt"><b>'+(i+1)+'.</b> '+(q.tur==='y2'?'<em>Vaziyat.</em> ':q.tur==='o'?'<em>Ochiq javob.</em> ':'')+E(q.q)+'</div>'+
  (q.o?q.o.map((v,j)=>'<button type="button" class="op'+(T.ans[i]===j?' on':'')+'" data-a="sxans" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+(T.ans[i]===j)+'"><i>'+'ABCDEF'[j]+'</i><span>'+E(v)+'</span></button>').join(''):
   '<label class="sm" for="k-sxi'+i+'">Javob</label><input class="in" id="k-sxi'+i+'" data-sxin="'+i+'" maxlength="300" placeholder="Javobni yozing" autocomplete="off" value="'+E(T.ans[i]==null?'':T.ans[i])+'">')+'</li>').join('');
 over(E(T.title),'<div class="qz"><div class="row sxtm"><b id="k-sxtm" role="timer">'+mmss(Math.max(0,Math.round((T.end-Date.now())/1000)))+'</b><span class="sm" id="k-sxcn"></span></div><ol class="sxts">'+qs+'</ol><button type="button" class="btn yl" data-a="sxfin">Yakunlash</button></div>','sxt');
 clearInterval(SX.tm);SX.tm=setInterval(sxTick,1000);sxTick()}
function sxTick(){const T=SX.run,el=R.querySelector('#k-sxtm');if(!T){clearInterval(SX.tm);return}
 const s=Math.max(0,Math.round((T.end-Date.now())/1000));if(el){el.textContent=mmss(s);el.classList.toggle('low',s<60)}
 const c=R.querySelector('#k-sxcn');if(c)c.textContent=T.ans.filter(a=>a!=null&&a!=='').length+' / '+T.ans.length+' javob';
 if(!s)sxFinish(1)}
async function sxFinish(auto,force){const T=SX.run;if(!T||T.sending)return;const bo=T.ans.filter(a=>a==null||a==='').length;
 if(!auto&&bo&&!force)return sheet(shh('flag','y','Yakunlaysizmi?',bo+' ta savolga javob berilmagan')+'<button type="button" class="btn yl" data-a="sxfin2">Ha, yakunlash</button><button type="button" class="btn wh" data-a="close">Davom etish</button>');
 closeSheet();T.sending=1;clearInterval(SX.tm);
 const r=await callR('sert.finish',{id:T.id,javoblar:T.ans.map(a=>typeof a==='string'?a.trim():a)},15000);
 if(!r||!r.ok){T.sending=0;SX.tm=setInterval(sxTick,1000);return toast(ER(r)==='net'?'Natija yuborilmadi — internetni tekshirib, qayta bosing':errT(r))}
 SX.res=Object.assign({},r,{title:T.title,savollar:T.savollar,qonun:T.qonun});SX.run=null;delete LZ.sxh;sxRes();if(r.coin)toast('+'+r.coin+' coin');if(r.coin!=null){delete LZ.near;refresh()}}
function sxRes(){const X=SX.res,p=X.jami?Math.round(X.togri*100/X.jami):0,NOM={y1:'Bir javobli',y2:'Vaziyatli',o:'Ochiq javobli'};
 const xato=(X.res||[]).filter(x=>!x.ok).map(x=>{const q=X.savollar[x.i];return '<li class="paper sxtq"><div class="qt"><b>'+(x.i+1)+'.</b> '+E(q.q)+'</div>'+(x.tur==='o'?'<span class="sm">Sizning javobingiz: '+E(x.sizniki||'—')+'</span>':'')+
  '<div class="ex ok"><b>To‘g‘ri javob: '+E(x.javob)+'</b>'+(x.e?'<div>'+E(x.e)+'</div>':'')+'</div>'+(x.s?'<span class="mnb">'+ic('book')+' Manba: '+E(x.s)+'</span>':'')+'</li>'}).join('');
 over('Natija','<div class="qz"><div class="cd sxsc">'+XDs(p>=80?'golib':p>=50?'togri':'hechqisi',90)+'<b class="dres">'+X.togri+' / '+X.jami+'</b><span class="sm">'+p+'% to‘g‘ri'+(X.kech?' · vaqt tugagandan keyin yuborildi':'')+'</span>'+
  '<div class="sxtr">'+Object.entries(X.tur||{}).map(([k,v])=>'<span><b>'+v.togri+'/'+v.jami+'</b>'+(NOM[k]||k)+'</span>').join('')+'</div></div>'+
  (X.qonun?'<div class="two"><button type="button" class="btn yl" data-a="sxt" data-q="'+E(X.qonun)+'">Yana test</button><button type="button" class="btn wh" data-a="sxo" data-q="'+E(X.qonun)+'">O‘yin</button></div>':'<button type="button" class="btn yl" data-a="sxr">Yana sinov</button>')+
  (xato?'<div class="h2">Xatolar ustida ishlash</div><ol class="sxts">'+xato+'</ol>':'<span class="sm">Barcha javoblar to‘g‘ri.</span>')+'<button type="button" class="btn wh" data-a="home">Bosh sahifa</button></div>','sxt');render(1)}
function modeSet(m,quiet){if(m!=='sert'&&m!=='fan'||S.mode===m||m==='sert'&&!SERT)return;S.mode=m;LSS('rejim',m);closeOver();closeSheet();render();SCR.scrollTop=0;if(m==='fan'&&!S.H)refresh();if(!quiet)toast(m==='sert'?'Milliy sertifikat':'Yuridik fanlar')}

const A={
 ncat:e=>{NF=e.dataset.c;closeOver();notifOpen()},
 nt:e=>{const g=e.dataset.go;if(!g)return;closeOver();g==='tab2'?A.tab({dataset:{tab:2}}):A[g](e)},
 lvj:e=>W.m6yLive(e.dataset.c),
 ptab:e=>{S.ptab=e.dataset.p;render(1);const x=R.querySelector('.k-ptabs');x&&inScroll(x)},
 deco:()=>{if(A.y9bez)A.y9bez()},
 hday:e=>{const d=new Date(+e.dataset.t);toast(d.getDate()+'-'+monW[d.getMonth()]+' · '+(+e.dataset.n?e.dataset.n+' ta javob':'faollik yo‘q'))},
 fsz:()=>{const k=((+LSG('fsz')||0)+1)%3;LSS('fsz',k);fszSet();render(1);toast('Matn: '+FSZ[k][0])},   // 28.11 HIG: matn kattaligi
 theme:()=>{const o=['auto','light','dark'],m=o[(o.indexOf(LSG('theme')||'auto')+1)%3];LSS('theme',m);themeSet();render(1);toast('Tema: '+THM[m])},
 pshare:()=>{const H=S.H||{},rk=(H.rank||{}).name||'Bronza';return tgStory({k:'bezak',kicker:'Talaba guvohnomasi',big:rk+' liga',sub:fanName()},(me().name||'')+' — Doyse da huquq o‘rganyapman')},
 rstory:()=>RQ&&tgStory({k:'natija',kicker:'Natija',big:RQ.ok+'/'+RQ.tot,sub:String(RQ.o.title).split(' · ')[0]},RQ.pc+'% — Doyse da sinab ko‘r!'),
 v15st:()=>streakSheet(),
 stshare:()=>{const s=((S.H||{}).streak||{}).streak||0;return tgStory({k:'seriya',kicker:'Seriya',big:s+' kun',sub:'Har kuni mashq'},s+' kunlik seriya — Doyse')},
 homeadd:()=>{closeSheet();try{tgw().addToHomeScreen()}catch(e){}},
 orbp:e=>{const p=ORB[+e.dataset.i];if(!p)return;hap();sheet('<img class="orbfly" src="'+p[0]+'" alt=""><b style="font-family:var(--f-d);font-size:1.5rem">'+p[1]+'</b><span class="sm">'+p[2]+'</span><button type="button" class="btn yl" data-a="link" data-u="'+p[4]+'">Ochish</button>')},
 tab:e=>{S.tab=+e.dataset.tab;closeOver();closeSheet();render();SCR.scrollTop=0},
 daily:e=>busy(e,startDaily),
 retry:e=>{const k=e.dataset.k;delete NE[k];if(k==='home'||k==='tl')return refresh();delete LZ[k];render(1)},
 nextstep:e=>{if(nextStep()[0]==='serial')return A.serial(e);const T=topics();S.tab=1;render();SCR.scrollTop=0;if(T.length)topicSheet(Math.max(0,T.findIndex(t=>t.p<60)))},
 juft:()=>{const P=S.H&&S.H.pair;sheet(shh('fire','g','Juft seriya','Do‘st bilan birga har kuni')+(P?'<div class="emp" style="padding:8px">'+XDs('golib',90)+'<b>'+E(P.name)+' bilan · '+(P.n||0)+' kun</b><span class="sm">Ikkalangiz bugungi vazifani bajarsangiz — seriya o‘sadi.'+(P.me?' Siz bugun bajardingiz ✓':'')+(P.them?' Sherigingiz bajardi ✓':'')+'</span></div><button type="button" class="btn wh" data-a="pairleave">Juftlikni bekor qilish</button>':'<div class="emp" style="padding:8px">'+XDs('oylayapti',90)+'<b>Hali juftingiz yo‘q</b><span class="sm">Do‘stingizga havola yuboring. U qo‘shilgach, ikkalangiz bugungi vazifani bajarsangiz — seriya o‘sadi.</span></div><button type="button" class="btn yl" data-a="invite">Do‘stni taklif qilish</button>'))},
 invite:e=>busy(e,async()=>{const r=await call('pair.invite',{});if(r&&r.url){closeSheet();share(r.url,'Doyse’da juft seriya boshlaymiz! 🔥')}else toast(errT(r))}),
 pairleave:e=>busy(e,async()=>{const r=await call('pair.leave',{});closeSheet();toast(r&&r.ok?'Juftlik bekor qilindi':errT(r));refresh()}),
 reyting:()=>rankOpen(),sayx:()=>{const o=LSG('sayx')||{};o[S.tab]=new Date().toDateString();LSS('sayx',o);const e=R.querySelector('.k-say');e&&e.remove()},jang:()=>jangOpen(),
 serial:e=>busy(e,startSer),
 sergo:()=>{const r=S.serR;if(r)quiz({kind:'ser',ep:r.ep,qs:r.qs,no:'SR',title:(r.t||'Kunlik serial')+(r.ep?' · '+r.ep+'-qism':'')})},
 story:e=>storyOpen(+e.dataset.k),snext:()=>storyOpen(SV+1),sprev:()=>storyOpen(SV-1),
 sclose:()=>{clearTimeout(SVt);const o=R.querySelector('.sv');o&&o.remove();backBtn();render(1)},
 sgo:()=>{const x=S.news[SV];A.sclose();x&&goLink(x.go)},
 fans:()=>fanSheet(''),setfan:e=>setFan(e.dataset.f),
 fbell:e=>busy(e,async()=>{const f=e.dataset.f,t=tgw();if(bellOn(f))return toast('Fan ochilganda xabar beramiz');try{sv('bell_'+f,1)}catch(x){}if(t&&t.initData)await W.api({a:'fan.bell',init:t.initData,fan:f},8000,0,true).catch(()=>{});toast('Fan ochilganda botdan xabar keladi');const q=R.querySelector('#k-fanQ');fanSheet(q?q.value:'')}),
 topic:e=>{closeOver('res');if(S.tab!==1){S.tab=1;render()}topicSheet(+e.dataset.i)},
 gtop:e=>{topicSheet(+e.dataset.i,GK);const b=R.querySelector('.k-tch [aria-checked="true"]');b&&b.scrollIntoView({inline:'center',block:'nearest'})},
 gty:e=>{const T=topics(),k=e.dataset.k;TS.clear();TS.add(k);if(!T.length)return A.blits(e);const i=T.findIndex(t=>t.p<60&&hasTy(t,k));topicSheet(i>=0?i:Math.max(0,T.findIndex(t=>hasTy(t,k))),k)},
 ty:e=>{const k=e.dataset.k;if(k==='all')TS.clear();else TS.has(k)?TS.delete(k):TS.add(k);R.querySelectorAll('.tyc [data-a=ty]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k==='all'?!TS.size:TS.has(b.dataset.k))));R.querySelector('#k-tyT').textContent=tyTxt()},
 go:e=>busy(e,()=>startTopic(+e.dataset.i,e)),
 aqlli:e=>busy(e,startXk),
 sinov:()=>svSheet(),svgo:e=>busy(e,()=>startSinov(e.dataset.k)),
 diag:()=>sheet(shh('compass','y','Diagnostika',pro()?'cheklovsiz':'1/kun bepul')+'<p style="font-weight:600">Savollar hamma mavzulardan. Natijaga qarab darajangizni va qaysi mavzudan boshlashni aytamiz.</p><button type="button" class="btn yl" data-a="diaggo">▶ Boshlash</button>'),
 diaggo:e=>busy(e,startDiag),
 duel:()=>{const st=S.stk||0,c=n=>'<button type="button" data-a="stk" data-n="'+n+'" aria-pressed="'+(st===n)+'">'+(n?fmt(n):'Yo‘q')+'</button>';
  sheet(shh('swords','o','Duel','10 savol')+'<div class="n-stk"><span class="sm">Stavka</span><div>'+[0,5,10,50,100,500].map(c).join('')+'</div></div><button type="button" class="btn yl" data-a="duelgo">Tasodifiy raqib</button><button type="button" class="btn wh" data-a="fduel">Do‘stni chaqirish'+(st?' · '+fmt(st)+' coin':'')+'</button>')},
 stk:e=>{S.stk=+e.dataset.n||0;A.duel()},
 duelgo:e=>busy(e,startDuel),
 duans:e=>duAns(+e.dataset.i,+e.dataset.k),
 ducancel:e=>busy(e,async()=>{const id=DU&&DU.id;duStop();closeOver('ld');if(id){const r=await call('duel.cancel',{id},8000);toast(r&&r.ok?'Duel bekor qilindi':errT(r))}}),
 certpr:e=>certPrint(e.dataset.k),
 duagain:()=>{closeOver('ld');A.duel()},
 fduel:e=>busy(e,async()=>{const r=await call('duel.new',Object.assign({fan:fanId(),stake:S.stk||0},e&&e.dataset.f?{to:e.dataset.f}:{}));if(ER(r)==='coins'){closeSheet();return A.coinplus()}if(r&&r.link){closeSheet();if(r.sent){toast('Chaqiruv yuborildi, do‘stingiz javobini kutamiz')}else share(r.link,'Doyse’da duelga chaqiraman! ⚔️');if(r.id)setTimeout(()=>liveDuel(r.id),r.sent?1500:600)}else if(ER(r)==='prem'||ER(r)==='pro'||ER(r)==='premium')paySheet('Do‘st bilan duel — Premium’da');else toast(errT(r))}),
 blits:e=>busy(e,startBlitz),
 join:e=>busy(e,async()=>{const r=await call('m6.sud.join',{on:S.sud&&S.sud.joined?0:1});if(r&&r.ok){S.sud=r;render(1);toast(r.joined?'Ro‘yxatga yozildingiz':'Ro‘yxatdan chiqdingiz')}else toast(errT(r))}),
 // «Eslatma» — alohida amal (m6.sud.remind {on}): ro‘yxatga yozmaydi va undan chiqarmaydi; holat — javobdagi rem
 sudrem:e=>busy(e,async()=>{const r=await call('m6.sud.remind',{on:S.sud&&S.sud.rem?0:1});if(r&&r.ok){S.sud=r;render(1);toast(r.rem?'Musobaqa boshlanishidan oldin eslatamiz':'Eslatma o‘chirildi')}else toast(errT(r))}),
 contest:e=>busy(e,async()=>{const r=await call('contest.get',{},12000);if(r&&r.qs&&r.qs.length&&!(r.my&&r.my.done))quiz({kind:'contest',qs:r.qs,no:'SZ',jk:false,title:'Sud zali · '+(r.fmt||'musobaqa')});else toast(r&&r.my&&r.my.done?'Siz bu musobaqada qatnashgansiz':r&&r.st==='soon'?'Musobaqa hali boshlanmadi':errT(r))}),
 link:e=>goLink(e.dataset.u),
 qr:()=>{const t=tgw();if(t&&t.showScanQrPopup&&t.isVersionAtLeast&&t.isVersionAtLeast('6.4')){try{t.showScanQrPopup({text:'Ekrandagi QR kodni ramkaga joylang'},s=>{scanned(String(s||'')).then(()=>{});try{t.closeScanQrPopup()}catch(e){}return true})}catch(e){toast('Kamera ochilmadi — kodni kiriting')}}else{const i=R.querySelector('#k-kodIn');i&&i.focus();toast('Kamera shu ilovada ochilmadi — kodni kiriting')}},
 joinlive:()=>goRoom(S.live),
 mkopen:()=>{if(!pro())return paySheet('O‘z darsingizni yaratish — Premium’da');mkOpen()},
 mkt:e=>{const k=e.dataset.k;DB.t.has(k)?DB.t.delete(k):DB.t.add(k);e.setAttribute('aria-pressed',String(DB.t.has(k)));R.querySelector('#k-mkE').hidden=true;mkSync()},
 mkg:e=>{const k=e.dataset.k;if(!DB.g.has(k)&&DB.g.size>=4)return toast('Ko‘pi bilan 4 ta savol turi');DB.g.has(k)?DB.g.delete(k):DB.g.add(k);e.setAttribute('aria-pressed',String(DB.g.has(k)));R.querySelector('#k-mkE').hidden=true;mkSync()},
 mkgo:e=>busy(e,async()=>{const er=R.querySelector('#k-mkE');if(!DB.t.size||!DB.g.size){er.textContent=!DB.t.size?'Kamida bitta mavzu tanlang.':'Kamida bitta savol turini tanlang.';er.hidden=false;return}
  const L={name:mkName(),topics:[...DB.t],types:[...DB.g],n:DB.n},r=await call('m6.ml.save',L);
  if(r&&r.ok&&r.list)S.ml=r.list;else if(ER(r)==='max')toast('Saqlangan darslar to‘ldi — eskisi o‘rniga yozilmadi');else if(ER(r)==='pro')return paySheet('O‘z darsingizni yaratish — Premium’da');
  closeOver('mk');await mkRun(L)}),
 mkplay:e=>busy(e,()=>mkRun(S.ml[+e.dataset.k])),
 idflip:e=>e.classList.toggle('fl'),
 shtry:e=>trySheet(e.dataset.k),
 buy:e=>busy(e,async()=>{const k=e.dataset.k,x=((S.H&&S.H.shop)||[]).find(y=>y.id===k);if(!x)return;closeSheet();const slot=x.cos&&x.cos!=='m6'?x.cos:'';
  const eq=async id=>{const q=await call('shop.equip',{[slot]:id});if(q&&q.ok){Object.assign(S.H,q);render(1)}return q};
  if(e.classList.contains('own')){if(slot){const q=await eq(S.H[slot]===k?'':k);if(q&&q.ok)toast(q[slot]?x.n+' taqildi':'Yechildi')}else toast('Bu sizda bor');return}
  if(x.ach)return toast('Bu bezak sotilmaydi — '+E(x.d));if(x.left===0)return toast('Afsonaviy bezak tugadi');
  if(coins()<x.p)return A.coinplus();
  const r=await call('shop.buy',{id:k});if(r&&r.ok){coinSet(r.coins);S.H.inv=r.inv||S.H.inv;S.H.own=r.own||S.H.own;if(x.left!=null)x.left=Math.max(0,x.left-1);if(r.until){S.T=null;refresh()}if(slot)await eq(k);else render(1);toast(r.until?'Premium faollashdi':x.n+' sotib olindi'+(slot?' va taqildi':''))}else toast(ER(r)==='coins'?'Coin yetmaydi':ER(r)==='owned'?'Bu sizda bor':ER(r)==='sold'?'Afsonaviy bezak tugadi':ER(r)==='ach'?'Bu bezak faqat yutuq bilan':ER(r)==='max'?'Ko‘pi bilan shuncha saqlash mumkin':errT(r))}),
 lot:()=>{S.cyr=!S.cyr;LSS('cyr',S.cyr?1:0);cyrOn();closeOver();render(1);toast(S.cyr?'Кирилл ёзуви':'Lotin yozuvi')},
 hapsw:()=>{LSS('nohap',LSG('nohap')===1?0:1);hap('ok');render(1)},
 sndsw:()=>{try{localStorage.setItem('dy_mute',ls_('dy_mute')==='1'?'0':'1')}catch(e){}render(1)},   // o'yin dvigateli shu kalitni o'qiydi
 lite:()=>{liteSet(!S.lite);toast(S.lite?'Oddiy rejim yoqildi — tezroq ishlaydi':'Oddiy rejim o‘chirildi')},
 notif:()=>notifOpen(),ntall:()=>{LSS('ntr',new Date().toDateString());hdr();notifOpen()},
 wa:e=>{const t=tgw();try{t.requestWriteAccess(ok=>{LSS('wa',ok?1:2);e.remove();toast(ok?'Rahmat — eslatmalar botda keladi':'Ruxsat berilmadi — seriya eslatmasi kelmaydi')})}catch(x){toast('Telegram bu so‘rovni qo‘llamaydi — ilovani yangilang')}},
 cggo:()=>{openL(CHN);const on=()=>{if(D.hidden)return;D.removeEventListener('visibilitychange',on);cgCheck(R.querySelector('[data-a="cgchk"]'))};D.addEventListener('visibilitychange',on)},
 cgchk:e=>cgCheck(e),cgend:()=>cgEnd(),
 chn:e=>{openL(CHN);e.textContent='Tekshirilmoqda…';const on=async()=>{if(D.hidden)return;D.removeEventListener('visibilitychange',on);const r=await call('chn.sub',{});if(r&&r.ok&&r.sub){try{sv('chnSub',1)}catch(x){}e.remove();toast('Rahmat — kanalga a’zo bo‘ldingiz'+(r.bonus?' · +'+r.bonus+' kun Premium':''))}else{e.textContent='Kanalga a’zo bo‘lish';toast('Hali a’zo emassiz — kanalda «Join» ni bosing')}};D.addEventListener('visibilitychange',on)},
 more:e=>busy(e,async()=>{const r=await call('m6.more',{k:e.dataset.k,m:e.dataset.m});if(r&&r.ok){coinSet(Math.max(0,coins()-r.spent));closeSheet();const f=MOREF;MOREF=null;if(f)f();else toast('Ochildi — davom eting')}else if(ER(r)==='coins'){closeSheet();A.coinplus()}else toast(errT(r))}),
 pay:()=>paySheet(''),paygo:e=>busy(e,()=>payGo(e.dataset.k)),psel:e=>{PSEL=e.dataset.k;payDraw(1)},
 close:()=>closeSheet(),closeov:e=>{const o=e.closest('.ov');o&&o.remove();backBtn();render(1);if(!R.querySelector('.ov'))ovBack()},
 qexit:()=>{const q=R.querySelector('#k-qz');if(!q||q.querySelector('.cfm'))return;const d=D.createElement('div');d.className='cfm';d.setAttribute('role','alertdialog');d.innerHTML='<span>Chiqasizmi? Bu urinish natijasi saqlanmaydi.</span><button type="button" data-a="qstay">Davom etish</button><button type="button" class="r2" data-a="qquit">Chiqish</button>';q.append(d);Z.pz=Date.now();clearInterval(tmrI);d.querySelector('button').focus()},
 // chiqish so'rovi ochiq turganda vaqt to'xtaydi
 qask:e=>busy(e,async()=>{const q=Z.qs[Z.i];await W.m6ChatCard({k:'q',t:String(q.t).replace(/\[\[|\]\]/g,''),o:q.o||[]});e.disabled=true}),
 rchat:e=>busy(e,async()=>{await W.m6ChatCard({k:'res',t:e.dataset.t,ok:+e.dataset.ok,n:+e.dataset.n});e.disabled=true}),
 mtab:e=>{S.mt=+e.dataset.k;render()},
 qstay:e=>{e.closest('.cfm').remove();const w=Date.now()-Z.pz;Z.t0+=w;Z.qt0+=w;tick()},
 qquit:()=>{clearInterval(tmrI);Z=null;closeOver('quiz');render(1)},
 ans:e=>answer(+e.dataset.k),sprint:e=>busy(e,()=>startBlitz(1)),
 mtog:e=>{const k=+e.dataset.k;Z.sel=Z.sel.includes(k)?Z.sel.filter(x=>x!==k):Z.sel.concat(k);qDraw()},
 mchk:()=>{if(!Z.sel.length){R.querySelector('#k-mE').hidden=false;return}answer(Z.sel.slice().sort((a,b)=>a-b))},
 next:()=>{if(!Z)return;if(Z.hp===0)return result();if(Z.i+1<Z.qs.length){Z.i++;Z.ans=null;Z.sel=[];Z.hide=null;Z.hint=false;qDraw()}else result()},
 j50:e=>busy(e,async()=>{if(!Z||Z.hide)return;if(coins()<20)return coinWays();const r=await jk('50');if(!r||!Z)return;const q=Z.qs[Z.i];Z.hide=shuf(q.o.map((_,k)=>k).filter(k=>k!==q.c)).slice(0,Math.max(1,q.o.length-2));qDraw()}),
 jmod:e=>busy(e,async()=>{if(!Z||Z.hint)return;if(coins()<30)return coinWays();const r=await jk('mod');if(!r||!Z)return;Z.hint=true;qDraw()}),
 rq:e=>{const k=+e.dataset.k,q=RQ.qs[k],a=RQ.al[k],res=RQ.res[k];const segs=(q.t.match(/\[\[(.+?)\]\]/g)||[]).map(x=>x.replace(/[\[\]]/g,''));const txt=x=>q.o&&q.o.length?(Array.isArray(x)?x.map(i=>q.o[i]).join('; '):q.o[x]):x;
  const yours=a==null||a===-1?'javob berilmagan':q.typ==='err'?'«'+segs[a]+'» bo‘lagi':q.typ==='num'?a+' '+(q.u||''):txt(a),right=q.typ==='err'?'«'+segs[q.c]+'» — xato bo‘lak':q.typ==='num'?q.c+' '+(q.u||''):txt(q.c),mb=manba(q);
  sheet('<div class="shh"><span class="ic '+(res?'g':'r')+'" style="font-family:var(--f-d);font-weight:800" aria-hidden="true">'+(k+1)+'</span><div class="tx"><h3>'+(res?'To‘g‘ri':res===false?'Xato':'Javobsiz')+'</h3><span class="sm">'+(TY[q.typ]||'Test')+'</span></div><button type="button" class="k-x" data-a="close" aria-label="Yopish">×</button></div><div class="paper"><div class="qt" style="font-weight:700">'+E(String(q.t).replace(/\[\[|\]\]/g,''))+'</div></div><div class="cd" style="display:flex;flex-direction:column;gap:6px"><span class="sm">Sizning javobingiz</span><b style="color:var(--k-'+(res?'ok':'no')+')">'+E(String(yours))+'</b><span class="sm">To‘g‘ri javob</span><b style="color:var(--k-ok)">'+E(String(right))+'</b></div>'+(q.iz||mb?'<div class="ex '+(res?'ok':'no')+'">'+(mb?'<span class="mnb">'+ic('book')+' Manba: '+E(mb)+'</span>':'')+'<div>'+E(q.iz||'')+'</div></div>':''))},
 share:()=>{const o=RQ.o;sheet(shh('','','Do‘stga yuborish','Natija kartasi Telegram’da yuboriladi')+'<div class="shc">'+XDs(RQ.pc>=80?'golib':RQ.pc>=50?'togri':'hechqisi',90)+'<b class="s">'+RQ.ok+' / '+RQ.tot+'</b><span style="font-size:1.625rem" aria-label="'+RQ.st+' yulduz">'+ic('star').repeat(RQ.st||0)+'</span><b style="font-size:.9375rem">'+E(String(o.title).split(' · ')[0])+'</b><span class="sm">Doyse · '+E(me().name||'')+' · aniqlik '+RQ.pc+'%</span></div><button type="button" class="btn yl" data-a="sharego">Telegram’da yuborish</button>')},
 sharego:()=>{closeSheet();share(botU()+'?startapp','Doyse: «'+String(RQ.o.title).split(' · ')[0]+'» — '+RQ.ok+' / '+RQ.tot+' ('+RQ.pc+'%) '+'⭐'.repeat(RQ.st||0)+'. Sen ham sinab ko‘r!')},
 chest:e=>{if(e.classList.contains('open'))return;e.classList.add('open');e.innerHTML='<span aria-hidden="true">'+ic('coin')+'</span>+'+e.dataset.n+' coin';hap('ok')},
 rxato:()=>{const o=RQ&&RQ.o;if(!o)return;const qs=o.qs.filter((_,i)=>RQ.res[i]!==true);closeOver('res');quiz({kind:'xato',qs,bank:o.bank,no:'XM',jk:false,title:'Xatolar ustida · '+String(o.title).split(' · ')[0]})},
 again:()=>{const o=RQ&&RQ.o;closeOver('res');if(!o)return;if(o.kind==='ug')return ugPlay(o.id);if(o.kind==='sx')return sxOyin(o.qid);if(o.kind==='sv')return startSinov(o.k);if(o.kind==='tq'&&o.ti!=null&&!o.mk){S.tab=1;render();topicSheet(o.ti)}else if(o.kind==='xk')startXk();else if(o.kind==='blitz')startBlitz();else if(o.kind==='duel')startDuel();else render()},
 home:()=>{closeOver();S.tab=0;render();SCR.scrollTop=0}
};
Object.assign(A,{   // 25.11: rejim almashtirgich va «Milliy sertifikat» amallari
 mode:e=>modeSet(e.dataset.m),modesheet:()=>modeSheet(),coinplus:()=>{closeSheet();A.y9top?A.y9top():(S.tab=4,render())},wallet:()=>{closeSheet();A.y9wal?A.y9wal():(S.tab=4,render())},
 sxr:()=>{const R_=SX.home&&SX.home.rasmiy;over('Rasmiy sinov','<div style="flex:1;padding:16px;display:flex;flex-direction:column;gap:12px"><b style="font-size:1.5rem">'+(R_?(R_.y1+R_.y2+R_.o)+' topshiriq · '+R_.vaqt/60+' daqiqa':'')+'</b><p style="font-size:1.125rem">Sinov rasmiy imtihon tartibida o‘tadi: vaqt ketadi, oxirida natija va xatolar tahlili chiqadi.</p><button type="button" class="btn yl" style="margin-top:auto" data-a="sxrgo">▶ Boshlash</button></div>','sxr')},
 sxrgo:e=>busy(e,()=>sxStart({tur:'rasmiy'})),
 sxq:e=>sxSheet(e.dataset.q),
 sxpl:e=>sxPlGo(e),msmap:()=>msOpen(),notes:e=>notesOpen(e.dataset.k),note:e=>busy(e,()=>noteView(e.dataset.m)),sxm:e=>sxDarsSheet(e.dataset.m),sxprem:()=>paySheet(PREM_T),sxm41:()=>{const t=apT('hujjat-57');if(t)sheet(shh('book','y','Huquqbuzarliklar profilaktikasi',sxStat(t))+sxBar(sxPct(t),'Natija')+'<button type="button" class="btn yl" data-a="sxdk" data-k="hujjat-57">Mashq · 10 savol ▶</button><button type="button" class="btn wh" data-a="note" data-m="profilaktika">Notes</button>')},sxg:e=>{S.sxg=+e.dataset.g;S.sxq='';render()},sxsim:()=>simOpen(),
 dtab:e=>{S.dt=e.dataset.k;render();SCR.scrollTop=0},dquiz:e=>busy(e,()=>dQuiz(+e.dataset.id)),dtg:e=>busy(e,dTg),dext:e=>busy(e,dExt),dask:e=>busy(e,dAsk),dvote:e=>busy(e,()=>dVote(+e.dataset.id)),chl:e=>busy(e,chlOpen),chla:e=>chlPick(e),chlsend:e=>busy(e,chlSend),kun:()=>kunOpen(),kunj:e=>busy(e,()=>kunJav(e)),giperl:()=>giperL(),giper:e=>busy(e,()=>giperO(+e.dataset.n)),
 apvar:e=>{const n=+e.dataset.n,v=sxVars().find(x=>x.number===n);if(!v)return;if(!sxFree(v))return paySheet(PREM_T);if(!PLANK||PLANK[0]!=='v')PLANK='v:'+n;
  over('Imtihon simulyatsiyasi','<div style="flex:1;padding:16px;display:flex;flex-direction:column;gap:12px"><b style="font-size:1.5rem">'+E(v.title)+'</b><p style="font-size:1.125rem">45 topshiriq · rasmiy imtihon shartlarida.</p><button type="button" class="btn yl" style="margin-top:auto" data-a="apvargo" data-n="'+n+'">▶ Boshlash</button></div>','sxr')},
 apvargo:e=>busy(e,()=>{closeOver('sxr');return apRun('mock.start',{variant:+e.dataset.n})}),

 sxdk:e=>busy(e,()=>apRun('mashq.start',{slug:e.dataset.k})),apsmart:e=>busy(e,()=>apRun('smart.start')),aprev:e=>busy(e,()=>apRun('review.start')),apdiag:e=>busy(e,()=>apRun('diag.start')),apblitz:e=>busy(e,()=>apRun('blitz.start')),apmock:e=>busy(e,()=>apRun('mock.random')),
 sxt:e=>busy(e,()=>{closeOver('sxt');return sxStart({qonun:e.dataset.q})}),
 sxo:e=>busy(e,()=>{closeOver('sxt');return sxOyin(e.dataset.q)}),
 sxans:e=>{const T=SX.run;if(!T)return;const i=+e.dataset.i,j=+e.dataset.j;T.ans[i]=j;R.querySelectorAll('#k-sx'+i+' .op').forEach(o=>{const on=+o.dataset.j===j;o.classList.toggle('on',on);o.setAttribute('aria-pressed',String(on))});sxTick()},
 sxfin:()=>sxFinish(0),sxfin2:()=>sxFinish(0,1),sxcont:()=>sxTest(),
 site:()=>{location.href='https://doyse.uz/?site=1'},   // brauzer: saytning kompyuter ko‘rinishi (sayt dy_site=1 eslaydi)
 sxmo:e=>{SXJ.mo=+e.dataset.m;SXJ.o=null;render(1)},sxjg:e=>{SXJ.g=+e.dataset.g;SXJ.o=null;render(1)},sxjo:e=>{SXJ.o=e.dataset.o;render(1)},sxjre:()=>sxRe(),
 sxjpay:e=>busy(e,sxJPay),sxjm:e=>{SXJ.m=e.dataset.m;render(1)},sxjopen:()=>{SXJ.form=1;render()},sxjg2:e=>{SXJ.g=+e.dataset.g;SXJ.o=null;SXJ.form=1;if(S.mode!=='sert')modeSet('sert',1);S.tab=3;render();SCR.scrollTop=0},pplan:e=>{PSEL=e.dataset.k;paySheet('')},sxjback:()=>{SXJ.form=0;render()},sxjsend:e=>busy(e,()=>sxJSend(e)),
 sxjcopy:e=>{const n=e.dataset.n.replace(/\s/g,'');(navigator.clipboard?navigator.clipboard.writeText(n):Promise.reject()).then(()=>toast('Karta raqami nusxalandi'),()=>toast(e.dataset.n))},
 sxap:e=>{const pl=SX.ap&&!SX.ap.err&&SX.ap.plan,nx=pl&&(pl.steps||[]).find(x=>!x.done),L=sxQ(),t=nx?String(nx.title||'').trim().toLowerCase():'',q=(t&&L.find(x=>String(x.nom).trim().toLowerCase()===t))||L[sxCur(L)];
 if(!q){S.tab=1;render();SCR.scrollTop=0;return}return sxN(q)<5?toast('Bu qonun savollari tayyorlanmoqda'):busy(e,()=>sxStart({qonun:q.id}))}, y9dl:e=>{closeOver();return duelJoin(e.dataset.id)},
 apct:()=>openL('https://doyse.uz/#/aplus/musobaqa'),   // 28.11: urinish bir marta — ilova ichidagi topshirish haqiqiy A+ da sinalgunicha saytda (contest.* kodi apOpen da qoldi)
 wrapped:e=>busy(e,async()=>{const r=await call('y8.prog',{},12000);if(!r||!r.ok)return toast(errT(r));if(!r.n)return toast('Hali javob yo‘q — bir test ishlang');
  return tgStory({k:'natija',kicker:'30 kunlik yakunim',big:r.n,sub:'savol · '+Math.round(r.right*100/r.n)+'% to‘g‘ri'},'Doyse’da 30 kunda '+r.n+' ta savol ishladim')}),
 sxpar:e=>busy(e,async()=>{const r=await sxPayUrl();if(!r||!r.url)return toast(sxErr(r));openL('https://t.me/share/url?url='+encodeURIComponent(r.url)+'&text='+encodeURIComponent('A+ guruhi uchun to‘lov havolasi (Payme)'))}),
 liga:e=>ligaOpen(e.dataset.t),kafolat:()=>kafSheet(),annhow:()=>{closeSheet();A.y9shop?A.y9shop():null},
 team:e=>busy(e,()=>teamOpen()),tmnew:e=>busy(e,()=>teamDo('team.new',{name:(R.querySelector('#k-tmn')||{}).value||''})),tmleave:e=>busy(e,()=>teamDo('team.leave')),tminv:e=>openL('https://t.me/share/url?url='+encodeURIComponent(e.dataset.u)+'&text='+encodeURIComponent('Doyse’da jamoamga qo‘shiling')),
 ustoz:e=>busy(e,()=>ustozOpen()),ustozg:e=>busy(e,()=>ustozOpen(+e.dataset.g)),
 apmat:e=>busy(e,()=>apMat(+e.dataset.id)),apfile:e=>openL(e.dataset.u),aplive:()=>openL('https://t.me/aplushuquq_bot?startapp=dars'),apgo:e=>busy(e,()=>apGo(+e.dataset.id)),
 apo:e=>{if(!AT)return;const q=AT.list[AT.i],j=+e.dataset.j;let v;if(q.type==='multi'){const L=((AT.ans[q.id]||{}).v||{}).indexes||[];v={indexes:L.includes(j)?L.filter(x=>x!==j):[...L,j].sort((a,b)=>a-b)}}else v={index:j};apSet(v);
  R.querySelectorAll('#k-apt .op').forEach(o=>{const on=v.indexes?v.indexes.includes(+o.dataset.j):+o.dataset.j===j;o.classList.toggle('on',on);o.setAttribute('aria-pressed',String(on))})},
 apmv:e=>{if(!AT)return;const q=AT.list[AT.i],o=[...(((AT.ans[q.id]||{}).v||{}).order||q.payload.items.map((_,i)=>i))],i=+e.dataset.i,k=i+ +e.dataset.d;if(k<0||k>=o.length)return;[o[i],o[k]]=[o[k],o[i]];apSet({order:o});apDraw()},
 apnav:e=>{if(!AT)return;AT.i=Math.max(0,Math.min(AT.list.length-1,AT.i+ +e.dataset.d));apDraw()},apsend:e=>busy(e,apSend),
 apfin:()=>{const bo=AT.list.filter(q=>!AT.ans[q.id]).length;if(!bo)return apFinish();sheet(shh('flag','y','Yakunlaysizmi?',bo+' ta savolga javob berilmagan')+'<button type="button" class="btn yl" data-a="apfin2">Ha, yakunlash</button><button type="button" class="btn wh" data-a="close">Davom etish</button>')},apfin2:()=>apFinish()
});
// test ustida varaq — yopilganda savol joyida qoladi
const coinWays=()=>sheet(shh('win','g','Coin topish','')+'<div class="n-grp">'+[['Har to‘g‘ri javob','+1'],['Bugungi vazifa','+'+DTC]].map(x=>'<div class="n-cell"><span class="tx"><b>'+x[0]+'</b></span><b class="n-plusv">'+x[1]+'</b></div>').join('')+'</div><button type="button" class="btn yl" data-a="close">Davom etish</button>');
async function jk(kind){if(KOM()){toast(ERRT.ko);return null}const r=await call('m6.jk',{kind});if(r&&r.ok){coinSet(r.coin);return r}toast(ER(r)==='coin'?'Coin yetmaydi — '+(r.need||(kind==='50'?20:30))+' coin kerak':errT(r));return null}
function rankOpen(){const N=S.near;over('Haftalik reyting','<div class="qz"><div class="sm">'+E(fanName())+' · bu hafta</div>'+(N&&N.top3&&N.top3.length?podium()+'<div class="cd" style="padding:4px 10px" id="k-rkl"><div class="sm" style="padding:8px">Yuklanmoqda…</div></div>':'<div class="emp">'+XDs('salom',90)+'<b>Hali natija yo‘q</b><span class="sm">Bu haftaning birinchi natijalari shu yerda chiqadi.</span></div>')+'</div>','rk');
 call('top',{fan:fanId()},10000).then(r=>{const el=R.querySelector('#k-rkl');if(!el)return;const L=(r&&r.list)||[],pl=N&&N.place;const hm=L.some(y=>y.me!=null);el.innerHTML=L.length?L.slice(0,50).map((x,k)=>{const m=hm?!!x.me:k+1===pl&&pl<=L.length;return '<div class="rk'+(m?' me':'')+'"><u>'+(k+1)+'</u><span class="tx"><b style="font-size:.9375rem">'+E(m?'Siz':x.name)+'</b><span class="sm">'+E(x.gr||'')+'</span></span><b>'+fmt(x.p)+'</b></div>'}).join('')+(N&&N.place>50?'<div class="sm" style="padding:8px">… siz '+N.place+'-o‘rindasiz</div>':''):(neigh()||'<div class="sm" style="padding:8px">Ro‘yxat hali yo‘q.</div>')})}

/* ---------- Kirill ---------- */
let MO_=null;
function cyrNode(n){if(!S.cyr)return;if(n.nodeType===3){const p=n.parentElement;if(!p||p.closest('[data-nl],input,textarea,script,style'))return;const v=m6cyr(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;return}
 if(n.nodeType!==1||n.closest&&n.closest('[data-nl]'))return;['aria-label','placeholder','title'].forEach(a=>{const v=n.getAttribute&&n.getAttribute(a);if(v){const c=m6cyr(v);if(c!==v)n.setAttribute(a,c)}});
 const w=D.createTreeWalker(n,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let x;while((x=w.nextNode()))if(x.nodeType===3)cyrNode(x);else ['aria-label','placeholder','title'].forEach(a=>{const v=x.getAttribute(a);if(v&&!x.closest('[data-nl]')){const c=m6cyr(v);if(c!==v)x.setAttribute(a,c)}})}
const EMS=/(\p{Extended_Pictographic}\uFE0F?) /gu;
function emNode(n){if(n.nodeType===3){if(EMS.test(n.nodeValue)){EMS.lastIndex=0;const p=n.parentElement;if(!p||p.closest('input,textarea,script,style'))return;n.nodeValue=n.nodeValue.replace(EMS,'$1\u2002')}EMS.lastIndex=0;return}
 if(n.nodeType!==1)return;const w=D.createTreeWalker(n,NodeFilter.SHOW_TEXT);let x;while((x=w.nextNode()))emNode(x)}
function emOn(){emNode(R);new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')emNode(m.target);else m.addedNodes.forEach(emNode)}}).observe(R,{childList:true,subtree:true,characterData:true})}
function cyrOn(){if(MO_){MO_.disconnect();MO_=null}if(!S.cyr)return;cyrNode(R);MO_=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')cyrNode(m.target);else m.addedNodes.forEach(cyrNode)}});MO_.observe(R,{childList:true,subtree:true,characterData:true})}

/* ---------- yuklash ---------- */
// 28.11 (DOY-0035): oxirgi Bosh telefonda saqlanadi — ilova darhol ochiladi, ma'lumot fonda yangilanadi.
// Kalit: Telegram ID (yo'q bo'lsa sessiya) + fan; boshqa odam yoki fanda kesh o'qilmaydi.
const cKey=()=>{const t=tgw(),id=t&&t.initDataUnsafe&&t.initDataUnsafe.user&&t.initDataUnsafe.user.id;return (id||me().stok||'')+'|'+(me().fan||'jh')};
function cacheLoad(){const c=LSG('home');if(S.H||!c||c.k!==cKey()||Date.now()-c.ts>7*864e5)return;
 if(new Date(c.ts).toDateString()!==new Date().toDateString())delete c.H.dt;   // kechagi «bajarildi» bugunga o'tmasin
 S.H=c.H;S.T=c.T;S.nz=c.nz;S.tl=c.tl||null;S.tlOld=1}
const cacheSave=()=>{if(S.H&&!S.H.err)LSS('home',{k:cKey(),ts:Date.now(),H:S.H,T:S.T,nz:S.nz,tl:S.tl})};
async function refresh(){delete NE.home;delete NE.tl;
 const pH=call('v33.home',{},12000),rest=Promise.all([call('m6.tier',{}),call('nz.my',{},12000),S.tl&&S.tl.length&&!S.tlOld?null:call('m6.topics',{fan:fanId(),lang:LNG()},12000)]);
 const H=await pH;if(H&&H.ok)S.H=H;else if(!S.H||S.H.err){S.H={coins:0,err:ER(H)||'net'};NE.home=ER(H)||'net'}
 if(S.mounted)render(1);
 const [T,nz,tl]=await rest;if(T&&T.ok)S.T=T;if(nz&&nz.ok)S.nz=nz;else if(!S.nz)S.nz={topics:[]};
 if(tl&&tl.ok){S.tl=tl.list||[];S.tlOld=0}else if(tl&&!S.tl){if(ER(tl)==='net')NE.tl=1;else S.tl=[]}
 cacheSave();if(S.mounted){render(1);chnGate()}}
const LZ={},NE={};   // NE[k] — bo‘lim tarmoq xatosi bilan yuklanmadi («Qayta urinish» ko‘rsatiladi, bo‘sh holat emas)
const bad=r=>!r||ER(r)==='net';
function lazy(){const once=(k,f)=>{if(LZ[k])return;LZ[k]=1;f().then(e=>{if(e)NE[k]=1;else delete NE[k];if(S.mounted)render(1)},()=>{})};
 if(S.tab===0||S.tab===2)once('near',async()=>{const r=await call('m6.near',{fan:''});if(bad(r))return 1;S.near=r.ok?r:{top3:[],near:[]}});

 if(S.tab===2)once('sud',async()=>{const r=await call('m6.sud',{});if(bad(r))return 1;S.sud=r.ok?r:{}});

 if(S.tab===2&&!S.tops)once('tops',async()=>{const r=await call('y9.tops',{});if(bad(r))return 1;S.tops=r&&r.ok?r:{boy:[],kol:[]}});
 if(S.tab===2&&!S.fr)once('fr',async()=>{const f=await call('m6.fr',{});if(bad(f))return 1;S.fr=f&&f.ok?f.list||[]:[]});   // 28.11: Doyse chatlari — do'stlar
 if(S.tab===2||S.tab===3||S.tab===4)once('grp',async()=>{const r=await call('m6.grp',{});if(bad(r))return 1;S.grp=r.ok?r.grp||null:null});
 if(S.tab===3)once('dars',async()=>{const [t,ml]=await Promise.all([call('teams',{gr:me().sgr||me().gr}),pro()?call('m6.ml.list',{}):null]);S.live=t&&t.ok&&t.live&&String(typeof ld==='function'?ld('leftRoom',''):'')!==t.live?t.live:'';S.ml=ml&&ml.ok?ml.list:[]});
 if(S.tab===1)once('dn',async()=>{const r=await call('m6.duel.n',{});S.dn=r&&r.ok?r.n:0});
 if(S.tab===4)once('prof',async()=>{const t=tgw(),[c,f,s,hb]=await Promise.all([call('m6.cal',{}),call('m6.fr',{}),call('me.stats',{}),t&&t.initData&&!t.web?call('hub.me',{init:t.initData}):null]);if(bad(c)&&bad(f)&&bad(s))return 1;S.cal=c&&c.ok?c:{days:[]};S.fr=f&&f.ok?f.list||[]:[];S.st=s&&!s.err?s:{badges:[]};S.hub=hb&&hb.ok?hb.hub:null});
}
// xato bloki: bo‘sh holat yoki 0 qiymatlar o‘rniga — sababi va «Qayta urinish» (e — server xato kodi; yo‘q/1/'net' — tarmoq)
const netE=(k,e)=>'<div class="emp" role="alert" style="padding:8px">'+ic('globe')+'<span class="sm">'+(e&&e!==1&&e!=='net'?errT({err:e}):'Internet sekin — ma’lumot yuklanmadi.')+'</span><button type="button" class="btn wh sm2" data-a="retry" data-k="'+k+'">Qayta urinish</button></div>';

/* ---------- o‘rnatish ---------- */
function events(){R.addEventListener('change',e=>{if(e.target&&e.target.id==='k-avf'){avUp(e.target.files[0]);e.target.value=''}});
 // orbita: sudrash (inersiya bilan); tilt + parallax: [data-tilt] ichidagi [data-d] qatlamlar chuqurligiga qarab
 const tilt=(c,x,y)=>{c.style.transform=x||y?'perspective(800px) rotateX('+(-y*7).toFixed(2)+'deg) rotateY('+(x*9).toFixed(2)+'deg)':'';c.style.setProperty('--sx',(50+x*50)+'%');c.style.setProperty('--sy',(50+y*50)+'%');
  c.querySelectorAll('[data-d]').forEach(l=>{const d=+l.dataset.d;l.style.transform=x||y?'translate3d('+(-x*d).toFixed(1)+'px,'+(-y*d*.6).toFixed(1)+'px,0)':''})};
 W.addEventListener('pointermove',e=>{
  if(RM.matches||S.lite||e.pointerType==='touch'&&!e.isPrimary)return;const c=e.target.closest?.('[data-tilt]');if(!c||!R.contains(c))return;const r=c.getBoundingClientRect();c.classList.add('drag');tilt(c,(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)},{passive:true});
 const untilt=e=>{const c=e.target.closest?.('[data-tilt]');if(c&&(e.type!=='pointerout'||!c.contains(e.relatedTarget))){c.classList.remove('drag');tilt(c,0,0)}};
 for(const t of ['pointerup','pointercancel','pointerout'])W.addEventListener(t,untilt,{passive:true});
 R.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&R.contains(b)){if(b.getAttribute('aria-disabled')==='true')return;const f=A[b.dataset.a];if(f){e.preventDefault();f(b)}return}const t=e.target.closest('[data-tab]');if(t)A.tab(t)});
 R.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='k-kodF')busy(e.target.querySelector('button'),()=>joinCode(R.querySelector('#k-kodIn').value));
  if(e.target.id==='k-numF'){const v=R.querySelector('#k-numIn').value.trim(),er=R.querySelector('#k-numE');if(!/^-?\d+([.,]\d+)?$/.test(v)){er.textContent='Faqat son yozing, masalan 3.';er.hidden=false;return}answer(v)}});
 R.addEventListener('input',e=>{const id=e.target.id;if(id==='k-mkR'){DB.n=+e.target.value;mkSync()}else if(id==='k-pkR'){const v=+e.target.value,cap=capN();if(cap&&v>cap){pkSet(cap);if(!e.target.dataset.w){e.target.dataset.w=1;toast(pro()?'Ko‘prog‘i — VIP’da (cheklovsiz)':(cap+1)+'–'+proN()+' — Premium, cheklovsiz — VIP')}return}pkSet(v)}else if(id==='k-sxsr')sxFilter(e.target.value);else if(id==='k-kodIn')R.querySelector('#k-kodE').hidden=true;else if(id==='k-numIn')R.querySelector('#k-numE').hidden=true;else if(e.target.dataset&&e.target.dataset.sxj)SXJ[e.target.dataset.sxj]=e.target.value;else if(e.target.dataset&&e.target.dataset.sxin!=null&&SX.run){SX.run.ans[+e.target.dataset.sxin]=e.target.value;sxTick()}});
 R.addEventListener('change',e=>{if(e.target.id==='k-sxjf')sxImg(e.target.files&&e.target.files[0]);
  const t=e.target;if(!AT||!t.dataset)return;const q=AT.list[AT.i];
  if(t.dataset.apm!=null){const m=[...(((AT.ans[q.id]||{}).v||{}).map||q.payload.left.map(()=>-1))];m[+t.dataset.apm]=+t.value;if(AT.mock&&m.includes(-1))AT.ans[q.id]={v:{map:m}};else apSet({map:m})}
  if(t.dataset.apin!=null){const x=t.value.trim();if(x)apSet({text:x});else delete AT.ans[q.id]}});
 D.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.mounted)back()});
 W.addEventListener('resize',()=>{if(S.tab===1)drawMap()});
 D.addEventListener('visibilitychange',()=>{if(!D.hidden&&S.mounted){payCheck();if(Date.now()-(S.lastR||0)>60e3){S.lastR=Date.now();refresh()}}});
 const t=tgw();try{t&&t.BackButton&&t.BackButton.onClick(back)}catch(e){}
}
try{localStorage.removeItem('m6_jh')}catch(e){}   // 16.11 dagi JH-only sessiya keshi (endi kerak emas)
// kirish havolasi (m6route): hammasi shu yerda; 25.11 dan jonli seminar xonasi ham (m6xona.js, docs/ESKI-YOPISH.md)
function go6(q){const u=new URL(location.href);u.searchParams.delete('spd');new URLSearchParams(q).forEach((v,k)=>u.searchParams.set(k,v));history.replaceState(null,'',u.toString());const f=route();if(f==='stop')return;closeOver();closeSheet();render();SCR.scrollTop=0;if(f)f()}
function route(){const r=m6route(location.search);if(!r)return null;
 if(r.k==='room')return ()=>W.m6Room(r.id);   // ?room URL da qoladi (qayta yuklansa xonaga qaytadi); chiqishda m6xona o‘chiradi
 const u=new URL(location.href);['room','duel','hub','prem','paid','cert'].forEach(k=>u.searchParams.delete(k));u.searchParams.set('spd','1');history.replaceState(null,'',u.toString());
 if(r.k==='tab'){S.tab=r.tab;return r.a?()=>A[r.a](null):null}
 if(r.k==='pay')return ()=>paySheet('');
 if(r.k==='duel')return ()=>duelJoin(r.id);
 if(r.k==='chemp')return ()=>chemp(r.f);
 if(r.k==='cert')return ()=>certOpen(r.id);
 if(r.k==='paid')return ()=>{payWatch={id:r.id,vip:/^V/.test(r.id),t:Date.now()};toast('To‘lov tekshirilmoqda…');payPoll(0)};
 return ()=>scanned(r.sp)}
// m6xona.js (jonli seminar) uchun — m6 ichki yordamchilari
// auksion lotining ko'rinishi — do'kondagi buyum bo'yicha (avatar ramkada, ism rangida va h.k.)
const prevById=id=>{const x=((S.H&&S.H.shop)||[]).find(y=>y.id===id);return x?shPrev(x,myLk()):''};
W.m6k={prevById,ugPlay,E,ic,XDs,shh,toast,sheet,closeSheet,closeOver,backBtn,share,botU,paySheet,fanName,over,call,busy,errT,qrSvg,A,pro,openL,topics,fanId,R:()=>R,H:()=>S.H,tab:t=>{if(t===3){LZ.dars=0;t=DT()}S.tab=t;closeOver();closeSheet();render();SCR.scrollTop=0}};
W.m6Mount=function(v){
 if(S.mounted){if(v==='cls'){S.tab=DT();LZ.dars=0;render()}else if(v==='re'){if(!(S.fans||[]).length)loadFans().then(()=>render(1));delete LZ.prof;if(S.stok!==me().stok){S.stok=me().stok;Object.keys(LZ).forEach(k=>delete LZ[k]);refresh()}}return}
 S.stok=me().stok;
 S.mounted=true;S.lastR=Date.now();
 const H=D.documentElement;H.classList.add('m6','m6on');for(const s of D.querySelectorAll('style'))s.media='not all';   // eski inline uslublar o‘chadi
 R=D.createElement('div');R.id='m6';R.className='noic';R.innerHTML='<header class="k-hdr"></header><main class="scr" tabindex="-1"></main><nav class="k-tab" aria-label="Asosiy bo‘limlar"></nav>';D.body.append(R);SCR=R.querySelector('.scr');
 S.mode=!SERT?'fan':m6mode(location.search,{tg:!!(tgw()&&!tgw().web),ap:typeof TGP!=='undefined'&&TGP&&TGP.ap,ls:LSG('rejim')});LSS('rejim',S.mode);
 if(v==='cls')S.tab=DT();
 const rt=route();if(rt==='stop')return;
 events();emOn();cyrOn();cacheLoad();render();if(rt)setTimeout(rt,300);setTimeout(liteProbe,4000);
 themeSet();fszSet();hdrFit();try{const t=tgw();t&&t.onEvent&&t.onEvent('themeChanged',themeSet)}catch(e){}
 new MutationObserver(tgFull).observe(R,{childList:true});
 refresh().then(()=>setTimeout(annOnce,800),()=>{});
 call('news.list',{fan:fanId(),prem:pro()?1:0}).then(r=>{if(r&&r.ok&&Array.isArray(r.list)){S.news=r.list.slice(0,8);render(1)}});
 if(!S.fans)loadFans().then(()=>render(1));
};
})();
