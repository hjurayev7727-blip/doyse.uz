/* 25.11: 8 ta yangi imkoniyat (api/src/y8.mjs). m6.js yordamchilari — W.m6k. Matn hammasi E() orqali; ranglar faqat m6.css tokenlari. */
(function(){
'use strict';
const W=window,D=document,K=W.m6k;if(!K)return;
const {E,ic,toast,over,closeOver,call,busy,errT,share,botU,paySheet,qrSvg,A}=K;
const ERR={pro:'Bugungi bepul sinov ishlatilgan. Premium bilan kuniga 10 ta.',limit:'Bugungi AI limiti tugadi — ertaga davom etasiz.',off:'AI hozircha o‘chiq.',budget:'AI oylik byudjeti tugadi.',short:'Matn juda qisqa.',slow:'Biroz kuting.',week:'OTM ni haftada bir marta almashtirish mumkin.',refusal:'Bu so‘rovga javob berilmadi.',ai:'AI javob bermadi — qayta urinib ko‘ring.',ko:'Talaba ko‘zi rejimida mumkin emas.'};
const bad=r=>{if(r&&r.ok)return false;const e=r&&(r.e||r.err);if((e==='pro'||e==='limit')&&W.m6more)W.m6more('ai','',null);else if(e==='pro')paySheet(ERR.pro);else toast(ERR[e]||errT(r));return true};   // 28.11: AI limiti — coin bilan davom
const q$=s=>K.R().querySelector(s);
const open=(title,h)=>over(title,'<div class="y8">'+h+'</div>','y8');
const set=h=>{const e=q$('#k-y8 .y8');if(!e)return;e.innerHTML=h;const t=q$('#k-y8 .top b');if(t&&h.includes('k-shseg'))t.textContent='Doyse Shop'};
const btn=(a,t,cls,data)=>'<button type="button" class="btn '+(cls||'yl')+'" data-a="'+a+'"'+(data||'')+'>'+t+'</button>';
const card=h=>'<div class="cd">'+h+'</div>';
const note=t=>'<span class="sm">'+t+'</span>';
const LC={};   // oxirgi muvaffaqiyatli javob (shu sessiya) — tarmoq uzilganda ko'rsatiladi
const load=async(title,a,o)=>{const k=a+JSON.stringify(o||{});for(;;){open(title,'<div class="skel" aria-hidden="true"></div>');const r=await call(a,o||{},12000);
 if(!q$('#k-y8'))return null;
 if(r&&(r.e||r.err)==='net'){if(LC[k]){toast('Aloqa yo‘q — saqlangan ma’lumot ko‘rsatildi');return LC[k]}
  set('<div class="cd"><b>Aloqa yo‘q</b></div>'+btn('y8retry','Qayta urinish'));await new Promise(z=>{A.y8retry=z});continue}
 if(bad(r)){closeOver('y8');return null}LC[k]=r;return r}};

/* 26.11 (egasi tasdiqlagan namuna v4): sahna banneri, kazus bloki, 3 ustunli 3D kartalar */
/* 26.11 (egasi, v8): featurelar ma'nosi bo'yicha — Bosh: sovrin + kazus; Mashq: AI mashg'ulotlar; Doyse: musobaqa; Profil: pasport, prognoz */
const pic=(f,c)=>'<img src="'+f+'.webp" alt="" loading="lazy"'+(c?' class="'+c+'"':'')+'>';
const tile=x=>'<button type="button" class="y4t" data-a="'+x[0]+'">'+pic(x[1])+'<b>'+x[2]+'</b></button>';
const grid=L=>'<div class="y4grid">'+L.map(tile).join('')+'</div>';
// bosh sovrin — faqat admin kiritgan bo'lsa; yo'q bo'lsa banner «Sovg'alar»
let PZ=null,pzT=0;
const stageIn=()=>{const g=PZ&&PZ.items.find(x=>x.grand),m=PZ&&PZ.season&&PZ.season.top.findIndex(x=>x.me);
 return pic('img/r17/b-musobaqa','bg')+'<span class="y4cap">'+(g?'<em>Bosh sovrin</em><b>'+E(g.n)+'</b>'+(m>=0?'<small>Siz '+(m+1)+'-o‘rindasiz</small>':''):'<b>Sovg‘alar</b><small>Mavsum poygasida qatnashing</small>')+'</span>'};
// mavsum taymeri (namuna): kun · soat · daqiqa
const countdown=t=>{const m=Math.max(0,Math.floor((t-Date.now())/6e4));return '<span class="pzt" role="timer">'+[[Math.floor(m/1440),'kun'],[Math.floor(m/60)%24,'soat'],[m%60,'daq']].map(x=>'<u><b>'+x[0]+'</b>'+x[1]+'</u>').join('')+'</span>'};
// Bosh sahifada mavsum yo'li (Pass) kartasi — progress bosilsa Vazifalar
let PS=null,psT=0;
const passIn=()=>{const P=PS&&PS.pass;if(!P)return '';return '<button type="button" class="cd k-pass" data-a="y10home"><b>Mavsum yo‘li · '+(+P.level)+' / '+(+P.max)+'-pog‘ona</b><span class="v15pb" aria-hidden="true"><i style="width:'+Math.round(P.level*100/Math.max(1,P.max))+'%"></i></span><span class="sm">'+(P.premium?'Sertifikat Pass ochiq':'Vazifalar va Sertifikat Pass')+' ›</span></button>'};
async function passLoad(){if(Date.now()-psT<60e3)return;psT=Date.now();const r=await call('y10.home',{},12000);if(r&&r.ok){PS=r;const e=K.R().querySelector('.k-passw');if(e)e.innerHTML=passIn()}}
W.m6yPass=()=>{if(K.R&&K.R())passLoad();return '<div class="k-passw">'+passIn()+'</div>'};
const prizeIn=()=>{const g=PZ&&PZ.items.find(x=>x.grand),S=PZ&&PZ.season;if(!g)return '';
 return '<button type="button" class="k-pz" data-a="y9shop"><span><em>BOSH SOVRIN'+(S?' · '+E(S.name):'')+'</em><b>'+E(g.n)+'</b>'+
  '<small>'+(S?'Mavsumda eng ko‘p coin topgan 1-o‘rin oladi':'Tez orada boshlanadi')+'</small>'+(S?countdown(S.until):'')+
  (S&&S.place&&!S.staff?'<small>Siz '+S.place+'-o‘rindasiz</small>':'')+'<i>Qanday yutish →</i>'+(/iphone/i.test(g.n)?'<small class="pzd">Apple ushbu tanlov homiysi emas.</small>':'')+'</span>'+pic(SVP(g)||'img/sv2-telefon','pzi')+'</button>'};
W.m6yPrizeName=()=>{const g=PZ&&PZ.items.find(x=>x.grand);return g?g.n:''};
W.m6yPrize=()=>{if(K.R&&K.R())pzLoad();return '<div class="k-pzw">'+prizeIn()+'</div>'};
async function pzLoad(){if(Date.now()-pzT<60e3)return;pzT=Date.now();const r=await call('y9.shop',{},12000);if(r&&r.ok){PZ=r;const e=K.R().querySelector('.y4stage');if(e)e.innerHTML=stageIn();const z=K.R().querySelector('.k-pzw');if(z)z.innerHTML=prizeIn()}}
W.m6yHome=()=>{if(K.R&&K.R())pzLoad();return '<button type="button" class="y4stage" data-a="y9shop">'+stageIn()+'</button>'+
 '<button type="button" class="y4day" data-a="y8kz"><span><small>BUGUNGI KAZUS</small><b>60 soniya</b><i>▶ Yechish</i></span>'+pic('img/mk-lupa','y4float')+'</button>'+W.m6yYaratRow()};
W.m6yGrid=()=>'<div class="h2">Musobaqa</div>'+grid([['y9shop','r17/d-fr_oltin','Sovg‘alar'],['y10home','r17/n-q100','Vazifalar'],['y8liga','r17/n-top3','OTM ligasi'],['y9chat','img/sz-yor','Chat']]);
W.m6yMashq=()=>'<div class="h2">AI mashg‘ulotlar</div>'+grid([['y8sud','img/t2-ev','Sud zali'],['y8huj','img/t2-multi','Hujjat'],['y8qonun','img/t2-mc','Qonun']]);
W.m6yProfil=()=>grid([['y8pas','img/sz-ust','Pasport'],['y8prog','img/t2-sort','Prognoz'],['y9gift','r17/n-ref','Coin sovg‘a']]);

/* 1. kazus */
let tm=0,KZ=null;
const scene=(img,top,cls)=>'<div class="y4scene'+(cls?' '+cls:'')+'">'+pic(img,'bg')+(top||'')+'</div>';
const RING=270;
const opts=(r,act)=>r.q.o.map((o,i)=>'<button type="button" class="y4o'+(r.done?i===r.right?' ok':i===r.pick?' no':'':'')+'"'+(act?' data-a="y8kza" data-i="'+i+'"':' disabled')+'><i>'+'ABCD'[i]+'</i><span>'+E(o)+'</span></button>').join('');
const qcard=r=>card('<small>KUNLIK KAZUS</small><b class="y4q">'+E(r.q.t)+'</b>');
function kzDraw(r){KZ=r;clearInterval(tm);
 if(r.done){if(W.m6mis)W.m6mis('kz');const t='Doyse kunlik kazus '+r.day+': '+(r.good?'✅ '+r.s+' soniyada':'❌')+' · yechganlarning '+Math.round(r.okN*100/Math.max(1,r.n))+'% i to‘g‘ri topdi. Siz-chi?';
  set(scene('r17/b-dars')+card('<b>'+(r.good?'To‘g‘ri! '+r.s+' soniya':'Bu safar bo‘lmadi')+'</b>'+note(r.n+' kishidan '+r.okN+' tasi to‘g‘ri'))+qcard(r)+opts(r)+btn('y8kzsh','Natijani ulashish','yl',' data-t="'+E(t)+'"'));return}
 if(r.el<0){set(scene('r17/b-dars')+card('<b>Bitta kazus, '+r.sec+' soniya</b>'+note('Boshlaganingizdan keyin vaqt to‘xtamaydi.'))+btn('y8kzgo','▶ Boshlash'));return}
 const end=Date.now()+(r.sec-r.el)*1000;
 set(scene('r17/b-dars','<div class="y4ring" role="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="v" id="k-y8v" cx="50" cy="50" r="43"/></svg><b id="k-y8t"></b></div>')+qcard(r)+opts(r,1));
 const tick=()=>{const e=q$('#k-y8t');if(!e)return clearInterval(tm);const s=Math.max(0,Math.ceil((end-Date.now())/1000));e.textContent=s;const v=q$('#k-y8v');if(v&&v.style)v.style.strokeDashoffset=String(RING*(1-s/r.sec));if(!s){clearInterval(tm);kzAns(-1)}};tick();tm=setInterval(tick,500)}
async function kzAns(c){clearInterval(tm);const r=await call('y8.kz.ans',{c},12000);if(!bad(r))kzDraw(r)}
A.y8kz=async()=>{const r=await load('Kunlik kazus','y8.kz.get');if(r)kzDraw(r)};
A.y8kzgo=e=>busy(e,async()=>{const r=await call('y8.kz.start',{},12000);if(!bad(r))kzDraw(r)});
A.y8kza=e=>busy(e,()=>kzAns(+e.dataset.i));
A.y8kzsh=e=>share(botU(),e.dataset.t);

/* 2. prognoz */
A.y8prog=async()=>{const r=await load('Ball prognozi','y8.prog');if(!r)return;
 set(r.f?card('<span class="sm">Hozir topshirsangiz taxminan</span><div class="y8big">'+r.f.pct+'% · '+r.f.lv+'</div>'+note('Oxirgi 30 kun: '+r.n+' javob, '+r.right+' to‘g‘ri'+(r.best!=null?' · sinov testi: '+r.best+'%':'')+'. Bu taxmin, kafolat emas.')):
  card('<b>Hali ma’lumot kam</b>'+note('Prognoz uchun 30 kunda kamida '+r.min+' ta javob kerak. Hozir: '+r.n+'.'))+btn('y8go','Mashqga o‘tish','yl',' data-tab="1"'))};
A.y8go=e=>{if(e.dataset.k==='kz')return A.y8kz();closeOver('y8');A.tab(e)};

/* 3. pasport */
const pasHtml=(p,url)=>card('<div class="y8big">'+E(p.name)+'</div><b>'+E(p.rank)+'</b>'+note(p.otm?E(p.otm):'')+'<div class="row"><b class="tx">'+p.sc.score+' ball</b><b>'+(p.st.streak||0)+' kun seriya</b><b>'+p.badges.length+' nishon</b></div>'+(p.best!=null?note('Sinov testi: '+p.best+'%'):''))+(url?'<div class="y8qr">'+qrSvg(url)+'</div>':'');
let PAS=null;
A.y8pas=async()=>{const r=await load('Yurist pasporti','y8.pas');if(!r)return;PAS=botU()+'?startapp=pas_'+r.id;set(pasHtml(r,PAS)+btn('y8pash','Ulashish'))};
A.y8pash=()=>share(PAS,'Mening yurist pasportim — Doyse');
W.m6yPub=async id=>{const r=await load('Yurist pasporti','y8.pas.pub',{id});if(r)set(pasHtml(r)+btn('y8pas','Mening pasportim'))};

/* 4. liga */
function ligaDraw(r){set((r.rows.length?r.rows.map((x,i)=>card('<div class="row"><b>'+(i+1)+'</b><span class="tx">'+E(x.name)+'<br><span class="sm">'+x.n+' faol</span></span><b>'+x.xp+' XP</b></div>')).join(''):card(note('Bu hafta hali natija yo‘q — OTM ni tanlab birinchi bo‘ling.')))+
 '<div class="h2">'+(r.my?'Siz: '+E(r.otm[r.my]):'OTM ni tanlang')+'</div>'+Object.keys(r.otm).map(k=>btn('y8uni',E(r.otm[k]),k===r.my?'yl':'wh',' data-u="'+k+'"')).join(''))}
A.y8liga=async()=>{const r=await load('OTM ligasi','y8.liga');if(r)ligaDraw(r)};
A.y8uni=e=>busy(e,async()=>{const r=await call('y8.liga.set',{u:e.dataset.u},12000);if(!bad(r))ligaDraw(r)});

/* 5. qonun */
let QN=[];   // 26.11 (3-poll): yozuv qo'shish/o'chirish — admin.doyse.uz (qonun.add)
function qnList(){set((QN.length?QN.map((x,i)=>btn('y8qopen',E(x.t),'wh',' data-i="'+i+'"')).join(''):card(note('Hozircha yangi yozuv yo‘q.'))))}
A.y8qonun=async()=>{const r=await load('Qonun o‘zgardi','y8.qonun');if(r){QN=r.list;qnList()}};
A.y8qback=()=>qnList();
A.y8qopen=e=>{const x=QN[+e.dataset.i];if(!x)return;set(card('<b>'+E(x.t)+'</b><p>'+E(x.d)+'</p>')+btn('link','lex.uz da o‘qish','wh',' data-u="'+E(x.url)+'"')+
 x.qs.map((q,n)=>card('<b>'+(n+1)+'. '+E(q.q)+'</b>'+q.o.map((o,j)=>btn('y8qa',E(o),'wh',' data-ok="'+(j===q.c?1:0)+'"')).join(''))).join('')+btn('y8qback','‹ Ro‘yxat','wh'))};
A.y8qa=e=>{e.parentElement.querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.dataset.ok==='1')b.classList.add('y8ok')});if(e.dataset.ok!=='1')e.classList.add('y8no')};

