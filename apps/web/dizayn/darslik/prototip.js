/* DOYSE prototipi — yangi ekranlar (docs/QARORLAR-QUIZ-NURPAY.md 23–29). PD — haqiqiy ma'lumot (prototip.mjs qo'yadi). */
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pSRC=s=>s?`<div class="src">(Manba: ${E(s)})</div>`:'';
const qsec=q=>Math.min(75,Math.max(15,Math.round((q.q.length+q.o.join('').length)/15+8+(q.h?15:0))));
const mix=q=>{const p=[0,1,2,3].slice(0,q.o.length).sort(()=>Math.random()-.5);return {...q,o:p.map(i=>q.o[i]),c:p.indexOf(q.c)}};
const TN=t=>(PD.top[t]||t);
const layer=h=>{$('#layer').innerHTML=h;$('#layer').classList.add('open');const b=$('#layer .qbody');if(b)b.scrollTop=0};
const lyClose=()=>$('#layer').classList.remove('open');

/* ---------- 1) savol yurgizgichi (mavzu testlari, NurPay boblari, seminar Quiz) ---------- */
let RS=null;
function runSet(set,label,o={}){RS={set:set.map(mix),i:0,ok:0,res:[],label,...o};rsQ()}
function rsQ(){const q=RS.set[RS.i];clearInterval(RS.tm);if(!q)return rsEnd();const sec=RS.live?qsec(q):0;
 layer(`<div class="qtop"><button class="qx pr" onclick="clearInterval(RS.tm);lyClose()">✕</button><div class="qdots">${RS.set.map((_,k)=>`<i class="${RS.res[k]===1?'ok':RS.res[k]===0?'bad':k===RS.i?'cur':''}"></i>`).join('')}</div><b class="dsp" style="font-size:15px">${sec?`⏱ <span id="rsT">${sec}</span>`:`${RS.i+1}/${RS.set.length}`}</b></div>
 <div class="timer"><i id="rsBar" style="transition:width ${sec||0}s linear;width:100%"></i></div>
 <div class="qbody"><div class="vin" style="--dir:1"><span class="chip ac">${RS.label}${sec?' · '+(RS.i+1)+'/'+RS.set.length:''}</span><div class="qcase">${E(q.q)}</div>
 ${q.o.map((x,k)=>`<button class="opt st" style="--i:${k+1}" onclick="rsA(${k})"><span class="k">${'ABCD'[k]}</span>${E(x)}</button>`).join('')}<div id="exp"></div></div></div>`);
 if(sec){requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$('#rsBar');if(b)b.style.width='0%'}));let left=sec;RS.tm=setInterval(()=>{left--;const t=$('#rsT');if(t)t.textContent=left;if(left<=0){clearInterval(RS.tm);rsA(-1)}},1000)}}
function rsA(k){const q=RS.set[RS.i];if(q._a!==undefined)return;q._a=k;clearInterval(RS.tm);const ok=k===q.c;RS.res[RS.i]=ok?1:0;if(ok)RS.ok++;
 const os=[...$('#layer').querySelectorAll('.opt')];os.forEach((b,j)=>{b.onclick=null;b.style.pointerEvents='none';b.classList.add(j===q.c?'ok':j===k?'bad':'dim')});
 const wait=RS.live?`<div class="t2" style="text-align:center;margin:10px 0 4px">⏳ 21/24 javob berdi · keyingi savolni ustoz ochadi</div>`:'';
 $('#exp').innerHTML=`<div class="exp"><div class="row" style="gap:8px;margin-bottom:6px"><span style="font-size:18px">${ok?'✅':k<0?'⏱':'💡'}</span><b style="color:${ok?'var(--ok)':'var(--bad)'}">${ok?'To‘g‘ri!':(k<0?'Vaqt tugadi':'Noto‘g‘ri')+' — to‘g‘ri javob: '+'ABCD'[q.c]}</b></div>
  <div style="font-size:14px;line-height:1.5;color:var(--tx2);font-weight:600">${E(q.e)}</div>${pSRC(q.s)}</div>${wait}
  <button class="btn w" style="margin-top:12px" onclick="RS.i++;rsQ()">${RS.i+1<RS.set.length?'Keyingisi':'Natija'}</button>`;
 const b=$('#layer .qbody');setTimeout(()=>b&&b.scrollTo({top:b.scrollHeight,behavior:'smooth'}),60)}
