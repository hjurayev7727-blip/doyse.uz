/* doyse.uz o'yin platformasi (08.11.2026): katalog (/api?action=oyinlar), o'yin (/api?action=oyin&id=), Telegram orqali kirish, natija. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},D=[],OPEN=null,TOK=null,ME=null,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function svg(s){var d=el('div');d.innerHTML=s;return d.firstChild}
var FANS={jh:['Jinoyat huquqi','#F5B83D'],dhn:['Davlat va huquq nazariyasi','#12A27A'],xoh:['Xalqaro ommaviy huquq','#F5C451'],kh:['Konstitutsiyaviy huquq','#F28B9C'],fh:['Fuqarolik huquqi','#D9D4CB'],mol:['Moliya huquqi','#10B981'],mul:['Mulk huquqi','#84CC16'],mh:['Mehnat huquqi','#F97316']};
/* o'yin turlari: rang, belgi va kartochka rasmi */
var I={
 quiz:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="4" rx="2" fill="currentColor"/><rect x="3" y="10" width="13" height="4" rx="2" fill="currentColor" opacity=".6"/><rect x="3" y="16" width="16" height="4" rx="2" fill="currentColor" opacity=".6"/></svg>',
 tasnif:'<svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="6" rx="1.5" fill="currentColor"/><path d="M3 12h5v9H3zM9.5 12h5v9h-5zM16 12h5v9h-5z" fill="currentColor" opacity=".6"/></svg>',
 xotira:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".5"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor"/></svg>',
 juft:'<svg viewBox="0 0 24 24"><circle cx="5" cy="6" r="2.5" fill="currentColor"/><circle cx="5" cy="18" r="2.5" fill="currentColor"/><circle cx="19" cy="6" r="2.5" fill="currentColor"/><circle cx="19" cy="18" r="2.5" fill="currentColor"/><path d="M7 6.5 17 17.5M7 17.5l10-11" stroke="currentColor" stroke-width="2"/></svg>',
 xron:'<svg viewBox="0 0 24 24"><path d="M2 12h20" stroke="currentColor" stroke-width="2"/><circle cx="5" cy="12" r="2.5" fill="currentColor"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="19" cy="12" r="2.5" fill="currentColor"/></svg>',
 gildirak:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" stroke="currentColor" stroke-width="1.5"/></svg>',
 boron:'<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
 krossvord:'<svg viewBox="0 0 24 24"><path d="M3 9h6V3h6v6h6v6h-6v6H9v-6H3z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
 millioner:'<svg viewBox="0 0 24 24"><path d="M4 20h4v-4h4v-4h4V8h4V4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',
 tergov:'<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m15 15 6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'};
var T={quiz:['Viktorina','#E9B44C','Savolga 4 javobdan birini tanlang. Tez javob qo‘shimcha ball beradi.'],tasnif:['Tasnif','#2BD4B4','Kartochkani to‘g‘ri guruhga suring yoki guruhni bosing.'],xotira:['Xotira','#A19C93','Kartalarni oching va mos juftlarni toping.'],
 juft:['Juftlash','#F2786B'],xron:['Xronologiya','#B2AEA7'],gildirak:['G‘ildirak','#F472B6'],boron:['Bo‘ron','#FB923C'],krossvord:['Krossvord','#A3E635'],millioner:['Millioner','#FACC15'],tergov:['Tergov syujeti','#EF4444']};
var SOON=[['juft','jh','Qoida va modda'],['xron','xoh','Xalqaro huquq tarixi'],['gildirak','kh','Konstitutsiya g‘ildiragi'],['boron','jh','60 soniyalik bo‘ron'],['krossvord','fh','Fuqarolik atamalari'],['millioner','dhn','15 savol zinapoyasi'],['tergov','jh','Ish tergovi: birinchi dalil']];
/* kartochka rasmi: tur bo'yicha generativ kompozitsiya */
/* kartochka rasmi: har tur uchun kinematik 3D render (site/oyin/<tur>.webp), ustida fan monogrammasi */
function art(type,seed,fan){return '<img src="/oyin/'+type+'.webp" alt="" loading="lazy" decoding="async">'+(fan?'<span class="mono">'+fan.toUpperCase()+'</span>':'')}

