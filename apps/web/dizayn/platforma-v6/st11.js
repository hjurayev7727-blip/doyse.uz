/* ---------- 11.11 kech (4-poll, Figma «Premium v3»): bento kataklar, «Tez kunda» bitta qator, progress chizig'i.
   Sahifalar st10 da chiziladi; bu qatlam chizilgan DOM ustida ishlaydi — mantiq va havolalar o'zgarmaydi. ---------- */
/* katta kartalar: [sahifa|katak nomi] → [rang, yangi nom, izoh] */
const BG11={'t8|Bugun':['cream','Bugungi reja','Kun testi, kunning ishi va serial 1 joyda.'],'t8|Aqlli mashq':['ink','','Zaif mavzularingizdan boshlaymiz.'],
 't8|Kazuslar':['','','Haqiqiy ishlar, har javob tagida kodeks moddasi.'],'t8|Duel':['','','Kursdoshingiz bilan bir xil savollarda bellashamiz.'],
 'ab9|Kunlik test':['ink','','Bugungi savollar tayyor.'],
 'u8|Seminar':['ink','','Doska, QR va jurnal 1 oynada.'],'u8|Konstruktor':['','','O‘z savollaringizdan mashq yig‘amiz.']};
/* c ustunni k ta katakka teng bo'ladi; qoldiq oxirgisiga */
const span11=(row,c)=>row.forEach((t,i)=>{const b=Math.floor(c/row.length),s=i===row.length-1?c-b*(row.length-1):b;t.style.setProperty('--sp',s);if(s>2)t.classList.add('md11')});
function nums11(g,T){g.classList.add('nums11');for(const t of T){const b=t.querySelector('b'),m=/^(\d+)-variant/.exec(b?.textContent||'');if(!m)continue;t.classList.add('nm11');b.textContent=m[1];b.insertAdjacentHTML('afterend','<small>variant</small>')}}
/* telefon: 3 ta bir qatorda; oxirgi qator to'lmasa kengayadi */
function tel11(sm){const n=sm.length;
 if(n<=4)sm.forEach((t,i)=>{t.classList.add(n%2&&i===n-1?'fl11':'hf11')});
 else if(n%3===1)sm[n-1].classList.add('fl11');
 else if(n%3===2)for(const t of sm.slice(-2))t.classList.add('hf11')}
function bento11(g,pc){const T=[...g.children].filter(e=>e.classList.contains('t9'));if(!T.length||g.dataset.b11)return;g.dataset.b11=1;
 if(g.closest('#s9-var'))return nums11(g,T);
 const big=[],sm=[];
 for(const t of T){const b=t.querySelector('b'),c=BG11[`${pc}|${b?.textContent}`];if(!c){sm.push(t);continue}
  t.classList.add('bg11');if(c[0])t.classList.add(c[0]);if(c[1])b.textContent=c[1];b.insertAdjacentHTML('afterend',`<small>${c[2]}</small><i class="ar11">${ic2(I3.go,20)}</i>`);big.push(t)}
 for(const t of big.slice().reverse())g.prepend(t);
 const n=sm.length,c=12-4*big.length;
 if(!big.length){if(n<6){g.classList.add('row11');span11(sm,12);for(const t of sm)t.classList.add('md11')}}
 else if(n&&n<c){const k=Math.ceil(n/2);span11(sm.slice(0,k),c);if(n>k)span11(sm.slice(k),c);else sm[0].classList.add('tl11')}
 tel11(sm)}
/* yopiq fanlar alohida xira karta emas — bitta qator (Ekspert kurslari kartada qoladi: yo'nalish filtri ular ustida ishlaydi) */
const more11=off=>`<p class="cm11">${ic2(I3.key,16)}<b>Yana ${off.length} ta fan tez kunda</b><span>${off.map(e=>esc(e.querySelector('b')?.textContent||'')).join(' · ')}</span></p>`;
function soon11(r){
 for(const g of r.querySelectorAll('.fg8')){const off=[...g.querySelectorAll(':scope>.fk8.off')];if(!off.length||!g.querySelector(':scope>.fk8:not(.off)'))continue;
  g.insertAdjacentHTML('afterend',more11(off));for(const e of off)e.remove()}}
function bar11(r){const s=r.querySelector('.hr10 small');if(!s||r.querySelector('.pb11'))return;
 const a=/(\d+)% bajarilgan/.exec(s.textContent),b=/(\d+) darsdan (\d+) tasi/.exec(s.textContent),p=a?+a[1]:b?Math.round(b[2]/b[1]*100):0;
 if(p)s.parentNode.insertAdjacentHTML('beforeend',`<i class="pb11" style="--p:${Math.min(p,100)}%"></i>`)}
function prem11(){const r=$('vw')?.firstElementChild;if(!r)return;const S=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean),pc=S.length===1||S[0]==='talaba'?{talaba:'t8',abituriyent:'ab9',ustoz:'u8'}[S[0]]||'':'';
 if(r.classList.contains('p10'))for(const g of r.querySelectorAll('.g9'))bento11(g,pc);
 soon11(r);bar11(r)}
const _rt11=route;route=(...a)=>{_rt11(...a);prem11()};
/* Bosh: sarlavha bitta serif jumla (katta «DOYSE» yozuvi logoda bor) */
/* Bosh hero: to'liq kenglikdagi fon video (abituriyent → talaba → ustoz → yurist, 15 s), ustida bitta jumla va bitta tugma. Hero doim qorong'i — matn videoda o'qilsin */
/* Tejamkor rejim (Save-Data) yoki «harakatni kamaytirish»da video yuklanmaydi — faqat poster (1,7 MB tejaladi) */
const lite11=()=>RM8.matches||!!navigator.connection?.saveData;
hero3=()=>`<section class="hr3 hb11"><video class="bv11" muted loop playsinline preload="none" poster="/sayt/hero11.jpg" aria-hidden="true"${lite11()?'':' autoplay><source src="/sayt/hero11'+(innerWidth<700?'-m':'')+'.mp4" type="video/mp4"'}></video>`+
 `<div class="hx3"><h1 class="rv2 hd4"><em>Doyse.uz — abituriyent, talaba, ustoz va ekspert yuristlar uchun yagona huquqiy ta’lim platformasi</em></h1><div class="ct3 rv2">${bt3('#/daraja','Bepul boshlash')}</div></div></section>`;
