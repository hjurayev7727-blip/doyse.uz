/* ---------- v8 (QARORLAR-SAYT-v2 218–243): suzuvchi kapsula menyu, shisha uslub, qidiruv faqat tugma, reyting podiumi, profil nishonlari. ---------- */
var DF='';   // Doyselar: tanlangan fan
var NAV8=[['home','#/','Bosh','home'],['dars','#/dars','Dars','folder'],['kurs','#/kurs','Kurs','cap'],['aplus','#/aplus','A+','star'],['profil','#/profil','Profil','user']];
LU.plus='<path d="M12 5v14M5 12h14"/>';LU.home='<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>';LU.user='<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';LU.chev='<path d="m9 6 6 6-6 6"/>';
/* menyu: tepada suzuvchi kapsula (242) — sarlavha qatoriga bir marta qo'yiladi; skrollda yashirinadi */
var _sh8=shell;shell=function(){_sh8();var tb=document.querySelector('header.tb');if(!tb||tb.querySelector(".nav8"))return;
 tb.insertAdjacentHTML('afterbegin','<a class="brand8" href="#/" aria-label="Doyse"><svg class="lg18" width="30" height="26" viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg><span class="wm18">Doyse</span></a><nav class="nav8" aria-label="Asosiy menyu">'+NAV8.filter(function(n){return n[0]!=='profil'}).map(function(n){return '<a data-nav="'+n[0]+'" href="'+n[1]+'">'+n[2]+'</a>'}).join('')+'</nav>');
 var r=$('tbr');r.insertAdjacentHTML('beforebegin','<button class="srch8" data-srch aria-label="Qidirish (⌘K)">'+lu('search',18)+'</button>')};
var Y8=0;addEventListener('scroll',function(){var y=scrollY,h=document.documentElement;h.classList.toggle('nav-up',y>Y8&&y>120);h.classList.toggle('nav-sc',y>8);Y8=y},{passive:true});
/* qidiruv: tugma → shisha oyna (241) */
document.addEventListener('click',function(e){var b=e.target.closest('[data-srch]');if(b){e.stopPropagation();document.documentElement.classList.add('srch-on');setTimeout(function(){var q=$('q');q&&q.focus()},30);return}
 if(document.documentElement.classList.contains('srch-on')&&!e.target.closest('.gs,.sres,#q'))document.documentElement.classList.remove('srch-on')},true);
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()=='k'){e.preventDefault();document.documentElement.classList.add('srch-on');var q=$('q');q&&q.focus()}if(e.key=='Escape')document.documentElement.classList.remove('srch-on')});
/* route: menyuning faol bandi — Dars (fanlar, mashqlar, seminar, ustoz vositalari, A+ Dars), Kurs (Akademiya), A+, Profil */
var _rt8=route;route=function(){_rt8.apply(this,arguments);var k=document.documentElement.dataset.r;var m={doyse:'dars',darslar:'dars',kashf:'dars',o:'dars',u:'dars',hj:'dars',fanlar:'dars',seminar:'dars',sinf:'dars',live:'dars',pult:'dars',yarat:'dars',creator:'dars',my:'dars',daraja:'dars',akademiya:'kurs',reyting:'profil',admin:'profil'}[k]||k;if(m==='aplus'&&/^#\/aplus\/dars/.test(location.hash))m='dars';
 [].forEach.call(document.querySelectorAll('.nav8 a,.bt a'),function(a){a.classList.toggle('on',a.dataset.nav==m)})};
/* ---------- Doyselar (219, 220, 229, 232, 237) ---------- */
function tpProg(t){var done=t.games.filter(function(g){return MYRES[g.id]}).length;return [done,t.games.length]}
document.addEventListener('click',function(e){var b=e.target.closest('[data-df]');if(!b)return;e.stopPropagation();DF=b.dataset.df;route()},true);
var _dl8=V.darslar;V.darslar=function(a){return a&&a[1]=='m'&&a[2]?_dl8(a):V.doyse(a)};

/* Profil: Creator studiyasi havolasi (250) */
var _pf8=V.profil;V.profil=function(a){var h=_pf8(a);if(guest||!MEOK)return h;return h+'<div class="dh8 sub"><h2>Mashqlarim</h2></div><div class="pl8"><a class="glass8" href="#/yarat"><span class="pi8">'+lu('plus',20)+'</span><b>Mashq yaratish</b><small>'+NTUR+' shablon, o‘z savollaringiz</small></a><a class="glass8" href="#/creator"><span class="pi8">'+lu('play',20)+'</span><b>Mashqlarim</b><small>Mashqlaringiz va natijalar</small></a></div>'};
/* ---------- 09.11 (251–258): rollar = nishonlar; ro'yxatsiz fan tanlash ---------- */
function badges8(){var b=['<span class="bd8">User</span>'],w=WHO||{},ap=AP&&AP.ok?AP:null;
 if(w.prem)b.push('<span class="bd8 p">DOYSE Premium</span>');
 if(ap&&ap.premium)b.push('<span class="bd8 p">A+ Premium'+(ap.premium_until?' · '+String(ap.premium_until).slice(0,10).split('-').reverse().join('.'):'')+'</span>');
 if(w.creator||w.prem)b.push('<a class="bd8 c" href="#/creator">Ustoz</a>');
 if(w.admin)b.push('<span class="bd8 a">Admin</span>');
 return '<div class="bds8">'+b.join('')+'</div>'}
var _pf10=V.profil;V.profil=function(a){if(guest)return _pf10(a);if(typeof apLoad=='function')apLoad();if(!WHO&&typeof whoLoad=='function'&&!V._wl8){V._wl8=1;whoLoad()}
 var F=(STATS.fans||[]).filter(function(f){return f.st==='open'}),fj='<div class="fj8"><b>Qaysi fandan boshlaymiz?</b><div class="fchip8">'+F.map(function(f){return '<button class="fc8" data-join="'+f.id+'"><i style="background:'+((FANS[f.id]||[])[1]||'#999')+'"></i>'+esc(f.n)+'</button>'}).join('')+'</div></div>';
 if(!MEOK&&!ME.staff)return '<div class="cd gl pf9"><div class="pf9h">'+XD('salom',96,null,1)+'<div><h1>'+esc(ME.name||'Foydalanuvchi')+'</h1>'+badges8()+'</div></div>'+fj+
   '<div class="acts9" style="justify-content:flex-start;margin-top:14px"><button class="ghost9" data-logout>Chiqish</button></div></div>';
 var h=_pf10(a),i=h.indexOf('</h1>');h=i<0?h:h.slice(0,i+5)+badges8()+h.slice(i+5);
 return !MEOK&&ME.staff?h+'<div class="cd gl" style="margin-top:14px">'+fj+'</div>':h};   // 10.11: ustoz ham o'quvchi — fanga 1 bosishda
document.addEventListener('click',function(e){var b=e.target.closest('[data-join]');if(!b||!SES)return;e.stopPropagation();b.disabled=true;
 api({a:'web.join',token:SES,fan:b.dataset.join}).then(function(r){if(r.err){b.disabled=false;toast(r.err=='staff'?'O‘qituvchi profili fanga yozilmaydi':'Fan ochilmadi, qayta urinib ko‘ring');return}toast('Tayyor! Seriya va liga shu fanda yuritiladi.');boot(false)})},true);
