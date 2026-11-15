/* ---------- 13.11 (16-poll, Ustoz.ai g'oyalari): Bosh boyitiladi — hero (video + 1 jumla) o'zgarmaydi.
   Yangi bloklar: banner-karusel, muqovali fan kartalari, noutbukdagi seminar videosi, Telegram Mini App, 4 ta savol.
   Kirganga: menyuda coin, kuniga 1 marta «Kunlik mukofot» oynasi (server: web.kb.get / web.kb.olish — sayt sessiyasi bilan, fansiz ustoz/admin ham). ---------- */

/* Muqova: /sayt/muqova/<id>.jpg butun ko'rinadi (qirqilmaydi); rasm yo'q bo'lsa <img> o'chadi va ostidagi fan rangi + ikonka qoladi */
// Yo'q rasm o'rniga Pages index.html ni 30 kunga keshlab beradi (brauzer ham, Cloudflare ham) — yangi muqova qo'shilganda MQ12 ni oshir, aks holda eski javob qoladi
const MQ12=2;
const cov12=(id,c,ic)=>`<span class="cv12" style="--c:${c}">${ic?`<i class="ci12">${ic}</i>`:''}<img src="/sayt/muqova/${id}.jpg?v=${MQ12}" alt="" loading="lazy"></span>`;
/* Banner: sahna rasmi (/sayt/muqova/b-<id>.jpg, 21:9) butun ko'rinadi; rasm yo'q bo'lsa — katta sarlavhali poster */
// rasm topilmasa o'chiriladi — ostidagi fan rangi/poster qoladi (CSP inline onerror'ni bloklaydi, shuning uchun bitta listener)
document.addEventListener('error',e=>{const t=e.target;if(t?.tagName==='IMG'&&(t.parentElement?.classList.contains('cv12')||t.classList.contains('ak2-im')))t.remove()},true);
const post12=(id,c,w)=>`<span class="cv12 pp12" style="--c:${c}"><b class="pw12" aria-hidden="true">${w}</b><img src="/sayt/muqova/b-${id}.jpg?v=${MQ12}" alt="" loading="lazy"></span>`;

/* ----- 1. Banner-karusel: 4 slayd, strelkalar, 7 s da o'zi suriladi (harakat kamaytirilganda — yo'q) ----- */
const BN12=[['aplus','#/abituriyent','A+ · Milliy sertifikat','10 ta rasmiy variant, kunlik reja va reyting','#F5B400','Milliy<br>sertifikat'],
 ['seminar','#/ustoz','Jonli seminar','Doska, QR va jurnal — 1 oynada','#D9D4CB','Jonli<br>seminar'],
 ['akademiya','#/ekspert','Akademiya','Ekspert yuristlar uchun amaliy kurslar','#F28B9C','Akademiya'],
 ['duel','#/duel','Duel','Kursdoshingiz bilan bir xil savollarda','#EF4444','Duel']];
const banner12=()=>`<section class="sc3 bn12 rv2" aria-roledescription="karusel" aria-label="Asosiy yo‘nalishlar"><div class="bt12" tabindex="0">${BN12.map(([id,u,h,p,c,w],i)=>
 `<a class="bs12" href="${u}" aria-label="${h} (${i+1}/${BN12.length})">${post12(id,c,w)}<span class="bx12"><b>${h}</b><small>${p}</small></span></a>`).join('')}</div>`+
 `<div class="bc12"><span class="bd12">${BN12.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join('')}</span><button class="ba12" data-bn12="-1" aria-label="Oldingi">${ic2('<path d="m15 18-6-6 6-6"/>',20)}</button><button class="ba12 p" data-bn12="1" aria-label="Keyingi">${ic2(I3.go,20)}</button></div></section>`;