/* 6–8. AI */
let AI=null,SUD=null;
const aiHead=()=>note(AI.on?'Bugun qolgan AI urinishi: '+AI.left+'. AI xato qilishi mumkin.':'AI hozircha o‘chiq.');
async function ai(title){const r=await load(title,'y8.ai.info');if(r)AI=r;return r}
A.y8huj=async()=>{if(await ai('Hujjat trenajyori'))set(aiHead()+Object.keys(AI.hujjat).map(k=>btn('y8hk',E(AI.hujjat[k].t),'wh',' data-k="'+k+'"')).join(''))};
A.y8hk=e=>{const k=e.dataset.k,h=AI.hujjat[k];set(card('<b>'+E(h.t)+'</b><p>'+E(h.v)+'</p>')+'<textarea class="in" id="y8ht" rows="12" maxlength="3500" placeholder="Hujjat matnini yozing"></textarea>'+btn('y8hs','Tekshirtirish','yl',' data-k="'+k+'"')+'<div id="y8hr"></div>')};
A.y8hs=e=>busy(e,async()=>{e.textContent='Tekshirilmoqda…';const r=await call('y8.hujjat',{k:e.dataset.k,text:(q$('#y8ht')||{}).value||''},60000);e.textContent='Tekshirtirish';if(bad(r))return;
 const o=q$('#y8hr');if(o)o.innerHTML=card('<div class="y8big">'+r.ball+'/100</div>'+r.xato.map(x=>'<p>• '+E(x)+'</p>').join('')+'<p><b>Tavsiya:</b> '+E(r.tavsiya)+'</p>')});

A.y8sud=async()=>{if(await ai('AI sud zali'))set(aiHead()+Object.keys(AI.sud).map(k=>card('<b>'+E(AI.sud[k].t)+'</b><p>'+E(AI.sud[k].f)+'</p>'+btn('y8sk','Himoyachi bo‘laman','yl',' data-k="'+k+'" data-s="advokat"')+btn('y8sk','Ayblovchi bo‘laman','wh',' data-k="'+k+'" data-s="prokuror"'))).join(''))};
A.y8sk=e=>{SUD={k:e.dataset.k,side:e.dataset.s,fresh:1};set(card(E(AI.sud[SUD.k].f))+'<div id="y8sl" aria-live="polite"></div><textarea class="in" id="y8st" rows="4" maxlength="800" placeholder="Nutqingiz"></textarea>'+btn('y8ss','So‘z berish'))};
A.y8ss=e=>busy(e,async()=>{const t=q$('#y8st'),L=q$('#y8sl');if(!t||!L)return;const text=t.value;e.textContent='Zal tinglamoqda…';const r=await call('y8.sud',{k:SUD.k,side:SUD.side,text,new:SUD.fresh},60000);e.textContent='So‘z berish';if(bad(r))return;SUD.fresh=0;
 L.insertAdjacentHTML('beforeend','<div class="cd y8me">'+E(text)+'</div>'+card(E(r.javob)+note(r.turn+'/'+r.max))+(r.done?card('<div class="y8big">'+r.ball+'/100</div><p>'+E(r.xulosa)+'</p>'):''));t.value='';if(r.done){t.remove();e.remove()}});

/* 8. AI ustoz — saytdagi suhbat (web.ai.ask, gai.js bilan bir xil: tarix, manba, keyingi savol) + ovoz */
const voice=()=>(W.speechSynthesis?speechSynthesis.getVoices():[]).find(v=>/^uz/i.test(v.lang));
const EX=['Zaruriy mudofaa chegarasi qayerda tugaydi?','Mehnat shartnomasini bekor qilish tartibi qanday?','Jinoyat va ma’muriy huquqbuzarlik farqi nima?'];
const UERR={limit:'Bugungi savollar tugadi. Ertaga davom ettiramiz.',off:'AI ustoz tez orada ishga tushadi.',slow:'Birozdan keyin yozing.',q:'Savolni to‘liqroq yozing.',refusal:'Bu savolga javob bera olmayman.',budget:'AI oylik byudjeti tugadi.'};
const CH=[];let left=null;
function chat(){const o=q$('#y8cl');if(!o)return;
 o.innerHTML=(CH.length?'':card('<p>Salom! Men AI ustozman — savolingizni yozing.</p>')+'<div class="y8exs">'+EX.map((x,i)=>btn('y8ex',E(x),'wh',' data-i="'+i+'"')).join('')+'</div>')+
  CH.map(m=>'<div class="cd'+(m.r==='u'?' y8me':'')+'"><p>'+E(m.t)+'</p>'+(m.m?note('Manba: '+E(m.m)):'')+(m.x?'<p><em>'+E(m.x)+'</em></p>':'')+'</div>').join('')+
  (voice()&&CH.length&&CH[CH.length-1].r==='a'?btn('y8say','Eshitish','wh'):'');
 const n=q$('#y8cn');if(n)n.textContent=''}
async function ask(q){q=String(q||'').trim();if(q.length<3)return toast(UERR.q);
 const h=CH.filter(x=>!x.err).slice(-8).map(x=>({r:x.r,t:x.t}));CH.push({r:'u',t:q.slice(0,500)});chat();
 const r=await call('web.ai.ask',{q,h},60000);
 if(r&&r.ok){CH.push({r:'a',t:r.answer,m:r.m||'',x:r.next||''});if(r.left!=null)left=r.left}else CH.push({r:'a',t:UERR[r&&(r.e||r.err)]||'AI hozir band. Birozdan keyin urinib ko‘ring.',err:1});chat()}
