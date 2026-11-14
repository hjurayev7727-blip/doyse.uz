/* ---------- 10.11 kech (8-poll, 1–6): ochiq platforma — «Ustoz bo'lish» blankasi va Admin paneldagi arizalar.
   Server: web.ustoz.ariza / web.ustoz.holat (src/ariza.mjs); ko'rib chiqish — tch.reqs / tch.approve / tch.reject (bot bilan umumiy). ---------- */
let UA6=null,UA6L=0;
function ua6Load(){if(UA6L||guest||!SES)return;UA6L=1;api({a:'web.ustoz.holat',token:SES}).then(r=>{UA6=r.ok?r:{};UA6L=0;if(location.hash.startsWith('#/ustoz'))route()})}
const fld6=(k,n,h,typ='text',x='')=>`<label class="yf3"><b>${n}</b>${h?`<small>${h}</small>`:''}<input data-ua="${k}" type="${typ}" ${x}></label>`;
function ariza6(){if(guest)return '<p>Ariza berish uchun avval kiring.</p><button class="bn3 bp3" data-login>Telegram bilan kirish</button>';
 if(!UA6){ua6Load();return '<p class="nt3">Yuklanmoqda…</p>'}
 if(UA6.ariza)return `<div class="dyx3"><span>${ic2(I3.ok,18)}</span><p><b>Arizangiz ko‘rib chiqilmoqda.</b> Tasdiqlangach Telegram’ga xabar keladi va ustoz vositalari shu yerda ochiladi.</p></div>`;
 return `<form class="ua6" data-ua6>${fld6('name','Ism va familiya','','text','maxlength="60" autocomplete="name" required')}${fld6('tel','Telefon','Masalan: 90 123 45 67','tel','maxlength="20" autocomplete="tel" required')}`+
  `${fld6('ish','Ish joyi','OTM, kollej, maktab yoki o‘quv markazi','text','maxlength="120" autocomplete="organization" required')}`+
  `${fld6('ijt1','Telegram kanal yoki Instagram','https://t.me/... yoki https://instagram.com/...','url','maxlength="120"')}${fld6('ijt2','Yana 1 ta havola','Ixtiyoriy','url','maxlength="120"')}`+
  `<label class="yf3"><b>Hamkorlik taklifi</b><small>Reklama, birgalikda kurs yoki boshqa g‘oya. Ixtiyoriy</small><textarea data-ua="taklif" rows="3" maxlength="500"></textarea></label>`+
  `<p class="nt3">Premium foydalanuvchilar uchun ustoz vositalari tezroq ochiladi. Bepul ustoz: 2 sinf, 60 talaba, AI oyiga 20 marta. VIP: cheklovsiz.</p>`+
  `<p class="er6" id="ua6e" aria-live="polite"></p><button class="bn3 bp3" type="submit">Arizani yuborish${ic2(I3.go,16)}</button></form>`}
const E6={name:'Ism va familiyani to‘liq yozing.',tel:'Telefon raqamini tekshiring.',ish:'Ish joyini yozing.',slow:'Bugun ariza yuborilgan. Ertaga qayta urinib ko‘ring.',have:'Siz allaqachon ustozsiz.',auth:'Avval kiring.'};
document.addEventListener('submit',e=>{const f=e.target.closest('[data-ua6]');if(!f)return;e.preventDefault();const v=k=>f.querySelector(`[data-ua="${k}"]`)?.value||'',btn=f.querySelector('[type=submit]');btn.disabled=true;
 api({a:'web.ustoz.ariza',token:SES,name:v('name'),tel:v('tel'),ish:v('ish'),ijt:[v('ijt1'),v('ijt2')].filter(Boolean),taklif:v('taklif')}).then(r=>{btn.disabled=false;
  if(r.ok){UA6={ok:1,ariza:{ts:Date.now()}};route();return}$('ua6e').textContent=E6[r.err]||'Yuborilmadi. Qayta urinib ko‘ring.'})});

/* Ustoz bo'limi: ustoz bo'lmaganga — blanka, ustozga — vositalar (st4 kartalari) */
const _ust6=V.ustoz;
V.ustoz=a=>{if(a?.[1]==='ariza'||(!guest&&WHO&&!WHO.creator&&!WHO.staff))return page4('Ustoz bo‘lish',[],`<section class="sb4x">${ariza6()}</section>`);return _ust6(a)};

/* Admin panel: ustoz arizalari (bot bilan bir xil ro'yxat) */
let TQ6=null;
function tq6(){if(!TQ6){TQ6=[];aapi('tch.reqs').then(r=>{TQ6=r.list||[];if(location.hash.startsWith('#/admin'))route()})}
 if(!TQ6.length)return '';const G=(WHO?.groups||[]);
 return `<section class="ks3 tq6"><div class="kt3"><h2>Ustoz arizalari</h2><small>${TQ6.length} ta</small></div>${TQ6.map(r=>`<div class="tq6r"><div><b>${esc(r.name)}${r.prem?' <em>Premium</em>':''}</b><small>${esc([r.tel,r.ish].filter(Boolean).join(' · '))}</small>`+
  `${(r.ijt||[]).map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https:\/\//,''))}</a>`).join('')}${r.taklif?`<p>${esc(r.taklif)}</p>`:''}</div>`+
  `<div class="tq6a"><span>${r.src==='sayt'?'<small>O‘z sinflari</small>':G.map(g=>`<label><input type="checkbox" data-tqg="${r.tg}" value="${esc(g)}">${esc(g)}</label>`).join('')}</span><button class="bn3 bp3 bs3" data-tqa="${r.tg}" data-tqs="${r.src==='sayt'?1:''}">Tasdiqlash</button><button class="bn3 bg3 bs3" data-tqn="${r.tg}">Rad etish</button></div></div>`).join('')}</section>`}
const _adm6=V.admin;V.admin=a=>{const h=_adm6(a);return AK?.tok&&WHO?.admin?tq6()+h:h};
document.addEventListener('click',e=>{const t=e.target.closest('[data-tqa],[data-tqn]');if(!t)return;const tg=+(t.dataset.tqa||t.dataset.tqn);
 if(t.dataset.tqa){const groups=[...document.querySelectorAll(`[data-tqg="${tg}"]:checked`)].map(x=>x.value);if(!t.dataset.tqs&&!groups.length){toast('Avval guruhni belgilang');return}
  aapi('tch.approve',{tg,groups}).then(r=>{toast(r.ok?'Ustoz qo‘shildi':'Xato: '+(r.err||''));TQ6=null;route()});return}
 aapi('tch.reject',{tg}).then(()=>{TQ6=null;route()})});
