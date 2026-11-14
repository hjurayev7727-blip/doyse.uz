/* ---------- bosh sahifa v7 — «Tergov taxtasi» (QARORLAR-SAYT-v2 164–184) ----------
   Hero: tungi kabinet devori, dalillar (bugungi kazus, fanlar, TOP-3, jonli raqam, A+, seminar) oltin-qizil ip bilan bog'langan;
   sichqoncha bilan o'rtacha tebranish. Kazus dalili bosilsa — 1 savollik ish (kirishsiz). Kirganga — tergovchi guvohnomasi.
   Pastda: jonli yuguruvchi qator, 12 o'yin turi galereyasi (mini-demo), fanlar kitob javoni. Haqiqiy ma'lumoti yo'q dalil chiqmaydi. */
var LU={play:'<path d="M7 4.5v15l12-7.5z"/>',arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3z"/><path d="M3 10h18l-1.6 8.2A2 2 0 0 1 17.4 20H6.6a2 2 0 0 1-2-1.8z"/>',
 trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 20a6.5 6.5 0 0 0-2.4-5"/>',
 radio:'<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/>',
 file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',flame:'<path d="M12 22a7 7 0 0 0 7-7c0-4-3-6.5-4-10-2 2-2.5 4-2.5 6-1.5-1-2.5-2.5-2.5-4.5C7 8.5 5 11.5 5 15a7 7 0 0 0 7 7z"/>',
 coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.6-.8-1.6-1.2-2.8-1.2-1.7 0-3 .9-3 2.1 0 2.9 6 1.4 6 4.1 0 1.2-1.3 2.2-3 2.2-1.3 0-2.4-.5-3-1.4M12 6v2M12 16.4v1.6"/>',
 badge:'<path d="M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="m9 12 2 2 4-4"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',book:'<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',send:'<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m10 13 4-4"/>'};
function lu(k,s){return '<svg class="lu" viewBox="0 0 24 24" width="'+(s||18)+'" height="'+(s||18)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LU[k]+'</svg>'}
var CZ=null,CZQ=null,TWD=0;   // ochilgan kazus: o'yin + savol
/* dalil: [id, x%, y%, qiyalik, chuqurlik, html, data-attr] — keng va tor ekran uchun alohida joylar (--x/--y, --mx/--my) */
function ev(id,p,m,rot,dep,cls,attr,inner){return '<div class="ev '+cls+'" id="ev-'+id+'" style="--x:'+p[0]+'%;--y:'+p[1]+'%;--mx:'+m[0]+'%;--my:'+m[1]+'%;--r:'+rot+'deg" data-dep="'+dep+'" '+attr+' tabindex="0" role="button"><i class="pin"></i>'+inner+'</div>'}
/* v9 (197–208): o'ng yarimda doyse taxtasi; oldida Doysecha qo'lida «Bugungi doyse» (bosilsa ochiladi). Telefonda faqat Doysecha kartasi (201). */
function dno(){var d=new Date();return (d.getDate()+'').padStart(2,'0')+(d.getMonth()+1+'').padStart(2,'0')}
function boardHtml(g0){var lg=!guest&&MEOK,N=STATS.n||{},tp=g0&&TPK[g0.fan+'-'+g0.t],top=topList('all').slice(0,3),E=[],L=[];
 OPENF.slice(0,2).forEach(function(f,i){var n=TP.filter(function(t){return t.fan==f}).length;E.push(ev('f'+f,[i?82:58,i?9:5],[0,0],i?5:-6,1.1,'card desk','data-go="#/fanlar/'+f+'" style="--fc:'+FANS[f][1]+'"','<small class="mk9">'+n+' doyse</small><b>'+esc(FANS[f][0])+'</b><span class="ln"></span><span class="ln s"></span>'))});
 if(lg){var r=rankOf(ME.xp);E.push(ev('id',[83,0],[0,0],3,1.8,'badge9 desk','data-go="#/profil"','<span class="clip"></span><span class="bh"><small class="mk9">Sizning doysengiz</small></span><div class="bb">'+av(ME.name||'D','big')+'<div><b>'+esc(ME.name)+'</b><small>'+esc(r[1])+' ligasi</small></div></div><div class="bs"><span>'+lu('flame',14)+ME.streak+'<small>seriya</small></span><span>'+lu('coin',14)+fmt(ME.coin)+'<small>coin</small></span><span>'+lu('badge',14)+ME.games+'<small>mashq</small></span></div>'))}
 if(N.javob)E.push(ev('live',[57,62],[0,0],-5,.8,'sticky desk','data-go="#/reyting"','<b>'+fmt(N.javob)+'</b><span>javob</span><span class="dot"><i class="live-dot"></i>jonli</span>'));
 if(top.length)E.push(ev('top',[84,54],[0,0],6,1.5,'polaroid desk','data-go="#/reyting"','<div class="ph">'+top.map(function(r,i){return '<span class="pf">'+av(r.n)+'<em>'+(i+1)+'</em></span>'}).join('')+'</div><b class="hand">Haftaning TOP-'+top.length+'</b>'));
 if(g0)E.push('<div class="dc9" id="ev-dc" data-dep="0.5" style="--x:66%;--y:30%"><div class="dcd paper" data-case="'+g0.id+'" tabindex="0" role="button"><i class="pin"></i><span class="stamp">Bugungi</span><small class="mk9">Doyse № '+dno()+' · '+esc(FANS[g0.fan][0])+'</small><b>'+esc(tp?tp.title:g0.title)+'</b><span class="cta">'+lu('folder',15)+'Doyseni ochish</span></div>'+XD('salom',190,FANS[g0.fan][1],1)+'</div>');
 OPENF.slice(0,2).forEach(function(f){L.push(['f'+f,'dc'])});L.push(['live','dc'],[lg?'id':'top','dc']);if(lg&&top.length)L.push(['id','top']);
 var all=E.join('');return {E:all,L:L.filter(function(x){return all.indexOf('ev-'+x[0])>=0&&all.indexOf('ev-'+x[1])>=0})}}