/* ---------- katalog ---------- */
var fan='all',typ='all',q='',lim=24;
var rail=$('rail'),fans=$('fans'),grid=$('grid');
function api(b){return fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()})}
function fanOn(f){return !OPEN||OPEN[f]}
function railDraw(){rail.textContent='';Object.keys(T).forEach(function(k){var n=D.filter(function(g){return g.type==k&&fanOn(g.fan)}).length,b=el('button','tp');b.type='button';b.style.setProperty('--a',T[k][1]);b.setAttribute('aria-pressed',typ==k);
 var i=el('i');i.style.backgroundImage='url(/oyin/'+k+'.webp)';b.appendChild(i);b.appendChild(document.createTextNode(T[k][0]+' '));b.appendChild(el('span','',n?n+' ta':'tez kunda'));b.onclick=function(){if(!n){toast(T[k][0]+' turi tez kunda ochiladi');return}typ=typ==k?'all':k;lim=24;draw();railDraw();$('oyinlar').scrollIntoView({behavior:still?'auto':'smooth'})};rail.appendChild(b)})}
function fansDraw(){fans.textContent='';[['all','Hammasi','#F3F6F1']].concat(Object.keys(FANS).filter(fanOn).map(function(k){return [k,FANS[k][0],FANS[k][1]]})).forEach(function(f){var b=el('button','fan');b.type='button';b.style.setProperty('--c',f[2]);if(f[0]!='all')b.appendChild(el('i'));b.appendChild(document.createTextNode(f[1]));b.dataset.f=f[0];b.setAttribute('aria-pressed',f[0]==fan);b.onclick=function(){fan=f[0];lim=24;fansDraw();draw()};fans.appendChild(b)})}
$('q').oninput=function(){q=this.value.trim().toLowerCase();lim=24;draw()};
$('more').onclick=function(){lim+=24;draw()};
var NL={quiz:' savol',tasnif:' kartochka',xotira:' juft'};
function card(g,soon,ix){var b=el('button','gc'+(soon?' soon':''));b.type='button';b.style.setProperty('--a',T[g.type][1]);b.style.setProperty('--c',FANS[g.fan][1]);
 var a=el('div','art');a.innerHTML=art(g.type,ix+3,g.fan);b.appendChild(a);
 if(soon)b.appendChild(el('span','lockb','Tez kunda'));else{var p=el('span','play');p.innerHTML='<svg><use href="#i-play"/></svg>';b.appendChild(p)}
 var gb=el('div','gb');gb.appendChild(el('small','',T[g.type][0]));gb.appendChild(el('b','',g.title));var m=el('div','meta');m.appendChild(el('i'));m.appendChild(document.createTextNode(FANS[g.fan][0]+(soon?'':' · '+g.n+NL[g.type])));gb.appendChild(m);b.appendChild(gb);
 b.onclick=soon?function(){toast(T[g.type][0]+' turi tez kunda ochiladi')}:function(){location.hash='o='+g.id};return b}
function topicCard(G,ix){var g0=G[0],tp=typ=='all'?G[ix%G.length]:(G.filter(function(g){return g.type==typ})[0]||g0),b=el('div','gc tc2');b.style.setProperty('--a',T[tp.type][1]);b.style.setProperty('--c',FANS[g0.fan][1]);
 var a=el('button','art');a.type='button';a.setAttribute('aria-label',T[tp.type][0]+': '+g0.title);a.innerHTML=art(tp.type,ix,g0.fan);var im=a.firstChild,h=(ix*47)%100;im.style.objectPosition=(25+h*.5)+'% '+(30+(ix*29)%40)+'%';im.style.transform='scale('+(1.08+((ix*13)%25)/100)+')';
 a.onclick=function(){location.hash='o='+tp.id};b.appendChild(a);var p=el('span','play');p.innerHTML='<svg><use href="#i-play"/></svg>';b.appendChild(p);
 var gb=el('div','gb');gb.appendChild(el('small','',FANS[g0.fan][0]));gb.appendChild(el('b','',g0.title));var ch=el('div','modes');
 G.forEach(function(g){var c=el('button','md2'+(g==tp?' on':''));c.type='button';c.style.setProperty('--a',T[g.type][1]);var i=el('i');i.innerHTML=I[g.type];c.appendChild(i);c.appendChild(document.createTextNode(T[g.type][0]));c.onclick=function(){location.hash='o='+g.id};ch.appendChild(c)});
 gb.appendChild(ch);b.appendChild(gb);return b}
