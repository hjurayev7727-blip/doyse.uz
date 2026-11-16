/* ---------- 10.11 (28-poll, 17–19-savol): amaliyot. Imtihon simulyatsiyasi (#/sim), Avtopilot (dashboard tepasida), yozma kazus (#/yozma/<id>).
   Savollar — DOYSE banki (/api?action=oyin), baho — server (web.kz.baho, AI). Brauzerda faqat qoralama va chala simulyatsiya saqlanadi. ---------- */
const QZ3={};
function qz3(k){const g=(TPK[k]?.games||[]).find(x=>x.type==='quiz');if(!g)return Promise.resolve([]);
 QZ3[k]=QZ3[k]||fetch(`/api?action=oyin&id=${encodeURIComponent(g.id)}`).then(r=>r.json()).then(x=>(x.items||[]).filter(i=>i.o&&i.o.length>=2&&i.o.length<=4)).catch(()=>[]);return QZ3[k]}
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{/* brauzer xotirasi yopiq */}};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- IMTIHON SIMULYATSIYASI ---------- */
const SIMP=[[10,15,1],[30,45,0],[50,75,0]];   // savol, daqiqa, bepul
let SM=lsGet('dy_sim'),SMF=OPENF[0]||'jh',SMT=0;
const simLeft=()=>Math.max(0,Math.round((SM.end-Date.now())/1000));
function simStart(fan,n,min){const T=fanTopics(fan);SM={fan,n,min,ld:1,q:[],a:[],fl:[],i:0};route();
 Promise.all(T.map(t=>qz3(t.k).then(L=>L.map(it=>({k:t.k,it}))))).then(R=>{const pool=shuf(R.flat());
  SM={fan,n:Math.min(n,pool.length),min,q:pool.slice(0,n),a:[],fl:[],i:0,end:Date.now()+min*60000};lsSet('dy_sim',SM);route()})}
function simSetup(){const F=(STATS.fans||[]).filter(f=>OPENF.indexOf(f.id)>=0),pr=prem3(),old=SM&&!SM.done&&SM.q?.length&&simLeft()>0?SM:null;
 return `<div class="v3 kz3 sm3">${sh3('Imtihon simulyatsiyasi','Haqiqiy imtihondek: taymer, javoblar oxirida','Mashq rejimida har javobdan keyin izoh chiqadi. Simulyatsiyada esa natija va xatolar tahlili faqat oxirida.')}`+
  `${old?`<div class="rz3"><div><b>Chala simulyatsiya</b><small>${old.a.filter(x=>x!=null).length}/${old.n} javob · ${mmss(simLeft())} qoldi</small></div><a class="bn3 bp3" href="#/sim/run">Davom ettirish${ic2(I3.go,16)}</a></div>`:''}`+
  `<h3 class="sl3">Fan</h3><div class="fch3">${F.map(f=>`<button data-smf="${f.id}" aria-pressed="${SMF===f.id}">${esc(f.n)}</button>`).join('')}</div>`+
  `<h3 class="sl3">Format</h3><div class="pr3 sp3g">${SIMP.map(([n,m,free])=>{const ok=free||pr;return `<button class="pc3 sx3b" data-sms="${n}:${m}"${ok?'':' data-lk3'}><b>${n} savol</b><strong>${m} daqiqa</strong><small>${free?'Bepul namuna':'Premium'}</small>${ok?'':ic2(I3.lock,16)}</button>`}).join('')}</div>`+
  `${simHist()}<p class="nt3">Mashq rejimi — <a href="#/kashf">Mashqlar</a> bo‘limida: har javobdan keyin izoh va modda.</p></div>`}
function simHist(){const H=lsGet('dy_simh')||[];if(!H.length)return '';
 return `<h3 class="sl3">Oxirgi natijalar</h3><ol class="hs3">${H.map(h=>`<li><b>${h.pc}%</b><span>${esc(fanN3(h.fan))} · ${h.ok}/${h.n}</span><small>${new Date(h.t).toLocaleDateString('uz')}</small></li>`).join('')}</ol>`}