function tickerHtml(){var F=(JN&&JN.feed)||[];if(!F.length)return '';var row=F.slice(0,12).map(function(x){var p=Math.round(x.ok/Math.max(1,x.nn)*100);return '<span>'+av(x.n||'D')+'<b>'+esc(x.n||'Bir o‘yinchi')+'</b>'+esc(x.title)+' · '+esc(tl(x.type))+' <em>'+p+'%</em></span>'}).join('');
 return '<div class="tk9" data-go="#/reyting" aria-label="Jonli lenta"><i class="live-dot"></i><div class="tkm"><div class="tkr">'+row+row+'</div></div></div>'}
/* 12 o'yin turi — haqiqiy mini-o'yin ekrani (bankdagi savollar va darslik tushunchalari). Karta ko'ringanda yoki hover'da o'zi o'ynaladi:
   .rv — javob ochiladi, .ok — to'g'ri javob yonadi (bitta 4 s sikl, CSS). */
function sp(x){return '<span>'+esc(x)+'</span>'}
var MG={
 quiz:function(){return '<p class="x-q">Insonparvarlik prinsipi JKning qaysi moddasida?</p><div class="x-o4">'+['6-modda','7-modda','8-modda','10-modda'].map(function(x,i){return '<span'+(i==1?' class="x-ok"':'')+'>'+x+'</span>'}).join('')+'</div>'},
 tf:function(){return '<p class="x-q">Maxsus prevensiya jinoiy javobgarlikka tortilgan shaxsga qaratilgan.</p><div class="x-o2"><span class="x-ok">To‘g‘ri</span><span>Noto‘g‘ri</span></div>'},
 bosh:function(){return '<p class="x-q x-big">Insonparvarlik prinsipi JKning <span class="x-blank"><b class="x-rv">7</b></span>-moddasida mustahkamlangan.</p><div class="x-chips"><span>6</span><span class="x-ok">7</span><span>8</span></div>'},
 gildirak:function(){return '<div class="x-wh"><i></i><b></b></div><p class="x-q x-rv">Maxsus prevensiya kimga qaratilgan?</p>'},
 juft:function(){return '<div class="x-jf"><div>'+sp('Umumiy prevensiya')+sp('Maxsus prevensiya')+sp('Insonparvarlik')+'</div><svg viewBox="0 0 40 90" preserveAspectRatio="none"><path d="M0 15 40 45M0 45 40 15M0 75 40 75"/></svg><div>'+sp('Boshqa shaxslar')+sp('Jinoyatchi shaxs')+sp('7-modda')+'</div></div>'},
 tartib:function(){return '<div class="x-tr9">'+['Tergovga qadar tekshiruv','Dastlabki tergov','Sud muhokamasi','Hukm'].map(function(x,i){return '<span style="--i:'+i+'"><em>'+(i+1)+'</em>'+x+'</span>'}).join('')+'</div>'},
 tasnif:function(){return '<div class="x-cd9"><span class="x-mv">Oqibatini istab, bilib turib</span></div><div class="x-bins"><span class="x-hit">Qasd</span><span>Ehtiyotsizlik</span></div>'},
 guruh:function(){return '<div class="x-cd9"><span class="x-mv">Jinoyat huquqi</span></div><div class="x-bins"><span class="x-hit">Ommaviy huquq</span><span>Xususiy huquq</span></div>'},
 xotira:function(){return '<div class="x-fl">'+['Qasd','Ayb','Sud','Qasd','Hukm','Ayb'].map(function(x){return '<span class="'+(x=='Qasd'||x=='Ayb'?'x-pr':'')+'"><b>'+x+'</b></span>'}).join('')+'</div>'},
 anagram:function(){return '<div class="x-lt x-mix">'+'GKJOAVLIRBA'.split('').map(function(c){return '<span>'+c+'</span>'}).join('')+'</div><div class="x-lt x-rv">'+'JAVOBGARLIK'.split('').map(function(c,i){return '<span style="--i:'+i+'">'+c+'</span>'}).join('')+'</div>'},
 kross:function(){return '<div class="x-kr"><div class="x-kh">'+['H','U','K','M'].map(function(c,i){return '<span style="--i:'+i+'"><b>'+c+'</b></span>'}).join('')+'</div><div class="x-kv">'+['S','U','D'].map(function(c,i){return '<span style="--i:'+(i+4)+'"><b>'+c+'</b></span>'}).join('')+'</div></div><small class="x-hint">→ sud qarori · ↓ odil sudlov organi</small>'},
 millioner:function(){return '<div class="x-ml">'+['1 000 000','500 000','250 000','125 000','64 000'].map(function(x,i){return '<span style="--i:'+(4-i)+'">'+(15-i)+' · '+x+'</span>'}).join('')+'</div>'},
 norma:function(){return '<p class="x-q x-big">Jinoyat sodir etguniga qadar <span class="x-blank"><b class="x-rv">o‘n olti</b></span> yoshga to‘lgan shaxslar…</p><div class="x-chips"><span>o‘n to‘rt</span><span class="x-ok">o‘n olti</span><span>o‘n sakkiz</span></div>'},
 katak:function(){return '<div class="x-kt">'+['1','2','+15','4','✗','6','7','+25','9'].map(function(x,i){return '<span class="'+(/[+✗]/.test(x)?'x-pr':'')+'" style="--i:'+i+'">'+x+'</span>'}).join('')+'</div>'},
 quti:function(){return '<div class="x-kt">'+['?','?','★','?','?','?'].map(function(x,i){return '<span class="'+(x=='★'?'x-pr':'')+'" style="--i:'+i+'">'+x+'</span>'}).join('')+'</div>'},
 omad:function(){return '<div class="x-wh"><i></i><b></b></div><p class="x-q x-rv">Tanlandi: 3-bob</p>'},
 bahs:function(){return '<p class="x-q">Uyiga kirgan o‘g‘rini otdi. Zaruriy mudofaami?</p><div class="x-o2"><span>Ha · 32% → 58%</span><span>Yo‘q · 68% → 42%</span></div>'},
 soz:function(){return '<div class="x-sz">'+['KDALIL','QOSAYB','HUKMRT','ESUDNA'].map(function(r,y){return r.split('').map(function(c,x){var on=(y==0&&x>0)||(y==3&&x>0&&x<4);return '<span class="'+(on?'x-w':'')+'">'+c+'</span>'}).join('')}).join('')+'</div>'}};
