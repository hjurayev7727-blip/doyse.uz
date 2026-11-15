/* ---------- v19 (351–362): bosh sahifa — jonli ish hero‘da, fanlar, o‘yinlar, jonli raqamlar va skroll hikoya.
   Ma'lumot: caseHtml/CQ (v10), TP, STATS (mavjud). ---------- */
const FOLD='<path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z"/>';
function nextTopic(){return TP.filter(t=>OPENF.indexOf(t.fan)>=0).find(t=>!topicDone(t))||TP[0]}
function hero19(){const fly=[[6,12,46,-10,0],[44,80,30,14,3],[90,18,38,-6,6],[72,66,24,20,2],[26,86,28,8,8]].map(([x,y,s,r,d])=>
  `<svg width="${s}" height="${s}" viewBox="0 0 58 50" style="left:${x}%;top:${y}%;--r:${r}deg;animation-delay:-${d}s" fill="#fff">${FOLD}</svg>`).join('');
 const t=nextTopic(),go=!guest&&MEOK&&t?`<a class="pill hc19" href="#/darslar/m/${t.k}">Davom etish: ${esc(t.title)} →</a>`:'';
 return `<section class="h19"><div class="fly19" aria-hidden="true">${fly}</div><div class="hw19"><div class="ht19"><span class="k19">Huquqiy ta'lim platformasi</span>`+
  `<h1>Huquqiy bilimni amaliy holatlar orqali mustahkamlang</h1><p class="ld19">${guest?'Har bir doyse — real huquqiy vaziyat, aniq savol va me’yoriy asos. Sinab ko‘ring:':'Bugungi holat tahlili tayyor.'}</p>${go||'<div class="rl19"><a class="pill" href="#/daraja">Men talabaman</a><a class="ghost" href="#/creator">Men ustozman</a></div>'}${caseHtml()}</div>`+
  `<div class="st19" id="st19"><span class="bb19" id="bb19">Qani, qaysi javob? 🤔</span><span id="ms19">${XD('salom',420,null,1)}</span></div></div></section>`}
function nums19(){const N=STATS.n||{},op=(STATS.fans||[]).filter(f=>f.st==='open').length,dz=TP.filter(t=>OPENF.indexOf(t.fan)>=0).length,A=[];
 if(N.talaba)A.push([N.talaba,'talaba o‘qimoqda']);if(N.javob)A.push([N.javob,'javob berilgan']);if(dz)A.push([dz,`ochiq doyse, ${op} fan`]);const mq=TP.filter(t=>OPENF.indexOf(t.fan)>=0).reduce((a,t)=>a+t.games.length,0);if(mq)A.push([mq,'mashq']);
 return A.length>1?`<section class="s19"><div class="nm19">${A.map(([v,l])=>`<div class="rv19"><b data-n19="${v}">0</b><span>${l}</span></div>`).join('')}</div></section>`:''}
function fans19(){const F=STATS.fans||[],op=F.filter(f=>f.st==='open'),sn=F.filter(f=>f.st!=='open');
 return `<section class="s19"><h2 class="rv19">Fanlar</h2><p class="sb19 rv19">Fanni bosing — mavzular ochiladi.</p><div class="ac19">${op.map(f=>{const L=fanTopics(f.id),p=fanProg(f.id);
  return `<details><summary><span class="ic19" style="background:${fanColor(f.id)}">${fanIcon(f.id,22)}</span><span>${esc(f.n)}<small>${L.length} ta doyse${p[0]?` · ${p[0]} yakunlangan`:''}</small></span></summary><ol class="dc19">${L.map(t=>`<li><a href="#/darslar/m/${t.k}">${esc(t.title)}</a></li>`).join('')}</ol><a class="ghost" href="#/doyse" data-df="${f.id}">Fan sahifasi →</a></details>`}).join('')}`+
  (sn.length?`<details class="sn19"><summary><span class="ic19" style="background:#A6A198">${fanIcon('xoh',22)}</span><span>Yana ${sn.length} fan<em>Tez kunda</em><small>${sn.map(f=>esc(f.n)).join(', ')}</small></span></summary></details>`:'')+'</div></section>'}