A.y8ustoz=e=>{open('AI ustoz','<span class="sm" id="y8cn"></span><div id="y8cl" class="y8" aria-live="polite"></div><div class="y8bar"><textarea class="in" id="y8uq" rows="1" maxlength="500" placeholder="Savolingiz" aria-label="Savolingiz"></textarea>'+btn('y8ua','Yuborish')+'</div>');chat();const q=e&&e.dataset&&e.dataset.q,t=q&&q$('#y8uq');if(t)t.value=q};
A.y8ua=e=>busy(e,async()=>{const t=q$('#y8uq'),q=t?t.value:'';if(t&&q.trim().length>2)t.value='';await ask(q)});
A.y8ex=e=>busy(e,()=>ask(EX[+e.dataset.i]));
A.y8say=()=>{const v=voice(),m=CH[CH.length-1];if(!v||!m)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(m.t);u.voice=v;u.lang=v.lang;speechSynthesis.speak(u)};
// Boshdagi asosiy qator (sayt kabi, 21.11: AI ustoz salomdan keyin)
/* 9. Sovg'alar (yutuq balli) va coin sovg'asi */
const E9={banktype:'Bazadan faqat savol-javobli turlar (Quiz, Millioner…) yaratiladi.',nobank:'Bu mavzu bo‘yicha bazada savol yetarli emas.',notyet:'Hali bajarilmagan.',done:'Allaqachon olingan.',season:'Mavsum ochilmagan.',coins:'Yetarli emas.',sold:'Tugab qoldi.',item:'Bu sovg‘a sotib olinmaydi.',sum:'10 dan 100 gacha coin kiriting.',code:'Kod topilmadi.',self:'O‘zingizga yubora olmaysiz.',daymax:'Bugungi yuborish chegarasi tugadi (100).',tomax:'Do‘stingizning bugungi qabul chegarasi to‘lgan.',link:'Havola, @nik va telefon raqami yozib bo‘lmaydi.',word:'Odobsiz so‘z yozib bo‘lmaydi.',ban:'Chatda yozish sizga yopilgan.',slow:'Biroz kuting.',bad:'Maydonlarni to‘ldiring.'};
const bad9=r=>{const e=r&&(r.e||r.err);if(E9[e]){toast(E9[e]);return true}return bad(r)};
const v=id=>(q$('#'+id)||{}).value||'';
const inp=(id,ph)=>'<input class="in" id="'+id+'" placeholder="'+ph+'">';
const ST={new:'Kutilmoqda',done:'Topshirildi',no:'Rad etildi (coin qaytdi)'};
let SH=null;
const PIC=['r17/d-hat','r17/d-fr_oltin','r17/d-hn','r17/d-bg'];
// sovg'a rasmi nomidan; mos kelmasa bezak rasmi
const SVP=x=>{const n=(x.n||'').toLowerCase();return /kitob|kodeks|book/.test(n)?'img/sv2-kitob':/futbolka|kiyim|shirt/.test(n)?'img/sv2-futbolka':/airpod|quloq|naushnik/.test(n)?'img/sv2-quloqchin':/iphone/.test(n)?'img/sovrin-iphone2':/telefon|smartfon/.test(n)?'img/sv2-telefon':''};
const fm=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');
const pod=(x,n)=>x?'<div class="y4p q'+n+'"><span>'+E(x.name.slice(0,1))+'</span><b>'+E(x.name)+'</b><div><strong>'+n+'</strong><small>'+fm(x.yb)+' coin</small></div></div>':'<div class="y4p"></div>';
/* 26.11 (egasi): yagona valyuta — coin. Paketlar (Payme) → do'kon → mavsum poygasi (bosh sovrin, 1-o'rin). Poyga — mavsumda TOPILGAN coin */
// 29.11 (DOY-0035, egasi): Doyse Shop — Coin · Sovrin · Bezak · Auksion; Konspektlar — Dars → Kutubxona
const seg=k=>'<div class="k-shseg">'+[['coin','Coin','y9top'],['sov','Sovrin','y9shop'],['bez','Bezak','y9bez'],['au','Auksion','y9au']].map(x=>'<button type="button" data-a="'+x[2]+'" aria-pressed="'+(k===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
function shopDraw(r){SH=r;const S=r.season,grand=r.items.filter(x=>x.grand),items=r.items.filter(x=>!x.grand),top=S?S.top:[],mine=S?S.mine:0,gap=top.length&&S.place!==1?Math.max(1,top[0].yb-mine+1):0;
 set(seg('sov')+scene('r17/b-reyting','<span class="y4bal">'+ic('coin')+' '+fm(r.yb)+'</span>')+
 btn('y9top','+ Coin olish','wh')+
 (S?card('<small>MAVSUM POYGASI · '+E(S.name)+'</small>'+(grand.length?pic(SVP(grand[0])||'img/sv2-telefon','y9gp'):'')+'<div class="y8big">'+(grand.length?E(grand[0].n):'Bosh sovrin')+'</div>'+note('Mavsumda eng ko‘p coin topgan 1-o‘rin oladi · '+new Date(S.until).toLocaleDateString('ru-RU')+' gacha')+
  (top.length?'<div class="y4pod">'+pod(top[1],2)+pod(top[0],1)+pod(top[2],3)+'</div>':'')+
  (S.staff?note('Ustoz va admin poygada qatnashmaydi — reyting va sovrin faqat talabalar uchun.'):'<div class="bar"><i style="width:'+Math.min(100,Math.max(1,Math.round(mine*100/(r.goal||1e6))))+'%"></i></div>'+note('Siz: '+fm(mine)+' coin'+(S.place?' · '+S.place+'-o‘rin':'')+(gap?' · 1-o‘ringa '+fm(gap)+' coin':'')+' · orzu chizig‘i '+fm(r.goal)+' coin'))):card((grand.length?'<small>BOSH SOVRIN · TEZ ORADA</small>'+pic(SVP(grand[0])||'img/sv2-telefon','y9gp')+'<div class="y8big">'+E(grand[0].n)+'</div>':'')+note('Mavsum poygasi hali ochilmagan.')))+
 '<div class="h2">Sovg‘alar</div>'+(items.length?'<div class="y4grid">'+items.map((x,i)=>'<div class="y4t">'+pic(SVP(x)||PIC[i%PIC.length])+'<b>'+E(x.n)+'</b><small>'+E(x.d)+(x.d?' · ':'')+'qoldi: '+x.q+'</small><button type="button" class="y4price" data-a="y9buy" data-id="'+x.id+'"'+(x.q&&r.yb>=x.p?'':' disabled')+'>'+ic('coin')+' '+fm(x.p)+'</button>'+'</div>').join('')+'</div>':card(note('Sovg‘alar tez orada qo‘shiladi.')))+
 (r.orders.length?'<div class="h2">Buyurtmalar</div>'+r.orders.map(o=>card('<b>'+E(o.item)+'</b>'+note(ST[o.st]))).join(''):'')+
 btn('y8go','▶ Coin yig‘ish — bugungi kazus','yl y4cta',' data-k="kz"')+btn('y9gift','Do‘stga coin sovg‘a qilish','wh')+btn('y8go','Bezaklar — Doyse Shop','wh',' data-tab="4"'))}
A.y9pack=e=>busy(e,async()=>{const r=await call('y9.coin.buy',{k:e.dataset.k},15000);if(!r||!r.url){const x=r&&(r.e||r.err);return toast(x==='method'?'Payme hozircha o‘chiq.':errT(r))}W.m6pay&&W.m6pay(r)});
A.y9bez=()=>{if(!q$('#k-y8'))open('Doyse Shop','');set(seg('bez')+(W.m6bez?W.m6bez():''));BZS=1};
let BZS=0;   // Bezak ochiq — xarid/taqishdan keyin qayta chiziladi
W.m6yBezRedraw=()=>{if(BZS&&q$('#k-y8 .k-shseg [data-a="y9bez"][aria-pressed="true"]'))set(seg('bez')+W.m6bez())};
A.y9shop=async()=>{const r=await load('Doyse Shop','y9.shop');if(r)shopDraw(r)};
// 28.11: «Afsonalar» — noyob, epik va afsonaviy xaridlar lentasi
const RAR9={n:'Noyob',e:'Epik',a:'Afsonaviy'};
A.y9ann=async()=>{const r=await load('Afsonalar','y9.ann');if(!r)return;set(r.list.length?'<div class="n-grp">'+r.list.map(x=>'<div class="n-cell"><span class="tx"><b>'+E(x.n)+'</b><small>'+E(x.it)+'</small></span><em class="rar r-'+E(x.r)+'">'+(RAR9[x.r]||'')+'</em></div>').join('')+'</div>':card(note('Hali noyob bezak olinmagan — birinchi bo‘ling!'))+btn('tab','Do‘konga o‘tish','yl',' data-tab="4"'))};
// 28.11 (egasi, namunadek ajrat): «+» — coin olish (paketlar + bepul topish), coin — hamyon (balans · Olish · Yuborish · Sarflash)
// bepul topish qiymatlari server konstantalaridan: v33 COIN (dt 10, ep 5, m7 50), act.ok 1, mini6 DUEL6.win 10
const EARN=[['Bugungi vazifa','Har kuni','+10','daily'],['Har to‘g‘ri javob','Mashqda','+1','blits'],['Duelda yutish','Har g‘alaba','+10','duel'],['Serialning yangi qismi','Har qism','+5','serial'],['7 kunlik seriya','Bosqich','+50','v15st']];
function topDraw(r){const g=W.m6Goal&&W.m6Goal(r.yb);set(seg('coin')+'<div class="n-bal n-wallet"><span>Balans</span><b><i class="n-c" aria-hidden="true"></i>'+fm(r.yb)+'</b></div><div class="y9packs">'+(r.packs||[]).map(p=>'<button type="button" class="y9pk'+(p.k==='5k'?' on':'')+'" data-a="y9pack" data-k="'+p.k+'">'+(p.b?'<em class="n-bon">+'+p.b+'%</em>':'')+'<b>'+ic('coin')+' '+fm(p.n)+'</b><small>'+fm(p.p)+' so‘m</small></button>').join('')+'</div>'+
 (g?'<button type="button" class="n-goal" data-a="deco"><b>Keyingi maqsad: '+E(g.n)+'</b><span class="bar"><i style="width:'+Math.min(100,Math.round(r.yb*100/g.p))+'%"></i></span><small>'+(r.yb>=g.p?'Coin yetarli — oching ›':'Yana '+fm(g.p-r.yb)+' coin ›')+'</small></button>':'')+
 '<div class="h2">Bepul topish</div><div class="n-grp">'+EARN.map(x=>'<button type="button" class="n-cell" data-a="y9earn" data-k="'+x[3]+'"><span class="tx"><b>'+x[0]+'</b><small>'+x[1]+'</small></span><b class="n-plusv">'+x[2]+'</b></button>').join('')+'</div><div id="k-hist"></div>');histLoad()}
async function histLoad(){const r=await call('y9.hist',{},12000),e=q$('#k-hist');if(!e||!r||!r.ok)return;
 const cell=(t,s,n)=>'<div class="n-cell"><span class="tx"><b>'+t+'</b><small>'+s+'</small></span><b class="'+(n>0?'n-plusv':'n-minv')+'">'+(n>0?'+':'−')+fm(Math.abs(n))+'</b></div>';
 const L=r.list.map(x=>cell(E(x.w),new Date(x.t).toLocaleDateString('ru-RU'),x.n)).join('')+(r.quiz?cell('Mashqda topilgan','Jami',r.quiz):'');
 e.innerHTML='<div class="h2">Tarix</div>'+(L?'<div class="n-grp">'+L+'</div>':card(note('Hali harakat yo‘q.')))}
W.m6yShopClose=()=>closeOver('y8');
A.y9top=async()=>{const r=await load('Coin olish','y9.shop');if(r)topDraw(r)};
A.y9earn=e=>{closeOver('y8');A[e.dataset.k]&&A[e.dataset.k](e)};
A.y9wal=async()=>{const r=await load('Doyse Shop','y9.shop');if(!r)return;
 set('<div class="n-wal"><span>Balans</span><b><i class="n-c" aria-hidden="true"></i>'+fm(r.yb)+'</b><div class="n-wacts"><button type="button" data-a="y9top"><i>+</i>Olish</button><button type="button" data-a="y9gift"><i>↗</i>Yuborish</button><button type="button" data-a="y9shop"><i><img class="i3" src="img/i-sandiq.webp" alt=""></i>Sarflash</button></div></div>'+(W.m6Vitrina?W.m6Vitrina():'')+'<div id="k-hist"></div>');histLoad()};
A.y9buy=e=>busy(e,async()=>{const r=await call('y9.buy',{id:e.dataset.id},12000);if(!bad9(r)){shopDraw(r);toast('Buyurtma qabul qilindi')}});
A.y9gift=async()=>{const r=await load('Coin sovg‘asi','y8.pas');if(!r)return;
 set(card('<span class="sm">Sizning kodingiz</span><b data-nl style="word-break:break-all">'+r.id+'</b>'+btn('y9code','Kodni ulashish','wh',' data-c="'+r.id+'"'))+card(inp('y9gc','Do‘stingizning kodi')+inp('y9gn','Coin soni')+btn('y9send','Yuborish')))};
A.y9code=e=>share(botU()+'?startapp=pas_'+e.dataset.c,'Mening kodim: '+e.dataset.c);
A.y9send=e=>busy(e,async()=>{const r=await call('y9.gift',{code:v('y9gc'),n:+v('y9gn')},12000);if(!bad9(r)){toast(r.to+' ga '+r.sent+' coin yuborildi');q$('#y9gn').value=''}});

/* 10. Chat (28.11, DOY-0034): pufakchalar, vaqt, javob, reaksiya, o'qilmagan; WebSocket faqat «yangi»/«yozmoqda» signali,
   matn y9.chat orqali. WS ulanmasa — 5 s so'rov. Qayta chizishda surish joyi saqlanadi (pastda tursa — pastga). */
const RXS=['👏','🔥','❤️','😂','👍'];
const STK={salom:'img/mk-salom.webp',yozadi:'img/mk-oylaydi.webp',olov:'r17/n-streak7.webp',zor:'r17/n-top3.webp'};
const cardH=c=>c.k==='res'?'<span class="chk res"><small>NATIJA</small><b>'+E(c.t)+'</b><em>'+(+c.ok||0)+' / '+(+c.n||0)+'</em></span>':'<span class="chk"><small>YORDAM KERAK</small><b data-nl>'+E(c.t)+'</b>'+(c.o||[]).map((x,i)=>'<i>'+'ABCDEF'[i]+') '+E(x)+'</i>').join('')+'</span>';
const body=m=>m.card?cardH(m.card):/^\/api\/voice\/[a-z0-9]{20}\.(webm|mp4|ogg)$/.test(m.aud||'')?'<audio class="chau" controls preload="none" src="'+m.aud+'"></audio>':/^D[A-Za-z0-9]{4,15}$/.test(m.duel||'')?'<span class="cht"><img class="i3" src="img/rn-jang.webp" alt=""> Duel chaqiruvi · 10 savol</span>':m.stk&&STK[m.stk]?'<img class="chst" src="'+STK[m.stk]+'" alt="Stiker">':/^\/api\/story\/[a-z0-9]{20}\.jpg$/.test(m.img||'')?'<img class="chim" src="'+m.img+'" alt="Rasm" loading="lazy">':'<span class="cht" data-nl>'+E(m.t)+'</span>';
let CR='',CL=[],RP=null,SEL='',WS=null,ct=0,tyT=0,tyS=0,RM=null,rmT=0;
const seen=()=>{try{return JSON.parse(localStorage.getItem('dy_chseen'))||{}}catch(e){return {}}};
const markSeen=()=>{const o=seen();o[CR||'all']=Date.now();try{localStorage.setItem('dy_chseen',JSON.stringify(o))}catch(e){}const x=RM&&RM.find(v=>v.room===CR);if(x)x.unread=0;badge()};
const hm=t=>{if(!t)return '';const d=new Date(t),z=n=>(n<10?'0':'')+n;return z(d.getHours())+':'+z(d.getMinutes())};
const dayK=t=>{const d=new Date(t);return d.getDate()+'.'+(d.getMonth()+1)};
const ini1=n=>E(String(n||'?').trim().charAt(0).toUpperCase());
function bubble(m,k){const day=m.ts&&(!k||dayK(CL[k-1].ts)!==dayK(m.ts))?'<div class="chd">'+(dayK(m.ts)===dayK(Date.now())?'Bugun':dayK(m.ts))+'</div>':'';
 const dl=!m.me&&/^D[A-Za-z0-9]{4,15}$/.test(m.duel||'')?'<button type="button" class="btn yl sm2" data-a="y9dl" data-id="'+m.duel+'">Qabul qilish</button>':'';
 return day+'<div class="chm'+(m.me?' me':'')+'">'+(m.me?'':'<span class="cha" aria-hidden="true">'+ini1(m.n)+'</span>')+
  '<div class="chw"><div class="chb" role="button" tabindex="0" data-a="y9msg" data-id="'+E(m.id)+'">'+(m.me?'':'<b class="chn">'+(W.m6lk?W.m6lk.n(E(m.n),m.lk):E(m.n))+'</b>')+
  (m.q?'<span class="chq"><b>'+E(m.q.n)+'</b>'+E(m.q.t)+'</span>':'')+body(m)+'<i class="chtm">'+hm(m.ts)+'</i></div>'+dl+
  (m.rx?'<div class="chrx">'+m.rx.map(r=>'<button type="button" class="'+(r[2]?'on':'')+'" data-a="y9rx" data-id="'+E(m.id)+'" data-e="'+r[0]+'">'+r[0]+' '+(+r[1]||0)+'</button>').join('')+'</div>':'')+
  (SEL===m.id?'<div class="chact">'+RXS.map(e=>'<button type="button" data-a="y9rx" data-id="'+E(m.id)+'" data-e="'+e+'" aria-label="'+e+'">'+e+'</button>').join('')+'<button type="button" class="tx" data-a="y9reply" data-id="'+E(m.id)+'">Javob</button>'+(CP?'<button type="button" class="tx" data-a="y9pin" data-id="'+E(m.id)+'">Pin</button>':'')+(m.me?'':'<button type="button" class="tx" data-a="y9at" data-id="'+E(m.id)+'" aria-label="Eslatish">@</button><button type="button" class="tx" data-a="y9rep" data-id="'+E(m.id)+'">Shikoyat</button>')+'</div>':'')+'</div></div>'}
function paint(stick){const o=q$('#y9cl');if(!o)return;const near=o.scrollHeight-o.scrollTop-o.clientHeight<80,top=o.scrollTop;
 o.innerHTML=CL.length?CL.map(bubble).join(''):'<div class="chd">Hali xabar yo‘q — birinchi bo‘ling.</div>';o.scrollTop=stick||near?o.scrollHeight:top}
let CP=0;
function pinDraw(r){CP=r.canPin||0;const h=q$('#y9pin');if(!h)return;const p=r.pin;h.hidden=!p;h.innerHTML=p?'<span><b>'+E(p.n)+'</b>'+E(p.t)+'</span>'+(CP?'<button type="button" data-a="y9pin" data-id="" aria-label="Pinni olib tashlash">×</button>':''):''}
function chatDraw(r){const first=!CL.length;CL=r.list||[];pinDraw(r);paint(first);wsOpen(r.ws);markSeen()}
const chatGet=async()=>{if(!q$('#y9cl'))return chatStop();const room=CR,r=await call('y9.chat',{room},12000);if(room!==CR||!q$('#y9cl'))return;if(r&&r.e==='room'){chatStop();return chatDraw({list:[]})}if(r&&r.ok)chatDraw(r)};
function chatStop(){clearInterval(ct);ct=0;if(WS){const w=WS;WS=null;try{w.close()}catch(e){}}}
function wsOpen(t){if(!t||WS||typeof WebSocket!=='function'||!q$('#y9cl'))return;
 try{const w=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/chatws?t='+encodeURIComponent(t));WS=w;
  w.onmessage=e=>{if(!q$('#y9cl'))return chatStop();if(/^on:\d+$/.test(e.data)){const o=q$('#y9on');if(o){const n=+e.data.slice(3);o.hidden=n<2;o.textContent=n+' kishi shu yerda'}return}if(e.data==='new')chatGet();else if(e.data==='typing'){const h=q$('#y9ty');if(h){h.hidden=false;clearTimeout(tyT);tyT=setTimeout(()=>{h.hidden=true},3000)}}};
  w.onclose=()=>{if(WS===w)WS=null}}catch(e){}}
A.y9chat=e=>{const d=(e&&e.dataset)||{};chatStop();CR=d.room||'';CL=[];RP=null;SEL='';
 open(E(d.t||'Umumiy chat'),'<div class="chat"><div class="chon" id="y9on" hidden></div><div class="chpin" id="y9pin" hidden></div>'+(CR?'':'<div id="y9kz" class="kzv" hidden></div>')+'<div class="chl" id="y9cl" aria-live="polite"><div class="skel" aria-hidden="true"></div></div><div class="chty" id="y9ty" hidden>yozmoqda…</div><div class="chrp" id="y9rpb" hidden></div>'+
  '<div class="chsp" id="y9stk" hidden>'+Object.keys(STK).map(k=>'<button type="button" data-a="y9st" data-k="'+k+'" aria-label="Stiker"><img src="'+STK[k]+'" alt=""></button>').join('')+'</div>'+
  '<div class="chx" id="y9more" hidden>'+(CR.startsWith('f:')?'<label class="chic" aria-label="Rasm yuborish">📎<input type="file" accept="image/*" id="y9img" hidden></label>'+(typeof MediaRecorder==='function'?'<button type="button" class="chic" data-a="y9mic" id="y9mic" aria-label="Ovozli xabar yozish">🎤</button>':'')+'':'')+'<button type="button" class="chic" data-a="y9duel" aria-label="Duelga chaqirish"><img class="i3" src="img/rn-jang.webp" alt=""></button><button type="button" class="chic" data-a="y9stt" aria-label="Stikerlar">🙂</button></div><div class="chf"><button type="button" class="chic" data-a="y9plus" aria-label="Rasm, ovoz, stiker" aria-expanded="false">＋</button><textarea class="in" id="y9ct" rows="1" maxlength="300" placeholder="Xabar" aria-label="Xabar"></textarea><button type="button" class="chs" data-a="y9say" aria-label="Yuborish">➤</button></div></div>');
 const cl=q$('#y9cl');if(cl&&cl.addEventListener)cl.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList.contains('chb')){ev.preventDefault();ev.target.click()}});
 const f=q$('#y9img');if(f&&f.addEventListener)f.addEventListener('change',()=>sendImg(f));
 const t=q$('#y9ct');if(t&&t.addEventListener){t.addEventListener('input',()=>{if(WS&&WS.readyState===1&&Date.now()-tyS>2500){tyS=Date.now();WS.send('typing')}});t.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();A.y9say(ev)}})}
 if(!CR)ovzLoad();
 // WS ochiq bo'lsa 30 s, bo'lmasa 5 s
 let n=0;ct=setInterval(()=>{if(!q$('#y9cl'))return chatStop();n++;if(!(WS&&WS.readyState===1)||n%6===0)chatGet()},5000);return chatGet()};