function demo(t){return '<div class="dm mg mg-'+t+'">'+(MG[t]?MG[t]():'')+'</div>'}
function typesHtml(){var K=['quiz','tasnif','xotira','juft','tf','tartib','bosh','gildirak','anagram','kross','soz','guruh','millioner','norma','katak','quti','omad','bahs'].filter(function(t){return T[t]});
 return hd9('togri','18 xil interaktiv <em>mashq</em>','Har doyse ichida. Ustiga keling — o‘zi ko‘rsatadi.')+'<div class="ty9">'+K.map(function(t){var base=['quiz','tasnif','xotira'].indexOf(t)>=0;
  return '<div class="tc9" style="--a:'+T[t][1]+'" data-go="'+(base?'#/kashf':'#/hj/'+t)+'" tabindex="0" role="button">'+demo(t)+'<div class="tcb"><span class="ti">'+(I[t]||'')+'</span><b>'+esc(T[t][0])+'</b><small>'+esc(T[t][2]||'')+'</small></div></div>'}).join('')+'</div>'}
function shelfHtml(){var fans=(STATS.fans&&STATS.fans.length?STATS.fans:Object.keys(FANS).map(function(f){return {id:f,n:FANS[f][0],st:OPENF.indexOf(f)>=0?'open':'soon',c:[FANS[f][1],FANS[f][1]]}})),op=fans.filter(function(f){return f.st=='open'}),sn=fans.filter(function(f){return f.st!='open'});
 return hd9('salom','Fan <em>doyselari</em>','Doyseni torting — ichida mavzular va mashqlar.')+'<div class="sh9">'+op.map(function(f,i){var n=TP.filter(function(t){return t.fan==f.id}).length;
  return '<div class="bk9" style="--c1:'+f.c[0]+';--c2:'+(f.c[1]||f.c[0])+';--h:'+(88+(i%3)*6)+'%" data-go="#/fanlar/'+f.id+'" tabindex="0" role="button"><div class="b3"><span class="sp">'+esc(f.n)+'</span><span class="cv3"><small class="mk9">DOYSE · darslik</small><b>'+esc(f.n)+'</b><em>'+(n?n+' mavzu':'')+(f.q?' · '+fmt(f.q)+' savol':'')+'</em><span class="go">Ochish '+lu('arrow',14)+'</span></span><span class="pg"></span></div></div>'}).join('')+sn.map(function(f){return '<div class="bk9 soon" style="--c1:'+f.c[0]+';--c2:'+(f.c[1]||f.c[0])+'" title="'+esc(f.n)+' — tez kunda"><span class="sp">'+esc(f.n)+'</span></div>'}).join('')+'<div class="plank"></div></div>'+
  (sn.length?'<div class="soon9">'+lu('lock',15)+'<b>+'+sn.length+' fan tez kunda:</b> '+sn.map(function(f){return esc(f.n)}).join(' · ')+'</div>':'')}