function games19(){const ty=Object.keys(BK18).filter(mixOn);if(!ty.length)return '';
 return `<section class="s19"><h2 class="rv19">Mashqlar</h2><p class="sb19 rv19">Turini tanlang, keyin mavzularni belgilang.</p><div class="gt19">${ty.map(t=>`<a class="rv19" href="#/kashf/${t}" style="--c:${T[t][1]}">${IMG[t]?`<img src="${IMG[t]}" alt="" loading="lazy">`:''}<b>${T[t][0]}</b><small>Mavzu tanlab boshlash</small></a>`).join('')}</div></section>`}
// hero ostida: kod maydoni (darsJoin — v18) va uch bo‘lim kartasi
function join19(){return `<section class="jn19"><b>Darsga qo‘shilish</b><span>Ustoz doskada ko‘rsatgan kod</span>${joinBox()}</section>`}
function secs19(){return `<section class="s19"><div class="mr18">${[['#/dars','Dars','Seminar, fanlar va mashqlar'],['#/kurs','Kurs','Akademiya — amaliy kurslar'],['#/aplus','A+','Milliy sertifikat tayyorlovi']].map(([u,n,d])=>`<a class="glass8" href="${u}"><b>${n}</b><small>${d}</small></a>`).join('')}</div></section>`}
/* jonli ish → Doysecha munosabati (v10 tinglovchisidan keyin ishlaydi, CQ.a allaqachon yozilgan) */
document.addEventListener('click',e=>{if(!e.target.closest('[data-cq]')||!CQ||(CQ.a==null&&CQ.h==null))return;const hn=CQ.a==null,ok=CQ.a===CQ.it.c,m=document.getElementById('ms19'),b=document.getElementById('bb19');
 if(m)m.innerHTML=XD(hn?'oylayapti':ok?'togri':'hechqisi',420,null,1);if(b){b.textContent=hn?'Shoshilmang — ishoraga qarang 👀':ok?'Barakalla! To‘ppa-to‘g‘ri 🎉':'Hechqisi — asosini o‘qing 👇';b.style.animation='none';void b.offsetWidth;b.style.animation=''}},true);
let IO19=null;
function fx19(){const v=document.querySelector('.v19');if(!v)return;IO19?.disconnect();
 IO19=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){x.target.classList.add('in');IO19.unobserve(x.target)}},{threshold:.12});for(const e of v.querySelectorAll('.rv19'))IO19.observe(e)}
/* ---------- 364–366: daraja testi → shaxsiy reja; kirgan talabaga mahorat ---------- */
const planGet=()=>{try{return JSON.parse(sget('dy_plan')||'null')}catch{return null}};
function mastery19(){if(guest||!MEOK)return '';const F=(STATS.fans||[]).filter(f=>f.st==='open');
 return `<div class="ms19"><h3>Mahoratingiz</h3>${F.map(f=>{const p=fanProg(f.id),pc=p[1]?Math.round(p[0]/p[1]*100):0;return `<div class="mr19"><span>${esc(f.n)}</span><b>${pc}%</b><i><s style="width:${pc}%;background:${fanColor(f.id)}"></s></i></div>`}).join('')}<div class="mr19"><span>Aniqlik</span><b>${ME.acc||0}%</b><i><s style="width:${ME.acc||0}%"></s></i></div></div>`}
let DR=null;
function drStart(fan){DR={fan,q:[],i:0,ok:[],ld:1};const T=fanTopics(fan),n=Math.min(5,T.length),pick=Array.from({length:n},(_,j)=>T[Math.floor(j*T.length/n)]);
 Promise.all(pick.map(t=>{const g=(t.games||[]).find(x=>x.type==='quiz')||t.games?.[0];return g?fetch(`/api?action=oyin&id=${encodeURIComponent(g.id)}`).then(r=>r.json()).then(x=>{const L=(x.items||[]).filter(i=>i.o&&i.o.length>=2&&i.o.length<=4);return L.length?{t,it:L[Math.floor(Math.random()*L.length)]}:null}).catch(()=>null):null}))
  .then(R=>{if(!DR||DR.fan!==fan)return;DR.q=R.filter(Boolean);DR.ld=0;route()})}
