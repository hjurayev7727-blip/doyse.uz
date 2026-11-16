/* ---------- 11.11 (prod UX tahlili, egasi qarori): Bosh — hammaga bitta (mehmon landingi); rol = bo'lim, tablarsiz, hamma funksiya bitta sahifada
   ketma-ket ko'rinadi, pullisiga «Premium» qulfi. Kritik tuzatishlar: imtihon tasdig'i, javobsiz urinishlar, 404, scroll animatsiyasi, Ustoz hisobi.
   Yuklanish skeleti, yagona tanlov ro'yxati (native <select> o'rniga), fokus, kontrast, footer bosish maydoni. Oldingi qatlamlar o'zgarmaydi. ---------- */

/* ----- 1. BOSH: kirgan-kirmagan farqsiz, platforma yutug'i + foydalanish + fanlar ----- */
const home9=()=>{if(!TP.length)return `<div class="v2 v3">${promo3()}${hero3()}</div>`;
 return `<div class="v2 v3">${promo3()}${hero3()}${src3()}${free3()}${fans2()}${games19()}${price3()}${cta3()}${foot2()}</div>`};
V.home=()=>{setTimeout(fx2,0);return home9()};   // 12.11 28-poll: «Siz kimsiz?» onboarding'i olib tashlandi

/* ----- 2. ROL SAHIFASI = bitta sahifa, bo'limlar ketma-ket (tab yo'q) ----- */
const lock9=()=>`<span class="lk9">${ic2(I3.key,13)}Premium</span>`;
const sec9=(id,h,body,more)=>`<section class="sb4x s9" id="s9-${id}"><div class="kt3"><h2>${h}</h2>${more||''}</div>${body}</section>`;
// tile: bepul — oddiy havola; pullik va Premium yo'q — o'sha sahifaga olib boradi, lekin qulf belgisi bilan (u yerda to'lov tugmasi bor)
const t9=(u,i,n,p,paid)=>`<a class="t9 gs8${paid&&!prem3()?' pl9':''}" href="${u}"><span>${ic2(i,20)}</span><b>${n}</b>${paid&&!prem3()?lock9():''}</a>`.replace('<a ',p?`<a title="${p}" `:'<a ');   // 8-poll: izoh ko'rinmaydi, title'da qoladi
const grid9=L=>`<div class="g9">${L.join('')}</div>`;
const page9=(cls,_k,h,body)=>{setTimeout(fx2,0);return `<div class="v2 v3 rp4 ${cls}"><header class="rh4"><h1>${h}</h1></header>${body}${foot2()}</div>`};
const needIn9='<div class="gb9"><button class="bn3 bp3" data-login>Boshlaymiz</button><a class="bn3 bg3" href="#/daraja">5 savolli testni sinab ko‘ramiz</a></div>';   // 14.11 (24-poll 5): mehmon avval 5 savolli testni yechadi; 14.11 (3-poll): to'siq yozuvi yo'q — «Boshlaymiz» kirish oynasini ochadi