// kunlik kazus ovozi: umumiy chat tepasida
let OVZ=null;
function ovzDraw(r){const h=q$('#y9kz');if(!h||!r)return;OVZ=r;const all=r.cnt.reduce((a,b)=>a+b,0),done=r.mine>=0||r.c!=null,open=r.open!==false;h.hidden=false;
 h.innerHTML='<button type="button" class="kzh" data-a="y9kzt" aria-expanded="'+open+'"><b><img class="i3" src="img/i-tarozi.webp" alt=""> Bugungi kazus</b><small>'+all+' ovoz'+(open?' ▴':' ▾')+'</small></button>'+(open?'<p data-nl>'+E(r.q)+'</p>'+r.o.map((x,i)=>{const pc=all?Math.round(r.cnt[i]*100/all):0;return '<button type="button" class="kzo'+(r.c===i?' ok':'')+(r.mine===i?' my':'')+'" data-a="y9kzv" data-i="'+i+'"'+(done?' disabled':'')+'>'+(done?'<u style="width:'+pc+'%"></u>':'')+'<span data-nl>'+E(x)+'</span>'+(done?'<em>'+pc+'%</em>':'')+'</button>'}).join('')+(r.c==null?'<small>To‘g‘ri javob 20:00 da ochiladi</small>':''):'')}