function gtBlock(){var gt=GTMY&&GTMY.filter(function(x){return x.open});if(!gt||!gt.length)return '';
 return '<div class="hd9"><h2>Ustozingizdan</h2></div><div class="cd gl">'+gt.map(function(x){var go=x.gid.indexOf('u-')==0?'#/u/'+x.gid.slice(2):'#/o/'+x.gid;return '<div class="ch fdr" data-go="'+go+'"><span class="n4">'+(I[x.type]||lu('file'))+'</span><div><b>'+esc(x.title)+'</b><small>'+esc(x.by)+' · muddat '+dd(x.until)+'</small></div><span><b>'+(x.best==null?'Yangi':x.best+'/'+x.n)+'</b></span></div>'}).join('')+'</div>'}
function hd9(m,h,p){return '<div class="hd9"><span class="hdm">'+XD(m,56)+'</span><div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div></div>'}
function pillarsHtml(){var nf=(STATS.fans||[]).length||Object.keys(FANS).length,no=(STATS.fans||[]).filter(function(f){return f.st=='open'}).length;
 return '<nav class="pl9" aria-label="Platforma">'+
  '<a href="#/darslar">'+lu('book',20)+'<b>'+nf+' huquqiy fan</b><span>'+(no?no+' tasi ochiq, qolgani tez kunda':'barcha fanlar 1 joyda')+'</span></a>'+
  '<a href="#/kashf">'+lu('play',20)+'<b>18 xil interaktiv mashq</b><span>har doyse ichida</span></a>'+
  '<a href="#/aplus"><span class="a9">A+</span><b>Milliy sertifikat</b><span>huquqshunoslik bo‘yicha tayyorlov</span></a></nav>'}