function draw(){var ok=function(g){return fanOn(g.fan)&&(fan=='all'||g.fan==fan)&&(typ=='all'||g.type==typ)&&(!q||(g.title+' '+T[g.type][0]+' '+FANS[g.fan][0]).toLowerCase().indexOf(q)>=0)};
 var by={},order=[];D.filter(ok).forEach(function(g){var k=g.fan+'-'+g.t;if(!by[k]){by[k]=[];order.push(k)}by[k].push(g)});
 grid.textContent='';order.slice(0,lim).forEach(function(k,i){grid.appendChild(topicCard(by[k].length&&D.filter(function(g){return g.fan+'-'+g.t==k&&fanOn(g.fan)}),i))});$('more').hidden=order.length<=lim;
 if(typ=='all'&&!q)SOON.forEach(function(s,i){var g={type:s[0],fan:s[1],title:s[2]};if(fanOn(g.fan)&&(fan=='all'||g.fan==fan))grid.appendChild(card(g,true,i+20))});
 if(!grid.children.length)grid.appendChild(el('p','empty',D.length?'Hech narsa topilmadi. Boshqa fan yoki turni tanlang.':'O‘yinlar yuklanmadi. Sahifani yangilang.'))}
function hero(){var f=$('feat');f.textContent='';['quiz','tasnif','xotira'].forEach(function(t,i){var L=D.filter(function(x){return x.type==t&&fanOn(x.fan)});if(!L.length)return;
 var b=el('button','fp');b.type='button';b.style.setProperty('--a',T[t][1]);var im=el('img');im.src='/oyin/'+t+'.webp';im.alt='';im.loading=i?'lazy':'eager';b.appendChild(im);
 var d=el('div','fpb');d.appendChild(el('small','',L.length+' o‘yin'));d.appendChild(el('h3','',T[t][0]));d.appendChild(el('p','',T[t][2]));var go=el('span','pill','O‘ynash');d.appendChild(go);b.appendChild(d);
 b.onclick=function(){var g=L[Math.floor(Math.random()*L.length)];location.hash='o='+g.id};f.appendChild(b)})}
function render(){railDraw();fansDraw();draw();hero();var n=D.filter(function(g){return fanOn(g.fan)}).length;$('h-g').textContent=n;$('h-f').textContent=OPEN?Object.keys(OPEN).length:Object.keys(FANS).length;route()}
Promise.all([fetch('/api?action=oyinlar').then(function(r){return r.json()}),fetch('/api?action=stats').then(function(r){return r.json()}).catch(function(){return null})]).then(function(x){
 D=(x[0]&&x[0].list)||[];if(x[1]&&x[1].fans){OPEN={};x[1].fans.forEach(function(f){if(f.st=='open')OPEN[f.id]=1})}render()}).catch(function(){render()});