async function ovzLoad(pick){const r=await call('y9.kz',pick==null?{}:{pick},12000);if(r&&r.ok){r.open=OVZ?OVZ.open:undefined;ovzDraw(r)}}
A.y9kzv=e=>busy(e,()=>ovzLoad(+e.dataset.i));
A.y9kzt=()=>{if(OVZ){OVZ.open=OVZ.open===false;ovzDraw(OVZ)}};
// natija yoki savolni umumiy chatga yuborish (test ekranidan)
W.m6ChatCard=async card=>{const r=await call('y9.say',{room:'',card},12000);if(!bad9(r))toast('Umumiy chatga yuborildi')};
const chatDo=async(a,o)=>{const r=await call(a,Object.assign({room:CR},o),12000);if(!bad9(r)){CL=r.list||[];pinDraw(r);return true}};
const rpDraw=()=>{const h=q$('#y9rpb');if(!h)return;h.hidden=!RP;h.innerHTML=RP?'<span><b>'+E(RP.n)+'</b>'+E(RP.t.slice(0,80))+'</span><button type="button" data-a="y9rpx" aria-label="Javobni bekor qilish">×</button>':''};
let sending=false;
A.y9say=async()=>{const t=q$('#y9ct');if(sending||!t||!t.value.trim())return;sending=true;const v=t.value,rp=RP;
 try{if(await chatDo('y9.say',Object.assign({t:v},rp?{rp:rp.id}:{}))){if(t.value===v)t.value='';RP=null;rpDraw();paint(true);markSeen()}}finally{sending=false}};
A.y9plus=e=>{const h=q$('#y9more');if(!h)return;h.hidden=!h.hidden;e&&e.setAttribute&&e.setAttribute('aria-expanded',String(!h.hidden))};
A.y9stt=()=>{const h=q$('#y9stk');if(h)h.hidden=!h.hidden};
A.y9st=async e=>{A.y9stt();if(await chatDo('y9.say',{stk:e.dataset.k})){paint(true);markSeen()}};
// rasm: ≤ 1280 px JPEG, faqat shaxsiy chat (server ham tekshiradi)
async function sendImg(f){const file=f.files&&f.files[0];f.value='';if(!file||!/^image\//.test(file.type))return;const u=URL.createObjectURL(file);
 try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1280/Math.max(im.naturalWidth,im.naturalHeight)),c=D.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  toast('Rasm yuborilmoqda…');if(await chatDo('y9.say',{img:c.toDataURL('image/jpeg',0.82)})){paint(true);markSeen()}}
 catch(e){toast('Rasmni ochib bo‘lmadi')}finally{URL.revokeObjectURL(u)}}
// ovoz: bosib yoziladi, yana bosilsa tugaydi; 30 s da o'zi to'xtaydi (chat va Sahna)
let REC=null;
async function rec(btn,done){if(REC)return REC.stop();let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return toast('Mikrofonga ruxsat berilmadi')}
 const parts=[],r=new MediaRecorder(st,{audioBitsPerSecond:24000}),end=setTimeout(()=>r.state!=='inactive'&&r.stop(),30000),old=btn?btn.textContent:'';
 r.ondataavailable=ev=>parts.push(ev.data);
 r.onstop=()=>{clearTimeout(end);REC=null;st.getTracks().forEach(x=>x.stop());if(btn)btn.textContent=old;
  const fr=new FileReader();fr.onload=()=>done(String(fr.result).replace(/^data:[^,]*,/,''));fr.readAsDataURL(new Blob(parts,{type:r.mimeType}))};
 REC=r;r.start();if(btn)btn.textContent='⏹';toast('Yozilmoqda… tugatish uchun yana bosing')}
A.y9mic=()=>{const room=CR;return rec(q$('#y9mic'),async aud=>{if(room===CR&&q$('#y9cl')&&await chatDo('y9.say',{aud})){paint(true);markSeen()}})};
A.y9duel=async()=>{const r=await call('duel.new',{},12000);if(r&&r.err==='premium')return toast('Duel yaratish — Premium’da');if(!r||!r.id)return toast('Chaqiruv yaratilmadi');
 if(await chatDo('y9.say',{duel:r.id})){paint(true);markSeen();toast('Chaqiruv yuborildi')}};
A.y9msg=e=>{SEL=SEL===e.dataset.id?'':e.dataset.id;paint()};
A.y9reply=e=>{RP=CL.find(m=>m.id===e.dataset.id)||null;SEL='';rpDraw();paint();const t=q$('#y9ct');t&&t.focus&&t.focus()};
A.y9rpx=()=>{RP=null;rpDraw()};
A.y9pin=async e=>{SEL='';if(await chatDo('y9.pin',{id:e.dataset.id}))paint()};
// @eslatma — server shu xonada yozgan ismni taniydi va egasiga bot xabari yuboradi
A.y9at=e=>{const m=CL.find(v=>v.id===e.dataset.id),t=q$('#y9ct');SEL='';paint();if(!m||!t)return;t.value=(t.value?t.value.replace(/\s*$/,' '):'')+'@'+String(m.n).split(' ')[0]+' ';t.focus&&t.focus()};
A.y9rx=async e=>{SEL='';if(await chatDo('y9.react',{id:e.dataset.id,e:e.dataset.e}))paint()};
A.y9rep=async e=>{SEL='';if(await chatDo('y9.report',{id:e.dataset.id})){paint();toast('Shikoyat yuborildi')}};
/* 28.11 (egasi 18-poll): talabalar bozori (konspekt) va Sahna — hammasi moderatsiyadan o'tadi (server: bozor.mjs) */
const BZE={title:'Sarlavha 5–60 belgi bo‘lsin, havolasiz',text:'Matn kamida 100 belgi bo‘lsin',price:'Narx 10–500 coin',coin:'Coin yetmaydi',done:'Bu material sizda bor',item:'Material topilmadi',slow:'Kunlik chegara tugadi — ertaga urining',ban:'Bozordan foydalanish cheklangan',bad:'Yuborib bo‘lmadi'};
const bzFail=r=>{if(r&&r.ok)return false;toast(BZE[r&&r.err]||'Ulanishda xato — qayta urining');return true};
const WAIT={wait:'Tekshirilmoqda',no:'Rad etilgan',ok:'E’lon qilingan'};
let BZL=null;
function mkDraw(r){BZL=r;set(note('Hisobingizda '+fm(r.coin)+' coin')+(r.items.length?r.items.map(x=>card('<b>'+E(x.title)+'</b>'+note(E(x.n)+(x.sold?' · '+(+x.sold)+' marta olingan':'')+(x.mine?' · '+WAIT[x.st]:''))+
  (x.mine||x.own?btn('mkread','O‘qish','wh',' data-id="'+E(x.id)+'"'):btn('mkbuy',ic('coin')+' '+fm(x.price)+' — sotib olish','yl',' data-id="'+E(x.id)+'"')))).join(''):card(note('Hali material yo‘q — birinchi bo‘ling.')))+btn('mkform','Konspekt sotish','wh'))}
// 29.11 (DOY-0035, egasi): haqiqiy auksion (api au.*) — stavka, 24 soat, oxirgi 2 daqiqada uzayadi; o'tib ketilsa coin darhol qaytadi
const AUE={coins:'Coin yetmaydi',low:'Stavka kam',own:'O‘z lotingizga stavka qo‘yib bo‘lmaydi',lead:'Siz allaqachon oldindasiz',ended:'Auksion tugagan',gone:'Lot topilmadi',bids:'Stavka bor — olib bo‘lmaydi',owned:'Bu bezak sizda bor',item:'Bu bezakni qo‘yib bo‘lmaydi',slow:'Biroz kuting'};
const auErr=r=>toast(AUE[r&&(r.err||r.e)]||errT(r));
const auLeft=t=>{const s=Math.max(0,Math.round((t-Date.now())/1e3)),h=s/3600|0,m=s/60%60|0;return h?h+' soat '+m+' daq':m?m+' daqiqa':s+' soniya'};
const AUS={leading:'Siz oldindasiz',outbid:'O‘zib ketishdi',won:'Siz yutdingiz',lost:'Yutqazildi',seller:'Sizning lotingiz'};
const lot=(x,big)=>{const pv=(K.prevById&&K.prevById(x.id))||'<b class="au-n">'+E(x.n)+'</b>',st=AUS[x.my_status]||'';
 return '<div class="au'+(big?' big':'')+(x.doyse?' dy':'')+'"><span class="pv">'+pv+'</span><span class="tx"><small>'+(x.doyse?'DOYSE AUKSIONI · ':'')+E(x.n)+'</small><b>'+ic('coin')+' '+fm(x.p)+'</b><small>'+(x.st==='on'?auLeft(x.ends_at)+' · '+x.c+' stavka':x.st==='sold'?'Sotildi':'Stavkasiz tugadi')+(st?' · <em>'+st+'</em>':'')+'</small></span>'+
  (x.st!=='on'?'':x.my_status==='seller'?(x.c?'':'<button type="button" class="pp" data-a="auoff" data-l="'+E(x.l)+'">Olish</button>'):x.my_status==='leading'?'':'<button type="button" class="pp" data-a="aubid" data-l="'+E(x.l)+'" data-m="'+(+x.min)+'">+'+fm(x.min-x.p)+'</button>')+'</div>'};
function auDraw(r){const on=r.on||[],hero=on.find(x=>x.doyse)||on[0];
 set(seg('au')+(hero?lot(hero,1):card(note('Hozir ochiq lot yo‘q — birinchi bo‘lib bezagingizni qo‘ying.')))+
  (on.length>1?'<div class="h2">Ochiq lotlar</div>'+on.filter(x=>x!==hero).map(x=>lot(x)).join(''):'')+
  ((r.mine||[]).length?'<div class="h2">Mening lotlarim</div>'+r.mine.map(x=>lot(x)).join(''):'')+
  ((r.ended||[]).length?'<div class="h2">Yaqinda tugaganlar</div>'+r.ended.slice(0,5).map(x=>lot(x)).join(''):'')+
  btn('auput0','Bezagimni auksionga qo‘yish','wh'))}
A.y9au=async()=>{const r=await load('Doyse Shop','au.list');if(r)auDraw(r)};
A.aubid=e=>busy(e,async()=>{const r=await call('au.bid',{l:e.dataset.l,amount:+e.dataset.m},12000);if(r&&r.ok){toast('Stavka qo‘yildi: '+fm(r.lot.p)+' coin');A.y9au()}else if((r&&(r.err||r.e))==='coins')A.coinplus();else auErr(r)});
A.auoff=e=>busy(e,async()=>{const r=await call('au.off',{l:e.dataset.l},12000);if(r&&r.ok){toast('Lot olindi');A.y9au()}else auErr(r)});
A.auput0=e=>busy(e,async()=>{const r=await call('au.mine',{},12000);if(!r||!r.ok)return auErr(r);const L=r.can||[];
 K.sheet(K.shh('coin','y','Auksionga qo‘yish','24 soat')+(L.length?L.map(x=>'<div class="n-sell"><b>'+E(x.n)+'</b><input class="in" id="k-au-'+E(x.id)+'" inputmode="numeric" value="50" aria-label="Boshlang‘ich narx"><button type="button" class="btn yl sm2" data-a="auput" data-k="'+E(x.id)+'">Qo‘yish</button></div>').join(''):'<span class="sm">Qo‘yish uchun bezak yo‘q</span>'))});
