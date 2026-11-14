/* ---------- 10.11 (20-poll): Bosh v2 — mehmonga landing, kirganga dashboard. Etalon: Brilliant (interaktiv) + Linear (sayqal).
   Hero: to'liq kenglik + seminar videosi; Doysecha — hamroh; «uch qatlam» bloki yo'q; fanlar — rangli kartalar; footer — to'liq.
   Ma'lumot: caseHtml/CQ (v10), TP/STATS/OPENF, fanTopics/fanProg/fanColor/fanIcon/joinBox (v18), nextTopic/games19 (v19). ---------- */
const VID2='/sayt/seminar.mp4';
const ic2=(d,s=18)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I2={ok:'<path d="m5 12 5 5 9-10"/>',go:'<path d="M5 12h14M13 6l6 6-6 6"/>',sem:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 fan:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',mq:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5"/>',
 kurs:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',ap:'<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'};
const fmt2=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');

function hero2(){
 return `<section class="hb2"><video class="hv2" autoplay muted loop playsinline preload="metadata" poster="/sayt/seminar.webp" aria-hidden="true"><source src="${VID2}" type="video/mp4"></video><div class="hs2" aria-hidden="true"></div>`+
  `<div class="hw2"><div class="ht2"><span class="k2 rv2">Huquqiy ta’lim platformasi</span><h1 class="rv2">Huquqni <em>real ishlarda</em> o‘rganing</h1>`+
  `<p class="ld2 rv2">Har bir doyse — haqiqiy vaziyat, aniq savol va kodeks moddasi. Seminarda jamoa bo‘lib, uyda o‘zingiz.</p>`+
  `<div class="ct2 rv2"><a class="b2 p" href="#/daraja">Bepul boshlash ${ic2(I2.go,16)}</a><a class="b2 g gl2" href="#/creator">Ustozlar uchun</a></div>`+
  `<ul class="pr2 rv2"><li>${ic2(I2.ok,15)}Har javob — kodeks moddasi bilan</li><li>${ic2(I2.ok,15)}Matnlar lex.uz asosida</li><li>${ic2(I2.ok,15)}Sayt va Telegramda bitta profil</li></ul></div>`+
  `<div class="hq2 rv2"><div class="dx2"><span class="bb19" id="bb19">Qani, qaysi javob? 🤔</span><span class="ms2" id="ms19">${XD('salom',420,null,1)}</span></div>${caseHtml()}</div></div></section>`}

function nums2(){const N=STATS.n||{},dz=TP.filter(t=>OPENF.indexOf(t.fan)>=0),mq=dz.reduce((a,t)=>a+t.games.length,0),A=[];
 if(N.talaba)A.push([N.talaba,'talaba o‘qimoqda']);if(N.javob)A.push([N.javob,'javob berilgan']);if(dz.length)A.push([dz.length,'ochiq doyse']);if(mq)A.push([mq,'mashq']);
 return A.length>1?`<section class="sc2"><div class="nm2 gl2 rv2">${A.map(([v,l])=>`<div><b data-n2="${v}">0</b><span>${l}</span></div>`).join('')}</div></section>`:''}

function secs2(){return `<section class="sc2"><div class="sg2">${[['#/dars','Dars','Seminar, fanlar va mashqlar',I2.sem,'#F5B400'],['#/kurs','Kurs','Akademiya — amaliy kurslar',I2.kurs,'#3B82F6'],['#/aplus','A+','Milliy sertifikat tayyorlovi',I2.ap,'#A855F7']]
 .map(([u,n,d,i,c])=>`<a class="sk2 gl2 tl2 rv2" href="${u}" style="--c:${c}"><span class="si2">${ic2(i,22)}</span><b>${n}</b><small>${d}</small><span class="ar2">${ic2(I2.go,16)}</span></a>`).join('')}</div></section>`}

function fans2(){const F=STATS.fans||[];if(!F.length)return '';
 return `<section class="sc2"><div class="sh2 rv2"><div><h2>Fanlar</h2><p>Har fanning o‘z savollar banki va mavzulari bor.</p></div><a href="#/doyse">Hammasi ${ic2(I2.go,15)}</a></div><div class="fg2">${F.map(f=>{const on=f.st==='open',L=fanTopics(f.id),p=fanProg(f.id),pc=p[1]?Math.round(p[0]/p[1]*100):0;
  return `<a class="fc2 gl2 tl2 rv2${on?'':' soon'}" ${on?`href="#/doyse" data-df="${f.id}"`:'aria-disabled="true" tabindex="-1"'} style="--c:${fanColor(f.id)}"><span class="fi2">${fanIcon(f.id,24)}</span><b>${esc(f.n)}</b><small>${on?`${L.length} ta doyse${p[0]?` · ${pc}%`:''}`:'Tez kunda'}</small>${on&&p[0]?`<i class="pb2"><i style="width:${pc}%"></i></i>`:''}</a>`}).join('')}</div></section>`}

function dash2(){const t=nextTopic(),nm=esc(ME.name||'');
 return `<section class="db2"><div class="dg2 rv2"><div><span class="k2">Bosh sahifa</span><h1>Salom${nm?`, ${nm}`:''}</h1></div>${MEOK?`<div class="dc2"><span class="gl2">Seriya: ${ME.streak||0} kun</span><span class="gl2">${fmt2(ME.xp)} XP</span></div>`:''}</div>`+
  `<div class="dq2"><a class="dk2 big gl2 tl2 rv2" href="${t?`#/darslar/m/${t.k}`:'#/doyse'}"><small>${ic2(I2.go,15)}Davom etish</small><b>${t?esc(t.title):'Fanni tanlang'}</b><span class="b2 p">Davom etish ${ic2(I2.go,16)}</span></a>`+
  `<div class="dk2 gl2 rv2"><small>${ic2(I2.sem,15)}Seminar</small><b>Darsga qo‘shilish</b>${joinBox()}</div>`+
  `<a class="dk2 gl2 tl2 rv2" href="#/doyse"><small>${ic2(I2.fan,15)}Fanlar</small><b>${OPENF.length} ta ochiq fan</b></a>`+
  `<a class="dk2 gl2 tl2 rv2" href="#/kashf"><small>${ic2(I2.mq,15)}Mashqlar</small><b>Turini tanlang</b></a></div></section>`}

function cta2(){return `<section class="sc2"><div class="cb2 rv2"><div><h2>Bugungi doyse tayyor</h2><p>Bir holat, bitta qaror — 5 daqiqa. Ro‘yxat Telegram bilan 1 bosishda.</p></div><a class="b2 p" href="#/daraja">Bepul boshlash ${ic2(I2.go,16)}</a></div></section>`}

function foot2(){const F=(STATS.fans||[]).filter(f=>f.st==='open');const col=(h,L)=>`<div><b>${h}</b>${L.map(([u,n])=>`<a href="${u}"${/^https/.test(u)?' target="_blank" rel="noopener"':''}>${n}</a>`).join('')}</div>`;
 return `<footer class="ft2"><div class="fw2"><div class="fb2"><a class="brand8" href="#/"><svg width="30" height="26" viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg><span class="wm18">Doyse</span></a><p>Huquq fanlari bo‘yicha real holatlar, seminar va imtihon tayyorlovi.</p></div>`+
  col('Bo‘limlar',[['#/','Bosh'],['#/dars','Dars'],['#/kurs','Kurs'],['#/aplus','A+']])+col('Fanlar',F.map(f=>['#/doyse',esc(f.n)]))+
  col('Yordam',[['/ustozlar','Ustozlar uchun'],['/talabalar','Talabalar uchun'],['/savollar','Savollar']])+
  col('Aloqa',[['https://t.me/doyse_uz_bot','Telegram bot'],['https://t.me/huquq_juraev','Kanal'],['/maxfiylik','Maxfiylik'],['/shartlar','Shartlar']])+
  `</div><div class="fl2"><span>© 2026 Sulton Juraev</span><span>Materiallar yuridik maslahat emas.</span></div></footer>`}

V.home=()=>{if(!TP.length)return `<div class="ld9">${XD('oylayapti',110,null,1)}<p>Doyselar ochilmoqda…</p></div>`;
 setTimeout(fx2,0);document.documentElement.classList.toggle('hb2on',!!guest);
 return `<div class="v2">${guest?hero2()+nums2()+secs2():dash2()}${fans2()}${games19()}${guest?cta2():''}${foot2()}</div>`};
addEventListener('hashchange',()=>{if(!/^#\/?$/.test(location.hash))document.documentElement.classList.remove('hb2on')});

/* menyu: «Kod bilan kirish» — doimiy tugma + oyna (joinBox — v18 tinglovchisi) */
const _sh2=shell;shell=()=>{_sh2();const r=$('tbr');if(!r||document.querySelector('[data-kod2]'))return;r.insertAdjacentHTML('beforebegin',`<button class="kd2" data-kod2>${ic2(I2.key,16)}<span>Kod bilan kirish</span></button>`)};
document.addEventListener('click',e=>{if(e.target.closest('[data-kod2]')){const o=document.createElement('div');o.className='km2';o.innerHTML=`<div class="kb2 gl2" role="dialog" aria-modal="true" aria-label="Darsga qo‘shilish"><button class="kx2" data-km2x aria-label="Yopish">${ic2(I2.x,18)}</button><h3>Darsga qo‘shilish</h3><p>Doskadagi kodni kiriting: 5 belgi yoki 6 raqam.</p>${joinBox()}</div>`;document.body.appendChild(o);setTimeout(()=>o.querySelector('input')?.focus(),40);return}
 const m=document.querySelector('.km2');if(m&&(e.target.closest('[data-km2x]')||e.target===m))m.remove()});
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.km2')?.remove()});

/* boy animatsiya: paydo bo'lish, sanagich, 3D egilish, video parallaks — reduced-motion'da o'chadi */
const RM2=matchMedia('(prefers-reduced-motion: reduce)');let IO2=null;
function cnt2(b){const to=+b.dataset.n2;if(RM2.matches){b.textContent=fmt2(to);return}const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1200),e=1-(1-k)**3;b.textContent=fmt2(Math.round(to*e));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function fx2(){const v=document.querySelector('.v2');if(!v)return;IO2?.disconnect();let i=0;
 IO2=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){x.target.style.setProperty('--d',`${(i++%8)*60}ms`);x.target.classList.add('in');for(const b of x.target.querySelectorAll('[data-n2]'))cnt2(b);IO2.unobserve(x.target)}},{threshold:.12});
 for(const e of v.querySelectorAll('.rv2'))IO2.observe(e)}
document.addEventListener('pointermove',e=>{if(RM2.matches||e.pointerType!=='mouse')return;const c=e.target.closest('.tl2');if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
 c.style.setProperty('--rx',`${(-y*8).toFixed(2)}deg`);c.style.setProperty('--ry',`${(x*10).toFixed(2)}deg`);c.style.setProperty('--gx',`${((x+.5)*100).toFixed(1)}%`);c.style.setProperty('--gy',`${((y+.5)*100).toFixed(1)}%`)},{passive:true});
document.addEventListener('pointerout',e=>{const c=e.target.closest?.('.tl2');if(c&&!c.contains(e.relatedTarget)){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}},{passive:true});
addEventListener('scroll',()=>{if(RM2.matches)return;const v=document.querySelector('.hv2');if(v)v.style.transform=`translate3d(0,${(scrollY*.35).toFixed(1)}px,0) scale(${(1.06+scrollY*.0002).toFixed(4)})`},{passive:true});