function rsEnd(){const n=RS.set.length;if(RS.onEnd)return RS.onEnd(RS.ok,n);
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">${RS.label}</div></div></div><div class="qbody"><div class="vin">
 <div class="card" style="text-align:center;padding:26px 16px"><div class="dsp" style="font-size:56px;font-weight:800">${RS.ok}<span style="font-size:26px;opacity:.5"> / ${n}</span></div><div class="t2">${Math.round(RS.ok*100/n)}% to‘g‘ri</div></div>
 <button class="btn w" onclick="runSet(RS.set.map(q=>({...q,_a:undefined})),RS.label,{live:RS.live})">↻ Yana</button><button class="btn gh w" style="margin-top:8px" onclick="lyClose()">Yopish</button></div></div>`)}

/* ---------- 2) Talaba · Mashq: mavzular + NurPay kartasi ---------- */
const TIC={m01:['🧭','teal'],m02:['🌐','blue'],m03:['⚛️','violet'],m04:['🔍','cyan'],m05:['🎚️','gold'],m06:['🚪','coral'],m07:['🎬','pink'],m08:['🕸️','green'],m09:['🛡️','slate'],m10:['🗂️','lime']};
const NPI=2;   // namuna: 2 bob tugatilgan
const npCard=(sub)=>`<div class="hero pr" onclick="openNP()" style="cursor:pointer;background:linear-gradient(140deg,#3A2A0B,#6E4A08 55%,#A86C0E)"><div class="row" style="align-items:center">
 <div style="width:62px;height:62px;border-radius:16px;background:linear-gradient(160deg,#FFD56E,#E7A62C);display:grid;place-items:center;font-size:32px;box-shadow:0 6px 16px rgba(0,0,0,.3)">📁</div>
 <div class="col"><div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.08em;color:#FFE3A3">${sub}</div><div class="dsp" style="font-size:21px;font-weight:800;color:#fff">🕵️ NurPay ishi</div><div class="t2" style="color:#FBEFD9">${NPI+1}-bob kutmoqda · ${NPI}/15 bob yopildi</div></div></div></div>`;
const _mashq=P.talaba.mashq;
P.talaba.mashq=()=>`<div class="h2 dsp">Tayyorlov <span class="chip ac" style="margin-left:auto">⚖️ Jinoyat huquqi</span></div>${npCard('SYUJETLI O‘YIN · 15 BOB')}
<div class="h2 dsp" style="font-size:15px">Umumiy qism mavzulari <small>m01–m10</small></div><div class="card" style="padding:6px 14px">
${Object.keys(TIC).map((m,i)=>`<div class="li pr" onclick="openTopic('${m}')" style="cursor:pointer">${tile(TIC[m][0],TIC[m][1],'sm')}<div class="col"><div class="t1" style="font-size:14px">${i+1}. ${E(TN(m))}</div><div class="t2" style="font-size:11.5px">📘 Darslik · 🧩 Moslashtirish · 5 bosqich · 🕵️ ${i+1}-bob</div></div>${chev}</div>`).join('')}</div>`+_mashq().replace(/<div class="h2 dsp">Mashq[^]*?<\/div>/,'');

/* ---------- 3) Mavzu ekrani (tartib — qaror 27) ---------- */
function openTopic(m){const n=+m.slice(1),dq=PD.dq[m]||PD.dq.m05,ST2=[['a','⚡','BLITS','T/N va xatoni top','gold'],['b','📋','BRIFING','qisqa vaziyat','blue'],['c','🔬','EKSPERTIZA','tahlil','violet'],['d','🗃','KARTOTEKA','tartiblash','slate'],['z','⚖️','VERDIKT','kazus','coral']];
 const row=(ic,c,t,s,fn,badge='')=>`<div class="li pr" onclick="${fn}" style="cursor:pointer">${tile(ic,c,'sm')}<div class="col"><div class="t1" style="font-size:14.5px">${t}${badge}</div><div class="t2" style="font-size:11.5px">${s}</div></div>${chev}</div>`;
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em">DOYSE ${String(n).padStart(2,'0')} · JINOYAT HUQUQI</div><div class="dsp" style="font-size:19px;font-weight:800;line-height:1.15">${E(TN(m))}</div></div></div>
 <div class="qbody"><div class="vin">
 <div class="card" style="padding:6px 14px">
 ${row('📘','teal','Darslik testi','Rustambayev, Nurmuhammedova (2026) · 10 savol · manbasi bilan',`runSet(PD.dq['${PD.dq[m]?m:'m05'}'].slice(0,10),'📘 Darslik testi')`,' <span class="chip ok" style="font-size:10px;padding:2px 7px">yangi</span>')}
 ${row('🧩','green','Moslashtirish','Atama ↔ ta’rif · 4 juftdan',`openMos('${PD.pairs[m]&&PD.pairs[m].length?m:'m05'}')`,' <span class="chip ok" style="font-size:10px;padding:2px 7px">yangi</span>')}
 </div>
 <div class="h2 dsp" style="font-size:14px">Bosqichlar <small>syujetsiz · darslik va JK asosida</small></div>
 <div class="card" style="padding:6px 14px">${ST2.map(([k,ic,nm,s,c])=>row(ic,c,nm,s+' · ★★☆',PD.st[k]&&PD.st[k].length?`runSet(PD.st['${k}'],'${ic} ${nm}')`:`toast('Namunada ${nm} savollari: Blits/Brifing ko‘ring')`)).join('')}</div>
 <div class="card pr" onclick="openNPch(${n-1})" style="cursor:pointer;display:flex;gap:12px;align-items:center;border:1px dashed rgba(233,163,27,.6)"><div style="font-size:28px">🕵️</div><div class="col"><div class="t1" style="font-size:14px">NurPay ishi · ${n}-bob</div><div class="t2" style="font-size:11.5px">${E(PD.np.ch[n-1].nom)} — shu mavzuning syujetli bobi</div></div>${chev}</div>
 </div></div>`)}

/* ---------- 4) Moslashtirish ---------- */
let MSx=null;
function openMos(m){const P4=PD.pairs[m].slice(0,4);MSx={m,P4,o:P4.map((_,i)=>i).sort(()=>Math.random()-.5),sel:-1,done:{},ok:0};mosR()}
function mosR(){const {P4,o,done}=MSx;
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">🧩 Moslashtirish</div><div class="t2">${E(TN(MSx.m))}</div></div></div>
 <div class="qbody"><div class="vin"><div class="t2" style="margin-bottom:10px">Atamani bosing, keyin uning ta’rifini.</div>
 <div style="display:grid;grid-template-columns:1fr 1.5fr;gap:8px"><div>${P4.map((p,i)=>`<button class="opt" id="ma${i}" style="min-height:74px;${done[i]!=null?'opacity:.55':''}${MSx.sel===i?';outline:2px solid var(--ac)':''}" onclick="mosL(${i})">${E(p.a)}</button>`).join('')}</div>
 <div>${o.map(j=>`<button class="opt ${Object.values(done).includes(j)?(MSx.last&&MSx.last[1]===j&&!MSx.last[2]?'bad':'ok'):''}" style="min-height:74px;font-size:13px" onclick="mosB(${j})">${E(P4[j].b)}</button>`).join('')}</div></div>
 <div id="exp">${Object.keys(done).length===4?`<div class="exp"><b>${MSx.ok}/4 to‘g‘ri</b><div class="t2" style="margin-top:6px;line-height:1.5">${P4.map(p=>`<b>${E(p.a)}</b> — ${E(p.s)}`).join('<br>')}</div></div><button class="btn w" style="margin-top:12px" onclick="openMos(MSx.m)">↻ Yana</button>`:''}</div></div></div>`)}