A.auput=e=>busy(e,async()=>{const k=e.dataset.k,st=+(K.R().querySelector('#k-au-'+k)||{}).value||0;if(st<10)return toast('Boshlang‘ich narx kamida 10 coin');const r=await call('au.put',{id:k,start:st},12000);if(r&&r.ok){K.closeSheet();toast('Lot ochildi — 24 soat');A.y9au()}else auErr(r)});
A.y9mk=async()=>{const r=await load('Kutubxona','mk.home');if(r&&!bzFail(r))mkDraw(r)};
A.mkform=()=>set(card('<label class="sm" for="k-mkt">Sarlavha</label><input class="in" id="k-mkt" maxlength="60"><label class="sm" for="k-mkx">Matn (100–4000 belgi)</label><textarea class="in" id="k-mkx" rows="8" maxlength="4000"></textarea><label class="sm" for="k-mkp">Narx (10–500 coin)</label><input class="in" id="k-mkp" type="number" inputmode="numeric" min="10" max="500" value="30">'+note('Material tekshiruvdan o‘tgach bozorga chiqadi. Sotuvdan 90 foizi sizga.')+btn('mksend','Tekshiruvga yuborish')));
A.mksend=e=>busy(e,async()=>{const v=id=>(q$(id)||{}).value||'';const r=await call('mk.add',{title:v('#k-mkt'),text:v('#k-mkx'),price:+v('#k-mkp')},15000);if(!bzFail(r)){mkDraw(r);toast('Tekshiruvga yuborildi')}});
A.mkbuy=e=>busy(e,async()=>{const id=e.dataset.id,r=await call('mk.buy',{id},12000);if(!bzFail(r)){mkDraw(r);toast('Sotib olindi')}});
A.mkread=e=>busy(e,async()=>{const r=await call('mk.read',{id:e.dataset.id},12000);if(!bzFail(r))set(card('<b>'+E(r.title)+'</b>'+note(E(r.n))+'<p style="white-space:pre-wrap">'+E(r.text)+'</p>')+btn('y9mk','‹ Ro‘yxatga','wh'))});
function shDraw(r){const at=t=>new Date(t).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 set('<div class="h2">Ustoz efirlari</div>'+(r.events.length?r.events.map(x=>card('<b>'+E(x.title)+'</b>'+note(at(x.ts)+' · '+(+x.n)+' kishi qatnashadi')+btn('shgo',x.me?'✓ Qatnashaman':'Qatnashaman',x.me?'wh':'yl',' data-id="'+E(x.id)+'" aria-pressed="'+!!x.me+'"'))).join(''):card(note('Hozircha e’lon yo‘q.')))+
  '<div class="h2">Talabalar chiqishi</div>'+r.items.map(x=>card('<b>'+E(x.title)+'</b>'+note(E(x.n)+(x.mine?' · '+WAIT[x.st]:'')+(x.votes?' · ★ '+(+x.avg)+' ('+(+x.votes)+')':''))+(/^\/api\/sahna\/[a-z0-9]{20}\.(webm|mp4|ogg)$/.test(x.aud||'')?'<audio class="chau" controls preload="none" src="'+x.aud+'"></audio>':'')+
   (!x.mine&&x.st!=='wait'?'<div class="shr5" role="group" aria-label="Baholash">'+[1,2,3,4,5].map(v=>'<button type="button" data-a="shrate" data-id="'+E(x.id)+'" data-v="'+v+'" aria-label="'+v+' ball" aria-pressed="'+(x.my===v)+'">'+(v<=x.my?'★':'☆')+'</button>').join('')+'</div>':''))).join('')+
  (typeof MediaRecorder==='function'?card('<label class="sm" for="k-sht">Mavzu</label><input class="in" id="k-sht" maxlength="60">'+note('30 soniyagacha ovozli chiqish. Tekshiruvdan o‘tgach hamma eshitadi.')+btn('shrec','Yozish')):''))}
A.y9sh=async()=>{const r=await load('Sahna','sh.home');if(r&&!bzFail(r))shDraw(r)};
A.shgo=e=>busy(e,async()=>{const r=await call('sh.rsvp',{id:e.dataset.id},12000);if(!bzFail(r))shDraw(r)});
A.shrate=e=>busy(e,async()=>{const r=await call('sh.rate',{id:e.dataset.id,v:+e.dataset.v},12000);if(!bzFail(r))shDraw(r)});
A.shrec=e=>{const title=((q$('#k-sht')||{}).value||'').trim();if(!REC&&title.length<5)return toast('Avval mavzuni yozing (kamida 5 belgi)');
 return rec(e,async aud=>{const r=await call('sh.add',{title,aud},20000);if(!bzFail(r)){shDraw(r);toast('Tekshiruvga yuborildi')}})};
// suhbatlar ro'yxati (Chat tabi) va o'qilmaganlar belgisi
const unread=()=>(RM||[]).reduce((a,x)=>a+x.unread,0);
function badge(){W.m6unread=unread();const R=K.R&&K.R();if(!R||!R.querySelectorAll)return;R.querySelectorAll('[data-unread]').forEach(e=>{const n=W.m6unread;e.textContent=n>99?'99+':n;e.hidden=!n})}
// namuna: qidiruv va Hammasi / Jamoalar / Shaxsiy filtri
let RF='all',RQ_='';
const inF=x=>(RF==='all'||(RF==='dm'?x.room.startsWith('f:'):!x.room.startsWith('f:')&&x.room!==''))&&(!RQ_||String(x.title).toLowerCase().includes(RQ_));
function roomsHtml(){if(!RM)return '<div class="skel" aria-hidden="true"></div>';
 const L=RM.filter(inF);
 return (!L.length?'<div class="cd"><span class="sm">Bu bo‘limda suhbat yo‘q.</span></div>':'')+'<div class="n-grp n-chats">'+L.map(x=>{const g=x.room==='g',f=x.room.startsWith('f:');
  return '<button type="button" class="n-cell" data-a="y9chat" data-room="'+E(x.room)+'" data-t="'+E(x.title)+'"><span class="cav '+(f?'r':g?'k':'y')+'">'+(x.room?ini1(x.title):'d')+'</span><span class="tx"><b>'+E(x.title)+'</b><small>'+(x.last?E(x.last.n)+': '+E(x.last.t):'Hali xabar yo‘q')+'</small></span><span class="chmeta"><small>'+(x.last?hm(x.last.ts):'')+'</small>'+(x.unread?'<em>'+(x.unread>99?'99+':x.unread)+'</em>':'')+'</span></button>'}).join('')+'</div>'}
W.m6yRoomsLoad=async force=>{if(!force&&Date.now()-rmT<20e3)return;rmT=Date.now();const r=await call('y9.rooms',{seen:seen()},12000);if(!r||!r.ok)return;RM=r.rooms;const R=K.R&&K.R(),h=R&&R.querySelector('.k-rooms');if(h)h.innerHTML=roomsHtml();badge()};
const roomsPaint=()=>{const R=K.R&&K.R(),h=R&&R.querySelector('.k-rooms');if(h)h.innerHTML=roomsHtml()};
// namuna: segment Chat tepasida (maskot gapidan keyin)
W.m6yChatSeg=()=>'<div class="k-chf k-mtabs">'+[['all','Hammasi'],['team','Jamoalar'],['dm','Shaxsiy']].map(x=>'<button type="button" data-a="y9flt" data-f="'+x[0]+'" aria-pressed="'+(RF===x[0])+'" aria-selected="'+(RF===x[0])+'">'+x[1]+'</button>').join('')+'</div>';
A.y9flt=e=>{RF=e.dataset.f;K.R().querySelectorAll('.k-chf [data-f]').forEach(b=>{const on=b.dataset.f===RF;b.setAttribute('aria-pressed',on);b.setAttribute('aria-selected',on)});roomsPaint()};
W.m6yRooms=()=>{W.m6yRoomsLoad();setTimeout(()=>{const q=K.R().querySelector('#k-chq');if(q&&!q.dataset.on){q.dataset.on=1;q.addEventListener('input',()=>{RQ_=q.value.trim().toLowerCase();roomsPaint()})}},0);
 return '<input class="in" id="k-chq" type="search" placeholder="Qidirish" aria-label="Suhbat qidirish" value="'+E(RQ_)+'"><div class="k-rooms">'+roomsHtml()+'</div>'};