['quiz','tasnif','xotira','juft','xron','krossvord'].forEach(function(k){var t=el('span','tpl');t.style.setProperty('--a',T[k][1]);var i=el('i');i.innerHTML=I[k];t.appendChild(i);t.appendChild(document.createTextNode(T[k][0]));$('tpls').appendChild(t)});
/* havola bilan ulashish: doyse.uz/#o=<id> o'yinni darhol ochadi */
function route(){var m=location.hash.match(/^#o=([a-z0-9-]+)$/);if(m){var g=D.filter(function(x){return x.id==m[1]})[0];if(g)open(g);else if(D.length)toast('O‘yin topilmadi')}else if(G)close(true)}
addEventListener('hashchange',route);
/* hero: skrolda fon sekin yaqinlashadi */
if(!still){var hz=document.querySelector('.hero'),hq=0;addEventListener('scroll',function(){if(hq)return;hq=requestAnimationFrame(function(){hq=0;hz.style.setProperty('--hp',Math.min(1,scrollY/innerHeight).toFixed(3))})},{passive:true})}

/* ---------- umumiy: toast, modal, ovoz, konfetti ---------- */
var tt;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2400)}
[].forEach.call(document.querySelectorAll('[data-soon]'),function(b){b.onclick=function(){toast(b.dataset.soon)}});
function login(on){$('login').classList.toggle('on',on);if(on)$('login').querySelector('.x').focus()}
[].forEach.call(document.querySelectorAll('[data-login]'),function(b){b.onclick=function(){login(true)}});
$('login').onclick=function(e){if(e.target==this||e.target.hasAttribute('data-close'))login(false)};
/* kirish: bot orqali (QR + havola, so'rovni kutish) yoki Telegram Login vidjeti */
try{TOK=localStorage.getItem('dy_web')}catch(e){}
var poll=null;
function setMe(r){ME=r;document.body.classList.toggle('in',!!r);if(r){$('mename').textContent=(r.name||'Profil').split(' ')[0];$('meini').textContent=(r.name||'P').trim().charAt(0).toUpperCase()}}
function saveTok(t,name){TOK=t;try{localStorage.setItem('dy_web',t)}catch(e){}setMe({name:name,res:[]});login(false);toast('Xush kelibsiz, '+((name||'').split(' ')[0]||'do‘st')+'!');if(LAST)saveRes(LAST)}
if(TOK)api({a:'web.me',token:TOK}).then(function(r){if(r.ok)setMe(r);else{TOK=null;try{localStorage.removeItem('dy_web')}catch(e){}}}).catch(function(){});
function loginStart(){clearInterval(poll);var qr=$('qr');qr.textContent='';qr.className='qr wait';$('lgst').textContent='';
 api({a:'web.login.start'}).then(function(r){if(!r.ok)throw 0;var url='https://t.me/'+r.bot+'?start=wl_'+r.code;$('tglink').href=url;qr.className='qr';if(window.QRCode)new QRCode(qr,{text:url,width:300,height:300,correctLevel:QRCode.CorrectLevel.M});
  var t0=Date.now();poll=setInterval(function(){if(!$('login').classList.contains('on')||Date.now()-t0>5*60e3){clearInterval(poll);if(Date.now()-t0>5*60e3)$('lgst').textContent='Vaqt tugadi. Oynani yopib, qayta oching.';return}
   api({a:'web.login.poll',code:r.code,k:r.k}).then(function(x){if(x.token){clearInterval(poll);saveTok(x.token,x.name)}else if(x.err){clearInterval(poll);$('lgst').textContent='Havola eskirdi. Oynani qayta oching.'}}).catch(function(){})},2000)}).catch(function(){$('lgst').textContent='Ulanib bo‘lmadi. Birozdan keyin urinib ko‘ring.'})
 var w=$('tgw');if(!w.firstChild){window.dyTgAuth=function(d){api({a:'web.login.tg',data:d}).then(function(x){if(x.token)saveTok(x.token,x.name);else toast('Kirish tasdiqlanmadi')})};
  var sc=document.createElement('script');sc.async=true;sc.src='https://telegram.org/js/telegram-widget.js?22';sc.setAttribute('data-telegram-login','doyse_uz_bot');sc.setAttribute('data-size','large');sc.setAttribute('data-radius','12');sc.setAttribute('data-onauth','dyTgAuth(user)');sc.setAttribute('data-request-access','write');w.appendChild(sc)}}
var _login=login;login=function(on){_login(on);if(on)loginStart();else clearInterval(poll)};
function prof(on){$('prof').classList.toggle('on',on);if(!on)return;$('pfn').textContent=ME&&ME.name?ME.name+' · natijalar saytda va Telegram ilovasida bitta profilda.':'';var L=$('pfl');L.textContent='';
 api({a:'web.me',token:TOK}).then(function(r){if(!r.ok)return;ME=r;if(!r.res.length){L.appendChild(el('li','','Hali natija yo‘q. Birinchi o‘yinni o‘ynang.'));return}r.res.forEach(function(x){var li=el('li'),d=el('div');d.appendChild(el('b','',x.title));d.appendChild(el('span','',T[x.type][0]+' · '+FANS[x.fan][0]+' · '+new Date(x.t).toLocaleDateString('uz')));li.appendChild(d);li.appendChild(el('em','',x.ok+'/'+x.n));L.appendChild(li)})})}