function mosL(i){if(MSx.done[i]==null){MSx.sel=i;mosR()}}
function mosB(j){const i=MSx.sel;if(i<0||Object.values(MSx.done).includes(j))return;const ok=i===j;MSx.done[i]=j;MSx.last=[i,j,ok];if(ok)MSx.ok++;MSx.sel=-1;mosR();toast(ok?'✅ To‘g‘ri':'❌ Noto‘g‘ri juft')}

/* ---------- 5) NurPay ishi — tergov papkasi (qaror 25) ---------- */
const AVC=['teal','gold','coral','violet','blue','green','cyan','pink','slate','lime','teal','gold'];
function openNP(){const C=PD.np.ch;
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">🕵️ NurPay ishi</div><div class="t2">${NPI}/15 bob yopildi</div></div></div>
 <div class="qbody"><div class="vin">
 <div class="card" style="position:relative;overflow:hidden;background:linear-gradient(160deg,#F6D27A,#E7A62C 60%,#C98912);color:#3A2405;padding:20px 18px 18px;border-radius:22px">
  <div style="position:absolute;top:0;left:22px;width:120px;height:14px;background:#F9DD93;border-radius:0 0 10px 10px;opacity:.8"></div>
  <div style="font:800 11px Manrope;letter-spacing:.18em;opacity:.75;margin-top:6px">JINOYAT ISHI № 2026/0203 · QASHQADARYO VILOYATI IIB</div>
  <div class="dsp" style="font-size:24px;font-weight:800;line-height:1.1;margin:8px 0 6px">${E(PD.np.title)}</div>
  <div style="font-size:13px;font-weight:700;opacity:.85">Siz — katta tergovchi K.H. ning yordamchisi</div>
  <div style="position:absolute;right:14px;bottom:12px;transform:rotate(-12deg);border:3px solid #9B1C1C;color:#9B1C1C;font:900 15px Manrope;letter-spacing:.12em;padding:4px 10px;border-radius:8px;opacity:.85">MAXFIY</div>
 </div>
 <button class="btn gh w" style="margin:10px 0" onclick="openChars()">👥 Gumondorlar taxtasi · ${PD.np.chars.length} kishi</button>
 <div class="h2 dsp" style="font-size:15px">Boblar</div>
 ${C.map((c,i)=>{const done=i<NPI,cur=i===NPI,lock=i>NPI;return `<div class="card ${lock?'':'pr'}" ${lock?'':`onclick="openNPch(${i})"`} style="display:flex;gap:12px;align-items:center;padding:12px 14px;margin:8px 0;${lock?'opacity:.5':'cursor:pointer'}${cur?';border:2px solid var(--y-gold)':''}">
  <div style="width:44px;height:52px;border-radius:6px 12px 8px 8px;background:${lock?'var(--x-sf)':'linear-gradient(160deg,#F6D27A,#D9961C)'};display:grid;place-items:center;font:800 15px Manrope;color:#3A2405;flex:none">${lock?'🔒':i+1}</div>
  <div class="col"><div class="t1" style="font-size:14px">${i+1}-bob. ${E(c.nom)}</div><div class="t2" style="font-size:11.5px">${E(TN(c.t))} · ${c.qs.length} savol</div></div>
  ${done?'<span style="transform:rotate(-10deg);border:2px solid var(--y-ok);color:var(--y-ok);font:900 10px Manrope;padding:3px 6px;border-radius:6px;letter-spacing:.08em">YOPILDI</span>':cur?'<span class="chip gold">Davom etish</span>':''}</div>`}).join('')}
 </div></div>`)}
function openChars(back='openNP()'){
 layer(`<div class="qtop"><button class="qx pr" onclick="${back}">←</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">👥 Gumondorlar taxtasi</div><div class="t2">Ismlarni chalkashtirmaslik uchun</div></div></div>
 <div class="qbody"><div class="vin"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${PD.np.chars.map((c,i)=>`<div class="card" style="padding:12px;margin:0;border-top:3px solid var(--y-gold)">
  <div class="row" style="gap:8px"><span class="ava" style="background:linear-gradient(140deg,${T[AVC[i]][0]},${T[AVC[i]][1]});color:#fff;width:38px;height:38px;font-size:13px">${E(c.kod.replace(/\./g,''))}</span><div class="col"><b style="font-size:14px">${E(c.kod)}</b><div class="t2" style="font-size:11px">${E(c.ism)}</div></div></div>
  <div class="t2" style="font-size:11.5px;line-height:1.4;margin-top:8px">${E(c.rol)}</div></div>`).join('')}</div></div></div>`)}
function openNPch(i){const c=PD.np.ch[i];
 layer(`<div class="qtop"><button class="qx pr" onclick="openNP()">←</button><div class="col"><div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.08em">🕵️ NURPAY ISHI · ${i+1}-BOB</div><div class="dsp" style="font-size:19px;font-weight:800">${E(c.nom)}</div></div></div>
 <div class="qbody"><div class="vin">
 ${c.recap?`<div class="card" style="font-size:13px;line-height:1.5;border-left:4px solid var(--y-gold)"><b>Oldingi bobda:</b> ${E(c.recap.replace(/^Oldingi bobda[:,]?\s*/i,""))}</div>`:''}
 <div class="card" style="font-size:15px;line-height:1.65;font-weight:600">${E(c.intro)}</div>
 <div class="t2" style="margin:4px 2px 10px">Mavzu: ${E(TN(c.t))} · ${c.qs.length} savol</div>
 <button class="btn w" onclick="runSet(PD.np.ch[${i}].qs.map(q=>({...q,c:0})),'🕵️ ${i+1}-bob',{onEnd:(ok,n)=>npEnd(${i},ok,n)})">Tergovni boshlash →</button>
 <button class="btn gh w" style="margin-top:8px" onclick="openChars('openNPch(${i})')">👥 Gumondorlar taxtasi</button></div></div>`)}
function npEnd(i,ok,n){const c=PD.np.ch[i],nx=PD.np.ch[i+1];
 layer(`<div class="qtop"><button class="qx pr" onclick="openNP()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">${i+1}-bob yopildi</div></div></div><div class="qbody"><div class="vin">
 <div class="card" style="text-align:center;padding:22px 16px"><div style="display:inline-block;transform:rotate(-8deg);border:3px solid var(--y-ok);color:var(--y-ok);font:900 16px Manrope;letter-spacing:.14em;padding:5px 12px;border-radius:8px;margin-bottom:10px">YOPILDI</div><div class="dsp" style="font-size:48px;font-weight:800">${ok}<span style="font-size:24px;opacity:.5"> / ${n}</span></div></div>
 <div class="card" style="font-size:15px;line-height:1.6;font-weight:600;font-style:italic">${E(c.outro)}</div>
 ${nx?`<button class="btn w" onclick="openNPch(${i+1})">${i+2}-bob: ${E(nx.nom)} →</button>`:''}<button class="btn gh w" style="margin-top:8px" onclick="openNP()">Boblar ro‘yxati</button></div></div>`)}

/* ---------- 6) Dars: seminar ichida Quiz (qaror 30–34) + Quiz vazifasi (33, 35–37) ---------- */
const PLAN=[['🎯','QUIZ','5–6-mavzu · darslik · 24 savol','teal'],['📋','BRIFING','1–2-mavzu · 4 savol','blue'],['🔗','JUFTLASH','1 to‘plam','cyan'],['⚔️','DUEL','9 savol · 3 raund','coral'],['⚖️','VERDIKT','2 kazus','gold']];
const _dars=PANE.dars;
PANE.dars=()=>`<div class="hero pr" onclick="semLobby()" style="cursor:pointer;padding:16px"><div class="row"><span class="live">JONLI</span><span class="t2" style="color:#fff;margin-left:6px;font-weight:800">103-guruh · seminar ochiq</span></div>
 <div class="dsp" style="font-size:21px;font-weight:800;color:#fff;margin:8px 0 2px">Jinoyatning subyektiv tomoni</div><div class="t2" style="color:#E6FFF8">1-band: 🎯 Quiz · 24 savol · 18 kishi kirdi</div>
 <button class="btn wh w" style="margin-top:12px;height:48px">Seminarga qo‘shilish →</button></div>
<div class="h2 dsp" style="font-size:15px">📝 Vazifalar</div>${vzCard()}`+_dars();
const VZ={best:11,n:15,tries:2};
const vzCard=()=>`<div class="card pr" onclick="vzRun()" style="cursor:pointer;border-left:4px solid var(--y-gold)"><div class="row"><span style="font-size:24px">🎯</span><div class="col"><div class="t1">Quiz vazifasi · 7-mavzu</div><div class="t2" style="font-size:12px">${E(TN('m07'))} · ${VZ.n} savol · har savolga vaqt</div></div><span class="chip gold">23:59 gacha</span></div>
 <div class="row" style="margin-top:10px;gap:8px"><span class="t2" style="font-size:12px">Eng yaxshi natija: <b style="color:var(--y-ok)">${VZ.best}/${VZ.n}</b> · ${VZ.tries} urinish · jurnalga eng yaxshisi</span><span class="sp"></span><span class="chip ac">↻ Yana yechish</span></div></div>`;
function vzRun(){runSet(PD.dq.m07.slice(0,VZ.n),'📝 Quiz vazifasi',{live:1,onEnd:(ok,n)=>{VZ.tries++;const nb=ok>VZ.best;if(nb)VZ.best=ok;
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose();render()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">📝 Quiz vazifasi</div><div class="t2">${VZ.tries}-urinish</div></div></div><div class="qbody"><div class="vin">
 <div class="card" style="text-align:center;padding:22px"><div class="dsp" style="font-size:52px;font-weight:800">${ok}<span style="font-size:24px;opacity:.5"> / ${n}</span></div><div class="t2">${nb?'🎉 Yangi eng yaxshi natija — ustoz jurnaliga yozildi':'Jurnalda eng yaxshi natija qoladi: '+VZ.best+'/'+n}</div></div>
 <button class="btn w" onclick="vzRun()">↻ Yana urinish (muddatgacha)</button><button class="btn gh w" style="margin-top:8px" onclick="lyClose();render()">Yopish</button></div></div>`)}})}