function bnGo12(t,d){const w=t.clientWidth,n=t.children.length,i=Math.round(t.scrollLeft/w),j=(i+d+n)%n;t.scrollTo({left:j*w,behavior:RM8.matches?'auto':'smooth'})}
function bnDots12(t){const i=Math.round(t.scrollLeft/(t.clientWidth||1));t.closest('.bn12')?.querySelectorAll('.bd12 i').forEach((e,k)=>{e.classList.toggle('on',k===i)})}
let bnT12=0;
function bnInit12(){const t=document.querySelector('.bt12');clearInterval(bnT12);if(!t||t.dataset.on)return;t.dataset.on=1;
 t.addEventListener('scroll',()=>bnDots12(t),{passive:true});
 if(!RM8.matches)bnT12=setInterval(()=>{if(!document.body.contains(t)){clearInterval(bnT12);return}if(!t.matches(':hover,:focus-within'))bnGo12(t,1)},7000)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-bn12]');if(!b)return;const t=b.closest('.bn12')?.querySelector('.bt12');if(t)bnGo12(t,+b.dataset.bn12)});

/* ----- 2. Fanlar: muqovali kartalar (Ustoz.ai «Eng sara kurslar»): muqova, nom, mavzu va mashq soni, tugma ----- */
function fanCard12(f){const on=f.st==='open',L=fanTopics(f.id),mq=L.reduce((a,t)=>a+(t.games?.length||0),0),p=fanProg(f.id),pc=p[1]?Math.round(p[0]/p[1]*100):0,c=fanColor(f.id);
 return `<a class="fk12 rv2${on?'':' soon'}" ${on?`href="#/doyse" data-df="${f.id}"`:'aria-disabled="true" tabindex="-1"'}><span class="fv12">${cov12(f.id,c,fanIcon(f.id,36))}${on?'':'<em>Tez kunda</em>'}</span>`+
  `<b>${esc(f.n)}</b><small>${on?`${L.length} mavzu${mq?` · ${mq} mashq`:''}`:'Tayyorlanmoqda'}</small>${on&&p[0]?`<i class="pb2"><i style="width:${pc}%"></i></i>`:''}`+
  `<span class="fb12">${on?`${p[0]?'Davom etamiz':'Boshlaymiz'}${ic2(I3.go,16)}`:'Kutamiz'}</span></a>`}
// 14.11 (8-poll): katalog kurslar bo'yicha; banki yo'q fan — «Tez kunda» + «Ochilganda xabar bering» (fan.bell). Bosh sahifada — faqat ochiq fanlar
const bell12=()=>{try{return JSON.parse(localStorage.getItem('dy_bell')||'[]')}catch{return []}};
const fanSoon12=f=>{const w=bell12().includes(f.id);return `<button class="fk12 rv2 soon" data-bell12="${f.id}"${w?' disabled':''}><span class="fv12">${cov12(f.id,f.c?.[0]||'#888',fanIcon(f.id,36))}<em>Tez kunda</em></span><b>${esc(f.n)}</b><small>Tayyorlanmoqda</small><span class="fb12">${w?'Ochilganda xabar beramiz':'Ochilganda xabar bering'}</span></button>`};
const fanRow12=F=>`<div class="fg12">${F.map(f=>f.st==='open'?fanCard12(f):fanSoon12(f)).join('')}</div>`;
const fanGrid12=all=>{const F=(STATS.fans||[]).slice().sort((a,b)=>(b.st==='open')-(a.st==='open'));if(!F.length)return '';
 if(!all)return fanRow12(F.filter(f=>f.st==='open'));
 return [1,2,3,4].map(k=>{const L=F.filter(f=>(f.kurs||1)===k);return L.length?`<h2 class="kh12">${k}-kurs</h2>${fanRow12(L)}`:''}).join('')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-bell12]');if(!b)return;if(guest||!SES){login(true);return}b.disabled=true;
 api({a:'fan.bell',init:'ws:'+SES,fan:b.dataset.bell12}).then(r=>{if(!r.ok){b.disabled=false;toast('Saqlab bo‘lmadi. Qayta urinib ko‘ring.');return}
  try{localStorage.setItem('dy_bell',JSON.stringify([...new Set([...bell12(),b.dataset.bell12])]))}catch{/* yopiq */}b.querySelector('.fb12').textContent='Ochilganda xabar beramiz';toast('Fan ochilganda xabar beramiz')})});
const fans12=()=>{const g=fanGrid12();return g?`<section class="sc3 fs12"><div class="hd12 rv2"><h2>Fanlar</h2><a href="#/doyse">Hammasi ${ic2(I3.go,15)}</a></div>${g}</section>`:''};