$('me').onclick=function(){prof(true)};$('prof').onclick=function(e){if(e.target==this||e.target.hasAttribute('data-close'))prof(false)};
$('logout').onclick=function(){api({a:'web.logout',token:TOK});TOK=null;try{localStorage.removeItem('dy_web')}catch(e){}setMe(null);prof(false)};
var LAST=null;
function saveRes(x){LAST=x;if(!TOK)return Promise.resolve(0);return api({a:'web.result',token:TOK,id:x.id,n:x.n,ok:x.ok}).then(function(r){if(r.ok){LAST=null;var s=document.querySelector('.save');if(s){s.textContent='';s.appendChild(el('span','saved','✓ Natija profilingizga saqlandi'+(r.act?', seriya hisoblandi':'')+'.'))}}return r.ok})}
var mute=false;try{mute=localStorage.getItem('dy_mute')=='1'}catch(e){}
function sndIcon(){$('snd').firstChild.firstChild.setAttribute('href',mute?'#i-mute':'#i-snd')}sndIcon();
$('snd').onclick=function(){mute=!mute;try{localStorage.setItem('dy_mute',mute?'1':'0')}catch(e){}sndIcon()};
var ac;function tone(fs,d,type,vol){if(mute)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var t=ac.currentTime;fs.forEach(function(f,i){var o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+i*d);g.gain.linearRampToValueAtTime(vol||.12,t+i*d+.015);g.gain.exponentialRampToValueAtTime(.0001,t+i*d+d*1.8);o.connect(g);g.connect(ac.destination);o.start(t+i*d);o.stop(t+i*d+d*2)})}catch(e){}}
function react(c){var m=$('plm');if(!m)return;m.className='plm';void m.offsetWidth;m.className='plm '+c;try{if(!mute&&navigator.vibrate)navigator.vibrate(c=='ok'?18:[40,40,40])}catch(e){}}
var S={ok:function(){react('ok');tone([660,990],.09,'triangle')},no:function(){react('no');tone([180,140],.12,'sawtooth',.06)},flip:function(){tone([520],.04,'triangle',.07)},win:function(){tone([523,659,784,1047],.11,'triangle')}};
var cv=$('cf'),cx=cv.getContext('2d'),parts=[],raf=0;
function confetti(n,x,y){if(still)return;cv.width=innerWidth;cv.height=innerHeight;var C=['#E3BE6B','#F5E7C6','#2BD4A4','#A19C93','#B2AEA7','#F472B6'];
 for(var i=0;i<n;i++)parts.push({x:x==null?Math.random()*innerWidth:x,y:y==null?-10:y,vx:(Math.random()-.5)*(y==null?3:12),vy:y==null?Math.random()*3+2:-Math.random()*10-3,r:Math.random()*Math.PI,c:C[i%C.length],s:Math.random()*6+4,l:0});
 if(!raf)raf=requestAnimationFrame(step)}
function step(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(function(p){p.vy+=.25;p.x+=p.vx;p.y+=p.vy;p.r+=.15;p.l++;cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.fillStyle=p.c;cx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);cx.restore();return p.y<cv.height+20&&p.l<260});raf=parts.length?requestAnimationFrame(step):0}

/* ---------- o'yin pleyeri ---------- */
var G=null,score=0,pin=$('pin'),timer=null,start=0,miss=[];
function setScore(v){score=v;$('psc').textContent=v}
function bar(f){$('pbar').style.width=(f*100)+'%'}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function open(g){if(!g.items&&!g.pairs){pin.textContent='';$('pl').classList.add('on');document.body.classList.add('lock');fetch('/api?action=oyin&id='+encodeURIComponent(g.id)).then(function(r){return r.json()}).then(function(x){if(!x.ok)throw 0;x.n=g.n;open(x)}).catch(function(){close();toast('O‘yin yuklanmadi. Qayta urinib ko‘ring.')});return}G=g;var pl=$('pl');pl.dataset.t=g.type;if(!$('plm')){var pm=el('div','plm');pm.id='plm';pm.setAttribute('aria-hidden','true');pl.appendChild(pm);var sc=el('div','plsc');sc.setAttribute('aria-hidden','true');pl.appendChild(sc)}pl.style.setProperty('--a',T[g.type][1]);$('ptype').textContent=T[g.type][0]+' · '+FANS[g.fan][0];$('ptitle').textContent=g.title;setScore(0);bar(0);
 pin.textContent='';var w=el('div','intro'),a=el('div','art');a.style.setProperty('--a',T[g.type][1]);a.style.setProperty('--c',FANS[g.fan][1]);a.innerHTML=art(g.type,11,g.fan);w.appendChild(a);w.appendChild(el('h2','',g.title));w.appendChild(el('p','',T[g.type][2]));
 var r=el('div','rules');r.appendChild(el('span','',g.items?g.items.length+' savol':g.pairs.length+' juft'));r.appendChild(el('span','',g.type=='quiz'?'20 soniya':'vaqt hisoblanadi'));r.appendChild(el('span','',FANS[g.fan][0]));w.appendChild(r);
 var b=el('button','pill','Boshlash');b.type='button';b.onclick=function(){start=Date.now();miss=[];({quiz:quiz,tasnif:tasnif,xotira:xotira})[g.type]()};w.appendChild(b);pin.appendChild(w);
 pl.classList.add('on');document.body.classList.add('lock');setTimeout(function(){b.focus()},50)}