function aplusHtml(){return '<section class="ap9" data-go="#/aplus"><div><h2>Huquqshunoslik milliy <em>sertifikatiga</em> tayyorlaning</h2><p>90 savollik variant, taymer va har savol bo‘yicha tahlil. Natija shu doyseda saqlanadi.</p><span class="pill">A+ ga o‘tish '+lu('arrow',16)+'</span></div><div class="ap9v"><span class="ap9s">A+</span>'+XD('golib',150)+'</div></section>'}
/* iplar: pinlar orasida osilgan egri chiziq; sichqoncha bilan qayta chiziladi */
function strDraw(){var B=$('tb9'),S=$('str9');if(!B||!S)return;var bb=B.getBoundingClientRect(),L=[];try{L=JSON.parse(B.dataset.links)}catch(e){}
 var P=function(id){var p=document.querySelector('#ev-'+id+' .pin');if(!p||!p.offsetParent)return null;var r=p.getBoundingClientRect();return [r.left+r.width/2-bb.left,r.top+r.height/2-bb.top]};
 S.setAttribute('viewBox','0 0 '+bb.width+' '+bb.height);S.innerHTML=L.map(function(l){var a=P(l[0]),c=P(l[1]);if(!a||!c)return '';var mx=(a[0]+c[0])/2,my=Math.max(a[1],c[1])+Math.min(60,Math.abs(a[0]-c[0])*.18+18);
  return '<path data-a="'+l[0]+'" data-b="'+l[1]+'" d="M'+a[0]+' '+a[1]+' Q'+mx+' '+my+' '+c[0]+' '+c[1]+'"/>'}).join('')}
function boardInit(){var B=$('tb9');if(!B||B.dataset.on)return;B.dataset.on=1;strDraw();if(CZ)czOpen(CZ.id);
 var mv=function(x,y){[].forEach.call(B.querySelectorAll('.ev,.dc9'),function(e){var d=+e.dataset.dep||1;e.style.setProperty('--px',(x*d*10).toFixed(1)+'px');e.style.setProperty('--py',(y*d*8).toFixed(1)+'px');e.style.setProperty('--pr',(x*d*1.6).toFixed(2)+'deg')});strDraw()};
 if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)B.onmousemove=function(e){var r=B.getBoundingClientRect();mv((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5)};
 B.onmouseleave=function(){mv(0,0)};
 B.addEventListener('mouseover',function(e){var v=e.target.closest('.ev');[].forEach.call($('str9').querySelectorAll('path'),function(p){p.classList.toggle('hot',!!v&&(p.dataset.a==v.id.slice(3)||p.dataset.b==v.id.slice(3)))})});
 B.addEventListener('transitionend',strDraw);
 var io=window.IntersectionObserver&&new IntersectionObserver(function(es){es.forEach(function(x){x.target.classList.toggle('on',x.isIntersecting)})},{threshold:.6});
 if(io)[].forEach.call(document.querySelectorAll('.tc9'),function(c){io.observe(c)})}