function simRun(){if(!SM?.q?.length)return SM?.ld?`<div class="v3 kz3"><p class="nt3">Savollar tanlanmoqda…</p></div>`:simSetup();
 if(simLeft()<=0&&!SM.done)simFinish();if(SM.done)return simResult();
 const x=SM.q[SM.i],a=SM.a[SM.i];clearInterval(SMT);SMT=setInterval(simTick,1000);
 return `<div class="v3 kz3 sr3x"><div class="sb3"><b id="smt" aria-live="off">${mmss(simLeft())}</b><span>${SM.i+1} / ${SM.n}</span><button class="bn3 bg3 bs3" data-smend>Yakunlash</button></div>`+
  `<div class="sq3"><small>${esc(TPK[x.k]?.title||'')}</small><p>${esc(x.it.q)}</p><div class="so3">${x.it.o.map((o,j)=>`<button data-sma="${j}" aria-pressed="${a===j}"><i>${'ABCD'[j]}</i>${esc(o)}</button>`).join('')}</div></div>`+
  `<div class="sn3x"><button class="bn3 bg3 bs3" data-smg="-1"${SM.i?'':' disabled'}>‹ Oldingi</button><button class="bn3 bg3 bs3" data-smfl aria-pressed="${!!SM.fl[SM.i]}">${SM.fl[SM.i]?'Belgilangan':'Belgilash'}</button><button class="bn3 bp3 bs3" data-smg="1"${SM.i<SM.n-1?'':' disabled'}>Keyingi ›</button></div>`+
  `<div class="sg3" aria-label="Savollar">${SM.q.map((_,j)=>`<button data-smi="${j}" class="${SM.a[j]!=null?'an':''}${SM.fl[j]?' fl':''}${j===SM.i?' cur':''}">${j+1}</button>`).join('')}</div></div>`}
function simTick(){const t=document.getElementById('smt');if(!t||!SM||SM.done){clearInterval(SMT);return}const l=simLeft();t.textContent=mmss(l);t.classList.toggle('lw',l<300);if(!l){simFinish();route()}}
function simFinish(){clearInterval(SMT);const by={};let ok=0;for(const [j,x] of SM.q.entries()){const r=SM.a[j]===x.it.c;ok+=r;by[x.k]=by[x.k]||[0,0];by[x.k][0]+=r;by[x.k][1]++}
 SM.done=1;SM.ok=ok;SM.by=by;SM.used=Math.min(SM.min*60,SM.min*60-simLeft());lsSet('dy_sim',SM);
 resSave('sim',SM.fan,SM.n,ok);const H=lsGet('dy_simh')||[];H.unshift({fan:SM.fan,n:SM.n,ok,pc:Math.round(ok/SM.n*100),by,t:Date.now()});lsSet('dy_simh',H.slice(0,5))}
let SMX=0;
function simResult(){const pc=Math.round(SM.ok/SM.n*100),B=Object.entries(SM.by).map(([k,[o,n]])=>[k,o,n,Math.round(o/n*100)]).sort((a,b)=>a[3]-b[3]),weak=B.filter(b=>b[3]<60);
 const L=SM.q.map((x,j)=>[x,j]).filter(([x,j])=>!SMX||SM.a[j]!==x.it.c);
 return `<div class="v3 kz3 rs3x2"><div class="sc3r"><span class="dy3r">${XD(pc>=70?'golib':pc>=40?'togri':'hechqisi',110,null,1)}</span><div><span class="k3">Natija</span><h1>${pc}%</h1><p>${SM.ok} / ${SM.n} to‘g‘ri · ${mmss(SM.used)} sarflandi</p></div></div>`+
  `<section class="ks3"><div class="kt3"><h2>Mavzular bo‘yicha</h2></div>${B.map(([k,o,n,p])=>`<div class="tb3"><a href="#/konspekt/${k}">${esc(TPK[k]?.title||k)}</a><i><i style="width:${p}%"></i></i><b>${o}/${n}</b></div>`).join('')}</section>`+
  `${weak.length?`<section class="ks3"><div class="kt3"><h2>Avtopilot tavsiyasi</h2><small>60% dan past mavzular</small></div><div class="wk3">${weak.slice(0,3).map(([k])=>`<a href="#/darslar/m/${k}">${esc(TPK[k]?.title||k)}${ic2(I3.go,15)}</a>`).join('')}</div></section>`:''}`+
  `<section class="ks3"><div class="kt3"><h2>Javoblarni ko‘rib chiqish</h2><div class="al3"><button data-smx="0" aria-pressed="${!SMX}">Hammasi</button><button data-smx="1" aria-pressed="${!!SMX}">Faqat xatolar</button></div></div>`+
  `${L.map(([x,j])=>{const a=SM.a[j],r=a===x.it.c;return `<div class="rv3 ${r?'ok':'no'}"><b>${j+1}</b><div><p>${esc(x.it.q)}</p><small>${a==null?'Javob berilmagan':`Sizning javob: ${esc(x.it.o[a])}`}${r?'':` · To‘g‘ri: <strong>${esc(x.it.o[x.it.c])}</strong>`}</small>${x.it.e?`<em>${esc(x.it.e)}</em>`:''}</div></div>`}).join('')}</section>`+
  `<div class="ct3">${bt3('#/sim','Yangi simulyatsiya')}</div></div>`}