function close(fromHash){clearInterval(timer);if(!fromHash&&/^#o=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);$('pl').classList.remove('on');document.body.classList.remove('lock');G=null;document.onkeydown=null}
$('plx').onclick=function(){close()};
addEventListener('keydown',function(e){if(e.key=='Escape'){if($('login').classList.contains('on'))login(false);else if(G)close()}});
/* «Qayta o'ynash» — yangi tasodifiy to'plam */
function again(){var id=G.id,n=G.n;open({id:id,n:n,type:G.type,fan:G.fan,title:G.title})}

/* natija */
function result(ok,total,extra){clearInterval(timer);document.onkeydown=null;bar(1);var f=ok/total,st=f>=.9?3:f>=.6?2:f>=.3?1:0,sec=Math.round((Date.now()-start)/1000);
 pin.textContent='';var w=el('div','intro');var R=2*Math.PI*74;
 var ring=el('div','ring');ring.innerHTML='<svg viewBox="0 0 170 170"><circle class="bgc" cx="85" cy="85" r="74"/><circle class="fgc" cx="85" cy="85" r="74" stroke-dasharray="'+R+'" stroke-dashoffset="'+R+'"/></svg><div><b>'+Math.round(f*100)+'%</b><span>natija</span></div>';w.appendChild(ring);
 var stars=el('div','stars');for(var i=0;i<3;i++)stars.appendChild(svg('<svg><use href="#i-star"/></svg>'));w.appendChild(stars);
 var vd=el('div','verdict'+(st>=2?'':st==1?' mid':' low'),st==3?'Hukm: oqlandi':st==2?'Hukm: yaxshi':st==1?'Hukm: shartli':'Hukm: qayta ko‘rish');w.appendChild(vd);
 var k=el('div','kpi');[[score,'ball'],[ok+'/'+total,extra||'to‘g‘ri'],[Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),'vaqt']].forEach(function(x){var d=el('div');d.appendChild(el('b','',x[0]));d.appendChild(el('span','',x[1]));k.appendChild(d)});w.appendChild(k);
 var a=el('div','acts'),r=el('button','pill','Qayta o‘ynash');r.type='button';r.onclick=again;var o=el('button','ghost','Boshqa o‘yin');o.type='button';o.onclick=function(){close()};a.appendChild(r);a.appendChild(o);w.appendChild(a);
 var sv=el('div','save');if(TOK)sv.appendChild(el('span','','Natija saqlanmoqda…'));else{sv.appendChild(el('span','','Natija va seriya saqlanishi uchun Telegram orqali kiring.'));var lb=el('button','','Kirish');lb.type='button';lb.onclick=function(){login(true)};sv.appendChild(lb)}w.appendChild(sv);saveRes({id:G.id,n:G.type=='xotira'?ok:total,ok:G.type=='xotira'?ok:ok});
 if(miss.length){var m=el('div','miss');m.appendChild(el('h4','','Xatolar ustida ishlash'));var ul=el('ul');miss.forEach(function(x){var li=el('li');li.appendChild(el('b','',x.q));li.appendChild(el('span','','To‘g‘ri: '+x.a));if(x.e)li.appendChild(el('em','',x.e));ul.appendChild(li)});m.appendChild(ul);w.appendChild(m)}
 pin.appendChild(w);pin.parentNode.scrollTop=0;
 requestAnimationFrame(function(){requestAnimationFrame(function(){ring.querySelector('.fgc').style.strokeDashoffset=R*(1-f);[].forEach.call(stars.children,function(s,i){setTimeout(function(){if(i<st){s.classList.add('on');S.ok()}},500+i*260)})})});
 if(st>=2){S.win();confetti(160)}}

/* 1. viktorina */
function quiz(){var it=G.items,i=0,streak=0,KC=['#E9B44C','#2BD4B4','#A19C93','#F2786B'],KL=['A','B','C','D'];
 function q(){clearInterval(timer);pin.parentNode.scrollTop=0;var x=it[i],sec=20,done=false,t0=Date.now();bar(i/it.length);pin.textContent='';
  var h=el('div','qh'),tm=el('div','tmr'),C=2*Math.PI*25;tm.innerHTML='<svg viewBox="0 0 58 58"><circle class="t1" cx="29" cy="29" r="25"/><circle class="t2" cx="29" cy="29" r="25" stroke-dasharray="'+C+'" stroke-dashoffset="0"/></svg><b>20</b>';
  h.appendChild(tm);h.appendChild(el('span','qn',(i+1)+' / '+it.length));var cb=el('span','combo'+(streak>=3?' on':''),'Seriya ×2');h.appendChild(cb);pin.appendChild(h);
  var cs=el('div','case'),cn=el('span','cn','Ish №'+(G.type=='quiz'?'DT':'ST')+'-'+(i+1));cs.appendChild(cn);cs.appendChild(el('span','stamp','TEST'));cs.appendChild(el('div','qq',x.q));pin.appendChild(cs);
  var pw=el('div','pw'),b5=el('button','','50/50 · −30 ball'),bm=el('button','','Modda · −20 ball'),hn=el('div','hint2');b5.type=bm.type='button';pw.appendChild(b5);pw.appendChild(bm);pw.appendChild(hn);pin.appendChild(pw);
  var os=el('div','opts');
  x.o.forEach(function(t,j){var b=el('button','op');b.type='button';b.style.setProperty('--k',KC[j]);b.appendChild(el('kbd','',KL[j]));b.appendChild(document.createTextNode(t));b.onclick=function(){ans(j)};os.appendChild(b)});pin.appendChild(os);
  b5.onclick=function(){if(done)return;b5.disabled=true;setScore(Math.max(0,score-30));var w=[].slice.call(os.children).filter(function(_,k){return k!=x.c});shuffle(w).slice(0,2).forEach(function(b){b.disabled=true;b.classList.add('dim')})};
  bm.onclick=function(){if(done)return;bm.disabled=true;setScore(Math.max(0,score-20));hn.textContent=x.s?'Manba: '+x.s:'Bu savol uchun modda ko‘rsatilmagan.'};
  var c2=tm.querySelector('.t2'),tb=tm.querySelector('b');
  timer=setInterval(function(){sec--;tb.textContent=sec;c2.style.strokeDashoffset=C*(1-sec/20);if(sec<=5)c2.style.stroke='#F0705E';if(sec<=0)ans(-1)},1000);
  document.onkeydown=function(e){var n='1234'.indexOf(e.key);if(n<0)n='abcd'.indexOf(e.key.toLowerCase());if(n>=0&&!done)ans(n);else if(e.key=='Enter'&&done){var nx=pin.querySelector('.ex .pill');if(nx)nx.click()}};
  function ans(j){if(done)return;done=true;clearInterval(timer);var good=j==x.c,bs=[].slice.call(os.children);bs.forEach(function(b,k){b.disabled=true;if(k==x.c)b.classList.add('ok');else if(k==j)b.classList.add('no');else b.classList.add('dim')});
   if(good){streak++;var pts=Math.round((100+Math.max(0,20-(Date.now()-t0)/1000)*2.5)*(streak>=3?2:1));setScore(score+pts);var p=el('span','plus','+'+pts);bs[j].appendChild(p);S.ok();var r=bs[j].getBoundingClientRect();confetti(26,r.left+r.width/2,r.top+r.height/2)}
   else{streak=0;S.no();miss.push({q:x.q,a:x.o[x.c],e:x.e})}cb.classList.toggle('on',streak>=3);
   var ex=el('div','ex'),d=el('div');d.appendChild(el('b','',j<0?'Vaqt tugadi.':good?'To‘g‘ri!':'Noto‘g‘ri.'));d.appendChild(el('p','',x.e));if(x.s)d.appendChild(el('cite','','Manba: '+x.s));ex.appendChild(d);
   var nb=el('button','pill',i+1<it.length?'Keyingi':'Natija');nb.type='button';nb.onclick=function(){i++;i<it.length?q():result(it.length-miss.length,it.length)};ex.appendChild(nb);pin.appendChild(ex);setTimeout(function(){nb.focus({preventScroll:true});ex.scrollIntoView({block:'nearest',behavior:still?'auto':'smooth'})},60)}
 }q()}

/* 2. tasnif */
function tasnif(){var cats=G.cats,deck=shuffle(G.items),i=0,ok=0,BC=['#E9B44C','#2BD4B4','#A19C93','#B2AEA7'];
 pin.textContent='';pin.appendChild(el('div','tq','Kartochkani to‘g‘ri guruhga joylang'));pin.appendChild(el('div','th',G.title));
 var dk=el('div','deck'),bins=el('div','bins');bins.style.setProperty('--n',cats.length);pin.appendChild(dk);pin.appendChild(bins);var fb=el('div');pin.appendChild(fb);pin.appendChild(el('p','hint','Kompyuterda 1–'+cats.length+' tugmalari ham ishlaydi'));
 var B=cats.map(function(c,k){var b=el('button','bin');b.type='button';b.style.setProperty('--bc',BC[k%4]);b.appendChild(el('b','',c));var n=el('span','','0');b.appendChild(n);b.onclick=function(){drop(k)};bins.appendChild(b);return {b:b,n:n,c:0}});
 function show(){pin.parentNode.scrollTop=0;dk.textContent='';bar(i/deck.length);for(var k=Math.min(i+2,deck.length-1);k>=i;k--){var c=el('div','tc'+(k==i+1?' back':k==i+2?' back2':''));c.appendChild(el('small','',(k+1)+' / '+deck.length));c.appendChild(document.createTextNode(deck[k].t));dk.appendChild(c);if(k==i)drag(c)}}
 function drag(c){var sx,sy,on=false;c.onpointerdown=function(e){on=true;sx=e.clientX;sy=e.clientY;c.classList.add('drag');c.setPointerCapture(e.pointerId)};
  c.onpointermove=function(e){if(!on)return;var dx=e.clientX-sx,dy=e.clientY-sy;c.style.transform='translate('+dx+'px,'+dy+'px) rotate('+dx/18+'deg)';B.forEach(function(x){var r=x.b.getBoundingClientRect();x.b.classList.toggle('hot',e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top-40&&e.clientY<r.bottom)})};
  c.onpointerup=c.onpointercancel=function(e){if(!on)return;on=false;c.classList.remove('drag');var k=-1;B.forEach(function(x,j){if(x.b.classList.contains('hot'))k=j;x.b.classList.remove('hot')});if(k>=0)drop(k);else c.style.transform=''}}
 function drop(k){var x=deck[i];if(!x)return;var c=dk.lastChild,good=k==x.c;fb.textContent='';
  if(good){ok++;setScore(score+100);S.ok();B[k].c++;B[k].n.textContent=B[k].c;B[k].b.classList.remove('good');void B[k].b.offsetWidth;B[k].b.classList.add('good');var r=B[k].b.getBoundingClientRect(),cr=c.getBoundingClientRect();c.style.transform='translate('+(r.left+r.width/2-cr.left-cr.width/2)+'px,'+(r.top-cr.top)+'px) scale(.2)';c.style.opacity='0';
   if(x.e){var f=el('div','tfb okk',x.e);fb.appendChild(f)}confetti(18,r.left+r.width/2,r.top)}
  else{S.no();c.classList.add('no');miss.push({q:x.t,a:cats[x.c],e:x.e});B[x.c].c++;B[x.c].n.textContent=B[x.c].c;fb.appendChild(el('div','tfb','To‘g‘ri guruh: «'+cats[x.c]+'». '+(x.e||'')))}
  i++;setTimeout(function(){i<deck.length?show():result(ok,deck.length)},good?520:900)}
 document.onkeydown=function(e){var n=+e.key;if(n>=1&&n<=cats.length)drop(n-1)};show()}

/* 3. xotira */
function xotira(){var P=G.pairs,cards=shuffle(P.map(function(p,k){return {k:k,t:p[0],s:'a'}}).concat(P.map(function(p,k){return {k:k,t:p[1],s:'b'}}))),open1=null,busy=false,moves=0,found=0;
 pin.parentNode.scrollTop=0;pin.textContent='';var st=el('div','mst'),mv=el('div','','Yurish: 0'),fd=el('div','','Topildi: 0 / '+P.length);st.appendChild(mv);st.appendChild(fd);pin.appendChild(st);
 var g=el('div','mg');pin.appendChild(g);
 cards.forEach(function(c){var w=el('div','mc'),b=el('button');b.type='button';b.setAttribute('aria-label','Yopiq karta');var bk=el('span','bk');bk.innerHTML='<svg viewBox="0 0 32 32"><path d="M11 9h5.5a7 7 0 0 1 0 14H11z" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';var fc=el('span','fc'+(c.s=='b'?' b':''),c.t);b.appendChild(bk);b.appendChild(fc);w.appendChild(b);g.appendChild(w);c.w=w;c.b=b;
  b.onclick=function(){if(busy||w.classList.contains('up')||w.classList.contains('done'))return;S.flip();w.classList.add('up');b.setAttribute('aria-label',c.t);
   if(!open1){open1=c;return}moves++;mv.textContent='Yurish: '+moves;var a=open1;open1=null;
   if(a.k==c.k&&a.s!=c.s){found++;fd.textContent='Topildi: '+found+' / '+P.length;setScore(score+Math.max(40,160-moves*10));bar(found/P.length);setTimeout(function(){a.w.classList.add('done');w.classList.add('done');S.ok();var r=w.getBoundingClientRect();confetti(24,r.left+r.width/2,r.top+r.height/2);if(found==P.length)setTimeout(function(){result(P.length,moves,'juft / yurish')},900)},350)}
   else{busy=true;setTimeout(function(){a.w.classList.add('miss');w.classList.add('miss');S.no()},450);setTimeout(function(){[a,c].forEach(function(x){x.w.classList.remove('up','miss');x.b.setAttribute('aria-label','Yopiq karta')});busy=false},1200)}}});
}
})();