// Abituriyent — A+ Mini App'ning hamma bo'limi bir sahifada
V.abituriyent=()=>{if(!guest&&!AP)apWait5();
 const S=guest?[['bugun','Bugun',bugun5()]]:[['bugun','Bugun',bugun5()],['mashq','Mashq qilamiz',mashqAll5()],['takror','Xatolarga qaytamiz',takror5()],
  ['natija','Natijangiz',natijaAll5()],['dars','Guruhda o‘qiymiz',_ap5(['aplus','dars'])],['premium',prem3()?'Premium':'Premium · barcha variantlar',premium5()]];
 const G=guest?sec9('imk','Ichkarida',grid9([t9('#/abituriyent',I3.tm,'10 ta variant','Rasmiy format, 75 ball',1),t9('#/abituriyent',I3.bolt,'Blits va kunlik test','Har kuni bepul'),
  t9('#/abituriyent',I3.mq,'Mavzu mashqlari','Qonunlar va darsliklar bo‘yicha'),t9('#/abituriyent',I3.ok,'Takrorlash','Xato qilingan savollar'),t9('#/abituriyent',I3.fan,'Reyting va musobaqa','Haftalik liga'),
  t9('#/abituriyent',I3.sem,'Guruh darslari','Ustoz bilan, jadval bo‘yicha',1),t9('#/abituriyent',I3.doc,'AI tushuntirish','Har savol tagida',1)])+needIn9):'';
 const Y=sec9('yana','Yana',grid9([t9('#/aplus-klub',I3.key,'Premium klub','Ustoz maslahati, yopiq musobaqa',1),t9('#/savollar-bank',I3.mq,'Savollar banki','Mavzu bo‘yicha'),t9('#/xabarlar',I3.doc,'Xabarlar','Muddat va natijalar'),t9('#/yordam',I3.ok,'Yordam','Savol-javob')]));
 return page9('ab9','',!guest&&AP?.days_left!=null?`Sertifikatgacha ${AP.days_left} kun`:'Milliy sertifikatga tayyorlanamiz',S.map(([i,h,b])=>sec9(i,h,b.replace(/<h1\b/g,'<h2').replace(/<\/h1>/g,'</h2>'))).join('').replace(/<span>Imtihongacha \d+ kun<\/span>/,'')+G+Y)};   // ichki sahifa sarlavhasi — bitta h1 qoladi
// eski manzillar (#/aplus/mashq, …) — o'sha bo'limga aylantiriladi
const AL9={mashq:'mashq',sim:'mashq',musobaqa:'mashq',takrorlash:'takror',reyting:'natija',natijalar:'natija',premium:'premium',dars:'dars'};
let GO9='';
// 11.11 tun (Maket v2): Abituriyent — markaz, ichki sahifalar (#/aplus/mashq, …) yana alohida ochiladi

// Talaba — fanlar, mashq, o'qish, seminar bir sahifada
// tablar olib tashlandi: ichki sahifalar sarlavhasidagi «Talaba»/«Abituriyent» — orqaga havola (CSS: .tb8,.ab5 yashirin)

// Ekspert — «Tez kunda» yig'ilmaydi, hammasi ko'rinadi
const _ek9=V.ekspert;V.ekspert=a=>_ek9(a).replace(/<header class="rh4"><h1>Ekspert<\/h1><\/header>/,'').replace(/<details class="ak-more">/g,'<details class="ak-more" open>');
const _akd9=V.akademiya;V.akademiya=a=>_akd9(a).replace(/<details class="ak-more">/g,'<details class="ak-more" open>');

// Ustoz — hisob aniq: bepul chegara faqat o'z sinflariga, universitet guruhlari alohida sanaladi
const _us9=V.ustoz;V.ustoz=a=>{let h=_us9(a);const R=US7||{},G=typeof grps8==='function'?grps8():[];
 if(R.lim&&!a?.[1]){const on=(R.cls||[]).filter(c=>c.on);
  h=h.replace(`${on.length} / ${R.lim.cls} sinf · ${on.reduce((s,c)=>s+c.n,0)} / ${R.lim.stud} talaba`,`O‘z sinflaringiz: ${on.length} / ${R.lim.cls} (bepul chegara)${G.length?` · Universitet guruhlari: ${G.length}`:''}`)}
 return h};

/* ----- 3. KRITIK: imtihon tasdiqsiz boshlanmasin (variant / tasodifiy sinov — taymerli, 90 daqiqa) ----- */
let OK9=null;
addEventListener('click',e=>{const t=e.target.closest('[data-apvar],[data-apgo="mock.random"]');if(!t||t===OK9)return;   // window capture: aplus.js document-capture tinglovchisidan oldin
 e.preventDefault();e.stopImmediatePropagation();const v=t.dataset.apvar;
 mdl(`<h3>${v?`${v}-variantni boshlaymizmi?`:'Tasodifiy sinovni boshlaymizmi?'}</h3><p class="sub2">55 savol, 1 soat 30 daqiqa. Taymer darhol ishga tushadi va to‘xtamaydi — chiqib ketsangiz ham vaqt ketaveradi.</p>`+
  `<div class="acts2" style="margin-top:16px"><button class="ghost" data-close>Keyinroq</button><button class="bn3 bp3" data-ok9>Boshlash</button></div>`);
 OK9=t},true);