function drFinish(){const bad=DR.q.filter((_,j)=>!DR.ok[j]).map(x=>x.t),rest=fanTopics(DR.fan).filter(t=>!topicDone(t)&&bad.indexOf(t)<0),k=[...bad,...rest].slice(0,3).map(t=>t.k);
 sset('dy_plan',JSON.stringify({fan:DR.fan,k,s:DR.ok.filter(Boolean).length,n:DR.q.length}));resSave('daraja',DR.fan,DR.q.length,DR.ok.filter(Boolean).length)}
V.daraja=()=>{const F=(STATS.fans||[]).filter(f=>f.st==='open'),Z=(STATS.fans||[]).filter(f=>f.st!=='open');   // 14.11 (5-poll): banki yo'q fan — «Tez kunda» + xabar (st12 data-bell12)
 if(!DR)return `<div class="dr19"><span class="k19">Daraja testi</span><h1>Qaysi fandan tekshiramiz?</h1><p class="sb19">5 ta savol, har biri boshqa mavzudan. Natijaga qarab shaxsiy reja tuziladi.</p><div class="df19">${F.map(f=>`<button class="dfb19" data-dr="${f.id}"><span class="ic19" style="background:${fanColor(f.id)}">${fanIcon(f.id,22)}</span>${esc(f.n)}</button>`).join('')}${Z.map(f=>{const w=bell12().includes(f.id);return `<button class="dfb19 sz19" data-bell12="${f.id}"${w?' disabled':''}><span class="ic19" style="background:#A6A198">${fanIcon(f.id,22)}</span>${esc(f.n)}<small class="fb12">${w?'Ochilganda xabar beramiz':'Tez kunda · ochilganda xabar bering'}</small></button>`}).join('')}</div></div>`;
 if(DR.ld)return `<div class="ld9">${XD('oylayapti',110,null,1)}<p>Savollar tayyorlanmoqda…</p></div>`;
 if(!DR.q.length){DR=null;return `<div class="ld9">${XD('hechqisi',110)}<p>Savollarni yuklab bo‘lmadi. Qayta urinib ko‘ring.</p><a class="pill" href="#/daraja">Qayta</a></div>`}
 if(DR.i>=DR.q.length){const P=planGet(),L=(P?.k||[]).map(k=>TP.find(t=>t.k===k)).filter(Boolean),s=DR.ok.filter(Boolean).length;
  return `<div class="dr19">${XD(s>=4?'golib':s>=2?'salom':'hechqisi',150,null,1)}<span class="k19">Natija: ${s} / ${DR.q.length}</span><h1>${s>=4?'Zo‘r daraja!':s>=2?'Yaxshi boshlanish.':'Hammasi oldinda.'} Rejangiz tayyor.</h1><ol class="pl19">${L.map(t=>`<li><a href="#/darslar/m/${t.k}"><b>${esc(t.title)}</b><span>Boshlash →</span></a></li>`).join('')}</ol><div class="rl19"><a class="pill" href="${L[0]?`#/darslar/m/${L[0].k}`:'#/doyse'}">Birinchi mavzuni boshlash</a><button class="ghost" data-drx>Boshqa fan</button></div>${guest?'<div class="gi9 gs8"><p>Natija va reja saqlanishi uchun kiring — keyingi safar shu joydan davom etasiz.</p><button class="bn3 bp3" data-login>Telegram bilan kirish</button></div>':''}</div>`}
 const {t,it}=DR.q[DR.i],a=DR.a;
 return `<div class="dr19"><div class="dp19"><i style="width:${DR.i/DR.q.length*100}%"></i></div><span class="k19">${DR.i+1} / ${DR.q.length} · ${esc(t.title)}</span><h2>${esc(it.q)}</h2><div class="do19">${it.o.map((o,j)=>`<button data-dra="${j}"${a!=null?' disabled':''} class="${a==null?'':j===it.c?'c':j===a?'w':''}"><b>${'ABCD'[j]}</b>${esc(o)}</button>`).join('')}</div>${a!=null?`<p class="de19">${esc(it.e||'')}</p><button class="pill" data-drn>${DR.i+1<DR.q.length?'Keyingi savol':'Natijani ko‘rish'}</button>`:''}</div>`};
document.addEventListener('click',e=>{const f=e.target.closest('[data-dr]'),a=e.target.closest('[data-dra]');
 if(f){drStart(f.dataset.dr);route();return}
 if(a&&DR&&DR.a==null){DR.a=+a.dataset.dra;DR.ok[DR.i]=DR.a===DR.q[DR.i].it.c;route();return}
 if(e.target.closest('[data-drn]')&&DR){DR.i++;DR.a=null;if(DR.i>=DR.q.length)drFinish();route();return}
 if(e.target.closest('[data-drx]')){DR=null;route()}});
/* ---------- 368–371: doyse sahifasi — bosqichlar, qisqa konspekt (bosilsa to‘liq), rangli mashq kartalari, keyingi doyse ---------- */
const PAST=['t1','t2','t3','t4'];
// biome-ignore lint/correctness/noUnusedVariables: real.js dagi lessonPage ni almashtiradi (oxirgi e'lon ishlaydi)
function lessonPage(k){const t=TPK[k];if(!t)return '<p class="sub2">Doyse topilmadi.</p>';CUR={fan:t.fan,t:t.t};const q=t.games.find(g=>g.type==='quiz');
 if(q)fetch(`/api?action=oyin&id=${q.id}`).then(r=>r.json()).then(x=>{const u=document.getElementById('kons');if(u&&x.items)u.innerHTML=x.items.filter(y=>y.e&&y.e.length>40&&!/^(Bu|U|Ular|Ushbu|Shu)\s/.test(y.e)).sort((a,b)=>(b.s?1:0)-(a.s?1:0)).slice(0,7).map(y=>`<li>${esc(y.e)}${y.s?`<cite>Manba: ${esc(y.s)}</cite>`:''}</li>`).join('')}).catch(()=>{});
 const done=t.games.filter(g=>MYRES[g.id]),pc=Math.round(done.length/Math.max(1,t.games.length)*100),L=TP.filter(x=>x.fan===t.fan),ix=L.indexOf(t),nx=L[ix+1],c=fanColor(t.fan),all=done.length===t.games.length&&t.games.length;
 const st=(n,l,s,on)=>`<li class="${s}${on?' on':''}"><em>${s==='ok'?'✓':n}</em><span>${l}</span></li>`;
 let h=`<div class="bc" style="margin-bottom:12px"><a href="#/doyse">Doyselar</a> / ${esc(FANS[t.fan][0])}</div>`+
  `<section class="lp19" style="--c:${c}"><img src="${cov(t.fan,t.t)}" alt=""><div class="lpx19"><small>DOYSE № ${String(ix+1).padStart(2,'0')} · ${esc(FANS[t.fan][0])}</small><h1>${esc(t.title)}</h1>`+
  `<ol class="stp19">${st(1,'Notes','ok')}${st(2,`Mashq · ${done.length}/${t.games.length}`,all?'ok':'',!all)}${st(3,'Natija',all?'ok':'')}</ol><span class="lb19"><i style="width:${pc}%"></i></span></div>`+
  (t.games[0]?`<button class="pill" data-play="${(t.games.find(g=>!MYRES[g.id])||t.games[0]).id}">${lu('play',14)}${all?'Qayta mashq':done.length?'Davom etish':'Mashqni boshlash'}</button>`:'')+'</section>';
 h+=`<section class="kn19"><div class="kh19"><h2>Notes</h2>${say18('Avval o‘qing — 2 daqiqa, keyin mashq oson.','oylayapti')}</div><ul class="kons" id="kons"><li>Yuklanmoqda…</li></ul><button class="ghost kx19" data-kx>Hammasini ko‘rish</button></section>`;
 h+=slides19(t);
 h+=`<section class="mq19"><h2>Mashqlar <small>${t.games.length} ta</small></h2><div class="mg19">${t.games.map((g,i)=>{const b=myBest(g);
  return `<button class="mk19 ${PAST[i%4]}" data-play="${g.id}"><span class="ti">${I[g.type]||''}</span><b>${esc(T[g.type][0])}</b><small>${g.n+NL[g.type]}</small>${b?`<span class="rs19${b.p>=80?' ok':''}">${b.p}%</span>`:'<span class="rs19 no">Boshlash →</span>'}</button>`}).join('')}</div></section>`;
 if(all)h+=`<div class="dn19">${XD('golib',90,null,1)}<div><b>Doyse yakunlandi!</b><p>Barcha mashqlar bajarildi.${nx?' Keyingisiga o‘tamiz.':''}</p></div></div>`;
 if(nx)h+=`<a class="nx19" href="#/darslar/m/${nx.k}" style="--c:${c}"><small>Keyingi doyse</small><b>${esc(nx.title)}</b><span>→</span></a>`;
 return h}
document.addEventListener('click',e=>{const b=e.target.closest('[data-kx]');if(!b)return;b.previousElementSibling.classList.toggle('all');b.textContent=b.previousElementSibling.classList.contains('all')?'Yig‘ish':'Hammasini ko‘rish'});
/* ---------- 372–375: profil — iliq sarlavha, rangli plitkalar, 12 haftalik faollik, mahorat; qolgani bosilganda ochiladi ---------- */
let PRES=null;
function presLoad(){if(PRES||!SES)return;PRES=[];api({a:'web.me',token:SES}).then(w=>{PRES=w.res||[];if(/^#\/profil/.test(location.hash))route()})}
function heat19(){if(!PRES)return '';const day=864e5,now=new Date(),end=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()),start=end-(7*12-1)*day,C={};
 for(const r of PRES){const d=Math.floor(r.t/day)*day;if(d>=start)C[d]=(C[d]||0)+1}
 let cells='';for(let d=start;d<=end;d+=day){const n=C[d]||0;cells+=`<i class="h${n>=4?3:n>=2?2:n?1:0}" title="${new Date(d).toLocaleDateString('uz')}: ${n} mashq"></i>`}
 const act=Object.keys(C).length;return `<section class="ht19x"><h2>Faollik <small>so‘nggi 12 hafta · ${act} faol kun</small></h2><div class="hm19">${cells}</div><p class="hl19">Kam <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i> Ko‘p</p></section>`}
const _pf19=V.profil;V.profil=a=>{if(guest||!MEOK)return _pf19(a);presLoad();if(typeof apLoad==='function')apLoad();if(!WHO&&typeof whoLoad==='function'&&!V._wl8){V._wl8=1;whoLoad()}
 const r=rankOf(ME.xp),i=RANKS.indexOf(r),nx=RANKS[i+1],pc=nx?Math.round((ME.xp-r[3])/(nx[3]-r[3])*100):100,t=nextTopic(),R=Object.keys(MYRES).map(id=>[BY[id],MYRES[id]]).filter(x=>x[0]);
 let h=`<section class="pf19"><div class="pfa19">${av(ME.name)}</div><div class="pfx19"><h1>${esc(ME.name)}</h1>${badges8()}<div class="lg19"><b>${r[2]} ${r[1]} liga</b><span>${fmt(ME.xp)} XP${nx?` · ${nx[1]}gacha ${fmt(nx[3]-ME.xp)} XP`:''}</span><i><s style="width:${pc}%"></s></i></div></div><span class="pfm19">${XD(ME.streak?'golib':'salom',150,null,1)}</span></section>`;
 h+=hub19();
 h+=`<div class="tg19">${[['t3',`🔥 ${ME.streak}`,'kunlik seriya'],['t1',fmt(ME.xp),'XP tajriba'],['t2',fmt(ME.coin),'coin'],['t4',`${ME.acc}%`,'aniqlik']].map(([c,v,l])=>`<div class="${c}"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
 h+=`<div class="pg19">${heat19()}<section class="s19x"><div class="pn19">${mastery19()}<div class="nxp19"><small>Keyingi mashq</small>${t?`<b>${esc(t.title)}</b><a class="pill" href="#/darslar/m/${t.k}">Boshlash</a>`:'<b>Hammasi yakunlangan!</b>'}<a class="ghost" href="#/daraja">Daraja testi</a></div></div></section></div>`;
 h+=`<div class="ac19 pfac19"><details><summary>Natijalarim<small>${R.length} ta mashq</small></summary><div class="rl19x">${R.map(([g,m])=>`<div><span><b>${esc(g.title)}</b><small>${esc(T[g.type]?T[g.type][0]:'')} · ${esc((FANS[g.fan]||[''])[0])}</small></span><em>${m.ok}/${m.n}</em></div>`).join('')||'<p class="sub2">Hali natija yo‘q.</p>'}</div></details>`+
  `<details><summary>Ligalar<small>${r[1]} → ${nx?nx[1]:'eng yuqori'}</small></summary><div class="lgs19">${RANKS.map((x,j)=>`<div class="${j===i?'on':''}"><b>${x[2]}</b><span>${x[1]}</span><small>${fmt(x[3])} XP dan</small></div>`).join('')}</div></details>`+
  `<details><summary>Mashqlarim<small>O‘z mashqlaringizni yarating</small></summary><div class="rl19"><a class="pill" href="#/yarat">Mashq yaratish</a><a class="ghost" href="#/creator">Mashqlarim</a></div></details></div>`;
 h+=`<div class="rl19 pfb19"><a class="pill" href="https://t.me/doyse_uz_bot/app">Telegram ilovasi</a><button class="ghost" data-logout>Chiqish</button></div>`;
 return h};
/* ---------- Profil = bitta bo‘lim, uch tab: Men · Reyting · Boshqaruv (faqat server tasdiqlagan admin). Tema — faqat shu yerda. ---------- */
function ptabs19(k){if(!guest&&!WHO&&typeof whoLoad==='function'&&!V._wl8){V._wl8=1;whoLoad()}
 const tb=(id,go,n)=>`<button role="tab" data-go="${go}" aria-selected="${k===id}">${n}</button>`;
 return `<div class="stabs" role="tablist">${tb('profil','#/profil','Men')}${tb('reyting','#/reyting','Reyting')}${WHO?.admin?tb('admin','#/admin','Boshqaruv'):''}</div>`}
const TEMA19='<div class="set19"><span>Ko‘rinish</span><button class="ghost" data-theme>Yorug‘ / tungi tema</button></div>';
for(const k of ['profil','reyting','admin']){const f=V[k];V[k]=a=>{if(k==='admin'&&!guest&&WHO&&!WHO.admin)return V.profil(a);
 return ptabs19(k)+f(a)+(k==='profil'?TEMA19:'')}}
/* ---------- 382–384: Slides — ma'ruza taqdimoti sayt ichida (PDF→webp, Telegram webview PDF ochmaydi) ---------- */
let SLX=null,SLI=0;
function slLoad(){if(SLX)return;SLX={};fetch('/slides/index.json').then(r=>r.json()).then(x=>{SLX=x;if(/^#\/darslar\/m\//.test(location.hash))route()}).catch(()=>{})}
function slSrc(k,i){return `/slides/${k}/${String(i).padStart(2,'0')}.webp`}
function slides19(t){slLoad();const k=`${t.fan}-${t.t}`,n=SLX?.[k];if(!n)return '';SLI=1;
 return `<section class="sl19" data-sk="${k}" data-sn="${n}"><div class="kh19"><h2>Slides <small>${n} ta slayd</small></h2></div>`+
  `<div class="sv19"><img src="${slSrc(k,1)}" alt="Slayd 1" id="slimg"><button class="sb19p" data-sl="-1" aria-label="Oldingi">‹</button><button class="sb19n" data-sl="1" aria-label="Keyingi">›</button><button class="sf19" data-slf aria-label="To‘liq ekran">⛶</button></div>`+
  `<div class="sc19x"><span id="slno">1 / ${n}</span><input type="range" min="1" max="${n}" value="1" id="slr" aria-label="Slayd"></div></section>`}
function slGo(d,abs){const s=document.querySelector('.sl19');if(!s)return;const n=+s.dataset.sn,k=s.dataset.sk;SLI=Math.min(n,Math.max(1,abs||SLI+d));
 document.getElementById('slimg').src=slSrc(k,SLI);document.getElementById('slno').textContent=`${SLI} / ${n}`;document.getElementById('slr').value=SLI;if(SLI<n)new Image().src=slSrc(k,SLI+1)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(b){slGo(+b.dataset.sl);return}
 if(e.target.closest('[data-slf]')){const v=document.querySelector('.sv19');v.classList.toggle('fs');if(v.classList.contains('fs'))v.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()}});
document.addEventListener('input',e=>{if(e.target.id==='slr')slGo(0,+e.target.value)});
addEventListener('keydown',e=>{if(!document.querySelector('.sl19')||/input|textarea/i.test(e.target.tagName))return;if(e.key==='ArrowRight')slGo(1);if(e.key==='ArrowLeft')slGo(-1)});
let SX=0;addEventListener('touchstart',e=>{if(e.target.closest('.sv19'))SX=e.touches[0].clientX},{passive:true});
addEventListener('touchend',e=>{if(!e.target.closest('.sv19')||!SX)return;const dx=e.changedTouches[0].clientX-SX;if(Math.abs(dx)>40)slGo(dx<0?1:-1);SX=0},{passive:true});
/* ---------- 385–386: skroll hikoya (papka ochilib, uch varaq chiqadi) va sanaluvchi raqamlar ---------- */
function story19(){const S=[['Fabula','Ishning holatlari: kim, qachon, qanday harakat qildi.'],['Huquqiy masala','Aniq savol: qilmish qanday baholanadi?'],['Me’yoriy asos','Modda, sharh va to‘g‘ri javobning asoslanishi.']];
 return `<section class="sy19" id="sy19"><div class="sk19"><div><h2>Har bir doyse — uch qatlamli tahlil</h2><div class="sq19">${S.map(([b,p],i)=>`<div data-i="${i}"><em>${i+1}</em><b>${b}</b><span>${p}</span></div>`).join('')}</div></div>`+
  `<div class="fd19" id="fd19"><span class="fb19"></span><div class="pp19 q3"><small>3 · Me’yoriy asos</small><b>JK 169-moddasi — o‘g‘irlik</b>Boshqa shaxsning mulkini yashirin talon-taroj qilish.</div>`+
  `<div class="pp19 q2"><small>2 · Huquqiy masala</small><b>Qilmish qanday baholanadi?</b>O‘g‘irlikmi yoki talonchilikmi?</div><div class="pp19 q1"><small>1 · Fabula</small><b>Do‘kondagi voqea</b>Fuqaro A. sotuvchi ko‘rmagan paytda telefonni cho‘ntagiga solib chiqib ketdi.</div><span class="ff19"></span></div></div></section>`}
function story19Tick(){const st=document.getElementById('sy19');if(!st)return;const r=st.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-innerHeight))),f=document.getElementById('fd19');
 f.style.setProperty('--o',Math.min(1,p*4));f.querySelectorAll('.pp19').forEach((x,i)=>{const j=x.classList.contains("q1")?0:x.classList.contains("q2")?1:2;x.style.setProperty('--k',Math.min(1,Math.max(0,(p-.12-j*.26)/.22)))});
 const a=Math.min(2,Math.floor(Math.max(0,p-.08)/.3));for(const d of st.querySelectorAll('.sq19 div'))d.classList.toggle('on',+d.dataset.i===a)}
addEventListener('scroll',story19Tick,{passive:true});
function count19(el){const n=+el.dataset.n19,t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/1200);el.textContent=Math.round(n*(1-(1-k)**3)).toLocaleString('uz');if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
const CO19=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){count19(x.target);CO19.unobserve(x.target)}},{threshold:.5});
new MutationObserver(()=>{for(const b of document.querySelectorAll('[data-n19]:not([data-c19])')){b.dataset.c19=1;CO19.observe(b)}story19Tick()}).observe(document.body,{childList:true,subtree:true});
/* ---------- 387: yagona tizim saytda — Profil ID (nusxalash) + «Mening loyihalarim» (DOYSE, A+ Huquq, Ilmiy agent) ---------- */
let HUB;
const PL19=[['aplus','A+ Huquq','Milliy sertifikatga tayyorlov','A+','#373530','https://t.me/aplushuquq_bot?startapp=src_doyse'],['ilmiy','Ilmiy agent','Maqola, dissertatsiya, patent','IA','#55514A','https://t.me/ilmiyagentbot?startapp=src_doyse']];
function hub19(){if(HUB===undefined){HUB=null;api({a:'web.hub',token:SES}).then(r=>{HUB=r?.hub||false;if(/^#\/profil/.test(location.hash))route()}).catch(()=>{HUB=false})}
 const no=HUB?.profile_no??AP?.profile_no,code=no!=null?hjno(no):'',by={};for(const a of HUB?.apps||[])by[a.app]=a;
 const row=(n,d,ic,c,st,u)=>`<a class="lp19r" href="${u}" target="_blank" rel="noopener"><span class="li19" style="background:${c}">${ic}</span><span><b>${n}</b><small>${d}</small></span><em>${st}</em></a>`;
 return (code?`<button class="id19" data-cid="${code}"><span>Profil ID</span><b>${code}</b><small>nusxalash</small></button>`:'')+
  (HUB?`<div class="ac19 pj19"><h3>Mening loyihalarim</h3>${row('DOYSE','Siz shu yerdasiz','D','#E2A300','Shu ilova','#/')}${PL19.map(([k,n,d,ic,c,u])=>{const m=by[k];return row(n,m?.premium?'Premium':m?'Ulangan':'Hali kirmagansiz',ic,c,m?.premium?'Premium':'Ochish',u)}).join('')}</div>`:'')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cid]');if(!b)return;try{navigator.clipboard.writeText(b.dataset.cid).then(()=>{const s=b.querySelector('small');s.textContent='nusxalandi ✓';setTimeout(()=>{s.textContent='nusxalash'},1500)})}catch{}});
document.addEventListener('click',e=>{if(e.target.closest('[data-logout]'))HUB=undefined},true);
// huquqiy hujjatlar havolasi — Mini App'da footer yo'q, Profil oxiri yagona doimiy joy
const _pfL=V.profil;V.profil=a=>`${_pfL(a)}<p class="sub2" style="margin:28px 0 8px;text-align:center;font-size:13px"><a href="/maxfiylik">Maxfiylik siyosati</a> · <a href="/shartlar">Foydalanish shartlari</a></p>`;
/* ---------- 10.11: akkaunt menyusi (Linear/Vercel andozasi) — avatar: Profil · Admin · Tema · Chiqish; tepadagi menyuda «Profil» yo'q ---------- */
const THM19=[['light','Kun'],['dark','Tun'],['auto','Qurilma']];
const thmNow19=()=>{let s=null;try{s=localStorage.getItem('dy_theme')}catch(e){}return s===null?'auto':s==='light'?'light':'dark'};
const thmSet19=m=>{const h=document.documentElement;try{m==='auto'?localStorage.removeItem('dy_theme'):localStorage.setItem('dy_theme',m==='light'?'light':'')}catch(e){}
 h.dataset.theme=(m==='light'||(m==='auto'&&!matchMedia('(prefers-color-scheme: dark)').matches))?'light':''};
const accMenu19=()=>`<div class="acc19m" role="menu"><div class="acc19h"><b>${esc(ME.name||'Foydalanuvchi')}</b><small>${ME.staff?(WHO?.admin?'Admin':'O‘qituvchi'):'Talaba'}</small></div>`+
 `<a role="menuitem" href="#/profil">Profil</a>${WHO?.admin?'<a role="menuitem" href="#/admin">Admin panel</a>':''}`+
 `<div class="acc19t" role="group" aria-label="Tema"><span>Tema</span><div>${THM19.map(([k,n])=>`<button data-thm="${k}" aria-pressed="${thmNow19()===k}">${n}</button>`).join('')}</div></div>`+
 `<button role="menuitem" class="acc19x" data-logout>Chiqish</button></div>`;
const _top19=top2;top2=()=>{_top19();const a=$('tbr')?.querySelector('a[href="#/profil"]');if(a)a.outerHTML=`<div class="acc19"><button class="acc19b" data-acc aria-haspopup="menu" aria-expanded="false" aria-label="Akkaunt menyusi">${av(ME.name||'D')}</button></div>`};
const accClose19=()=>{const w=document.querySelector('.acc19');if(!w)return;w.querySelector('.acc19m')?.remove();w.querySelector('[data-acc]')?.setAttribute('aria-expanded','false')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-acc]');
 if(b){e.stopPropagation();const w=b.parentNode;if(w.querySelector('.acc19m'))return accClose19();w.insertAdjacentHTML('beforeend',accMenu19());b.setAttribute('aria-expanded','true');return}
 const t=e.target.closest('[data-thm]');if(t){thmSet19(t.dataset.thm);for(const x of document.querySelectorAll('[data-thm]'))x.setAttribute('aria-pressed',String(x===t));return}
 if(!e.target.closest('.acc19m')||e.target.closest('a'))accClose19()});
addEventListener('keydown',e=>{if(e.key==='Escape')accClose19()});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(thmNow19()==='auto')thmSet19('auto')});