/* ----- 3. Noutbuk ichida seminar videosi (lentasiz) ----- */
const laptop12=()=>`<section class="sc3 lp12"><div class="hd12 c rv2"><h2>Seminar — doskada, javoblar — telefonda</h2></div>`+
 `<div class="lt12 rv2" aria-hidden="true"><div class="ls12"><video muted loop playsinline preload="none" poster="/sayt/seminar.jpg"${lite11()?'':' autoplay><source src="/sayt/seminar.mp4" type="video/mp4"'}></video></div><div class="lb12"></div></div>`+
 `<div class="ct3 c rv2">${bt3('#/ustoz','Seminarni boshlaymiz')}</div></section>`;

/* ----- 4. Telegram Mini App: telefon + QR + tugma ----- */
const MINI12='https://t.me/doyse_uz_bot/app';
const app12=()=>`<section class="sc3 ap12"><div class="aw12 rv2"><div class="ax12"><h2>Telefonda — Telegram ichida</h2>`+
 `<ul class="ck3"><li>${ic2(I3.ok,15)}1 akkaunt: sayt va Telegram</li><li>${ic2(I3.ok,15)}Kunlik test va eslatmalar</li><li>${ic2(I3.ok,15)}Ilova o‘rnatish shart emas</li></ul>`+
 `<div class="aq12"><a class="bn3 bp3" href="${MINI12}" target="_blank" rel="noopener">Telegramda ochamiz${ic2(I3.go,16)}</a><img src="/sayt/qr-miniapp.svg" width="96" height="96" alt="Telegram Mini App QR kodi" loading="lazy"></div></div>`+
 `<div class="ph12" aria-hidden="true"><img src="/sayt/t-bosh.jpg" alt="" loading="lazy"></div></div></section>`;

/* ----- 5. Ko'p beriladigan savollar (4 ta) ----- */
const FQ12=[['Doyse bepulmi?','Ha. Asosiy bo‘limlar bepul, kunlik chegara bilan. Cheklovsiz mashq, duel, video va AI — Premiumda.'],
 ['Milliy sertifikatga tayyorlaydimi?','Ha, A+ dasturi: rasmiy formatdagi 10 ta variant, kunlik reja, takrorlash va reyting.'],
 ['Ustozlar uchun pullikmi?','Yo‘q. Ustozga 2 ta sinf va 60 ta talaba bepul. Cheklovsiz foydalanish — VIP da.'],
 ['Telefonda ishlaydimi?','Ha. Saytni telefonda oching yoki Telegram ichidagi Mini App’dan foydalaning — natijalar bitta akkauntda.']];
const faq12=()=>`<section class="sc3 fq12"><div class="hd12 rv2"><h2>Ko‘p beriladigan savollar</h2></div>${FQ12.map(([q,a],i)=>`<details class="rv2"${i?'':' open'}><summary>${q}<i>${ic2('<path d="m6 9 6 6 6-6"/>',18)}</i></summary><p>${a}</p></details>`).join('')}</section>`;

/* ----- Bosh tarkibi: 9 blok ----- */
const home12=()=>{if(!TP.length)return `<div class="v2 v3">${promo3()}${hero3()}</div>`;
 return `<div class="v2 v3 h12">${promo3()}${hero3()}${src3()}${banner12()}${fans12()}${free3()}${laptop12()}${games19()}${price3()}${app12()}${faq12()}${cta3()}${foot2()}</div>`};
V.home=()=>{setTimeout(()=>{fx2();bnInit12();document.querySelector('.ls12 video[autoplay]')?.play().catch(()=>{})},0);return home12()};
/* #/fanlar ro'yxati ham Bosh sahifadagi muqovali kartalar bilan (bitta uslub); #/fanlar/<fan> o'zgarmaydi */
const fanlar12=V.fanlar;V.fanlar=a=>{const g=a[1]?'':fanGrid12(1);if(!g)return fanlar12(a);setTimeout(fx2,0);return `<div class="v2 v3 h12"><section class="sc3 fs12"><div class="hd12"><h1>Fanlar</h1></div><div class="fb12b">${post12('fanlar','#F5B400','Fanlar')}</div>${g}</section></div>`};