addEventListener('click',e=>{if(e.target.closest('[data-ok9]')&&OK9){const v=OK9.dataset.apvar;closeAll();   // eski tugma qayta chizilgan bo'lishi mumkin — DOMdagi joriysini bosamiz
  const t=document.querySelector(v?`[data-apvar="${v}"]`:'[data-apgo="mock.random"]');OK9=t;t?.click();OK9=null}else if(e.target.closest('[data-close]'))OK9=null},true);   // modal o'z bosishini document'gacha yetkazmaydi

/* ----- 4. KRITIK: javobsiz (tashlab ketilgan) urinishlar natijalar ichida aralashmasin ----- */
const _nt9=natija5;natija5=()=>{const R=APX.results;if(!R?.history)return _nt9();const all=R.history,empty=all.filter(x=>!(x.correct_count>0)&&!(x.scaled_score>0));
 R.history=all.filter(x=>!empty.includes(x));const h=_nt9();R.history=all;
 return empty.length?h+`<details class="em9"><summary>Javobsiz urinishlar (${empty.length})</summary><p class="nt3">Boshlangan, lekin birorta to‘g‘ri javob berilmagan sinovlar. Ballingiz va zaif mavzular hisobiga kirmaydi.</p><ol class="hs5">${empty.map(x=>`<li><a href="#/aplus/a/${x.id}"><span>${MD5[x.mode]||'Mashq'}</span><small>${fmtD5(x.finished_at||x.started_at)}</small><b>—</b></a></li>`).join('')}</ol></details>`:h};

/* ----- 5. KRITIK: noma'lum manzil — 404, jim Bosh emas ----- */
V.narxlar=()=>{location.replace('#/narx');return ''};
const nf9=()=>`<div class="v3 kz3 nf9">${XD('oylayapti',120,null,1)}<h1>Bunday sahifa yo‘q</h1><p>Havola eskirgan yoki xato yozilgan.</p><div class="ct3">${bt3('#/','Bosh sahifa')}${bt3('#/talaba','Fanlar','g')}</div></div>`;
const _rt9b=route;route=(...a)=>{const k=location.hash.replace(/^#\/?/,'').split('/')[0];
 if(k&&!V[k]&&k!=='o'){$('vw').innerHTML=nf9();scrollTo(0,0);return}
 const prev=document.documentElement.dataset.r9;document.documentElement.dataset.r9=location.hash.split('?')[0];
 _rt9b(...a);
 if(GO9){const id=GO9;GO9='';requestAnimationFrame(()=>document.getElementById(`s9-${id}`)?.scrollIntoView({block:'start'}))}
 else if(prev!==document.documentElement.dataset.r9&&!/^#\/(kashf|reyting|my|sinf)/.test(location.hash))scrollTo(0,0)};   // sahifa almashsa — tepadan (sarlavha sticky header ostida qolmasin)

/* ----- 6. «Yuklanmoqda…» — matn emas, skelet ----- */
function sk9(){const v=$('vw');if(!v)return;for(const e of v.querySelectorAll('p,div,span'))if(e.children.length===0&&e.textContent.trim()==='Yuklanmoqda…'&&!e.closest('.sk9')){e.classList.add('sk9');e.setAttribute('aria-busy','true');e.innerHTML='<i></i><i></i><i></i><span class="sr9">Yuklanmoqda</span>'}}

/* ----- 7. Yagona tanlov ro'yxati: native <select> (TG Android'da ochilmaydi) o'rniga hamma joyda bir xil pastki oyna ----- */
function sel9(){for(const s of document.querySelectorAll('#vw select:not([data-s9]),.mdl select:not([data-s9])')){s.dataset.s9=1;s.classList.add('sh9');
 const b=document.createElement('button');b.type='button';b.className='sl9';b.setAttribute('aria-haspopup','listbox');b.textContent=s.options[s.selectedIndex]?.text||'Tanlang';
 s.addEventListener('change',()=>{b.textContent=s.options[s.selectedIndex]?.text||'Tanlang'});s.after(b);
 b.onclick=()=>{const ov=document.createElement('div');ov.className='so9';ov.innerHTML=`<div class="sp9" role="listbox" aria-label="Tanlang">${[...s.options].map((o,i)=>`<button type="button" role="option" data-i="${i}" aria-selected="${i===s.selectedIndex}"${o.disabled?' disabled':''}>${esc(o.text)}</button>`).join('')}</div>`;
  ov.onclick=e=>{const o=e.target.closest('[data-i]');if(o){s.selectedIndex=+o.dataset.i;s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}))}if(o||e.target===ov)ov.remove()};
  document.body.append(ov);ov.querySelector('[aria-selected="true"]')?.focus()}}}