function semLobby(){
 layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="t2" style="font-size:11px;font-weight:800;letter-spacing:.06em">SEMINAR · 103-GURUH · LOBBI</div><div class="dsp" style="font-size:19px;font-weight:800">Jinoyatning subyektiv tomoni</div></div></div>
 <div class="qbody"><div class="vin">
 <div class="card"><div class="row"><span class="ava" style="background:linear-gradient(140deg,${T.violet[0]},${T.violet[1]});color:#fff">BQ</span><div class="col"><div class="t1">Siz — BAYT jamoasida</div><div class="t2" style="font-size:12px">18 kishi kirdi · ustoz boshlashini kuting</div></div></div></div>
 <div class="h2 dsp" style="font-size:15px">Bugungi reja · ≈ 34 daqiqa</div>
 <div class="card" style="padding:6px 14px">${PLAN.map(([e,n,s,c],i)=>`<div class="li">${tile(e,c,'sm')}<div class="col"><div class="t1" style="font-size:14px">${i+1}. ${n}</div><div class="t2" style="font-size:11.5px">${s}</div></div>${i===0?'<span class="chip ac">birinchi</span>':''}</div>`).join('')}</div>
 <button class="btn w" onclick="semIntro()">▶ (namuna) Ustoz boshladi</button></div></div>`)}
function semIntro(){let k=3;
 layer(`<div class="qbody" style="display:grid;place-items:center;text-align:center;min-height:100%"><div class="vin">
 <div class="t2" style="font-weight:800;letter-spacing:.12em">1-BAND</div><div style="font-size:64px;margin:6px 0">🎯</div><div class="dsp" style="font-size:40px;font-weight:800">QUIZ</div>
 <div class="t2" style="margin:8px 0 2px">5–6-mavzu · Rustambayev, Nurmuhammedova (2026)</div><div class="t2">24 savol · har savolga 15–75 s (uzunligiga qarab)</div>
 <div class="card" style="margin:16px 0;font-size:13px;line-height:1.5;text-align:left">✔ Ball — to‘g‘ri javoblar soni · teng bo‘lsa — vaqt<br>✔ Javobdan keyin: kalit, izoh, darslik manbasi<br>✔ Shaxsiy natija + jamoa balli</div>
 <div class="dsp" id="cdn" style="font-size:72px;font-weight:800;color:var(--ac)">3</div></div></div>`);
 const t=setInterval(()=>{k--;const c=$('#cdn');if(c)c.textContent=k||'Boshladik!';if(k<=0){clearInterval(t);setTimeout(semQuiz,500)}},900)}
function semQuiz(){runSet(PD.dq.m05.slice(0,3).concat(PD.dq.m06.slice(0,2)),'🎯 QUIZ',{live:1,onEnd:(ok,n)=>layer(`<div class="qtop"><button class="qx pr" onclick="lyClose()">✕</button><div class="col"><div class="dsp" style="font-size:19px;font-weight:800">🎯 Quiz bandi yakunlandi</div><div class="t2">Namunada 5 ta savol (seminarda 24 ta)</div></div></div><div class="qbody"><div class="vin">
 <div class="card" style="text-align:center;padding:22px"><div class="dsp" style="font-size:52px;font-weight:800">${ok}<span style="font-size:24px;opacity:.5"> / ${n}</span></div><div class="t2">Ball — faqat to‘g‘ri javoblar. Teng ballda — kam vaqt.</div></div>
 <div class="card"><div class="t1" style="margin-bottom:6px">🏆 TOP-5</div>${[['Abdullayeva Madina','BAYT',5,'41 s'],['Toshmatov Sardor','ADOLAT',5,'58 s'],['Siz','BAYT',ok,'63 s'],['Karimova Nilufar','ADOLAT',4,'49 s'],['Ergashev Javohir','QALQON',4,'70 s']].sort((a,b)=>b[2]-a[2]||parseInt(a[3])-parseInt(b[3])).map(([nm,t,p,s],k)=>`<div class="row" style="padding:7px 0;border-top:1px solid var(--x-line)${nm==='Siz'?';background:var(--soft);border-radius:10px;padding-left:6px':''}"><b style="width:22px">${k+1}</b><span class="col">${nm} <span class="t2" style="font-size:11px">· ${t}</span></span><b>${p}/5</b><span class="t2" style="width:44px;text-align:right">${s}</span></div>`).join('')}</div>
 <div class="card"><div class="t1" style="margin-bottom:6px">👥 Jamoalar (a’zolar o‘rtachasi)</div>${[['BAYT',4.6],['ADOLAT',4.2],['QALQON',3.8],['HAQIQAT',3.1]].map(([t,v])=>`<div style="margin:6px 0"><div class="row"><span class="col">${t}</span><b>${v}</b></div><div class="bar"><i style="width:${v*20}%"></i></div></div>`).join('')}</div>
 <div class="card" style="text-align:center;font-weight:800">Keyingi: 📋 BRIFING · 4 savol</div><button class="btn gh w" onclick="lyClose()">Yopish</button></div></div>`)})}
/* Bosh sahifa: vazifa eslatmasi (qaror 35) */
const _bosh=P.talaba.bosh;
P.talaba.bosh=()=>{const h=_bosh();const i=h.indexOf('<div class="hero');return h.slice(0,i)+`<div class="card pr" onclick="go('dars')" style="cursor:pointer;display:flex;gap:10px;align-items:center;border:1px solid var(--y-gold)"><span style="font-size:22px">📝</span><div class="col"><div class="t1" style="font-size:14px">Quiz vazifasi · 7-mavzu</div><div class="t2" style="font-size:12px">Bugun 23:59 gacha · eng yaxshi: ${VZ.best}/${VZ.n}</div></div>${chev}</div>`+h.slice(i)};
/* Ustoz · Vazifa: Quiz vazifasini berish (qaror 33) */
const _vz=P.ustoz.vazifa;
P.ustoz.vazifa=()=>`<div class="card pr" onclick="vzNew()" style="cursor:pointer;display:flex;gap:12px;align-items:center;border:2px solid var(--ac)">${tile('🎯','teal')}<div class="col"><div class="t1">Quiz vazifasi berish</div><div class="t2" style="font-size:12px">Mavzular + savol soni + muddat · darslik banki · taymerli</div></div>${chev}</div>`+_vz();
function vzNew(){
 $('#sheet').innerHTML=`<div class="grab"></div><div class="t1" style="margin-bottom:8px">🎯 Quiz vazifasi · 103-guruh</div>
 <div class="lbl2">Mavzular (bir nechtasi mumkin)</div><div style="display:flex;flex-wrap:wrap;gap:6px">${Object.keys(PD.top).slice(0,10).map(m=>`<button class="chip ${m==='m07'?'ac':''}" onclick="this.classList.toggle('ac')">${+m.slice(1)}. ${E(PD.top[m])}</button>`).join('')}</div>
 <div class="lbl2">Har mavzudan savol</div><div class="stp" style="width:max-content"><button onclick="const b=this.nextElementSibling;b.textContent=Math.max(10,+b.textContent-1)">−</button><b>15</b><button onclick="const b=this.previousElementSibling;b.textContent=Math.min(60,+b.textContent+1)">+</button></div>
 <div class="lbl2">Muddat</div><div style="display:flex;gap:6px;flex-wrap:wrap">${['Bugun 23:59','Ertaga 23:59','3 kun','1 hafta'].map((x,i)=>`<button class="chip ${i===0?'ac':''}" onclick="this.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.remove('ac'));this.classList.add('ac')">${x}</button>`).join('')}</div>
 <div class="t2" style="margin:10px 0;font-size:12px;line-height:1.5">Talaba muddatgacha istalgancha yechadi, jurnalga eng yaxshi natija tushadi. Har savolga vaqt — uzunligiga qarab; ilovadan chiqish nazorat qilinadi. Bot va Bosh sahifada eslatma.</div>
 <button class="btn w" onclick="closeSheet();toast('✅ Quiz vazifasi 103-guruhga berildi · 24 talabaga eslatma')">Vazifani berish</button>`;
 $('#scrim').classList.add('open');$('#sheet').classList.add('open')}

/* ---------- 7) Ustoz konstruktori: Quiz, Moslashtirish, NurPay bobi; son va mavzular ---------- */
Object.assign(ST,{quiz:['🎯','Quiz','savol / mavzu',35,'teal'],mos:['🧩','Moslashtirish','to‘plam',60,'green'],np:['🕵️','NurPay bobi','savol',32,'gold']});
NOTE.JH=Object.assign(NOTE.JH||{},{quiz:'har mavzudan · darslik',mos:'atama ↔ ta’rif',np:'syujetli'});
function knum(i){const s=K.st[i],v=prompt((s.id==='quiz'?'Har mavzudan savollar soni (10–60)':'Soni')+':',s.n);if(v==null)return;const n=parseInt(v,10);if(!n)return;s.n=s.id==='quiz'?Math.max(10,Math.min(60,n)):Math.max(1,Math.min(30,n));kplan(0)}
function kts(i){const s=K.st[i],cur=s.ts||[];
 $('#sheet').innerHTML=`<div class="grab"></div><div class="t1" style="margin-bottom:4px">${ST[s.id][1]} · mavzular</div><div class="t2" style="margin-bottom:10px">Bir nechtasini tanlang — savollar aralashtiriladi${s.id==='quiz'?' (har mavzudan '+s.n+' ta)':''}. Eski mavzularni ham qo‘shish mumkin.</div>
 <div style="display:flex;flex-wrap:wrap;gap:6px" id="ktsC">${Object.keys(PD.top).map(m=>`<button class="chip ${cur.includes(m)?'ac':''}" data-m="${m}" onclick="this.classList.toggle('ac')">${+m.slice(1)}. ${E(PD.top[m])}</button>`).join('')}</div>
 <button class="btn w" style="margin-top:12px" onclick="K.st[${i}].ts=[...document.querySelectorAll('#ktsC .chip.ac')].map(c=>c.dataset.m);closeSheet();kplan(0)">Saqlash</button>`;
 $('#scrim').classList.add('open');$('#sheet').classList.add('open')}

/* ---------- 8) Doska: Quiz savoli (qaror 29) ---------- */
{const q=PD.dq.m05[4];Object.assign(BQ,{q:q.q,o:q.o,c:0,p:[71,12,9,8],e:q.e,s:q.s});BS.T=qsec(q);BS.t=BS.T}

/* ---------- 9) yon panel ---------- */
{const ul=document.querySelector('.side ul');if(ul)ul.innerHTML=`<li><b>Mashq (Tayyorlov)</b> → NurPay kartasi, mavzular ro‘yxati</li><li>Mavzu → <b>📘 Darslik testi</b> (manba bilan), <b>🧩 Moslashtirish</b>, syujetsiz bosqichlar, <b>🕵️ NurPay bobi</b></li><li><b>NurPay</b>: tergov papkasi, gumondorlar taxtasi, bob kirishi → savollar → «YOPILDI»</li><li><b>Dars</b> → «Seminarga qo‘shilish»: lobbi (reja, Quiz 1-band) → 🎯 QUIZ kirish ekrani → savollar (taymer) → TOP-5 + jamoalar</li><li><b>Dars → 📝 Vazifalar</b>: Quiz vazifasi (muddat, ko‘p urinish, eng yaxshisi); Bosh sahifada eslatma</li><li>Rol <b>Ustoz → Vazifa</b>: «Quiz vazifasi berish»</li><li>Rol <b>Ustoz → Seminar</b>: konstruktor — 🎯 Quiz doim 1-band, sonni bosib yozing, «📚 … ✎» — mavzular</li><li><b>📺 Doska</b> → 2 · Savol (Quiz, taymer), 3 · Javob (diagramma + izoh + manba), 4 · Yakun</li>`;
 const h=document.querySelector('.side h1');if(h)h.textContent='DOYSE · Quiz + NurPay';const sb=document.querySelector('.side .sub');if(sb)sb.textContent='13.10 prototip: haqiqiy darslik savollari, syujetsiz bosqichlar va NurPay o‘yini (Opus tekshiruvidan o‘tgan).'}
document.querySelectorAll('#tabs .tab').forEach(b=>{if(b.dataset.t==='mashq')b.lastChild&&b.lastChild.nodeType===3&&(b.lastChild.textContent='Tayyorlov')});
render();