addEventListener('resize',strDraw);
/* galereya: kursor ortidan oltin chegara nuri */
document.addEventListener('pointermove',function(e){var c=e.target.closest&&e.target.closest('.tc9');if(!c)return;var r=c.getBoundingClientRect();c.style.setProperty('--gx',(e.clientX-r.left)+'px');c.style.setProperty('--gy',(e.clientY-r.top)+'px')},{passive:true});
/* kazus: dalil kattalashadi, 1 savol, natija — kirishsiz (183) */
function czOpen(id){var g=BY[id],z=$('cz9');if(!g||!z)return;CZ=g;z.className='cz9 on';z.innerHTML='<div class="czp paper"><span class="stamp">Bugungi</span>'+XD('oylayapti',72)+'<p class="sub2">Doyse ochilmoqda…</p></div>';
 fetch('/api?action=oyin&id='+encodeURIComponent(id)).then(function(r){return r.json()}).then(function(o){var it=(o.items||[]).filter(function(x){return x.o&&x.o.length});if(!it.length)throw 0;CZQ=it[Math.floor(Math.random()*it.length)];czDraw(null)}).catch(function(){z.innerHTML='<div class="czp paper">'+XD('hechqisi',72)+'<p>Doyseni yuklab bo‘lmadi.</p><button class="ghost9" data-czx>Yopish</button></div>'})}
function czDraw(pick){var z=$('cz9'),q=CZQ,g=CZ;if(!z||!q)return;var done=pick!=null;
 z.innerHTML='<div class="czp paper" role="dialog" aria-label="Doyse"><button class="czx" data-czx aria-label="Yopish">'+lu('x')+'</button><span class="czm">'+XD(done?(pick==q.c?'togri':'hechqisi'):'oylayapti',84,FANS[g.fan][1])+'</span><span class="stamp">'+(done?(pick==q.c?'Yechildi':'Xato'):'Bugungi')+'</span><small class="mk9">Doyse № '+dno()+' · '+esc(FANS[g.fan][0])+'</small><h3>'+esc(q.q)+'</h3><div class="czo">'+
  q.o.map(function(o,i){return '<button data-czo="'+i+'" class="'+(done?(i==q.c?'ok':i==pick?'no':''):'')+'"'+(done?' disabled':'')+'><span>'+'ABCD'[i]+'</span>'+esc(o)+'</button>'}).join('')+'</div>'+
  (done?'<p class="cze">'+lu('book',16)+esc(q.e||'')+'</p><div class="acts9"><button class="pill" data-play="'+g.id+'">'+lu('play',14)+'Butun doyseni yechish · '+g.n+' savol</button>'+(guest?'<button class="ghost9" data-login>Natijani saqlash — kirish</button>':'<button class="ghost9" data-czn>Boshqa savol</button>')+'</div>':'')+'</div>';
 if(done&&pick==q.c){var r=z.querySelector('.ok').getBoundingClientRect();typeof confetti=='function'&&confetti(24,r.left+r.width/2,r.top)}}
document.addEventListener('click',function(e){var t=e.target.closest('[data-case],[data-czo],[data-czx],[data-czn]');if(!t)return;e.stopPropagation();
 if(t.dataset.case!=null)return czOpen(t.dataset.case);if(t.dataset.czo!=null)return czDraw(+t.dataset.czo);if(t.hasAttribute('data-czn'))return czOpen(CZ.id);CZ=null;CZQ=null;$('cz9').className='cz9';$('cz9').innerHTML=''},true);