/* ----- 6. Kunlik mukofot: 7 kun, k-kun = k coin; kirganga Boshda kuniga 1 marta o'zi ochiladi, coin chipi bosilganda ham ----- */
const kbDay12=()=>new Date().toISOString().slice(0,10);
const kbSeen12=()=>{try{return localStorage.getItem('kb12')===kbDay12()}catch{return false}};
const kbMark12=()=>{try{localStorage.setItem('kb12',kbDay12())}catch{}};
const kbCell12=(c,k,n,got)=>{const st=k<n||(k===n&&got)?'ok':k===n?'now':'';
 return `<div class="kc12 ${st}"><small>${k}-kun</small><span class="kn12">${ic2('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5h4.5a2 2 0 0 1 0 4H9"/>',26)}</span><b>${c} coin</b>${st==='ok'?`<em>${ic2(I3.ok,13)}Olindi</em>`:st==='now'?'<button class="bn3 bp3" data-kb12>Olamiz</button>':`<em class="w">${k-n} kundan keyin</em>`}</div>`};
function kbOpen12(r){document.querySelector('.kb12')?.remove();const last=document.activeElement;
 document.body.insertAdjacentHTML('beforeend',`<div class="kb12" role="dialog" aria-modal="true" aria-labelledby="kbh12"><div class="kw12"><button class="kx12" data-kbx12 aria-label="Yopish">${ic2('<path d="M18 6 6 18M6 6l12 12"/>',18)}</button>`+
  `<h2 id="kbh12">Kunlik mukofot</h2><p>Har kuni kiring — coin ko‘payib boradi. 1 kun o‘tkazilsa, zanjir 1-kundan boshlanadi.</p><div class="kg12">${r.coins.map((c,i)=>kbCell12(c,i+1,r.n,r.got)).join('')}</div></div></div>`);
 const m=document.querySelector('.kb12');m._last=last;(m.querySelector('[data-kb12]')||m.querySelector('.kx12')).focus()}
function kbClose12(){const m=document.querySelector('.kb12');if(!m)return;m.remove();m._last?.focus?.()}
let kbBal12=null,kbAsked12=0;
// fan profili yo'q (MEOK=false) akkauntda coin chipi top2 da chizilmaydi — balansni web.kb.get dan olib o'zimiz qo'yamiz
function coin12(){const t=$('tbr');if(MEOK||guest||kbBal12===null||!t||t.querySelector('#coinTo'))return;t.insertAdjacentHTML('afterbegin',`<span class="chp" id="coinTo">${ic('coin').replace('<svg','<svg width="16" height="16"')}${fmt(kbBal12)}</span>`)}
function kbLoad12(force,auto){if(guest||!SES)return;api({a:'web.kb.get',token:SES}).then(r=>{if(!r?.ok)return;kbBal12=r.bal;coin12();if(force||(auto&&!r.got&&!kbSeen12())){kbMark12();kbOpen12(r)}})}
// kirish so'rovi Boshdan keyin tugaydi — header har yangilanganda tekshiramiz; oyna faqat Boshda o'zi ochiladi, balans har sahifada bir marta so'raladi
const _top12=top2;top2=(...a)=>{_top12(...a);coin12();if(SES&&!guest&&!kbAsked12){kbAsked12=1;kbLoad12(false,/^#?\/?$/.test(location.hash))}};
document.addEventListener('click',e=>{
 if(e.target.closest('#coinTo')){e.preventDefault();kbLoad12(true,false);return}
 if(e.target.closest('[data-kbx12]')||e.target.classList?.contains('kb12')){kbClose12();return}
 const b=e.target.closest('[data-kb12]');if(!b)return;b.disabled=true;
 api({a:'web.kb.olish',token:SES}).then(r=>{if(r?.ok){if(MEOK)ME.coin=(ME.coin||0)+r.add;kbBal12=r.bal;top2();toast(`+${r.add} coin`);kbClose12();return}b.disabled=false;toast(r?.err==='got'?'Bugungi mukofot olingan.':'Mukofot olinmadi. Birozdan keyin.')})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.kb12'))kbClose12()});
