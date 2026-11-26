/* 25.11: 8 ta yangi imkoniyat (api/src/y8.mjs). m6.js yordamchilari — W.m6k. Matn hammasi E() orqali; ranglar faqat m6.css tokenlari. */
(function(){
'use strict';
const W=window,D=document,K=W.m6k;if(!K)return;
const {E,ic,toast,over,closeOver,call,busy,errT,share,botU,paySheet,qrSvg,A}=K;
const ERR={pro:'Bugungi bepul sinov ishlatilgan. Premium bilan kuniga 10 ta.',limit:'Bugungi AI limiti tugadi — ertaga davom etasiz.',off:'AI hozircha o‘chiq.',budget:'AI oylik byudjeti tugadi.',short:'Matn juda qisqa.',slow:'Biroz kuting.',week:'OTM ni haftada bir marta almashtirish mumkin.',refusal:'Bu so‘rovga javob berilmadi.',ai:'AI javob bermadi — qayta urinib ko‘ring.',ko:'Talaba ko‘zi rejimida mumkin emas.'};
const bad=r=>{if(r&&r.ok)return false;const e=r&&(r.e||r.err);if(e==='pro')paySheet(ERR.pro);else toast(ERR[e]||errT(r));return true};
const q$=s=>K.R().querySelector(s);
const open=(title,h)=>over(title,'<div class="y8">'+h+'</div>','y8');
const set=h=>{const e=q$('#k-y8 .y8');if(e)e.innerHTML=h};
const btn=(a,t,cls,data)=>'<button type="button" class="btn '+(cls||'yl')+'" data-a="'+a+'"'+(data||'')+'>'+t+'</button>';
const card=h=>'<div class="cd">'+h+'</div>';
const note=t=>'<span class="sm">'+t+'</span>';
const load=async(title,a,o)=>{open(title,'<div class="skel" aria-hidden="true"></div>');const r=await call(a,o||{},12000);if(bad(r)){closeOver('y8');return null}return q$('#k-y8')?r:null};

/* 26.11 (egasi tasdiqlagan namuna v4): sahna banneri, kazus bloki, 3 ustunli 3D kartalar */
/* 26.11 (egasi, v8): featurelar ma'nosi bo'yicha — Bosh: sovrin + kazus; Mashq: AI mashg'ulotlar; DOYSE: musobaqa; Profil: pasport, prognoz */
const pic=(f,c)=>'<img src="'+f+'.webp" alt="" loading="lazy"'+(c?' class="'+c+'"':'')+'>';
const tile=x=>'<button type="button" class="y4t" data-a="'+x[0]+'">'+pic(x[1])+'<b>'+x[2]+'</b></button>';
const grid=L=>'<div class="y4grid">'+L.map(tile).join('')+'</div>';
// bosh sovrin — faqat admin kiritgan bo'lsa; yo'q bo'lsa banner «Sovg'alar»
let PZ=null,pzT=0;
const stageIn=()=>{const g=PZ&&PZ.items.find(x=>x.grand),m=PZ&&PZ.season&&PZ.season.top.findIndex(x=>x.me);
 return pic('r17/b-musobaqa','bg')+'<span class="y4cap">'+(g?'<em>Bosh sovrin</em><b>'+E(g.n)+'</b>'+(m>=0?'<small>Siz '+(m+1)+'-o‘rindasiz</small>':''):'<b>Sovg‘alar</b><small>Mavsum poygasida qatnashing</small>')+'</span>'};
async function pzLoad(){if(Date.now()-pzT<60e3)return;pzT=Date.now();const r=await call('y9.shop',{},12000);if(r&&r.ok){PZ=r;const e=K.R().querySelector('.y4stage');if(e)e.innerHTML=stageIn()}}
W.m6yHome=()=>{if(K.R&&K.R())pzLoad();return '<button type="button" class="y4stage" data-a="y9shop">'+stageIn()+'</button>'+
 '<button type="button" class="y4day" data-a="y8kz"><span><small>BUGUNGI KAZUS</small><b>60 soniya</b><i>▶ Yechish</i></span>'+pic('img/dz-yozadi','y4float')+'</button>'+W.m6yYaratRow()};
W.m6yGrid=()=>'<div class="h2">Musobaqa</div>'+grid([['y9shop','r17/d-fr_oltin','Sovg‘alar'],['y10home','r17/n-q100','Vazifalar'],['y8liga','r17/n-top3','OTM ligasi'],['y9chat','img/sz-yor','Chat']]);
W.m6yMashq=()=>'<div class="h2">AI mashg‘ulotlar</div>'+grid([['y8sud','img/ty-ev','Sud zali'],['y8huj','img/ty-multi','Hujjat'],['y8qonun','img/ty-mc','Qonun']]);
W.m6yProfil=()=>grid([['y8pas','img/sz-ust','Pasport'],['y8prog','img/ty-sort','Prognoz'],['y9gift','r17/n-ref','Tanga sovg‘a']]);

/* 1. kazus */
let tm=0,KZ=null;
const scene=(img,top,cls)=>'<div class="y4scene'+(cls?' '+cls:'')+'">'+pic(img,'bg')+(top||'')+'</div>';
const RING=270;
const opts=(r,act)=>r.q.o.map((o,i)=>'<button type="button" class="y4o'+(r.done?i===r.right?' ok':i===r.pick?' no':'':'')+'"'+(act?' data-a="y8kza" data-i="'+i+'"':' disabled')+'><i>'+'ABCD'[i]+'</i><span>'+E(o)+'</span></button>').join('');
const qcard=r=>card('<small>KUNLIK KAZUS</small><b class="y4q">'+E(r.q.t)+'</b>');
function kzDraw(r){KZ=r;clearInterval(tm);
 if(r.done){const t='DOYSE kunlik kazus '+r.day+': '+(r.good?'✅ '+r.s+' soniyada':'❌')+' · yechganlarning '+Math.round(r.okN*100/Math.max(1,r.n))+'% i to‘g‘ri topdi. Siz-chi?';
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
A.y8pash=()=>share(PAS,'Mening yurist pasportim — DOYSE');
W.m6yPub=async id=>{const r=await load('Yurist pasporti','y8.pas.pub',{id});if(r)set(pasHtml(r)+btn('y8pas','Mening pasportim'))};

/* 4. liga */
function ligaDraw(r){set((r.rows.length?r.rows.map((x,i)=>card('<div class="row"><b>'+(i+1)+'</b><span class="tx">'+E(x.name)+'<br><span class="sm">'+x.n+' faol</span></span><b>'+x.xp+' XP</b></div>')).join(''):card(note('Bu hafta hali natija yo‘q — OTM ni tanlab birinchi bo‘ling.')))+
 '<div class="h2">'+(r.my?'Siz: '+E(r.otm[r.my]):'OTM ni tanlang')+'</div>'+Object.keys(r.otm).map(k=>btn('y8uni',E(r.otm[k]),k===r.my?'yl':'wh',' data-u="'+k+'"')).join(''))}
A.y8liga=async()=>{const r=await load('OTM ligasi','y8.liga');if(r)ligaDraw(r)};
A.y8uni=e=>busy(e,async()=>{const r=await call('y8.liga.set',{u:e.dataset.u},12000);if(!bad(r))ligaDraw(r)});

/* 5. qonun */
let QN=[],ADM=0;
function qnList(){set((QN.length?QN.map((x,i)=>btn('y8qopen',E(x.t),'wh',' data-i="'+i+'"')).join(''):card(note('Hozircha yangi yozuv yo‘q.')))+(ADM?btn('y8qform','+ Yozuv qo‘shish (admin)','wh'):''))}
A.y8qonun=async()=>{const r=await load('Qonun o‘zgardi','y8.qonun');if(r){QN=r.list;ADM=r.admin;qnList()}};
A.y8qback=()=>qnList();
A.y8qopen=e=>{const x=QN[+e.dataset.i];if(!x)return;set(card('<b>'+E(x.t)+'</b><p>'+E(x.d)+'</p>')+btn('link','lex.uz da o‘qish','wh',' data-u="'+E(x.url)+'"')+
 x.qs.map((q,n)=>card('<b>'+(n+1)+'. '+E(q.q)+'</b>'+q.o.map((o,j)=>btn('y8qa',E(o),'wh',' data-ok="'+(j===q.c?1:0)+'"')).join(''))).join('')+(ADM?btn('y8qdel','O‘chirish (admin)','wh',' data-id="'+x.id+'"'):'')+btn('y8qback','‹ Ro‘yxat','wh'))};
A.y8qa=e=>{e.parentElement.querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.dataset.ok==='1')b.classList.add('y8ok')});if(e.dataset.ok!=='1')e.classList.add('y8no')};
A.y8qdel=e=>busy(e,async()=>{const r=await call('y8.qonun.add',{del:e.dataset.id},12000);if(!bad(r)){QN=r.list;qnList()}});
A.y8qform=()=>set('<input class="in" id="y8qt" placeholder="Sarlavha" maxlength="140"><textarea class="in" id="y8qd" rows="5" placeholder="Nima o‘zgardi" maxlength="1200"></textarea><input class="in" id="y8qu" placeholder="https://lex.uz/docs/…">'+
 [1,2,3].map(n=>'<textarea class="in" id="y8qq'+n+'" rows="4" placeholder="'+n+'-savol (ixtiyoriy)&#10;1-qator: savol&#10;keyingi qatorlar: variantlar, to‘g‘risi oldiga *"></textarea>').join('')+btn('y8qsave','Saqlash'));
A.y8qsave=e=>busy(e,async()=>{const v=id=>(q$('#'+id)||{}).value||'';
 const qs=[1,2,3].map(n=>v('y8qq'+n).split('\n').map(s=>s.trim()).filter(Boolean)).filter(l=>l.length).map(l=>{const o=l.slice(1);return {q:l[0],o:o.map(s=>s.replace(/^\*\s*/,'')),c:o.findIndex(s=>s[0]==='*')}});
 const r=await call('y8.qonun.add',{t:v('y8qt'),d:v('y8qd'),url:v('y8qu').trim(),qs},12000);if(!bad(r)){QN=r.list;qnList()}});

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
const SR=W.SpeechRecognition||W.webkitSpeechRecognition;
const voice=()=>(W.speechSynthesis?speechSynthesis.getVoices():[]).find(v=>/^uz/i.test(v.lang));
const EX=['Zaruriy mudofaa chegarasi qayerda tugaydi?','Mehnat shartnomasini bekor qilish tartibi qanday?','Jinoyat va ma’muriy huquqbuzarlik farqi nima?'];
const UERR={limit:'Bugungi savollar tugadi. Ertaga davom ettiramiz.',off:'AI ustoz tez orada ishga tushadi.',slow:'Birozdan keyin yozing.',q:'Savolni to‘liqroq yozing.',refusal:'Bu savolga javob bera olmayman.',budget:'AI oylik byudjeti tugadi.'};
const CH=[];let left=null;
function chat(){const o=q$('#y8cl');if(!o)return;
 o.innerHTML=(CH.length?'':card('<p>Salom! Men AI ustozman — savolingizni yozing.</p>')+EX.map((x,i)=>btn('y8ex',E(x),'wh',' data-i="'+i+'"')).join(''))+
  CH.map(m=>'<div class="cd'+(m.r==='u'?' y8me':'')+'"><p>'+E(m.t)+'</p>'+(m.m?note('Manba: '+E(m.m)):'')+(m.x?'<p><em>'+E(m.x)+'</em></p>':'')+'</div>').join('')+
  (voice()&&CH.length&&CH[CH.length-1].r==='a'?btn('y8say','🔊 Eshitish','wh'):'');
 const n=q$('#y8cn');if(n)n.textContent=left==null?'Kuniga 10 ta savol. AI xato qilishi mumkin.':'Bugun qolgan: '+left}
async function ask(q){q=String(q||'').trim();if(q.length<3)return toast(UERR.q);
 const h=CH.filter(x=>!x.err).slice(-8).map(x=>({r:x.r,t:x.t}));CH.push({r:'u',t:q.slice(0,500)});chat();
 const r=await call('web.ai.ask',{q,h},60000);
 if(r&&r.ok){CH.push({r:'a',t:r.answer,m:r.m||'',x:r.next||''});if(r.left!=null)left=r.left}else CH.push({r:'a',t:UERR[r&&(r.e||r.err)]||'AI hozir band. Birozdan keyin urinib ko‘ring.',err:1});chat()}
A.y8ustoz=()=>{open('AI ustoz','<span class="sm" id="y8cn"></span><div id="y8cl" class="y8" aria-live="polite"></div><textarea class="in" id="y8uq" rows="2" maxlength="500" placeholder="Savolingiz"></textarea>'+(SR?btn('y8mic','🎙 Ovoz bilan aytish','wh'):'')+btn('y8ua','So‘rash'));chat()};
A.y8mic=e=>{try{const r=new SR();r.lang='uz-UZ';r.onresult=x=>{const t=q$('#y8uq');if(t)t.value=x.results[0][0].transcript};r.onerror=()=>toast('Mikrofon ishlamadi — matn bilan yozing.');r.onend=()=>{e.textContent='🎙 Ovoz bilan aytish'};r.start();e.textContent='Tinglayapman…'}catch(x){toast('Mikrofon ishlamadi — matn bilan yozing.')}};
A.y8ua=e=>busy(e,async()=>{const t=q$('#y8uq'),q=t?t.value:'';if(t&&q.trim().length>2)t.value='';await ask(q)});
A.y8ex=e=>busy(e,()=>ask(EX[+e.dataset.i]));
A.y8say=()=>{const v=voice(),m=CH[CH.length-1];if(!v||!m)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(m.t);u.voice=v;u.lang=v.lang;speechSynthesis.speak(u)};
// Boshdagi asosiy qator (sayt kabi, 21.11: AI ustoz salomdan keyin)
W.m6yAI=()=>'<button type="button" class="cd y8t" data-a="y8ustoz">'+ic('bulb')+'<b>AI ustoz</b><span class="sm">Huquqdan savolingizni yozing yoki ayting</span></button>';
/* 9. Sovg'alar (yutuq balli) va tanga sovg'asi */
const E9={banktype:'Bazadan faqat savol-javobli turlar (Quiz, Millioner…) yaratiladi.',nobank:'Bu mavzu bo‘yicha bazada savol yetarli emas.',notyet:'Hali bajarilmagan.',done:'Allaqachon olingan.',season:'Mavsum ochilmagan.',coins:'Yetarli emas.',sold:'Tugab qoldi.',item:'Bu sovg‘a sotib olinmaydi.',sum:'10 dan 100 gacha tanga kiriting.',code:'Kod topilmadi.',self:'O‘zingizga yubora olmaysiz.',daymax:'Bugungi yuborish chegarasi tugadi (100).',tomax:'Do‘stingizning bugungi qabul chegarasi to‘lgan.',link:'Havola, @nik va telefon raqami yozib bo‘lmaydi.',word:'Odobsiz so‘z yozib bo‘lmaydi.',ban:'Chatda yozish sizga yopilgan.',slow:'Biroz kuting.',bad:'Maydonlarni to‘ldiring.'};
const bad9=r=>{const e=r&&(r.e||r.err);if(E9[e]){toast(E9[e]);return true}return bad(r)};
const v=id=>(q$('#'+id)||{}).value||'';
const inp=(id,ph)=>'<input class="in" id="'+id+'" placeholder="'+ph+'">';
const ST={new:'Kutilmoqda',done:'Topshirildi',no:'Rad etildi (tanga qaytdi)'};
let SH=null;
const PIC=['r17/d-hat','r17/d-fr_oltin','r17/d-hn','r17/d-bg'];
// sovg'a rasmi nomidan; mos kelmasa bezak rasmi
const SVP=x=>{const n=(x.n||'').toLowerCase();return /kitob|kodeks|book/.test(n)?'img/sv-kitob':/futbolka|kiyim|shirt/.test(n)?'img/sv-futbolka':/airpod|quloq|naushnik/.test(n)?'img/sv-quloqchin':/iphone|telefon|smartfon/.test(n)?'img/sv-telefon':''};
const fm=n=>Number(n||0).toLocaleString('ru-RU').replace(/,/g,' ');
const pod=(x,n)=>x?'<div class="y4p q'+n+'"><span>'+E(x.name.slice(0,1))+'</span><b>'+E(x.name)+'</b><div><strong>'+n+'</strong><small>'+fm(x.yb)+' 🪙</small></div></div>':'<div class="y4p"></div>';
/* 26.11 (egasi): yagona valyuta — tanga. Paketlar (Payme) → do'kon → mavsum poygasi (bosh sovrin, 1-o'rin). Poyga — mavsumda TOPILGAN tanga */
function shopDraw(r){SH=r;const S=r.season,grand=r.items.filter(x=>x.grand),items=r.items.filter(x=>!x.grand),top=S?S.top:[],mine=S?S.mine:0,gap=top.length&&S.place!==1?Math.max(1,top[0].yb-mine+1):0;
 set(scene('r17/b-reyting','<span class="y4bal">🪙 '+fm(r.yb)+'</span>')+
 '<div class="y9packs">'+(r.packs||[]).map(p=>'<button type="button" class="y9pk'+(p.k==='5k'?' on':'')+'" data-a="y9pack" data-k="'+p.k+'"><b>🪙 '+fm(p.n)+'</b><small>'+fm(p.p)+' so‘m</small></button>').join('')+'</div>'+
 (S?card('<small>MAVSUM POYGASI · '+E(S.name)+'</small>'+(grand.length?pic(SVP(grand[0])||'img/sv-telefon','y9gp'):'')+'<div class="y8big">'+(grand.length?E(grand[0].n):'Bosh sovrin')+'</div>'+note('Mavsumda eng ko‘p tanga topgan 1-o‘rin oladi · '+new Date(S.until).toLocaleDateString('ru-RU')+' gacha')+
  (top.length?'<div class="y4pod">'+pod(top[1],2)+pod(top[0],1)+pod(top[2],3)+'</div>':'')+
  '<div class="bar"><i style="width:'+Math.min(100,Math.max(1,Math.round(mine*100/(r.goal||1e6))))+'%"></i></div>'+note('Siz: '+fm(mine)+' 🪙'+(S.place?' · '+S.place+'-o‘rin':'')+(gap?' · 1-o‘ringa '+fm(gap)+' 🪙':'')+' · orzu chizig‘i '+fm(r.goal)+' 🪙')+
  grand.map(x=>r.admin?btn('y9del','Bosh sovrinni o‘chirish','wh',' data-id="'+x.id+'"'):'').join('')):card(note('Mavsum poygasi hali ochilmagan.')))+
 '<div class="h2">Sovg‘alar</div>'+(items.length?'<div class="y4grid">'+items.map((x,i)=>'<div class="y4t">'+pic(SVP(x)||PIC[i%PIC.length])+'<b>'+E(x.n)+'</b><small>'+E(x.d)+(x.d?' · ':'')+'qoldi: '+x.q+'</small><button type="button" class="y4price" data-a="y9buy" data-id="'+x.id+'"'+(x.q&&r.yb>=x.p?'':' disabled')+'>🪙 '+fm(x.p)+'</button>'+(r.admin?'<button type="button" class="y9l" data-a="y9del" data-id="'+x.id+'">O‘chirish</button>':'')+'</div>').join('')+'</div>':card(note('Sovg‘alar tez orada qo‘shiladi.')))+
 (r.orders.length?'<div class="h2">Buyurtmalar</div>'+r.orders.map(o=>card('<b>'+E(o.item)+'</b>'+note((o.name?E(o.name)+' · ':'')+ST[o.st])+(r.admin&&o.st==='new'?btn('y9ord','Topshirildi','yl',' data-op="ok" data-id="'+o.id+'"')+btn('y9ord','Rad etish','wh',' data-op="no" data-id="'+o.id+'"'):''))).join(''):'')+
 btn('y8go','▶ Tanga yig‘ish — bugungi kazus','yl y4cta',' data-k="kz"')+btn('y9gift','Do‘stga tanga sovg‘a qilish','wh')+btn('y8go','Bezaklar — tanga do‘koni','wh',' data-tab="4"')+(r.admin?btn('y9admin','Boshqaruv (admin)','wh'):''))}
A.y9pack=e=>busy(e,async()=>{const r=await call('y9.coin.buy',{k:e.dataset.k},15000);if(!r||!r.url){const x=r&&(r.e||r.err);return toast(x==='method'?'Payme hozircha o‘chiq.':errT(r))}W.m6pay&&W.m6pay(r)});
A.y9shop=async()=>{const r=await load('Sovg‘alar','y9.shop');if(r)shopDraw(r)};
const adm=async o=>{const r=await call('y9.adm',o,12000);if(!bad9(r)){shopDraw(r);toast('Saqlandi')}};
A.y9buy=e=>busy(e,async()=>{const r=await call('y9.buy',{id:e.dataset.id},12000);if(!bad9(r)){shopDraw(r);toast('Buyurtma qabul qilindi')}});
A.y9del=e=>busy(e,()=>adm({op:'del',id:e.dataset.id}));
A.y9ord=e=>busy(e,()=>adm({op:e.dataset.op,id:e.dataset.id}));
A.y9admin=()=>set(card('<b>Mavsum ochish</b>'+inp('y9sn','Nomi, masalan Bahor 2027')+inp('y9sd','Necha kun')+btn('y9season','Ochish (reyting noldan)'))+
 card('<b>Sovg‘a qo‘shish</b>'+inp('y9n','Nomi')+inp('y9d','Izoh')+inp('y9p','Narxi (tanga)')+inp('y9q','Soni')+btn('y9add','Qo‘shish')+btn('y9add','Bosh sovrin qilib qo‘shish','wh',' data-g="1"'))+
 card('<b>Yopiq kazus qo‘shish</b><textarea class="in" id="y9k" rows="6" placeholder="1-qator: savol&#10;keyingi qatorlar: variantlar, to‘g‘risi oldiga *"></textarea>'+btn('y9kz','Qo‘shish'))+btn('y9shop','‹ Orqaga','wh'));
A.y9season=e=>busy(e,()=>adm({op:'season',n:v('y9sn'),days:+v('y9sd')}));
A.y9add=e=>busy(e,()=>adm({op:'item',n:v('y9n'),d:v('y9d'),p:+v('y9p'),q:+v('y9q'),grand:e.dataset.g?1:0}));
A.y9kz=e=>busy(e,()=>{const l=v('y9k').split('\n').map(s=>s.trim()).filter(Boolean),o=l.slice(1);return adm({op:'kazus',q:l[0],o:o.map(s=>s.replace(/^\*\s*/,'')),c:o.findIndex(s=>s[0]==='*')})});
A.y9gift=async()=>{const r=await load('Tanga sovg‘asi','y8.pas');if(!r)return;
 set(card('<span class="sm">Sizning kodingiz</span><b data-nl style="word-break:break-all">'+r.id+'</b>'+btn('y9code','Kodni ulashish','wh',' data-c="'+r.id+'"'))+card(inp('y9gc','Do‘stingizning kodi')+inp('y9gn','Tanga (10–100)')+btn('y9send','Yuborish')+note('10% komissiya. Kuniga 100 tagacha. Tanga pulga sotilmaydi.')))};
A.y9code=e=>share(botU()+'?startapp=pas_'+e.dataset.c,'Mening kodim: '+e.dataset.c);
A.y9send=e=>busy(e,async()=>{const r=await call('y9.gift',{code:v('y9gc'),n:+v('y9gn')},12000);if(!bad9(r)){toast(r.to+' ga '+r.sent+' tanga yuborildi');q$('#y9gn').value=''}});

/* 10. Umumiy chat: ochiq turganda 15 soniyada yangilanadi */
let ct=0;
function chatDraw(r){const o=q$('#y9cl');if(!o)return;
 o.innerHTML=r.list.length?r.list.map(m=>'<div class="cd'+(m.me?' y8me':'')+'"><span class="sm">'+E(m.n)+(m.r?' · shikoyat: '+m.r:'')+'</span><p data-nl>'+E(m.t)+'</p>'+
  (!m.me?'<button type="button" class="y9l" data-a="y9rep" data-id="'+m.id+'">Shikoyat</button>':'')+(r.admin?'<button type="button" class="y9l" data-a="y9mod" data-id="'+m.id+'">O‘chirish</button>'+(m.me?'':'<button type="button" class="y9l" data-a="y9mod" data-id="'+m.id+'" data-ban="1">Bloklash</button>'):'')+'</div>').join(''):card(note('Hali xabar yo‘q — birinchi bo‘ling.'))}
const chatGet=async()=>{if(!q$('#y9cl'))return clearInterval(ct);const r=await call('y9.chat',{},12000);if(r&&r.ok)chatDraw(r)};
A.y9chat=()=>{open('Chat',note('Hurmat bilan yozing. 3 ta shikoyat tushgan xabar yashiriladi.')+'<div id="y9cl" class="y8" aria-live="polite"></div><textarea class="in" id="y9ct" rows="2" maxlength="300" placeholder="Xabar"></textarea>'+btn('y9say','Yuborish'));clearInterval(ct);ct=setInterval(chatGet,15000);chatGet()};
const chatDo=async(a,o)=>{const r=await call(a,o,12000);if(!bad9(r)){chatDraw(r);return true}};
A.y9say=e=>busy(e,async()=>{const t=q$('#y9ct');if(t&&t.value.trim()&&await chatDo('y9.say',{t:t.value}))t.value=''});
A.y9rep=e=>busy(e,()=>chatDo('y9.report',{id:e.dataset.id}));
A.y9mod=e=>busy(e,()=>chatDo('y9.mod',{id:e.dataset.id,ban:e.dataset.ban?1:0}));
/* 11. Vazifalar, Mavsum yo'li, OTM maqsadi (mukofot — tanga) */
const bar=(h,n)=>'<div class="bar"><i style="width:'+Math.min(100,Math.round(h*100/Math.max(1,n)))+'%"></i></div>';
const claim=(id,t,on,got)=>got?note('✓ Olingan'):btn('y10c',t,on?'yl':'wh',' data-id="'+id+'"'+(on?'':' disabled'));
function taskDraw(r){const P=r.pass,g=r.goal;
 set('<div class="h2">Bu hafta</div>'+r.quests.map(q=>card('<b>'+q.t+'</b>'+bar(q.have,q.need)+note(q.have+' / '+q.need)+claim(q.id,'+'+q.coin+' tanga',q.have>=q.need,q.got))).join('')+
 '<div class="h2">Mavsum yo‘li</div>'+(P?card('<b>'+E(P.name)+' · '+P.level+'-pog‘ona / '+P.max+'</b>'+bar(P.yb%P.step||(P.level===P.max?P.step:0),P.step)+note('Mavsumda har '+fm(P.step)+' tanga topsangiz — bitta pog‘ona. Bepul: +'+P.free+', Premium: yana +'+P.prem+' tanga.')+
  claim('free','Bepul mukofotni olish',P.level>P.claimed.f,P.level>0&&P.level<=P.claimed.f)+(P.premium?claim('prem','Premium mukofotini olish',P.level>P.claimed.p,P.level>0&&P.level<=P.claimed.p):btn('y10prem','Premium qatorini ochish','wh'))):card(note('Mavsum hali ochilmagan.')))+
 '<div class="h2">OTM maqsadi</div>'+(g?card('<b>'+E(g.name)+'</b>'+bar(g.xp,g.need)+note(g.xp+' / '+g.need+' XP · hissa qo‘shganlarga +'+g.coin+' tanga')+claim('goal','Mukofotni olish',g.xp>=g.need&&g.mine,g.got)):card(note('OTM ni tanlang.')+btn('y8liga','OTM tanlash','wh'))))}
A.y10home=async()=>{const r=await load('Vazifalar','y10.home');if(r)taskDraw(r)};
A.y10c=e=>busy(e,async()=>{const r=await call('y10.claim',{id:e.dataset.id},12000);if(!bad9(r)){taskDraw(r);toast('+'+r.got+' tanga')}});
A.y10prem=()=>paySheet('Mavsum yo‘lining ikkinchi qatori — Premium va VIP uchun.');
/* 12. «Yarat» — bilim va o'yin generatori (26.11, egasi 8-poll). Server: web.ug.ai / web.ug.save / web.ug.mine (stok bilan).
   Ustoz va Premium — avvalgidek; qolganlar har yaratishga 300 tanga (AI xato bersa qaytadi). O'yin doyse.uz/#/u/<id> da o'ynaladi. */
const UGT=[['quiz','Quiz','img/ty-mc'],['millioner','Millioner','img/ty-num'],['juft','Juftlash','img/ty-tf'],['tasnif','Tasnif','img/ty-sort'],['kross','Krossvord','img/ty-multi'],['gildirak','G‘ildirak','img/ty-mix'],
 ['tf','To‘g‘ri / noto‘g‘ri'],['xotira','Xotira'],['tartib','Tartib'],['bosh','Bo‘sh joy'],['anagram','Anagramma'],['soz','So‘z topish'],['guruh','Guruhlash'],['norma','Norma'],['katak','Katak'],['quti','Sirli quti'],['omad','Omad'],['bahs','Bahs']];
const UGN=Object.fromEntries(UGT.map(x=>[x[0],x[1]]));
const YR={src:'free',type:'quiz',res:null,mine:null,busy:0};
const UERR9={coins:'Tanga yetmaydi: 300 tanga kerak.',prem:'Bu turdan foydalanish uchun Premium kerak.',month:'Bu oy uchun bepul yaratishlar tugadi.',limit:'Bugungi limit tugadi yoki juda tez — birozdan keyin.',budget:'AI oylik byudjeti tugadi.',off:'AI hozircha o‘chiq.',src:'Mavzu yoki matnni to‘liqroq yozing.',type:'Bu tur hozir ishlamaydi.',refusal:'Bu mavzuga o‘yin yaratilmadi.',ai:'AI javob bermadi — qayta urinib ko‘ring. Tanga qaytarildi.',items:'Juda kam savol qoldi — kamida 3–4 tasini saqlang.',title:'Nom juda qisqa.'};
const yErr=r=>{const e=r&&(r.e||r.err);toast(UERR9[e]||E9[e]||errT(r));if(e==='coins')A.coinplus&&A.coinplus()};
const srcBtn=(k,t,off)=>'<button type="button" class="y11s'+(YR.src===k?' on':'')+'"'+(off?' disabled':' data-a="y11src" data-k="'+k+'"')+'>'+t+'</button>';
W.m6yYarat=()=>{const cap='<div class="h2">Yarat <small>bilim va o‘yin generatori</small></div>';const typ=x=>'<button type="button" class="y4t'+(YR.type===x[0]?' y11on':'')+'" data-a="y11type" data-k="'+x[0]+'">'+pic(x[2])+'<b>'+x[1]+'</b></button>';
 return cap+'<div class="y11gen"><b class="y11h">Nimani o‘rganamiz?</b>'+
  (YR.src==='bank'?'<button type="button" class="y11f" data-a="y11bk">📚 '+E(YR.bkn||'Mavzuni tanlang')+' ▾</button>':
   YR.src==='file'?'<label class="y11f"><input type="file" id="y11file" accept="application/pdf,image/*" hidden><span id="y11fn">📎 PDF yoki rasm tanlang (1,4 MB gacha)</span></label><textarea class="in" id="y11q" rows="2" maxlength="200" placeholder="Mavzu (ixtiyoriy)"></textarea>':
  '<textarea class="in" id="y11q" rows="'+(YR.src==='text'?6:2)+'" maxlength="'+(YR.src==='text'?12000:200)+'" placeholder="'+(YR.src==='text'?'Konspekt yoki matnni shu yerga qo‘ying':'Mavzu yozing: zaruriy mudofaa…')+'"></textarea>')+
  '<div class="y11src">'+srcBtn('free','✍ Mavzu')+srcBtn('text','📄 Matn')+srcBtn('file','📎 PDF / rasm')+srcBtn('bank','📚 Bazadan · bepul')+'</div>'+
  '<button type="button" class="btn yl" data-a="y11go">✨ '+E(UGN[YR.type])+' yaratish'+(YR.src==='bank'||K.pro()?'':' · 300 tanga')+'</button>'+
  '<span class="sm" style="text-align:center">'+(K.pro()?'Premium: yaratish tangasiz':'Premium va ustozlar uchun tangasiz')+' · savollar lex.uz bilan tekshiriladi</span></div>'+
  '<div class="h2">O‘yin turi</div><div class="y4grid">'+UGT.slice(0,6).map(typ).join('')+'</div>'+
  '<button type="button" class="btn wh" data-a="y11all">Hamma turlar ('+UGT.length+')</button>'+
  '<div class="h2">Mening o‘yinlarim</div><div id="y11mine">'+mineHtml()+'</div>'};
function mineHtml(){const L=YR.mine;if(!L)return '<div class="skel" aria-hidden="true"></div>';
 if(!L.length)return card(note('Hali o‘yin yo‘q — yuqorida birinchisini yarating.'));
 return '<ul class="y11l">'+L.slice(0,20).map(g=>'<li><span><b>'+E(g.title)+'</b><small>'+E(UGN[g.type]||g.type)+(g.p?' · '+g.p+' marta':'')+'</small></span><button type="button" class="y4price" data-a="y11play" data-id="'+E(g.id)+'">▶</button></li>').join('')+'</ul>'}
W.m6yYaratOn=async()=>{if(YR.mine)return;const r=await call('web.ug.mine',{},12000);YR.mine=r&&r.ok?r.list:[];const e=q$('#y11mine');if(e)e.innerHTML=mineHtml()};
const rerender=()=>{const y=K.R().querySelector('.scr');const t=y?y.scrollTop:0;A.tab({dataset:{tab:2}});const z=K.R().querySelector('.scr');if(z)z.scrollTop=t};
A.y11open=()=>A.tab({dataset:{tab:2}});
W.m6yYaratRow=t=>'<button type="button" class="cd y8t y11row" data-a="y11open">'+ic('spark')+'<b>'+(t||'O‘yin yaratish')+'</b><span class="sm">Mavzu yozing — AI o‘yin tuzadi</span></button>';
A.y11src=e=>{YR.src=e.dataset.k;rerender()};
A.y11type=e=>{YR.type=e.dataset.k;rerender()};
A.y11all=()=>{K.sheet('<b class="k-st">O‘yin turi</b><div class="y11all">'+UGT.map(x=>'<button type="button" class="y11s'+(YR.type===x[0]?' on':'')+'" data-a="y11pick" data-k="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>')};
// mavzu ro'yxati — native <select> emas (Telegram Android'da ochilmaydi)
A.y11bk=()=>{K.sheet('<b class="k-st">Mavzu</b><div class="y11all">'+K.topics().map(t=>'<button type="button" class="y11s'+(YR.bk===K.fanId()+'-'+t.id?' on':'')+'" data-a="y11bkp" data-k="'+E(K.fanId()+'-'+t.id)+'" data-n="'+E(t.name||t.id)+'">'+E(t.name||t.id)+'</button>').join('')+'</div>')};
A.y11bkp=e=>{YR.bk=e.dataset.k;YR.bkn=e.dataset.n;K.closeSheet();rerender()};
A.y11pick=e=>{YR.type=e.dataset.k;K.closeSheet();rerender()};
A.y11play=e=>K.openL('https://doyse.uz/#/u/'+e.dataset.id);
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
A.y11go=e=>busy(e,async()=>{const q=(q$('#y11q')||{}).value||'',o={type:YR.type,src:YR.src,n:8};
 if(YR.src==='bank'){if(!YR.bk)return toast('Avval mavzuni tanlang.');o.topic=YR.bk}else if(YR.src==='file'){if(!FILE)return toast('Avval PDF yoki rasm tanlang.');o.file=FILE;o.topic=q}else{if(q.trim().length<3)return toast(UERR9.src);if(YR.src==='text')o.text=q;else o.topic=q}
 e.textContent=YR.src==='bank'?'Tayyorlanmoqda…':'Yaratilmoqda… (30–60 soniya)';
 const r=await call('web.ug.ai',o,120000);e.textContent='✨ Yaratish';if(!r||!r.ok)return yErr(r);
 // AI zid deb topganlari oldindan belgilanadi — muallif qaytarishi mumkin
 r.rm={};Object.keys(r.checks||{}).forEach(i=>{if(r.checks[i].ok===0)r.rm[i]=1});YR.res=r;open('Yangi o‘yin','');resDraw()});
A.y11rm=e=>{const r=YR.res;if(!r)return;const i=+e.dataset.i;r.rm[i]=r.rm[i]?0:1;resDraw()};
A.y11save=e=>busy(e,async()=>{const r=YR.res,keep=(x,i)=>!r.rm[i],g={type:YR.type,title:((q$('#y11t')||{}).value||r.title||'').trim(),set:{}};
 if(r.items)g.items=r.items.filter(keep);if(r.cats)g.cats=r.cats;if(r.pairs)g.pairs=r.pairs.filter(keep);
 const s=await call('web.ug.save',{g},15000);if(!s||!s.ok)return yErr(s);
 const url='https://doyse.uz/#/u/'+s.id;YR.mine=null;
 set(card('<div class="y8big">Tayyor!</div>'+note(E(g.title)+' · '+((g.items||g.pairs).length)+' ta savol'))+btn('y11play','▶ O‘ynash','yl',' data-id="'+E(s.id)+'"')+btn('y11sh','Do‘stlarga ulashish','wh',' data-u="'+E(url)+'" data-t="'+E(g.title)+'"')+note('Jonli seminarda o‘ynatish: doyse.uz → Studiya → O‘yinlarim.'))});
A.y11sh=e=>share(e.dataset.u,'DOYSE o‘yini: '+e.dataset.t);
})();