document.addEventListener('keydown',function(e){var v=e.target.closest&&e.target.closest('.ev,.tc9,.bk9,.dcd');if(v&&(e.key=='Enter'||e.key==' ')){e.preventDefault();v.click()}if(e.key=='Escape'&&CZ){var x=document.querySelector('[data-czx]');x&&x.click()}});
/* emoji → chiziqli ikonka (craft-floor: emoji ikonka o'rnida emas). Butun sahifa matn tugunlarida, DOM o'zgarganda ham (MutationObserver). */
(function(){var P={grad:'<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
 tv:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',checkc:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',check:'<path d="M20 6 9 17l-5-5"/>',
 alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
 repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 clip:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 3v4M17 5h4"/>',
 news:'<path d="M4 22h16a2 2 0 0 0 2-2V4H8v16a2 2 0 0 1-4 0V9h4"/><path d="M12 8h6M12 12h6M12 16h6"/>',mega:'<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
 pad:'<rect x="2" y="7" width="20" height="12" rx="4"/><path d="M6 13h4M8 11v4M15 12h.01M18 14h.01"/>',card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
 flag:'<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
 swords:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 13 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',medal:'<circle cx="12" cy="15" r="6"/><path d="M8.2 10.5 5 2h4l3 6 3-6h4l-3.2 8.5"/>',
 pencil:'<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',receipt:'<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 2 2V2l-2 2-3-2-3 2-3-2-3 2z"/><path d="M8 8h8M8 12h8"/>'},
 M={'🔥':'flame','🎓':'grad','★':'star','⭐':'star','📚':'book','📖':'book','📺':'tv','🏆':'trophy','👥':'users','👀':'eye','👁':'eye','🎯':'target','✅':'checkc','✓':'check','✔':'check','✗':'x','✕':'x','❌':'x','🔒':'lock','⚠':'alert','🔔':'bell','🔁':'repeat','🔄':'repeat','📅':'cal','🗓':'cal','📋':'clip','👏':'spark','✨':'spark','🎉':'spark','📰':'news','📢':'mega','🎮':'pad','💳':'card','⚡':'zap','🏁':'flag','⚑':'flag','🔗':'link','⚔':'swords','🥇':'medal g','🥈':'medal s','🥉':'medal b','📡':'radio','📝':'pencil','🧾':'receipt','🆔':'badge','▶':'play','➜':'arrow','→':''};
 delete M['→'];var keys=Object.keys(M).sort(function(a,b){return b.length-a.length}),RE=new RegExp('('+keys.map(function(k){return k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|')+')\uFE0F?','g'),SKIP=/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|TITLE|svg|SVG|CANVAS)$/;
 function ico(k){var a=k.split(' '),d=P[a[0]]||LU[a[0]];if(!d)return null;return '<span class="ei'+(a[1]?' ei-'+a[1]:'')+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg></span>'}
 function walk(root){if(!root||root.nodeType!==1&&root.nodeType!==3)return;var L=[];if(root.nodeType===3)L=[root];else{if(SKIP.test(root.nodeName)||root.closest&&root.closest('svg,textarea,[contenteditable],.ei'))return;var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;return p&&!SKIP.test(p.nodeName)&&!(p.closest&&p.closest('svg,textarea,.ei'))&&RE.test(n.nodeValue)?(RE.lastIndex=0,1):(RE.lastIndex=0,2)}});while(w.nextNode())L.push(w.currentNode)}
  L.forEach(function(n){var p=n.parentNode;if(!p||SKIP.test(p.nodeName))return;RE.lastIndex=0;if(!RE.test(n.nodeValue))return;RE.lastIndex=0;var s=document.createElement('span');s.className='eiw';
   s.innerHTML=esc(n.nodeValue).replace(RE,function(m,k){return ico(M[k])||m});p.replaceChild(s,n);if(s.childNodes.length===1&&s.firstChild.nodeType===3)p.replaceChild(s.firstChild,s)})}
 var Q=[],T=0;new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){Q.push(n)});if(m.type==='characterData')Q.push(m.target)});if(!T)T=setTimeout(function(){T=0;var q=Q;Q=[];q.forEach(walk)},0)}).observe(document.body,{childList:true,subtree:true,characterData:true});
 walk(document.body)})();
/* bo'sh holat (199): «Kirish kerak» — Doysecha bilan */
var _ln9=loginNeed;loginNeed=function(){return _ln9().replace('<h2','<div style="display:grid;justify-items:center;margin:-8px 0 10px">'+XD('salom',110,null,1)+'</div><h2')};
/* 09.11 (214): kirgan har bir foydalanuvchi profilini ko'radi — «Telegramda ro'yxatdan o'ting» devori yo'q.
   O'qituvchi/admin (talaba statistikasisiz), fanga hali yozilmagan talaba — saytdagi natijalari va Mini App tugmasi bilan. */
