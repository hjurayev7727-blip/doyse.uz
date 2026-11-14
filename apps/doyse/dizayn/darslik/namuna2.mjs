// Namuna (13.10): NurPay serial (1-mavzu) va yangi o'yinlar (5-mavzu) — ilovaning HAQIQIY CSS'i (x.css + v33.css) va komponentlari bilan.
//   node dizayn/darslik/namuna2.mjs → dizayn/darslik/namuna-serial-oyin.html
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('./', import.meta.url)), SITE = D + '../../../_doyse_head/site/', Q = D + '../../quiz/darslik/';
const css = ['x.css', 'v33.css'].map(f => fs.readFileSync(SITE + f, 'utf8')).join('\n').replace(/url\(fonts\//g, 'url(../../site/fonts/');
const ser = JSON.parse(fs.readFileSync(Q + 'ser/ver/m01.json', 'utf8')).eps, oy = JSON.parse(fs.readFileSync(Q + 'oyin/ver/m05.json', 'utf8')).set;
const DATA = { ser, oy };
const html = `<!doctype html><html lang="uz" class="x y33"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DOYSE namuna — NurPay serial va yangi o'yinlar</title>
<style>${css}
*,*::before,*::after{box-sizing:border-box}
/* namuna: telefon ramkasi */
body{margin:0;background:#cfd8d5;min-height:100vh;display:flex;justify-content:center;align-items:flex-start;padding:18px 0;font-family:var(--fb)}
.phone{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden;background:var(--x-bg);box-shadow:0 30px 80px -30px rgba(0,0,0,.45),0 0 0 10px #10201c;color:var(--x-ink)}
.phone #yL{position:absolute}
.scr{position:absolute;inset:0;overflow-y:auto;padding:16px 16px 110px}
.hd{display:flex;align-items:center;gap:8px;margin:6px 0 14px}.hd b{font:800 22px var(--fd)}
.pnav{position:absolute;left:12px;right:12px;bottom:16px;height:66px;border-radius:24px;background:rgba(255,255,255,.92);box-shadow:0 10px 30px -12px rgba(0,0,0,.25);display:flex;padding:6px;z-index:50}
.pnav button{flex:1;border:0;background:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:800 10.5px var(--fb);color:var(--x-mute);cursor:pointer}
.pnav button i{width:36px;height:36px;border-radius:13px;display:grid;place-items:center;font-style:normal;font-size:17px;background:linear-gradient(145deg,var(--a),var(--b));opacity:.78}
.pnav button.on{color:var(--b)}.pnav button.on i{opacity:1;transform:translateY(-3px) scale(1.08);box-shadow:0 8px 16px -6px var(--b)}
.side{width:300px;margin-left:24px;font:600 13.5px/1.55 system-ui;color:#1d2b28}.side h1{font-size:18px;margin:6px 0 8px}.side li{margin:6px 0}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pc{padding:12px;border-radius:16px;border:1.5px solid var(--x-line);background:var(--x-card);font-weight:700;font-size:13px;line-height:1.35;cursor:pointer;text-align:left;min-height:62px}
.pc.sel{border-color:var(--ac);background:var(--soft)}.pc.ok{border-color:var(--y-ok);background:var(--y-okbg);opacity:.6;pointer-events:none}.pc.bad{border-color:var(--y-bad);background:var(--y-badbg)}
.pjG{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.pj{overflow-wrap:anywhere;display:block;width:100%;text-align:left;margin:0 0 8px;padding:12px 10px 12px 34px;border-radius:14px;border:1.5px solid var(--x-line);background:var(--x-card);color:var(--x-ink);font:700 13px/1.35 var(--fb);position:relative;min-height:58px;cursor:pointer;box-shadow:var(--y-sh)}
.pj .pjn{position:absolute;left:8px;top:50%;transform:translateY(-50%);width:20px;height:20px;border-radius:50%;border:1px dashed var(--x-mute);font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center}
.pj.on{border-color:var(--pc);box-shadow:inset 0 0 0 2px var(--pc)}.pj.on .pjn{background:var(--pc);border-color:var(--pc);color:#111}
.pj.cur{border-color:var(--pc);box-shadow:0 0 0 3px var(--pc);transform:translateY(-1px)}
.pj.ok::after{content:'✓';position:absolute;right:8px;top:6px;color:var(--y-ok);font-weight:900}.pj.bad::after{content:'✗';position:absolute;right:8px;top:6px;color:var(--y-bad);font-weight:900}
.bt-ring{width:110px;height:110px;margin:6px auto 10px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:conic-gradient(var(--ac) 0 100%);box-shadow:inset 0 0 0 10px var(--x-card),0 10px 24px -10px var(--ac);color:var(--x-ink)}
.bt-ring b{font:800 44px/1 var(--fd)}.bt-ring small{font:700 11px var(--fb);color:var(--x-mute)}
.tcard{font-size:16.5px;font-weight:700;line-height:1.5;padding:18px;margin-bottom:12px;border-left:4px solid var(--ac)}
.tcats{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tcats .yopt{margin:0;min-height:58px;font-weight:800;font-size:13.5px}
.boron-t{font:800 40px var(--fd);text-align:center;margin:4px 0}.combo{display:inline-flex;gap:6px;align-items:center;font:800 13px var(--fb);padding:5px 10px;border-radius:99px;background:linear-gradient(90deg,#FFB547,#F57A5D);color:#fff}
body.emb{padding:0;background:var(--x-bg)}body.emb .side{display:none}body.emb .phone{border-radius:0;box-shadow:none;width:100vw;height:100vh}
@media (max-width:760px){body{flex-direction:column;align-items:center}.side{width:auto;margin:14px 16px}body{padding:0}.phone{border-radius:0;box-shadow:none;width:100vw;height:100vh}}
</style></head><body>
<div class="phone" id="ph"><div class="scr" id="scr"></div><section id="yL" class="noic"></section>
<div class="pnav" id="nav"></div></div>
<div class="side"><h1>Namuna · ilovadagi ko‘rinish</h1><ul>
<li><b>Bosh</b> → «📺 Kunlik serial · NurPay ishi»: qismni oching → hikoya → 3 savol → natija va «davomi ertaga». Namunada 10 qismning istalganini tanlash mumkin (ilovada — har kuni bittadan).</li>
<li><b>Tayyorlov</b> → yangi o‘yinlar: ⚡ Bo‘ron (vaqt — ustoz belgilaydi, namunada 8 s), 🔗 Juftlash (Moslashtirish ham shu yerda: atama ↔ ta’rif), 🗂 Tasnif.</li>
<li><b>Namuna uchun</b> — qaysi qismni ko‘rish (ilovada bu ro‘yxat yo‘q, har kuni bitta qism ochiladi):<div id="eps" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div></li><li>Kontent — Opus tekshiruvidan o‘tgan haqiqiy natija (serial: 1-mavzu, o‘yinlar: 5-mavzu).</li></ul></div>
<script>
const P=${JSON.stringify(DATA)};
const T={teal:['#4FE6CB','#0E8F7A'],gold:['#FFD978','#E3920F'],coral:['#FFA48E','#E5533A'],violet:['#CDA2FF','#7E3BDB'],blue:['#8DBEFF','#2E63E6'],green:['#7AF0B2','#079669'],cyan:['#7DEBFA','#0890B0'],pink:['#FFA3C8','#D63A7C'],slate:['#B9C6D3','#5B6B7C']};
const $=id=>document.getElementById(id),E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tile=(e,c='teal',cls='')=>'<span class="ytile '+cls+'" style="--a:'+T[c][0]+';--b:'+T[c][1]+'"><span>'+e+'</span></span>';
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const L=$('yL');function layer(h){L.innerHTML=h;L.classList.add('open');const b=L.querySelector('.yqbody');if(b)b.scrollTop=0}function yClose(){L.classList.remove('open');clearInterval(Q&&Q.tm)}
let TAB='home',SEP=0,Q=null;
const NAV=[['home','Bosh','🏠','#2BC4A8','#0E7F6E'],['mashq','Tayyorlov','📘','#9A80FF','#4B2FC9'],['doy','DOYSE','🏆','#FFD56E','#D1830A'],['cls','Dars','⚖️','#5AA2FF','#1A45B0'],['stat','Profil','👤','#FF9A7A','#D9472B']];
function nav(){$('nav').innerHTML=NAV.map(([k,n,ic,a,b])=>'<button class="'+(k===TAB?'on':'')+'" style="--a:'+a+';--b:'+b+'" onclick="go(\\''+k+'\\')"><i>'+ic+'</i>'+n+'</button>').join('')}
function go(t){TAB=t;nav();(VIEW[t]||VIEW.soon)();$('scr').scrollTop=0}
const VIEW={
 home(){const e=P.ser[SEP];$('scr').innerHTML='<div class="hd">'+tile('🧑‍⚖️','teal','sm')+'<b>Xayrli kech, Aziz</b></div>'+
  '<div class="yhero"><div class="yt2" style="font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:11px">Bugungi vazifa</div><div class="dsp" style="font-size:30px;font-weight:800;margin:4px 0 8px">10 savol</div><div class="yt2">≈ 6 daqiqa · <b style="color:#fff">+10 🪙</b></div><button class="ybtn wh w" style="margin-top:12px;height:50px">▶ Boshlash</button></div>'+
  '<div class="ycard yserial ypr" style="cursor:pointer" onclick="serOpen()"><div class="yrow"><div class="ycol"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">📺 Kunlik serial</div><div class="dsp" style="font-size:21px;font-weight:800;margin:3px 0 2px">NurPay ishi · '+(SEP+1)+'-qism</div><div class="yt2">«'+E(e.t)+'» · 3 savol · 4 daq</div></div><span class="ytile lg" style="--a:#FF9C85;--b:#7E3BDB"><span>🕵️</span></span></div>'+
  '<div class="yeps">'+P.ser.map((_,i)=>'<i class="'+(i<SEP?'on':i===SEP?'cur':'')+'"></i>').join('')+'</div></div>'+'</div>';epsPick()},
 mashq(){const G=[['boron','⚡','Bo‘ron','Tezkor savollar · 8 s','gold'],['juft','🔗','Juftlash','Qoida, atama ↔ ta’rif','cyan'],['tasnif','🗂','Tasnif','Toifaga ajrating','violet']];
  $('scr').innerHTML='<div class="ycar" style="margin-top:4px">'+G.map(([id,e,n,d,c])=>'<button class="ygc ypr open" style="--a:'+T[c][0]+';--b:'+T[c][1]+'" onclick="'+id+'()"><span class="ylock">⭐ Premium</span><span class="ge">'+e+'</span><span class="gn">'+n+'</span><span class="gd">'+d+'</span></button>').join('')+'</div>'+
  '<div class="yt2" style="margin:6px 2px;line-height:1.5">5-mavzu · «Jinoyatning subyektiv tomoni» bo‘yicha yangi kontent. Kartani bosing.</div>'},
 soon(){$('scr').innerHTML='<div class="ycard" style="margin-top:20px;text-align:center"><div class="yt1">Bu namunada faqat Bosh va Tayyorlov</div></div>'}};
function epsPick(){$('eps').innerHTML=P.ser.map((e,i)=>'<button style="border:1px solid #9bb;border-radius:99px;padding:4px 10px;background:'+(i===SEP?'#cfe9e2':'#fff')+';font:700 12px system-ui;cursor:pointer" onclick="SEP='+i+';go(\\'home\\')">'+(i+1)+'. '+E(e.t)+'</button>').join('')}
/* --- savol yurgizgichi (ilovadagi quiz() kabi) --- */
function quiz(o){Q=Object.assign({i:0,res:[]},o);showQ()}
function showQ(){const q=Q.qs[Q.i];if(!q)return Q.end();Q.lock=0;clearInterval(Q.tm);
 if(Q.kind==='boron'){layer('<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="ycol"><span class="ychip ac">⚡ Bo‘ron</span></div><b class="dsp" style="font-size:15px">'+(Q.i+1)+'/'+Q.qs.length+'</b></div>'+
  '<div class="yqbody"><div class="yvin" style="--dir:1;text-align:center"><div class="bt-ring"><b id="bt">'+Q.sec+'</b><small>soniya</small></div>'+(Q.combo>1?'<span class="combo">🔥 combo x'+Q.combo+'</span>':'<span class="yt2" style="font-size:12px">ketma-ket to‘g‘ri — combo</span>')+'<div class="yqcase" style="font-size:19px;margin:14px 0 18px">'+E(q.q)+'</div>'+
  q.o.map((x,k)=>'<button class="yopt yst" style="--i:'+(k+1)+'" onclick="pick('+k+')"><span class="k">'+'ABC'[k]+'</span><span>'+E(x)+'</span></button>').join('')+'</div></div>');
  let l=Q.sec;Q.tm=setInterval(()=>{l--;const b=$('bt');if(b)b.textContent=l;if(l<=0){clearInterval(Q.tm);pick(-1)}},1000);return}
 if(Q.kind==='tasnif'){layer('<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="yqdots">'+Q.qs.map((_,k)=>'<i class="'+(Q.res[k]===1?'ok':Q.res[k]===0?'bad':k===Q.i?'cur':'')+'"></i>').join('')+'</div><b class="dsp" style="font-size:15px">'+(Q.i+1)+'/'+Q.qs.length+'</b></div>'+
  '<div class="yqbody"><div class="yvin" style="--dir:1"><span class="ychip ac">🗂 Tasnif</span><div class="yt2" style="font-weight:800;margin:8px 0 10px">'+E(Q.title)+'</div><div class="ycard tcard">'+E(q.q)+'</div><div class="tcats">'+
  q.o.map((x,k)=>'<button class="yopt yst" style="--i:'+(k+1)+';justify-content:center;text-align:center" onclick="pick('+k+')"><span>'+E(x)+'</span></button>').join('')+'</div><div id="yExp"></div></div></div>');return}
 layer('<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="yqdots">'+Q.qs.map((_,k)=>'<i class="'+(Q.res[k]===1?'ok':Q.res[k]===0?'bad':k===Q.i?'cur':'')+'"></i>').join('')+'</div><b class="dsp" style="font-size:15px">'+(Q.sec?'⏱ <span id="bt">'+Q.sec+'</span>':(Q.i+1)+'/'+Q.qs.length)+'</b></div>'+
  '<div class="ytimer"><i class="yrun" style="animation-duration:'+(Q.sec||30)+'s"></i></div>'+
  '<div class="yqbody"><div class="yvin" style="--dir:1"><span class="ychip ac">'+E(Q.title)+'</span>'+(Q.combo>1?' <span class="combo">🔥 x'+Q.combo+'</span>':'')+'<div class="yqcase notr">'+E(q.q)+'</div>'+
  q.o.map((x,k)=>'<button class="yopt yst" style="--i:'+(k+1)+'" onclick="pick('+k+')"><span class="k">'+'ABCD'[k]+'</span><span>'+E(x)+'</span></button>').join('')+'<div id="yExp"></div></div></div>');
 if(Q.sec){let l=Q.sec;Q.tm=setInterval(()=>{l--;const b=$('bt');if(b)b.textContent=l;if(l<=0){clearInterval(Q.tm);pick(-1)}},1000)}}
function pick(k){if(Q.lock)return;Q.lock=1;clearInterval(Q.tm);const q=Q.qs[Q.i],ok=k===q.c,opts=[...L.querySelectorAll('.yopt')];
 opts.forEach((o,j)=>{o.onclick=null;o.classList.add(j===q.c?'ok':j===k?'bad':'dim')});Q.res[Q.i]=ok?1:0;Q.combo=ok?(Q.combo||0)+1:0;
 if(Q.fast){setTimeout(()=>{Q.i++;showQ()},650);return}
 $('yExp').innerHTML='<div class="yexp"><div class="yrow" style="gap:8px;margin-bottom:6px"><span style="font-size:18px">'+(ok?'✅':'💡')+'</span><b style="color:'+(ok?'var(--y-ok)':'var(--y-bad)')+'">'+(ok?'To‘g‘ri!':(k<0?'Vaqt tugadi':'Noto‘g‘ri')+' — to‘g‘ri javob: '+'ABCD'[q.c])+'</b></div><div style="font-size:14px;line-height:1.5;color:var(--y-tx2);font-weight:600">'+E(q.e)+'</div>'+(q.s?'<div class="src">📚 Manba: JK '+E(q.s.replace(/^(\\d+):(\\d+)$/,'$1-m. $2-q.').replace(/^(\\d+)$/,'$1-m.'))+'</div>':'')+'</div>'+
  '<button class="ybtn w" style="margin-top:12px;height:50px" onclick="Q.i++;showQ()">'+(Q.i<Q.qs.length-1?'Keyingi savol →':'Natijani ko‘rish')+'</button>';
 setTimeout(()=>{const b=L.querySelector('.yqbody');b&&b.scrollTo({top:b.scrollHeight,behavior:'smooth'})},80)}
function res(chip,sub,extra){const n=Q.res.filter(x=>x===1).length,of=Q.qs.length;
 layer('<div class="yres yvin" style="--dir:1;display:flex;flex-direction:column;align-items:center;padding:40px 16px"><span class="ychip ac" style="margin-bottom:14px">'+E(chip)+'</span><div class="dsp" style="font-size:64px;font-weight:800">'+n+'<span style="font-size:28px;opacity:.5"> / '+of+'</span></div><div class="dsp" style="font-size:24px;font-weight:800;margin:6px 0">'+(n===of?'Mukammal!':n>=of*.6?'Zo‘r natija!':'Yaxshi urinish!')+'</div><div class="yt2" style="margin-bottom:14px;text-align:center">'+E(sub||'')+'</div>'+(extra||'')+'<button class="ybtn w" style="height:50px;margin-top:10px" onclick="yClose()">Yopish</button></div>')}
const mix=q=>{const p=shuf(q.o.map((_,i)=>i));return {...q,o:p.map(i=>q.o[i]),c:p.indexOf(0)}};
/* --- serial --- */
function serOpen(){const e=P.ser[SEP];layer('<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="ycol"><div class="yt2" style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">📺 Kunlik serial</div><div class="dsp" style="font-size:19px;font-weight:800">NurPay ishi · '+(SEP+1)+'-qism</div></div></div>'+
 '<div class="yqbody"><div class="yvin" style="--dir:1"><div class="ycard yserial yst" style="text-align:center;padding:26px 16px"><div style="font-size:64px;line-height:1">🕵️</div><div class="dsp" style="font-size:26px;font-weight:800;margin-top:10px">«'+E(e.t)+'»</div><div class="yt2">'+(SEP+1)+'-qism · 3 savol · 4 daqiqa</div></div>'+
 e.s.map((p,i)=>'<p class="ystory-p yst" style="--i:'+(i+1)+'">'+E(p)+'</p>').join('')+'<button class="ybtn w yst" style="--i:6;height:52px;margin-top:6px" onclick="serGo()">Tergovni boshlash · 3 savol ▶</button></div></div>')}
function serGo(){const e=P.ser[SEP];quiz({title:'📺 NurPay ishi',qs:e.q.map(mix),end(){res('📺 NurPay ishi · '+(SEP+1)+'-qism','Tergov davom etadi…','<div class="ycard yserial" style="width:100%;margin-top:6px"><div class="yt2" style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase">Davomi ertaga</div><div style="font-weight:700;margin-top:4px;line-height:1.45">'+E(e.cliff)+'</div></div>')}})}
/* --- o'yinlar --- */
function boron(){quiz({kind:'boron',title:'⚡ Bo‘ron',sec:8,fast:1,qs:shuf(P.oy.boron).map(q=>mix({...q,o:[q.o[0]].concat(shuf(q.o.slice(1)).slice(0,2))})),end(){res('⚡ Bo‘ron','Ketma-ket to‘g‘ri javoblar — combo. Vaqtni ustoz seminarda belgilaydi.')}})}
const PJC=['#f1c65a','#61e2f4','#b48cff','#ff8fa3','#46e6a2','#ffa45b'];
/* 🔗 Juftlash (QARORLAR-QUIZ-NURPAY 109): seminardagi kabi — chapni bosing, so'ng mos o'ngni; hammasi belgilangach «Javobni yuborish» */
function juft(){const M=shuf(P.oy.mos),sets=P.oy.juft.map(j=>({t:j.title,p:j.pairs}));for(let i=0;i+2<M.length;i+=3)sets.push({t:'Atama ↔ ta’rif',p:M.slice(i,i+3).map(x=>[x.a,x.b])});
 const S={k:0,sets:shuf(sets),ok:0,tot:0};
 const draw=()=>{const s=S.sets[S.k];if(!s)return end();S.R=shuf(s.p.map((_,i)=>i));S.pa=Array(s.p.length).fill(null);S.cur=0;S.done=0;
  layer('<div class="yqtop"><button class="yqx" onclick="yClose()">✕</button><div class="yqdots">'+S.sets.map((_,i)=>'<i class="'+(i<S.k?'ok':i===S.k?'cur':'')+'"></i>').join('')+'</div><b class="dsp" style="font-size:15px">'+(S.k+1)+'/'+S.sets.length+'</b></div><div class="yqbody"><div class="yvin"><span class="ychip ac">🔗 Juftlash</span><div class="yqcase">'+E(s.t)+'</div>'+
   '<div class="yt2" style="font-size:12.5px;margin:-6px 0 8px">Chapdagi bandni bosing, so‘ng unga mos o‘ngdagi bandni bosing</div><div class="pjG"><div>'+s.p.map((x,i)=>'<button class="pj pjl" data-pl="'+i+'"><span class="pjn"></span>'+E(x[0])+'</button>').join('')+'</div><div>'+
   S.R.map(r=>'<button class="pj pjr" data-pk="'+r+'"><span class="pjn"></span>'+E(s.p[r][1])+'</button>').join('')+'</div></div><div class="yt2" id="pjCnt" style="text-align:center;font-size:12.5px;margin-top:6px"></div><div id="yExp"><button class="ybtn w" style="margin-top:10px;height:50px" onclick="pjSend()">Javobni yuborish</button></div></div></div>');
  L.querySelectorAll('.pjl').forEach(b=>b.onclick=()=>{if(S.done)return;S.cur=+b.dataset.pl;paint()});
  L.querySelectorAll('.pjr').forEach(b=>b.onclick=()=>{if(S.done)return;const k=+b.dataset.pk,j=S.pa.indexOf(k);
   if(S.cur==null){if(j>=0){S.pa[j]=null;S.cur=j}}else{if(j>=0)S.pa[j]=null;S.pa[S.cur]=k;const nx=S.pa.findIndex(x=>x===null);S.cur=nx>=0?nx:null}paint()});
  paint()};
 const paint=res=>{const pa=S.pa;L.querySelectorAll('.pjl').forEach(b=>{const i=+b.dataset.pl,on=pa[i]!=null;b.style.setProperty('--pc',PJC[i%PJC.length]);b.classList.toggle('on',on);b.classList.toggle('cur',!res&&S.cur===i);b.querySelector('.pjn').textContent=on?i+1:'';if(res){b.classList.toggle('ok',res[i]===1);b.classList.toggle('bad',res[i]===0)}});
  L.querySelectorAll('.pjr').forEach(b=>{const k=+b.dataset.pk,i=pa.indexOf(k);b.classList.toggle('on',i>=0);if(i>=0)b.style.setProperty('--pc',PJC[i%PJC.length]);b.querySelector('.pjn').textContent=i>=0?i+1:''});
  const c=$('pjCnt');if(c&&!res)c.textContent=pa.filter(x=>x!=null).length+' / '+pa.length+' juft'};
 window.pjSend=()=>{if(S.pa.some(x=>x===null)){const c=$('pjCnt');if(c)c.textContent='Avval hamma juftni belgilang';return}S.done=1;const res=S.pa.map((k,i)=>k===i?1:0),n=res.filter(Boolean).length;S.ok+=n;S.tot+=res.length;paint(res);
  const s=S.sets[S.k];$('pjCnt').innerHTML='<b style="color:'+(n===res.length?'var(--y-ok)':'var(--y-bad)')+'">'+n+' / '+res.length+' to‘g‘ri</b>'+(n<res.length?'<div style="margin-top:6px;text-align:left">'+s.p.map((x,i)=>res[i]?'':'<div>✗ '+E(x[0])+' → <b>'+E(x[1])+'</b></div>').join('')+'</div>':'');
  $('yExp').innerHTML='<button class="ybtn w" style="margin-top:12px;height:50px" onclick="PG()">'+(S.k<S.sets.length-1?'Keyingi to‘plam →':'Natija')+'</button>'};
 window.PG=()=>{S.k++;draw()};
 const end=()=>{Q={qs:Array(S.tot),res:Array(S.tot).fill(0).map((_,i)=>i<S.ok?1:0)};res('🔗 Juftlash','To‘g‘ri topilgan juftlar')};draw()}
function tasnif(){const s=P.oy.tasnif[0];quiz({kind:'tasnif',title:s.title,qs:shuf(s.cards).map(c=>({q:c.t,o:s.cats,c:c.c,e:c.e,s:c.s})),end(){res('🗂 Tasnif','Har kartani to‘g‘ri toifaga ajratish')}})}
const ST={home:()=>go('home'),tayyorlov:()=>go('mashq'),story:()=>{go('home');serOpen()},squiz:()=>{go('home');serGo()},sans:()=>{go('home');serGo();pick(Q.qs[0].c)},sres:()=>{go('home');serGo();Q.res=[1,1,0];Q.i=3;showQ()},
 boron:()=>{go('mashq');boron()},bcombo:()=>{go('mashq');boron();Q.combo=4;Q.i=4;showQ()},juft:()=>{go('mashq');juft()},jdone:()=>{go('mashq');juft();const l=[...L.querySelectorAll('.pjl')],r=[...L.querySelectorAll('.pjr')];l.forEach((b,i)=>{b.click();L.querySelector('.pjr[data-pk="'+(i===1?2:i===2?1:i)+'"]').click()});pjSend()},
 tasnif:()=>{go('mashq');tasnif()},tans:()=>{go('mashq');tasnif();pick(Q.qs[0].c)}};
const START=window.START||location.hash.slice(1);(ST[START]||ST.home)();
if(START)document.body.classList.add('emb');
</script></body></html>`;
fs.writeFileSync(D + 'namuna-app.html', html);
const SCR=[['home','📺 Bosh · Kunlik serial kartasi'],['story','📺 Serial · qism hikoyasi'],['squiz','📺 Serial · savol'],['sans','📺 Serial · javob, izoh, manba'],['sres','📺 Serial · natija va «davomi ertaga»'],['tayyorlov','Tayyorlov · o‘yinlar'],
 ['boron','⚡ Bo‘ron · katta taymer, 3 variant'],['bcombo','⚡ Bo‘ron · combo'],['juft','🔗 Juftlash · 3 juft'],['jdone','🔗 Juftlash · yuborilgandan keyin'],['tasnif','🗂 Tasnif · vaziyat + toifalar'],['tans','🗂 Tasnif · javob va izoh']];
fs.writeFileSync(D + 'namuna-serial-oyin.html', `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DOYSE namuna — serial va o'yinlar</title>
<style>body{margin:0;background:#dfe7e4;font:600 14px system-ui;color:#13261f}h1{font-size:20px;margin:18px 20px 4px}p{margin:0 20px 14px;color:#4a5f58;font-weight:500}
.g{display:flex;flex-wrap:wrap;gap:22px;padding:0 20px 30px}.c{width:300px}.c b{display:block;margin:0 0 8px;font-size:13px}
.f{width:300px;height:650px;border-radius:34px;overflow:hidden;box-shadow:0 0 0 8px #10201c,0 24px 50px -24px rgba(0,0,0,.5);background:#EDF3F1}
.f iframe{width:390px;height:845px;border:0;transform:scale(.769);transform-origin:0 0}</style></head><body>
<h1>DOYSE · NurPay serial va yangi o‘yinlar — ilovadagi ko‘rinish</h1><p>Har bir telefon jonli: bosib ko‘ring. Kontent — Opus tekshiruvidan o‘tgan haqiqiy natija (serial: 1-mavzu, o‘yinlar: 5-mavzu).</p>
<div class="g">${SCR.map(([h, t]) => `<div class="c"><b>${t}</b><div class="f"><iframe data-s="${h}"></iframe></div></div>`).join('')}</div><script>const APP=${JSON.stringify(html).replace(/<\/script/g, '<\\/script')};document.querySelectorAll('iframe[data-s]').forEach(f=>{f.src=URL.createObjectURL(new Blob([APP.replace('<script>','<script>window.START='+JSON.stringify(f.dataset.s)+';<\\/script><script>')],{type:'text/html'}))})</script></body></html>`);
console.log('ok', (html.length / 1024 | 0) + ' KB');