// namuna: yaqin 24 soatdagi ustoz efiri tepada
let LS_=null,lsT=0;
const liveIn=()=>{const e=LS_&&LS_.find(x=>x.ts<Date.now()+864e5);return e?'<button type="button" class="cd row k-live" data-a="y9sh"><div class="tx"><b>Jonli sahna · '+E(e.title)+'</b><span class="sm">'+new Date(e.ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+(+e.n)+' kishi</span></div><span class="btn yl sm2">Kirish</span></button>':''};
async function liveLoad(){if(Date.now()-lsT<60e3)return;lsT=Date.now();const r=await call('sh.home',{},12000);if(r&&r.ok){LS_=r.events;const e=K.R().querySelector('.k-livew');if(e)e.innerHTML=liveIn()}}
W.m6yLiveSahna=()=>{liveLoad();return '<div class="k-livew">'+liveIn()+'</div>'};
/* 11. Vazifalar, Mavsum yo'li, OTM maqsadi (mukofot — coin) */
const bar=(h,n)=>'<div class="bar"><i style="width:'+Math.min(100,Math.round(h*100/Math.max(1,n)))+'%"></i></div>';
const claim=(id,t,on,got)=>got?note('✓ Olingan'):btn('y10c',t,on?'yl':'wh',' data-id="'+id+'"'+(on?'':' disabled'));
function taskDraw(r){const P=r.pass,g=r.goal;
 set('<div class="h2">Bu hafta</div>'+r.quests.map(q=>card('<b>'+E(q.t)+'</b>'+bar(q.have,q.need)+note(q.have+' / '+q.need)+claim(q.id,'+'+q.coin+' coin',q.have>=q.need,q.got))).join('')+
 '<div class="h2">Mavsum yo‘li</div>'+(P?card('<b>'+E(P.name)+' · '+P.level+'-pog‘ona / '+P.max+'</b>'+bar(P.yb%P.step||(P.level===P.max?P.step:0),P.step)+note('Mavsumda har '+fm(P.step)+' coin topsangiz — bitta pog‘ona. Bepul: +'+P.free+' coin, Sertifikat Pass: yana +'+P.prem+' coin va 10, 20, 30-pog‘onada bezak.')+
  claim('free','Bepul mukofotni olish',P.level>P.claimed.f,P.level>0&&P.level<=P.claimed.f)+(P.premium?claim('prem','Pass mukofotini olish',P.level>P.claimed.p,P.level>0&&P.level<=P.claimed.p):btn('y10buy','Sertifikat Pass — '+fm(P.price)+' so‘m','wh'))):card(note('Mavsum hali ochilmagan.')))+
 '<div class="h2">OTM maqsadi</div>'+(g?card('<b>'+E(g.name)+'</b>'+bar(g.xp,g.need)+note(g.xp+' / '+g.need+' XP · hissa qo‘shganlarga +'+g.coin+' coin')+claim('goal','Mukofotni olish',g.xp>=g.need&&g.mine,g.got)):card(note('OTM ni tanlang.')+btn('y8liga','OTM tanlash','wh'))))}
A.y10home=async()=>{const r=await load('Vazifalar','y10.home');if(r)taskDraw(r)};
A.y10buy=e=>busy(e,async()=>{const r=await call('y10.buy',{},15000);if(r&&r.url)return W.m6pay(r);toast(r&&r.err==='method'?'To‘lov hozircha ulanmagan':'Buyurtma yaratilmadi')});
A.y10c=e=>busy(e,async()=>{const r=await call('y10.claim',{id:e.dataset.id},12000);if(!bad9(r)){taskDraw(r);toast(r.got?'+'+r.got+' coin':'Coin keyingi kunlarda tushadi')}});
/* 12. «Yarat» — bilim va o'yin generatori (26.11, egasi 8-poll). Server: web.ug.ai / web.ug.save / web.ug.mine (stok bilan).
   Ustoz va Premium — avvalgidek; qolganlar har yaratishga 60 coin (AI xato bersa qaytadi). O'yin Mini App ichida (startapp=u_<id>) o'ynaladi. */
const UGT=[['quiz','Quiz','img/t2-mc'],['millioner','Millioner','r17/n-top3'],['juft','Juftlash','img/t2-tf'],['tasnif','Tasnif','img/t2-sort'],['kross','Krossvord','r17/b-konspekt'],['gildirak','G‘ildirak','img/t2-mix'],['tf','To‘g‘ri / noto‘g‘ri','r17/n-first'],['xotira','Xotira','img/t2-multi'],['tartib','Tartib','img/t2-num'],['bosh','Bo‘sh joy','img/t2-err'],['anagram','Anagramma','r17/n-q100'],['soz','So‘z topish','r17/n-detective'],['guruh','Guruhlash','r17/b-kashf'],['norma','Norma','r17/b-savollar-bank'],['katak','Katak','r17/n-q500'],['quti','Sirli quti','r17/d-fz'],['omad','Omad','r17/n-day10'],['bahs','Bahs','r17/n-duel']];
const UGN=Object.fromEntries(UGT.map(x=>[x[0],x[1]]));
const YR={src:'free',type:'quiz',res:null,mine:null,busy:0};
const UERR9={coins:'Coin yetmaydi: 60 coin kerak.',prem:'Bu turdan foydalanish uchun Premium kerak.',month:'Bu oy uchun bepul yaratishlar tugadi.',limit:'Bugungi limit tugadi yoki juda tez — birozdan keyin.',budget:'AI oylik byudjeti tugadi.',off:'AI hozircha o‘chiq.',src:'Mavzu yoki matnni to‘liqroq yozing.',type:'Bu tur hozir ishlamaydi.',refusal:'Bu mavzuga o‘yin yaratilmadi.',ai:'AI javob bermadi — qayta urinib ko‘ring. Coin qaytarildi.',items:'Juda kam savol qoldi — kamida 3–4 tasini saqlang.',title:'Nom juda qisqa.'};
const yErr=r=>{const e=r&&(r.e||r.err);toast(UERR9[e]||E9[e]||errT(r));if(e==='coins')A.coinplus&&A.coinplus()};
const srcBtn=(k,t,off)=>'<button type="button" class="y11s'+(YR.src===k?' on':'')+'"'+(off?' disabled':' data-a="y11src" data-k="'+k+'"')+'>'+t+'</button>';
W.m6yYarat=()=>{const cap='<div class="h2">Yarat <small>bilim va o‘yin generatori</small></div>';const typ=x=>'<button type="button" class="y4t'+(YR.type===x[0]?' y11on':'')+'" data-a="y11type" data-k="'+x[0]+'">'+pic(x[2])+'<b>'+x[1]+'</b></button>';
 return cap+'<div class="y11gen"><b class="y11h">Nimani o‘rganamiz?</b>'+
  (YR.src==='bank'?'<button type="button" class="y11f" data-a="y11bk"><img class="i3" src="img/i-kitob.webp" alt=""> '+E(YR.bkn||'Mavzuni tanlang')+' ▾</button>':
   YR.src==='file'?'<label class="y11f"><input type="file" id="y11file" accept="application/pdf,image/*" hidden><span id="y11fn">PDF yoki rasm tanlang (1,4 MB gacha)</span></label><textarea class="in" id="y11q" rows="2" maxlength="200" placeholder="Mavzu (ixtiyoriy)"></textarea>':
  '<textarea class="in" id="y11q" rows="'+(YR.src==='text'?6:2)+'" maxlength="'+(YR.src==='text'?12000:200)+'" placeholder="'+(YR.src==='text'?'Konspekt yoki matnni shu yerga qo‘ying':'Mavzu yozing: zaruriy mudofaa…')+'"></textarea>')+
  '<div class="y11src">'+srcBtn('free','Mavzu')+srcBtn('text','Matn')+srcBtn('file','PDF / rasm')+srcBtn('bank','Bazadan · bepul')+'</div>'+
  '<button type="button" class="btn yl" data-a="y11go">'+E(UGN[YR.type])+' yaratish'+(YR.src==='bank'||K.pro()?'':' · 60 coin')+'</button>'+
  '<span class="sm" style="text-align:center">'+(K.pro()?'Premium: yaratish coinsiz':'Premium va ustozlar uchun coinsiz')+' · savollar lex.uz bilan tekshiriladi</span></div>'+
  '<div class="h2">O‘yin turi</div><div class="y4grid">'+UGT.slice(0,6).map(typ).join('')+'</div>'+
  '<button type="button" class="btn wh" data-a="y11all">Hamma turlar ('+UGT.length+')</button>'+
  '<div class="h2">Mening o‘yinlarim</div><div id="y11mine">'+mineHtml()+'</div>'};
function mineHtml(){const L=YR.mine;if(!L)return '<div class="skel" aria-hidden="true"></div>';
 if(!L.length)return card(note('Hali o‘yin yo‘q — yuqorida birinchisini yarating.'));
 return '<ul class="y11l">'+L.slice(0,20).map(g=>'<li><span><b>'+E(g.title)+'</b><small>'+E(UGN[g.type]||g.type)+(g.p?' · '+g.p+' marta':'')+'</small></span><button type="button" class="y4price" data-a="y11card" data-id="'+E(g.id)+'">▶</button></li>').join('')+'</ul>'}
W.m6yYaratOn=async()=>{if(YR.mine)return;const r=await call('web.ug.mine',{},12000);YR.mine=r&&r.ok?r.list:[];const e=q$('#y11mine');if(e)e.innerHTML=mineHtml()};
const rerender=()=>{const y=K.R().querySelector('.scr');const t=y?y.scrollTop:0;A.tab({dataset:{tab:1}});const z=K.R().querySelector('.scr');if(z)z.scrollTop=t};
A.y11open=()=>{A.tab({dataset:{tab:1}});A.mtab({dataset:{k:2}})};   // 28.11: Yarat namunadek Mashq'da
W.m6yYaratRow=t=>'<button type="button" class="cd y8t y11row" data-a="y11open">'+ic('spark')+'<b>'+(t||'O‘yin yaratish')+'</b><span class="sm">Mavzu yozing — AI o‘yin tuzadi</span></button>';
A.y11src=e=>{YR.src=e.dataset.k;rerender()};
A.y11type=e=>{YR.type=e.dataset.k;rerender()};
A.y11all=()=>{K.sheet('<b class="k-st">O‘yin turi</b><div class="y11all">'+UGT.map(x=>'<button type="button" class="y11s'+(YR.type===x[0]?' on':'')+'" data-a="y11pick" data-k="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>')};
// mavzu ro'yxati — native <select> emas (Telegram Android'da ochilmaydi)
A.y11bk=()=>{K.sheet('<b class="k-st">Mavzu</b><div class="y11all">'+K.topics().map(t=>'<button type="button" class="y11s'+(YR.bk===K.fanId()+'-'+t.id?' on':'')+'" data-a="y11bkp" data-k="'+E(K.fanId()+'-'+t.id)+'" data-n="'+E(t.name||t.id)+'">'+E(t.name||t.id)+'</button>').join('')+'</div>')};
A.y11bkp=e=>{YR.bk=e.dataset.k;YR.bkn=e.dataset.n;K.closeSheet();rerender()};
A.y11pick=e=>{YR.type=e.dataset.k;K.closeSheet();rerender()};
A.y11play=e=>K.ugPlay(e.dataset.id);
const itemsOf=r=>r.items?r.items.map(x=>x.q||x.t||x.w||''):(r.pairs||[]).map(p=>p[0]+' — '+p[1]);
function resDraw(){const r=YR.res,L=itemsOf(r),ch=r.checks||{};
 set('<div class="stp4">'+[['✓','Manba'],['✓','Tur'],['3','Tekshiruv'],['4','Tayyor']].map((x,i)=>'<span class="'+(i<2?'ok':i===2?'on':'')+'"><i>'+x[0]+'</i>'+x[1]+'</span>').join('')+'</div>'+
  card('<small>'+E(UGN[YR.type])+' · '+L.length+' ta</small><input class="in" id="y11t" maxlength="80" value="'+E(r.title||'')+'">'+note('Har savolni ko‘rib chiqing: noto‘g‘risini ✕ bilan olib tashlang.'))+
  '<ul class="y11l">'+L.map((t,i)=>{const c=ch[i],st=c?c.ok===1?'<span class="tag">lex.uz ✓</span>':c.ok===0?'<span class="tag red">zid</span>':'<span class="tag">tekshiring</span>':'';
   return '<li class="'+(r.rm&&r.rm[i]?'y11x':'')+'"><span><b>'+E(t)+'</b>'+(c&&c.ok!==1&&c.why?'<small>'+E(c.why)+'</small>':'')+'</span>'+st+'<button type="button" class="y11rm" data-a="y11rm" data-i="'+i+'" aria-label="Olib tashlash">✕</button></li>'}).join('')+'</ul>'+
  btn('y11save','Saqlash va ulashish'))}
let FILE=null;
// rasm — 1600 px gacha JPEG ga siqiladi; PDF — o'zicha (so'rov 2 MB gacha)
function fileRead(f){return new Promise((ok,no)=>{const fr=new FileReader();fr.onerror=no;
 if(/^image\//.test(f.type)){fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=D.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok({mime:'image/jpeg',b64:c.toDataURL('image/jpeg',.8).split(',')[1]})};im.onerror=no;im.src=fr.result};fr.readAsDataURL(f)}
 else{fr.onload=()=>ok({mime:'application/pdf',b64:String(fr.result).split(',')[1]});fr.readAsDataURL(f)}})}
D.addEventListener('change',async e=>{if(e.target.id!=='y11file')return;const f=e.target.files&&e.target.files[0];FILE=null;if(!f)return;
 try{const x=await fileRead(f);if(x.b64.length>1900000)return toast('Fayl juda katta — 1,4 MB gacha PDF yoki rasm tanlang.');FILE=x;const n=q$('#y11fn');if(n)n.textContent='✓ '+f.name}catch(er){toast('Faylni o‘qib bo‘lmadi.')}});
A.y11go=e=>busy(e,async()=>{const q=(q$('#y11q')||{}).value||'',o={type:YR.type,src:YR.src,n:YR.type==='millioner'?15:8};
 if(YR.src==='bank'){if(!YR.bk)return toast('Avval mavzuni tanlang.');o.topic=YR.bk}else if(YR.src==='file'){if(!FILE)return toast('Avval PDF yoki rasm tanlang.');o.file=FILE;o.topic=q}else{if(q.trim().length<3)return toast(UERR9.src);if(YR.src==='text')o.text=q;else o.topic=q}
 e.textContent=YR.src==='bank'?'Tayyorlanmoqda…':'Yaratilmoqda… (30–60 soniya)';
 const r=await call('web.ug.ai',o,120000);e.textContent='Yaratish';if(!r||!r.ok)return yErr(r);
 // AI zid deb topganlari oldindan belgilanadi — muallif qaytarishi mumkin
 r.rm={};Object.keys(r.checks||{}).forEach(i=>{if(r.checks[i].ok===0)r.rm[i]=1});YR.res=r;open('Yangi o‘yin','');resDraw()});
A.y11rm=e=>{const r=YR.res;if(!r)return;const i=+e.dataset.i;r.rm[i]=r.rm[i]?0:1;resDraw()};
A.y11save=e=>busy(e,async()=>{const r=YR.res,keep=(x,i)=>!r.rm[i],g={type:YR.type,title:((q$('#y11t')||{}).value||r.title||'').trim(),set:{}};
 if(r.items)g.items=r.items.filter(keep);if(r.cats)g.cats=r.cats;if(r.pairs)g.pairs=r.pairs.filter(keep);
 const s=await call('web.ug.save',{g},15000);if(!s||!s.ok)return yErr(s);
 const url=K.botU()+'?startapp=u_'+s.id;YR.mine=null;
 set(card('<div class="y8big">Tayyor!</div>'+note(E(g.title)+' · '+((g.items||g.pairs).length)+' ta savol'))+btn('y11play','▶ O‘ynash','yl',' data-id="'+E(s.id)+'"')+btn('y11sh','Do‘stlarga ulashish','wh',' data-u="'+E(url)+'" data-t="'+E(g.title)+'"')+(LVT.includes(g.type)?btn('y11live','Jonli o‘tkazish','wh',' data-id="'+E(s.id)+'"'):''))});
A.y11sh=e=>share(e.dataset.u,'Doyse o‘yini: '+e.dataset.t);

/* 26.11: «Mening o'yinlarim» — o'yin kartasi: O'ynash, Jonli o'tkazish, Statistika, Ulashish (saytga chiqmasdan).
   Jonli o'yin saytdagi bilan bitta (web.live.*, lr_<kod>): ustoz Mini App'da boshqaradi; talabalar Mini App'da (startapp=lv_<kod> yoki
   «Kod bilan kirish») yoki saytda qatnashadi. Holat live.state dan 2 s da bir olinadi; oyna yopilsa so'rov to'xtaydi. */
const LVT=['quiz','bosh','gildirak','tf','millioner','kross'];
const rid=x=>String(x||'').replace(/^u-/,'').replace(/[^a-z0-9]/g,'');
ERR.own='Statistika faqat o‘yin muallifiga ko‘rinadi.';
A.y11card=e=>{const id=rid(e.dataset.id),g=(YR.mine||[]).find(x=>rid(x.id)===id)||{id,title:'O‘yin'};
 open(g.title,card('<div class="y8big">'+E(g.title)+'</div>'+note(E(UGN[g.type]||g.type||'')+(g.p?' · '+g.p+' marta o‘ynalgan':'')))+
  btn('y11play','▶ O‘ynash','yl',' data-id="'+id+'"')+(LVT.includes(g.type)?btn('y11live','Jonli o‘tkazish','wh',' data-id="'+id+'"'):'')+
  btn('y11stat','Statistika','wh',' data-id="'+id+'"')+btn('y11sh','Do‘stlarga ulashish','wh',' data-u="'+E(botU()+'?startapp=u_'+id)+'" data-t="'+E(g.title)+'"'))};
A.y11stat=async e=>{const r=await load('Statistika','web.ug.stats',{id:rid(e.dataset.id)});if(!r)return;
 const L=r.rows||[],g=r.game||{},avg=L.length?Math.round(L.reduce((a,x)=>a+x.ok/Math.max(1,x.nn),0)*100/L.length)+'%':'—';
 set(card('<div class="y8big">'+E(g.title)+'</div>')+'<div class="y11kpi">'+[[g.p||0,'marta o‘ynalgan'],[L.length,'o‘yinchi'],[avg,'o‘rtacha natija'],[g.k?'★ '+g.r:'—','baho']].map(x=>'<div class="cd"><b>'+E(x[0])+'</b><span class="sm">'+x[1]+'</span></div>').join('')+'</div>'+
  '<div class="h2">Natijalar</div>'+(L.length?'<ul class="y11l">'+L.slice(0,50).map((x,i)=>'<li><span><b>'+(i+1)+'. '+E(x.n||'Mehmon')+'</b><small>'+(x.tries||1)+' urinish</small></span><b>'+x.ok+' / '+x.nn+'</b></li>').join('')+'</ul>':card(note('Hali hech kim o‘ynamagan — o‘yinni ulashing.'))))};
let LV=null;
const lvOn=()=>LV&&q$('#k-y8');
const lvTick=()=>{clearTimeout(LV&&LV.t);if(lvOn())LV.t=setTimeout(lvPoll,2000);else LV=null};
async function lvPoll(){if(!lvOn())return;const r=await call('live.state',LV.host?{code:LV.code,host:1}:{code:LV.code,pid:LV.pid},8000);if(!lvOn())return;
 if(r&&r.ok){LV.s=r;(LV.host?lvHost:lvPlay)()}else if(r&&r.err==='code'){set(card(note('Jonli o‘yin yakunlangan yoki kod noto‘g‘ri.'))+btn('y11lx','Yopish','wh'));LV=null;return}
 lvTick()}
const brd=(L,n)=>L&&L.length?'<ul class="y11l">'+L.slice(0,n).map((x,i)=>'<li><span><b>'+(i+1)+'. '+E(x.n)+'</b></span><b>'+(x.s||0)+'</b></li>').join('')+'</ul>':card(note('Hali hech kim yo‘q.'));
const lvAns=q=>E(q.o?q.o[q.c]:q.w||'');
const lvTop=s=>'<small>'+(s.i+1)+' / '+s.n+' · '+E(s.title)+'</small>';
function lvHost(){const s=LV.s,q=s.q,B=s.board||[],j=botU()+'?startapp=lv_'+LV.code;
 if(s.ph==='lobby')return set(card('<small>JONLI O‘YIN · '+E(s.title)+'</small><div class="y8big y11code">'+LV.code+'</div>'+note('Talabalar QR’ni skanerlaydi yoki Doyse → «Kod bilan kirish» ga kodni yozadi.')+'<div class="y11qr">'+qrSvg(j)+'</div>')+
  btn('y11sh','Havolani guruhga yuborish','wh',' data-u="'+E(j)+'" data-t="'+E('Jonli o‘yin «'+s.title+'» · kod '+LV.code)+'"')+'<div class="h2">Qo‘shilganlar · '+B.length+'</div>'+brd(B,40)+btn('y11lnext','Boshlash'));
 if(s.ph==='q')return set(card(lvTop(s)+'<div class="y8big">'+E(q.q)+'</div>'+(q.o?'<ol class="y11o">'+q.o.map(x=>'<li>'+E(x)+'</li>').join('')+'</ol>':note(q.len+' harfli so‘z'))+note('Qolgan vaqt: '+Math.max(0,Math.round((s.ends-Date.now())/1000))+' s'))+btn('y11lnext','Javobni ochish')+'<div class="h2">Reyting</div>'+brd(B,5));
 if(s.ph==='rev')return set(card(lvTop(s)+'<div class="y8big">'+E(q.q)+'</div>'+note('To‘g‘ri javob: <b>'+lvAns(q)+'</b>')+(q.e?note(E(q.e)):''))+btn('y11lnext',s.i+1>=s.n?'Yakunlash':'Keyingi savol')+'<div class="h2">Reyting</div>'+brd(B,5));
 set(card('<div class="y8big">Yakun!</div>'+note(E(s.title)+' · '+B.length+' qatnashchi'))+'<div class="h2">G‘oliblar</div>'+brd(B,10)+btn('y11lx','Yopish','wh'));LV.t=0;LV=null}
function lvPlay(){const s=LV.s,q=s.q,m=s.me||{},B=s.board||[];
 if(s.ph==='lobby')return set(card('<div class="y8big">'+E(s.title)+'</div>'+note('Siz qo‘shildingiz. Ustoz boshlashini kuting…'))+'<div class="h2">Qatnashchilar · '+B.length+'</div>'+brd(B,40));
 if(s.ph==='q'){if(m.a!=null||LV.sent===s.i)return set(card(lvTop(s)+'<div class="y8big">Javob qabul qilindi</div>'+note('Ustoz javobni ochishini kuting.')));
  if(LV.qi===s.i&&q$('#y11lq'))return;LV.qi=s.i;   // savol chizilgan — yozayotgan so'zi o'chmasin
  return set('<div id="y11lq">'+card(lvTop(s)+'<div class="y8big">'+E(q.q)+'</div>')+(q.o?q.o.map((x,k)=>btn('y11la',E(x),'wh',' data-k="'+k+'"')).join(''):'<input class="in" id="y11lw" maxlength="'+(q.len||30)+'" placeholder="'+q.len+' harfli so‘z" autocomplete="off">'+btn('y11la','Yuborish'))+'</div>')}
 if(s.ph==='rev')return set(card(lvTop(s)+'<div class="y8big">'+(m.a==null?'Javob berilmadi':(q.o?m.a===q.c:m.a===1)?'To‘g‘ri! ✓':'Xato ✗')+'</div>'+note('To‘g‘ri javob: <b>'+lvAns(q)+'</b>')+note('Ballingiz: <b>'+(m.s||0)+'</b>')));
 set(card('<div class="y8big">Yakun!</div>'+note('Ballingiz: <b>'+(m.s||0)+'</b> · '+(B.filter(x=>x.s>(m.s||0)).length+1)+'-o‘rin'))+'<div class="h2">G‘oliblar</div>'+brd(B,10)+btn('y11lx','Yopish','wh'));LV=null}
A.y11live=e=>busy(e,async()=>{const r=await call('web.live.new',{gid:'u-'+rid(e.dataset.id),gr:''},12000);   // gr:'' — ID() dagi o'z guruhi «guruh xonasi» deb tushunilmasin (role)
 if(!r||!r.ok)return toast({type:'Bu o‘yin jonli o‘tkazilmaydi (kamida 3 ta savol kerak).',slow:'Biroz kuting.',busy:'Guruhda jonli dars ochiq.',role:'Bu guruh sizga biriktirilmagan.'}[r&&r.err]||errT(r));
 LV={code:r.code,host:1};open('Jonli o‘yin','<div class="skel" aria-hidden="true"></div>');lvPoll()});
A.y11lnext=e=>busy(e,async()=>{if(!LV)return;const r=await call('web.live.next',{code:LV.code},8000);if(!r||!r.ok)return toast(errT(r));clearTimeout(LV.t);lvPoll()});
A.y11la=e=>busy(e,async()=>{if(!LV||!LV.s)return;const s=LV.s,o={code:LV.code,pid:LV.pid};if(s.q&&s.q.o)o.j=+e.dataset.k;else{const w=(q$('#y11lw')||{}).value||'';if(!w.trim())return;o.w=w}
 const r=await call('live.ans',o,8000);if(r&&r.no)return toast('Noto‘g‘ri — yana urinib ko‘ring.');if(!r||!r.ok)return toast(r&&r.err==='phase'?'Vaqt tugadi.':errT(r));LV.sent=s.i;lvPlay()});
A.y11lx=()=>{if(LV)clearTimeout(LV.t);LV=null;closeOver('y8')};
// talaba: kod (6 raqam) yoki startapp=lv_<kod> — jonli o'yinga Mini App ichida qo'shiladi
W.m6yLive=code=>{code=String(code||'').replace(/\D/g,'').slice(0,6);if(LV)clearTimeout(LV.t);open('Jonli o‘yin','<div class="skel" aria-hidden="true"></div>');
 (async()=>{const r=await call('live.join',{code},12000);if(!q$('#k-y8'))return;
  if(!r||!r.ok)return set(card(note({code:'Kod topilmadi yoki o‘yin tugagan.',member:'Bu o‘yin faqat guruh a’zolari uchun.',name:'Ismingiz topilmadi — profilni to‘ldiring.',slow:'Biroz kuting.'}[r&&r.err]||errT(r)))+btn('y11lx','Yopish','wh'));
  LV={code,pid:r.pid};lvPoll()})()};
})();