/* ----- 8. 8-poll 11.11: sahifa sarlavhasini takrorlaydigan yorliq/sarlavhalar yashiriladi; sarlavhalardagi emoji olinadi (🔥 qoladi) ----- */
const EM9=/(?!\u{1F525})[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]\uFE0F?\s*/gu,nm9=t=>t.toLowerCase().replace(EM9,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// emoji → saytning chiziqli ikonkasi (8-poll, 8). Natija ekrani va savol matniga tegilmaydi.
const EI9=[[/🕵/u,'case'],[/[⚖🏛📜]/u,'doc'],[/[🤝👥👫]/u,'fan'],[/[🧩🎮🃏]/u,'mq'],[/[⏱⏳⏰🕐]/u,'tm'],[/[🎬📺🎥]/u,'vid'],[/[⚡🚀]/u,'bolt'],[/[🏆🥇🎯✅🏅⭐🌟]/u,'ok'],[/[🔒🔑🎁🛒💎]/u,'key'],[/[📚📖📝📋📄📰]/u,'doc'],[/[🎓👨‍🏫]/u,'kurs']];
const ei9=t=>{const k=EI9.find(([r])=>r.test(t))?.[1];return k&&I3[k]?`<i class="ei9">${ic2(I3[k],16)}</i>`:''};
function dd9(){const v=$('vw'),h=v?.querySelector('h1');if(!h)return;const H=nm9(h.textContent);
 for(const e of v.querySelectorAll('h1,h2,h3,h4,.k3,.tg5,.sl3,summary,button,a.bn3,a.t9 b,[class*="mn"] b,[class*="mn"] small,[class*="mn"] em,[class*="mn"] span')){
  if(e.closest('[class*="rs"],[class*="res"],[class*="qz"],[class*="qq"],.chp'))continue;
  for(const n of [...e.childNodes])if(n.nodeType===3&&EM9.test(n.nodeValue)){EM9.lastIndex=0;const ic=e.querySelector(':scope>svg,:scope>.ei9,:scope>i>svg')?'':ei9(n.nodeValue);
   n.nodeValue=n.nodeValue.replace(EM9,'');if(ic)e.insertAdjacentHTML('afterbegin',ic)}
  if(e!==h&&!e.hidden&&H&&/^(H[1-4]|SPAN|P|DIV)$/.test(e.tagName)&&e.matches('h2,h3,h4,.k3,.tg5,.sl3')&&nm9(e.textContent)===H)e.hidden=true}}
new MutationObserver(()=>{sk9();sel9();dd9()}).observe(document.body,{childList:true,subtree:true});

/* yangi sahifalarda ham tepadagi rol tabi yonib tursin */
for(const k of ['bugun','kunlik','detektiv','serial','lenta','mashq-aqlli','mashq-blits','mashq-diag','mashq-xato','mashq-zaif','kartochka','mashq-imtihon','duel','musobaqa','nishonlar','sertifikat','taklif','dokon','arena','vazifa','nazorat','soya','reyting'])RLMAP4[k]='tal';
for(const k of ['aplus-klub','savollar-bank','xabarlar','yordam'])RLMAP4[k]='abt';
delete RLMAP4.sertifikat;   // 16.11 audit: guvohnoma tekshiruvi — hech bir bo'lim emas, «Fanlar» tabi yonmaydi
