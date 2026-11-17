/* doyse.uz prod qatlami (QURISH-REJA 1-bosqich): v6 namuna kodi ustida — soxta manbalar haqiqiy API ga almashtiriladi.
   Qoida: haqiqiy ma'lumoti yo'q blok prodda ko'rsatilmaydi (soxta raqam/ism yo'q). Sayt sessiyasi → stok → Mini App amallari. */
var _v5sem=V.seminar,REAL=1,SES=null,STOK=null,MYRES={},TOPL={},MEOK=false;
function api(b){return fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()}).catch(function(){return {err:'net'}})}
function sget(k){try{return localStorage.getItem(k)}catch(e){return null}}function sset(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
/* ma'lumotni qayta qurish (v3 dagi D/BY/TP/TPK — joyida) */
function rebuild(list,open){OPENF.length=0;open.forEach(function(f){OPENF.push(f)});D.length=0;Object.keys(BY).forEach(function(k){delete BY[k]});TP.length=0;Object.keys(TPK).forEach(function(k){delete TPK[k]});
 list.filter(function(g){return OPENF.indexOf(g.fan)>=0}).forEach(function(g){D.push(g);BY[g.id]=g;var k=g.fan+'-'+g.t;if(!TPK[k]){TPK[k]={k:k,fan:g.fan,t:g.t,title:g.title,games:[]};TP.push(TPK[k])}TPK[k].games.push(g)})}
/* namunaga xos qismlar o'rniga haqiqiylari */
myBest=function(g){var r=MYRES[g.id];return r?{p:Math.round(r.ok/r.n*100),s:r.ok/r.n>=.9?3:r.ok/r.n>=.6?2:1}:null};
pick=function(n,seed,f){var L=D.filter(f||function(){return true}).slice();L.sort(function(a,b){return hs(a.id+seed)-hs(b.id+seed)});return L.slice(0,n)};
gk=function(g,opt){opt=opt||{};var b=guest?null:myBest(g);
 return '<div class="gk" data-go="#/o/'+g.id+'" style="--a:'+T[g.type][1]+';--c:'+FANS[g.fan][1]+'"><div class="cv"><img src="'+cov(g.fan,g.t,g.type)+'" alt="" loading="lazy"><span class="cvt"><i>'+I[g.type]+'</i>'+T[g.type][0]+'</span>'+(b?stars(b.s):'')+'</div>'+
  '<div class="bd"><span class="tag" style="--c:'+FANS[g.fan][1]+'">'+esc(FANS[g.fan][0])+'</span><b>'+esc(g.title)+'</b><div class="mr">'+(b?'Mening natijam <em>'+b.p+'%</em>':T[g.type][0]+' · '+g.n+NL[g.type])+'</div></div></div>'};
function topList(fan){return (TOPL[fan||'all']||[]).map(function(x){return {n:x.name,g:x.gr||FANS[x.fan]&&FANS[x.fan][0]||'',xp:x.p}})}
function trow2(r,i){return '<div class="tr'+(r.me?' me':'')+'"><span class="n">'+(i+1)+'</span>'+av(r.n)+'<div><b>'+esc(r.n)+'</b><small>'+esc(r.g)+'</small></div><em>'+fmt(r.xp)+' to‘g‘ri</em></div>'}
/* ---------- bosh sahifa (haqiqiy) ---------- */
V.home=function(){var N=STATS.n||{},g0=pick(1,'h'+new Date().getDate())[0];if(!g0)return '<p class="sub2">Yuklanmoqda…</p>';var t0=TPK[g0.fan+'-'+g0.t],r=rankOf(ME.xp),nx=RANKS[RANKS.indexOf(r)+1];
 var hero=guest||!MEOK?'<section class="h5"><div><span class="tg5"><b>DOYSE</b>Huquq bo‘yicha yagona platforma</span><h1 class="cap">O‘ynab <em>o‘rganing.</em></h1><p>O‘rganing, mashq qiling, imtihonga tayyorlaning va seminarda bellashing — 1 profilda, saytda ham, Telegramda ham.</p><div class="acts2" style="margin-top:22px">'+(guest?'<button class="pill" data-login>Telegram bilan kirish</button>':'<a class="pill" href="https://t.me/doyse_uz_bot">Telegramda ro‘yxatdan o‘tish</a>')+'<button class="ghost" style="color:#fff" data-go="#/kashf">Mashqni ko‘rish</button></div><div class="stt"><div>'+ccount(N.talaba||0)+'talaba</div><div>'+ccount(N.javob||0)+'javob</div><div>'+ccount(D.length)+'o‘yin</div></div></div><div></div></section>'
 :'<section class="h5"><div><span class="tg5"><b>'+r[2]+' '+r[1]+'</b>Bugungi mashq</span><h1 class="cap">Salom, <em>'+esc(ME.name.split(' ')[0])+'.</em></h1><p>'+esc(g0.title)+' · '+T[g0.type][0]+' · '+g0.n+NL[g0.type]+'</p><div class="acts2" style="margin-top:22px"><button class="pill" data-play="'+g0.id+'">▶ Boshlash</button></div><div class="stt"><div><b>🔥 '+ME.streak+'</b>kunlik seriya</div>'+(ME.place?'<div><b>#'+ME.place+'</b>haftalik o‘rin</div>':'')+'<div><b>'+fmt(ME.xp)+'</b>XP'+(nx?' · '+nx[1]+'gacha '+fmt(nx[3]-ME.xp):'')+'</div></div></div><div></div></section>';
 var h=hero+'<div class="hd"><h2>'+(guest?'Qayerdan boshlaymiz?':'Bugungi yo‘l')+'</h2><span class="sub2">O‘rganing → mashq qiling → imtihon</span></div><div class="yol">'+
  '<div class="ys" data-go="#/darslar/m/'+t0.k+'"><span class="n6">1</span><div><small>O‘rganish</small><b>'+esc(t0.title)+'</b><span>Konspekt va manbalar</span></div></div>'+
  '<div class="ys" data-play="'+g0.id+'"><span class="n6">2</span><div><small>Mashq</small><b>'+T[g0.type][0]+' · '+g0.n+NL[g0.type]+'</b><span>Natija profilga yoziladi</span></div></div>'+
  '<div class="ys" data-go="#/aplus"><span class="n6">3</span><div><small>Imtihon</small><b>A+ Sertifikat</b><span>Milliy sertifikat tayyorlovi</span></div></div></div>';
 var mine=Object.keys(MYRES).map(function(id){return BY[id]}).filter(Boolean).slice(0,4);
 if(mine.length)h+='<div class="hd"><h2>Davom ettirish</h2><a href="#/profil">Hammasi</a></div><div class="gg">'+mine.map(function(g){return gk(g)}).join('')+'</div>';
 h+='<div class="hd"><h2>Fanlar</h2><a href="#/kashf">Mashq</a></div>'+fanTiles();
 return h};
/* ---------- o'yin sahifasi: faqat haqiqiy ma'lumot ---------- */
V.o=function(a){var g=BY[a[1]];if(!g)return '<p class="sub2">O‘yin topilmadi.</p>';CUR={fan:g.fan,t:g.t};var tp=TPK[g.fan+'-'+g.t],b=myBest(g),url='https://doyse.uz/#/o/'+g.id,top=topList(g.fan).slice(0,10);
 var h='<section class="gh" style="--a:'+T[g.type][1]+';--kb:url('+IMG[g.type]+')"><div class="cvb"><img src="'+cov(g.fan,g.t,g.type)+'" alt=""></div><div><div class="bc"><a href="#/kashf">Mashq</a> / <a href="#/fanlar/'+g.fan+'">'+FANS[g.fan][0]+'</a></div><h1>'+esc(g.title)+'</h1><p>'+T[g.type][2]+' Har o‘yinda bankdan yangi '+g.n+NL[g.type]+'.</p>'+
  '<div class="mdt">'+tp.games.map(function(x){return '<button data-go="#/o/'+x.id+'" style="--a:'+T[x.type][1]+'" aria-pressed="'+(x.id==g.id)+'"><i>'+I[x.type]+'</i>'+T[x.type][0]+'</button>'}).join('')+'</div>'+
  '<div class="acts2" style="margin-top:16px"><button class="pill" data-play="'+g.id+'">▶ O‘ynash</button><a class="ghost" style="color:#fff" href="#/darslar/m/'+tp.k+'">Mavzu darsi</a><a class="ghost" style="color:#fff" href="/panel">Seminarda o‘tkazish</a></div></div></section>';
 h+='<div class="g2" style="margin-top:6px"><div>'+(top.length?'<div class="hd"><h2>'+FANS[g.fan][0]+': haftalik TOP</h2></div><div class="cd gl"><div class="tl">'+top.map(trow2).join('')+'</div></div>':'')+
  '<div class="hd"><h2>O‘xshash o‘yinlar</h2></div><div class="row">'+pick(6,g.id,function(x){return x.fan==g.fan&&x.id!=g.id}).map(function(x){return gk(x)}).join('')+'</div></div>'+
  '<div style="display:grid;gap:16px;margin-top:30px">'+(b?'<div class="cd gl"><h2 style="font-size:22px;margin-bottom:8px">Mening natijam</h2><b style="font:400 44px/1 Caslon,Georgia,serif;color:var(--gold)">'+b.p+'%</b></div>':'')+
  '<div class="cd gl"><h2 style="font-size:22px;margin-bottom:10px">Ulashish</h2><div class="shr"><div class="qrb" id="qrb"></div><div style="flex:1;display:grid;gap:8px"><input readonly value="'+url+'"><button class="ghost" style="min-height:40px" data-copy="'+url+'">Havolani nusxalash</button></div></div></div></div></div>';
 setTimeout(function(){var q=$('qrb');if(q&&window.QRCode)new QRCode(q,{text:url,width:164,height:164,correctLevel:QRCode.CorrectLevel.M})},0);return h};
/* ---------- O'rganish: mavzu darsi = konspekt (bank izohi + manba) + o'yinlar; video yuklanguncha yo'q ---------- */
V.darslar=function(a){if(a[1]=='m'&&a[2])return lessonPage(a[2]);
 return '<div class="hd"><div><h2>O‘rganish</h2><span class="sub2">Mavzuni o‘qing, keyin o‘ynab mustahkamlang</span></div></div>'+OPENF.map(function(f){var L=TP.filter(function(t){return t.fan==f});return '<div class="hd"><h2 style="font-size:22px">'+FANS[f][0]+'</h2><span class="sub2">'+L.length+' mavzu</span></div><div class="lsn">'+L.map(function(t){return '<div class="lc" data-go="#/darslar/m/'+t.k+'"><div class="cv"><img src="'+cov(t.fan,t.t)+'" alt="" loading="lazy"></div><div class="bd2"><b>'+esc(t.title)+'</b><small>Konspekt · '+t.games.length+' o‘yin</small></div></div>'}).join('')+'</div>'}).join('')};
/* ---------- Imtihon (A+): 2-bosqichgacha A+ ilovasiga ---------- */
/* ---------- Jonli: kod → Telegram ilovada xona; ustoz → panel ---------- */
V.seminar=function(){return '<div class="joinb"><div><h2>Darsga kirish</h2><p>Ustoz doskada ko‘rsatgan kodni kiriting — seminar yoki jonli o‘yin, o‘zi aniqlanadi.</p></div>'+joinBox()+'</div>'+
 '<div class="hd"><h2>Ustoz uchun</h2></div><div class="cls"><div class="cs2 gl"><span class="tag">Jonli seminar</span><b style="margin-top:6px">Doskada o‘yin</b><p class="sub2" style="margin:6px 0 12px">Seminar ochiladi: ekranda doska, katta QR va kod; talabalar telefondan jamoa bo‘lib javob beradi.</p><a class="pill sm" href="/panel">Ustoz paneli</a></div><div class="cs2 gl"><span class="tag" style="--c:#999389">Ma’ruza rejimi</span><b style="margin-top:6px">Bir nechta guruh</b><p class="sub2" style="margin:6px 0 12px">1 xonada bir nechta guruh bellashadi; davomat har guruh jurnaliga yoziladi.</p><a class="ghost" href="/panel">Panelda yoqish</a></div><div class="cs2 gl"><span class="tag" style="--c:#F5B83D">Sinab ko‘rish</span><b style="margin-top:6px">Jonli doska namunasi</b><p class="sub2" style="margin:6px 0 12px">Doska va talaba telefoni yonma-yon (namuna).</p><button class="ghost" data-smode="doska">Ochish</button></div></div>'};
document.addEventListener('input',function(e){if(!e.target.closest('#codein'))return;e.stopImmediatePropagation();var I2=[].slice.call(document.querySelectorAll('#codein input')),i=I2.indexOf(e.target);e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(e.target.value&&I2[i+1])I2[i+1].focus();
 if(I2.every(function(x){return x.value})){var c=I2.map(function(x){return x.value}).join('');location.href='https://t.me/doyse_uz_bot?startapp=r_'+c}},true);
var _sem=V.seminar;V.seminar=function(a){return smode=='doska'?'<div class="hd"><h2>Jonli doska (namuna)</h2><button class="ghost" data-smode="kod">← Chiqish</button></div>'+_v5sem(a).replace(/^[\s\S]*?<section class="jd">/,'<section class="jd">'):_sem(a)};
/* ---------- Reyting (haqiqiy) ---------- */
var rfan='all';
V.reyting=function(){var L=topList(rfan),h='<div class="hd"><div><h2>Reyting</h2><span class="sub2">Bu haftaning to‘g‘ri javoblari · har dushanba yangilanadi</span></div></div><div class="fc2" style="margin-bottom:16px"><button class="fch" data-rfan="all" aria-pressed="'+(rfan=='all')+'">Hamma fan</button>'+OPENF.map(function(f){return '<button class="fch" data-rfan="'+f+'" style="--c:'+FANS[f][1]+'" aria-pressed="'+(rfan==f)+'"><i></i>'+FANS[f][0]+'</button>'}).join('')+'</div>';
 if(!L.length){loadTop(rfan);return h+'<div class="cd gl"><p class="sub2">Yuklanmoqda…</p></div>'}
 if(L.length>=3)h+='<div class="pod">'+[1,0,2].map(function(i){var r=L[i];return '<div class="pd"><span class="md3">'+(i+1)+'</span>'+av(r.n)+'<b>'+esc(r.n)+'</b><span>'+esc(r.g)+'</span><em>'+fmt(r.xp)+' to‘g‘ri</em></div>'}).join('')+'</div>';
 return h+'<div class="cd gl"><div class="tl">'+L.slice(L.length>=3?3:0).map(function(r,i){return trow2(r,i+(L.length>=3?3:0))}).join('')+'</div></div>'};
function loadTop(f){if(TOPL['_l'+f])return;TOPL['_l'+f]=1;api({a:'top',fan:f=='all'?'':f}).then(function(r){TOPL[f]=r.list||[];if(/reyting|#\/o\//.test(location.hash))route()})}
/* ---------- Profil (haqiqiy) ---------- */
V.profil=function(){if(guest)return loginNeed();if(!MEOK)return '<div class="cd gl" style="text-align:center;padding:40px"><h2>Telegramda ro‘yxatdan o‘ting</h2><p class="sub2" style="margin:8px 0 18px">Profil, seriya va natijalar DOYSE botida ro‘yxatdan o‘tgach ochiladi.</p><a class="pill" href="https://t.me/doyse_uz_bot">Botni ochish</a></div>';
 var r=rankOf(ME.xp),i=RANKS.indexOf(r),nx=RANKS[i+1],pc=nx?Math.round((ME.xp-r[3])/(nx[3]-r[3])*100):100;
 var h='<div class="cd ph2 gl">'+av(ME.name)+'<div><h1>'+esc(ME.name)+'</h1><span class="rk">'+r[2]+' '+r[1]+'</span><div class="xb2"><i style="width:'+pc+'%"></i></div><span class="sub2">'+fmt(ME.xp)+' XP'+(nx?' · '+nx[1]+'gacha '+fmt(nx[3]-ME.xp)+' XP':'')+'</span></div><div class="acts2"><a class="pill" href="https://t.me/doyse_uz_bot/app">Telegram ilovasi</a><button class="ghost" data-logout>Chiqish</button></div></div>';
 h+='<div class="kp" style="margin:16px 0 0">'+[['🔥 '+ME.streak,'kunlik seriya'],[fmt(ME.coin),'coin'],[fmt(ME.games),'javob'],[ME.acc+'%','aniqlik']].map(function(x){return '<div class="cd gl" style="padding:14px 16px;min-width:140px"><b style="font:800 26px/1.1 Bricolage,sans-serif;color:var(--gold)">'+x[0]+'</b><br><span class="sub2">'+x[1]+'</span></div>'}).join('')+'</div>';
 h+='<div class="hd"><h2>Ligalar</h2></div><div class="lgs">'+RANKS.map(function(x,j){return '<div class="'+(j==i?'on':'')+'"><b>'+x[2]+'</b><span>'+x[1]+'</span><small>'+fmt(x[3])+' XP dan</small></div>'}).join('')+'</div>';
 var R=Object.keys(MYRES).map(function(id){return [BY[id],MYRES[id]]}).filter(function(x){return x[0]});
 if(R.length)h+='<div class="hd"><h2>Saytdagi natijalarim</h2></div><div class="cd gl"><div class="tl">'+R.map(function(x){var g=x[0],r2=x[1];return '<div class="tr" data-go="#/o/'+g.id+'" style="cursor:pointer;grid-template-columns:1fr auto"><div><b>'+esc(g.title)+'</b><small>'+T[g.type][0]+' · '+FANS[g.fan][0]+'</small></div><em>'+r2.ok+'/'+r2.n+'</em></div>'}).join('')+'</div></div>';
 return h+door()};
/* ustoz bo'limlari saytda 3-bosqichda — hozircha panel */
/* ---------- kirish: bot orqali (QR + kutish) ---------- */
var poll=null;
function fLogin(){var url;mdl('<div class="lgn-hd"><img src="sayt/wow/d-talaba.webp" alt="" width="96" height="96"><h3>Doyse’ga kirish</h3><p class="sub2">Telegram orqali bir bosishda. Natijalaringiz saqlanadi.</p></div><a class="pill lgbig" id="ltg" target="_blank" rel="noopener" href="https://t.me/doyse_uz_bot">Telegram bilan kirish</a><p class="sub2 lgst" id="lst" aria-live="polite">Kutilmoqda…</p><p class="note">Telegram ilovasi bilan bitta profil.</p><details class="lqrw"><summary>Kompyuterdamisiz? QR bilan kiring</summary><div class="lqrb"><div id="lqr">…</div><p class="sub2" id="ltm"></p></div></details>');
 {var md=$('mdl').querySelector('.md');md.classList.remove('lg-s');md.classList.add('lgn')}   // 17.11 (egasi 6-poll): kirish oynasi — oq karta, qora hoshiya, shisha yo'q
 clearInterval(poll);api({a:'web.login.start'}).then(function(r){if(!r.ok){$('lst').textContent='Ulanib bo‘lmadi. Birozdan keyin urinib ko‘ring.';return}url='https://t.me/'+r.bot+'?start=wl_'+r.code;sset('dy_wl',r.code+'|'+Date.now()+'|'+(r.k||''));$('ltg').href=url;if(r.num){var nb=$('lnum');if(!nb){$('lst').insertAdjacentHTML('beforebegin','<p class="lnum" id="lnum"></p>');nb=$('lnum')}nb.innerHTML='Botda shu raqamni tanlang: <b>'+r.num+'</b>'}$('lqr').textContent='';if(window.QRCode)new QRCode($('lqr'),{text:url,width:152,height:152,correctLevel:QRCode.CorrectLevel.M});
  var t0=Date.now(),busy=0,pk=function(){if(!$('mdl')||!$('mdl').classList.contains('on')){clearInterval(poll);LPK=null;return}var left=5*60e3-(Date.now()-t0);if(left<=0){clearInterval(poll);LPK=null;sset('dy_wl',null);lgOld('Kod eskirdi.');return}var m=$('ltm');if(m)m.textContent='Kod yana '+Math.floor(left/60e3)+':'+String(Math.floor(left/1e3)%60).padStart(2,'0')+' amal qiladi';if(busy)return;busy=1;
   api({a:'web.login.poll',code:r.code,k:r.k}).then(function(x){busy=0;if(x.token){clearInterval(poll);LPK=null;sset('dy_wl',null);SES=x.token;sset('dy_web',x.token);closeAll();boot(true)}else if(x.err&&x.err!=='slow'){clearInterval(poll);LPK=null;sset('dy_wl',null);lgOld('Kirish bekor qilindi yoki kod eskirdi.')}})};
  LPK=pk;poll=setInterval(pk,2000)})}
/* kod muddati tugasa — jim to'xtamaydi: sabab va «Yangi kod» tugmasi */
function lgOld(t){var s=$('lst'),m=$('ltm');if(m)m.textContent='';if(s)s.innerHTML=esc(t)+'<br><button class="pill" type="button" data-lgnew style="margin-top:8px">Yangi kod</button>'}
document.addEventListener('click',function(e){if(e.target.closest('[data-lgnew]'))fLogin()});
/* 09.11: telefonda Telegram'dan qaytganda darhol tekshirish (fon rejimida taymerlar to'xtaydi) */
var LPK=null;['visibilitychange','focus','pageshow'].forEach(function(ev){(ev=='visibilitychange'?document:window).addEventListener(ev,function(){if(LPK&&document.visibilityState!='hidden')LPK()})});
login=function(on){if(on)fLogin();else{var o=$('mdl');if(o)o.classList.remove('on')}};
document.addEventListener('click',function(e){var t=e.target.closest('[data-logout],[data-rfan]');if(!t)return;e.stopPropagation();
 if(t.hasAttribute('data-logout')){api({a:'web.logout',token:SES});SES=null;STOK=null;sset('dy_web',null);sset('dy_stok',null);guest=true;MEOK=false;rerender();return}
 if(t.dataset.rfan){rfan=t.dataset.rfan;route()}},true);
saveRes=function(x){if(!SES)return Promise.resolve(0);return api({a:'web.result',token:SES,id:x.id,n:x.n,ok:x.ok}).then(function(r){if(r.ok){MYRES[x.id]={n:x.n,ok:x.ok};var s=document.querySelector('.save');if(s){s.textContent='';s.appendChild(el('span','','✓ Natija profilingizga saqlandi'+(r.act?', seriya hisoblandi':'')+'.'))}}return r.ok})};
/* 12.11 (21-qaror): katalogdan tashqari natija (simulyatsiya, daraja testi) serverga — XP va seriya shu orqali */
function resSave(id,fan,n,ok){if(!SES||!n)return Promise.resolve(0);return api({a:'web.result',token:SES,id:id,fan:fan,n:n,ok:ok}).then(function(r){if(!r.ok)toast('Natija serverga saqlanmadi. Internetni tekshiring.');return r.ok})}
/* ---------- ishga tushirish ---------- */
function boot(fresh){SES=SES||sget('dy_web');
 var base=Promise.all([fetch('/api?action=oyinlar&k=3').then(function(r){return r.json()}),fetch('/api?action=stats&k=3').then(function(r){return r.json()})]).then(function(x){var open=(x[1].fans||[]).filter(function(f){return f.st=='open'}).map(function(f){return f.id});STATS.n=x[1].n||{};STATS.fans=x[1].fans||[];STATS.fans.forEach(function(f){if(!FANS[f.id])FANS[f.id]=[f.n,(f.c&&f.c[0])||'#888']});STATS.p=x[1].p||null;rebuild(x[0].list||[],open)});
 var me=!SES?Promise.resolve():api({a:'web.fans',token:SES}).then(function(f){if(f.err){if(f.err==='auth'){SES=null;sset('dy_web',null)}else{guest=true;if((BOOTR=(BOOTR||0)+1)<4)setTimeout(function(){boot(false)},3000*BOOTR)}return}BOOTR=0;guest=false;ME.name=f.name||ME.name;ME.staff=f.staff?1:0;ME.noreg=f.noreg?1:0;ME.my=f.my||[];ME.premium=f.prem?1:0;ME.vip=f.vip?1:0;ME.ob=f.ob||null;ME.fio=f.fio?1:0;if(f.noreg||!f.my.length){MEOK=false;return}
  var fan=(f.my.filter(function(m){return m.fan==f.last})[0]||f.my[0]).fan;return api({a:'web.use',token:SES,fan:fan}).then(function(u){if(!u.stok)return;STOK=u.stok;return Promise.all([api({a:'v33.home',stok:STOK}),api({a:'me.stats',stok:STOK}),api({a:'web.me',token:SES})]).then(function(r){var h=r[0],m=r[1],w=r[2];
   if(h.ok){ME.xp=h.xp||0;ME.coin=h.coins||0;ME.streak=(h.streak&&(h.streak.cur??h.streak.streak))||0;ME.games=(h.stats&&h.stats.total)||0;ME.acc=(h.stats&&h.stats.acc)||0;MEOK=true}if(m.ok)ME.place=m.place||0;if(w.ok){(w.res||[]).forEach(function(x){if(!MYRES[x.id])MYRES[x.id]={n:x.n,ok:x.ok}});Object.keys(w.best||{}).forEach(function(id){if(!MYRES[id])MYRES[id]={n:w.best[id][0],ok:w.best[id][1]}})}})})});
 if(!SES)guest=true;
 var home0=function(){return guest&&!SES&&/^(#\/?)?$/.test(location.hash)};   // 17.11: mehmon Boshi (wow17) ma'lumot kutmaydi — kulrang skelet ~1–5 s turardi
 if(home0())setTimeout(function(){if(home0())rerender()},0);   // keyingi qatlamlar (wow17 V.home) yuklangach
 Promise.all([base,me]).then(function(){if(!(home0()&&document.getElementById('w17')))rerender();if(fresh)toast('Xush kelibsiz, '+(ME.name||'').split(' ')[0]+'!')}).catch(function(){rerender()})}
guest=true;ME.name='';ME.xp=0;ME.coin=0;ME.streak=0;ME.games=0;ME.acc=0;ME.place=0;
boot(false);
// 18.11 (egasi: «har yangilanishda qayta kirishni so'rayapti»): kalit faqat sahifa ochilganda o'qilardi — boshqa oynada kirilsa yoki
// lahzalik xatoda sahifa «Kirish» holatida qolardi. Endi: boshqa oynadagi kirish/chiqish va sahifaga qaytishda kalit qayta tekshiriladi.
var BOOTR=0;
addEventListener('storage',function(e){if(e.key!=='dy_web')return;SES=e.newValue||null;if(!SES){guest=true;MEOK=false;rerender()}else boot(false)});
document.addEventListener('visibilitychange',function(){if(document.visibilityState!=='visible')return;var t=sget('dy_web')||null;if(t&&(t!==SES||guest)){SES=t;boot(false)}});

function top2(){$('tbr').innerHTML=(guest?'<button class="pill" style="min-height:38px;padding:0 16px;font-size:14px" data-login>Kirish</button>':(MEOK?'<span class="chp">🔥 '+ME.streak+'</span><span class="chp hide" id="coinTo">'+ic('coin').replace('<svg','<svg width="16" height="16"')+fmt(ME.coin)+'</span>':'')+'<a href="#/profil">'+av(ME.name||'D')+'</a>')}