V.sim=a=>a?.[1]==='run'?simRun():simSetup();
document.addEventListener('click',e=>{const t=e.target.closest('[data-smf],[data-sms],[data-sma],[data-smg],[data-smi],[data-smfl],[data-smend],[data-smx]');if(!t)return;const d=t.dataset;
 if(d.smf){SMF=d.smf;route();return}
 if(d.sms){if(t.hasAttribute('data-lk3')){location.hash='#/narx';return}const [n,m]=d.sms.split(':').map(Number);location.hash='#/sim/run';simStart(SMF,n,m);return}
 if(d.smx!=null){SMX=+d.smx;route();return}
 if(!SM||SM.done)return;
 if(d.sma!=null)SM.a[SM.i]=+d.sma;else if(d.smg)SM.i=Math.max(0,Math.min(SM.n-1,SM.i+ +d.smg));else if(d.smi!=null)SM.i=+d.smi;else if(t.hasAttribute('data-smfl'))SM.fl[SM.i]=!SM.fl[SM.i];
 else if(t.hasAttribute('data-smend')){const left=SM.n-SM.a.filter(x=>x!=null).length;if(left){uiAsk(`${left} ta savolga javob berilmagan. Sinov yakunlansinmi?`,{ok:'Yakunlash'}).then(y=>{if(y)simFinish()});return}simFinish()}
 lsSet('dy_sim',SM);route()});