var _pf9=V.profil;V.profil=function(a){if(guest||MEOK)return _pf9(a);
 var res=Object.keys(MYRES).map(function(id){return BY[id]&&{g:BY[id],r:MYRES[id]}}).filter(Boolean),role=ME.staff?(WHO&&WHO.admin?'Admin':'O‘qituvchi'):'Talaba';
 var h='<div class="cd gl pf9"><div class="pf9h">'+XD(ME.staff?'golib':'salom',96,null,1)+'<div><span class="mk9">Sizning doysengiz · '+role+'</span><h1>'+esc(ME.name||'Foydalanuvchi')+'</h1>'+
  '<p class="sub2">'+(ME.staff?'O‘qituvchi profili: sinflar, seminar va mashqlaringiz shu yerdan.':ME.noreg?'Telegram botida ro‘yxatni yakunlang — seriya, coin va liga shu profilga qo‘shiladi.':'Fanni tanlang — seriya, coin va liga shu profilda yuritiladi. Saytdagi natijalaringiz saqlanmoqda.')+'</p>'+
  '<div class="acts9" style="justify-content:flex-start">'+(ME.staff?'<a class="pill" href="#/sinf">Sinflar</a><a class="ghost9" href="#/creator">Mashqlarim</a>':'<a class="pill" href="https://t.me/doyse_uz_bot/app">'+(ME.noreg?'Botda yakunlash':'Fan tanlash')+'</a>')+'<button class="ghost9" data-logout>Chiqish</button></div></div></div></div>';
 h+=hd9('salom','Yechilgan <em>doyselar</em>',res.length?res.length+' ta mashq natijasi':'Hali natija yo‘q — birinchi doyseni oching.');
 if(res.length)h+='<div class="gg">'+res.slice(0,12).map(function(x){return gk(x.g)}).join('')+'</div>';else h+='<a class="pill" href="#/">Doyseni ochish</a>';
 return h};
/* 09.11 (217): O'rganish = mavzu doyselari (muqovali), Mashq = ixcham mashq ro'yxati (muqovasiz, tur rangida) — bir-birini takrorlamaydi.
   Sahifa nomi <html data-r> ga yoziladi, ko'rinish CSS da. */
var _rt9=route;route=function(){document.documentElement.dataset.r=(location.hash.replace(/^#\/?/,'').split('/')[0]||'home');return _rt9.apply(this,arguments)};
/* 09.11 (218): kirishni boshqa tabda/qayta yuklangan sahifada ham yakunlash. iPhone «Telegramda ochish» ni yangi tabda ochadi —
   qaytganda sahifa yangidan yuklanadi va kod yo'qolardi. Kod localStorage da (10 daqiqa) yoki botdagi «Saytga qaytish» havolasida (?wl=). */
(function(){var m=location.search.match(/[?&]wl=([a-z0-9]{6,12})/),v=sget('dy_wl')||'',code=m?m[1]:v.split('|')[0],t0=m?Date.now():+(v.split('|')[1]||0);
 if(m)history.replaceState(null,'',location.pathname+location.hash);
 if(!code||sget('dy_web')||Date.now()-t0>10*60e3){if(!m)sset('dy_wl',null);return}
 var busy=0,iv=setInterval(go,2000);function go(){if(busy||SES)return;if(Date.now()-t0>10*60e3){clearInterval(iv);sset('dy_wl',null);return}busy=1;
  api({a:'web.login.poll',code:code}).then(function(x){busy=0;if(x.token){clearInterval(iv);sset('dy_wl',null);SES=x.token;sset('dy_web',x.token);closeAll();boot(true)}else if(x.err){clearInterval(iv);sset('dy_wl',null)}})}
 go();['visibilitychange','focus','pageshow'].forEach(function(ev){(ev=='visibilitychange'?document:window).addEventListener(ev,function(){if(document.visibilityState!='hidden')go()})})})();