addEventListener('hashchange',()=>{if(!/^#\/sim\/run/.test(location.hash))clearInterval(SMT)});

/* ---------- AVTOPILOT: dashboard tepasida «Bugungi mashqing» ---------- */
function autoPick(){const h=(lsGet('dy_simh')||[])[0],open=TP.filter(t=>OPENF.indexOf(t.fan)>=0);
 if(h){const w=Object.entries(h.by).map(([k,[o,n]])=>[k,o/n,o,n]).filter(x=>x[1]<.6&&TPK[x[0]]).sort((a,b)=>a[1]-b[1])[0];if(w)return [TPK[w[0]],`Oxirgi simulyatsiyada ${w[2]}/${w[3]} — eng zaif mavzu`]}
 const st=open.map(t=>[t,tpProg(t)]).filter(([,p])=>p[0]&&p[0]<p[1]).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1])[0];
 if(st)return [st[0],`Boshlangan, ${Math.round(st[1][0]/st[1][1]*100)}% bajarilgan`];
 const t=nextTopic();return t?[t,'Navbatdagi mavzu']:null}
function auto3(){const p=autoPick();if(!p)return '';const [t,why]=p;
 return `<section class="ap3 rv2"><span class="ai3">${ic2(I3.bolt,20)}</span><div><small>Avtopilot · bugungi mashqing</small><b>${esc(t.title)}</b><p>${esc(why)}</p></div><div class="ab3"><a class="bn3 bp3" href="#/darslar/m/${t.k}">Boshlash${ic2(I3.go,16)}</a><a class="bn3 bg3" href="#/konspekt/${t.k}">Konspekt</a></div></section>`}
const _dash3=dash2;dash2=()=>_dash3().replace('<div class="dq2">',`${auto3()}<div class="dq2">`);

/* ---------- YOZMA KAZUS: masala → qoida → qo'llash → xulosa, 30 daqiqa, AI baho + namuna; VIP — ustoz ---------- */
const YP=[['masala','Masala','Qanday huquqiy savol hal qilinishi kerak?'],['qoida','Qoida','Qaysi modda va qism qo‘llanadi? Uning shartlari.'],['qollash','Qo‘llash','Qoidani faktlarga qo‘llang: har zarbani alohida.'],['xulosa','Xulosa','Yakuniy malaka va javobgarlik.']];
const YZ={};
const yDraft=k=>lsGet(`dy_yz_${k}`)||{a:{},t0:0};
function yLeft(d){return d.t0?Math.max(0,1800-Math.round((Date.now()-d.t0)/1000)):1800}
function yRes(k){const r=YZ[k];if(!r)return '';if(r.ld)return '<p class="nt3">Baholanmoqda…</p>';
 const E={prem:'AI baho — Premium va ustozlar uchun. Pastda namuna yechim bilan o‘zingiz solishtiring.',off:'AI baho hozir o‘chiq. Namuna yechim bilan solishtiring.',limit:'Kunlik limit: 5 ta baho. Ertaga yana urinib ko‘ring.',short:'Javob juda qisqa — har qismga kamida bir-ikki gap yozing.',budget:'Bu oy AI byudjeti tugadi. Namuna bilan solishtiring.',auth:'Baho olish uchun kiring.'};
 if(r.err)return `<div class="ye3">${XD('oylayapti',56)}<p>${esc(E[r.err]||'Baholab bo‘lmadi. Keyinroq urinib ko‘ring.')}</p>${r.err==='auth'?'<button class="bn3 bp3 bs3" data-login>Kirish</button>':''}</div>`;
 return `<section class="yr3"><div class="sc3r"><span class="dy3r">${XD(r.jami>=70?'golib':'togri',90,null,1)}</span><div><span class="k3">AI baho</span><h1>${r.jami}<small>/100</small></h1><p>${esc(r.umumiy)}</p></div></div>`+
  `${r.parts.map(p=>`<div class="yp3"><div class="tb3"><b>${YP.find(x=>x[0]===p.k)?.[1]}</b><i><i style="width:${p.ball*4}%"></i></i><b>${p.ball}/25</b></div><p>${esc(p.izoh)}</p></div>`).join('')}</section>`}
function yozma3(k){const K=KZ3[k];if(!K)return `<div class="v3 kz3"><p>Kazus topilmadi. <a href="#/kazus">Kazuslarga qaytish</a></p></div>`;const d=yDraft(k),l=yLeft(d),sent=!!YZ[k]&&!YZ[k].ld;
 return `<div class="v3 kz3 yz3" data-yz3="${k}"><nav class="bc3"><a href="#/kazus/${k}">${esc(K.title)}</a><span>/</span><b>Yozma javob</b></nav>`+
  `<header class="kh3"><h1>Yozma kazus</h1><p>Masala → qoida → qo‘llash → xulosa · 30 daqiqa · AI baho va namuna yechim</p></header>`+
  `<section class="cc3 fb3"><div class="kt3"><h2>Kazus</h2><b class="yt3${l<300?' lw':''}" id="yzt">${d.t0?mmss(l):'30:00'}</b></div><p class="rd3">${esc(K.sec[0].t)} J.E. ning harakatlarini huquqiy baholang.</p></section>`+
  `${YP.map(([f,n,h])=>`<label class="yf3"><b>${n}</b><small>${h}</small><textarea data-yzf="${f}" rows="${f==='qollash'?7:4}" ${l||!d.t0?'':'readonly'}>${esc(d.a[f]||'')}</textarea></label>`).join('')}`+
  `<div class="ct3"><button class="bn3 bp3" data-yzs${YZ[k]?.ld?' disabled':''}>Baholash${ic2(I3.go,16)}</button><button class="bn3 bg3" data-yzn>Namuna yechimni ko‘rish</button></div>`+
  `<p class="nt3">VIP${VIPN3()?` (${fmt2(VIPN3())} so‘m / 30 kun)`:''}: haftasiga 3 ta yozma kazusni ustoz shaxsan baholaydi va ball qayerda yo‘qolganini izohlaydi — tez orada.</p>${yRes(k)}`+
  `${sent||YZ[`${k}:n`]?`<section class="ks3"><div class="kt3"><h2>Namuna yechim</h2></div>${K.sec.slice(1).map(s=>`<h3 class="sl3">${s.h}</h3><p class="rd3">${esc(s.t)}</p>`).join('')}</section>`:''}</div>`}
V.yozma=a=>yozma3(a?.[1]||'');
let YZT=0;
function yTick(){const w=document.querySelector('[data-yz3]'),t=document.getElementById('yzt');if(!w||!t){clearInterval(YZT);return}const d=yDraft(w.dataset.yz3),l=yLeft(d);t.textContent=mmss(l);t.classList.toggle('lw',l<300);
 if(!l){clearInterval(YZT);for(const x of w.querySelectorAll('textarea'))x.readOnly=true}}
document.addEventListener('input',e=>{const f=e.target.dataset?.yzf;if(!f)return;const k=e.target.closest('[data-yz3]').dataset.yz3,d=yDraft(k);if(!d.t0){d.t0=Date.now();clearInterval(YZT);YZT=setInterval(yTick,1000)}d.a[f]=e.target.value;lsSet(`dy_yz_${k}`,d)});
document.addEventListener('click',e=>{const w=e.target.closest('[data-yz3]');if(!w)return;const k=w.dataset.yz3;
 if(e.target.closest('[data-yzn]')){YZ[`${k}:n`]=1;route();return}
 if(!e.target.closest('[data-yzs]'))return;
 if(guest||!SES){YZ[k]={err:'auth'};route();return}
 YZ[k]={ld:1};route();api({a:'web.kz.baho',token:SES,kz:k,jv:yDraft(k).a}).then(r=>{YZ[k]=r.ok?r:{err:r.err||'ai'};clearInterval(YZT);route()})});
addEventListener('hashchange',()=>{if(/^#\/yozma\//.test(location.hash)){const k=location.hash.split('/')[2],d=yDraft(k);clearInterval(YZT);if(d.t0)YZT=setInterval(yTick,1000)}else clearInterval(YZT)});
