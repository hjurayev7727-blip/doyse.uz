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

const G=[['Bugun',[['y8kz','clock','Kunlik kazus','60 soniya'],['y8prog','target','Ball prognozi','Hozir topshirsangiz'],['y8qonun','news','Qonun o‘zgardi','3 savol']]],
 ['Musobaqa',[['y10home','flag','Vazifalar','Mavsum yo‘li'],['y9shop','gift','Sovg‘alar','Yutuq balli'],['y8liga','trophy','OTM ligasi','Haftalik'],['y8pas','medal','Yurist pasporti','Ulashing'],['y9chat','chat','Chat','Umumiy suhbat']]],
 ['AI',[['y8ustoz','bulb','AI ustoz','Suhbat, ovoz'],['y8huj','book','Hujjat trenajyori','Tekshiruv'],['y8sud','scale','AI sud zali','Rol o‘yini']]]];
const tile=x=>'<button type="button" class="cd y8t" data-a="'+x[0]+'">'+ic(x[1])+'<b>'+x[2]+'</b><span class="sm">'+x[3]+'</span></button>';
W.m6yGrid=()=>G.map(g=>'<div class="h2">'+g[0]+'</div><div class="two">'+g[1].map(tile).join('')+'</div>').join('');
W.m6yHome=()=>'<button type="button" class="cd y8t" data-a="y8kz">'+ic('clock')+'<b>Kunlik kazus · 60 soniya</b><span class="sm">Hammaga bitta kazus — bugun yeching va natijani ulashing</span></button>';

/* 1. kazus */
let tm=0,KZ=null;
function kzDraw(r){KZ=r;clearInterval(tm);
 if(r.done){const t='DOYSE kunlik kazus '+r.day+': '+(r.good?'✅ '+r.s+' soniyada':'❌')+' · yechganlarning '+Math.round(r.okN*100/Math.max(1,r.n))+'% i to‘g‘ri topdi. Siz-chi?';
  set(card('<b>'+(r.good?'To‘g‘ri! '+r.s+' soniya':'Bu safar bo‘lmadi')+'</b>'+note(r.n+' kishidan '+r.okN+' tasi to‘g‘ri'))+card(E(r.q.t))+
   r.q.o.map((o,i)=>'<div class="cd'+(i===r.right?' y8ok':i===r.pick?' y8no':'')+'">'+E(o)+'</div>').join('')+btn('y8kzsh','Natijani ulashish','yl',' data-t="'+E(t)+'"'));return}
 if(r.el<0){set(card('<b>Bitta kazus, '+r.sec+' soniya</b>'+note('Boshlaganingizdan keyin vaqt to‘xtamaydi.'))+btn('y8kzgo','▶ Boshlash'));return}
 const end=Date.now()+(r.sec-r.el)*1000;
 set('<div class="y8time" id="k-y8t" role="timer"></div>'+card('<b>'+E(r.q.t)+'</b>')+r.q.o.map((o,i)=>btn('y8kza',E(o),'wh',' data-i="'+i+'"')).join(''));
 const tick=()=>{const e=q$('#k-y8t');if(!e)return clearInterval(tm);const s=Math.max(0,Math.ceil((end-Date.now())/1000));e.textContent=s+' s';if(!s){clearInterval(tm);kzAns(-1)}};tick();tm=setInterval(tick,500)}
async function kzAns(c){clearInterval(tm);const r=await call('y8.kz.ans',{c},12000);if(!bad(r))kzDraw(r)}
A.y8kz=async()=>{const r=await load('Kunlik kazus','y8.kz.get');if(r)kzDraw(r)};
A.y8kzgo=e=>busy(e,async()=>{const r=await call('y8.kz.start',{},12000);if(!bad(r))kzDraw(r)});
A.y8kza=e=>busy(e,()=>kzAns(+e.dataset.i));
A.y8kzsh=e=>share(botU(),e.dataset.t);

/* 2. prognoz */
A.y8prog=async()=>{const r=await load('Ball prognozi','y8.prog');if(!r)return;
 set(r.f?card('<span class="sm">Hozir topshirsangiz taxminan</span><div class="y8big">'+r.f.pct+'% · '+r.f.lv+'</div>'+note('Oxirgi 30 kun: '+r.n+' javob, '+r.right+' to‘g‘ri'+(r.best!=null?' · sinov testi: '+r.best+'%':'')+'. Bu taxmin, kafolat emas.')):
  card('<b>Hali ma’lumot kam</b>'+note('Prognoz uchun 30 kunda kamida '+r.min+' ta javob kerak. Hozir: '+r.n+'.'))+btn('y8go','Mashqga o‘tish','yl',' data-tab="1"'))};
A.y8go=e=>{closeOver('y8');A.tab(e)};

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
const E9={notyet:'Hali bajarilmagan.',done:'Allaqachon olingan.',season:'Mavsum ochilmagan.',coins:'Yetarli emas.',sold:'Tugab qoldi.',item:'Bu sovg‘a sotib olinmaydi.',sum:'10 dan 100 gacha tanga kiriting.',code:'Kod topilmadi.',self:'O‘zingizga yubora olmaysiz.',daymax:'Bugungi yuborish chegarasi tugadi (100).',tomax:'Do‘stingizning bugungi qabul chegarasi to‘lgan.',link:'Havola, @nik va telefon raqami yozib bo‘lmaydi.',word:'Odobsiz so‘z yozib bo‘lmaydi.',ban:'Chatda yozish sizga yopilgan.',slow:'Biroz kuting.',bad:'Maydonlarni to‘ldiring.'};
const bad9=r=>{const e=r&&(r.e||r.err);if(E9[e]){toast(E9[e]);return true}return bad(r)};
const v=id=>(q$('#'+id)||{}).value||'';
const inp=(id,ph)=>'<input class="in" id="'+id+'" placeholder="'+ph+'">';
const ST={new:'Kutilmoqda',done:'Topshirildi',no:'Rad etildi (ball qaytdi)'};
let SH=null;
function shopDraw(r){SH=r;const S=r.season,grand=r.items.filter(x=>x.grand),items=r.items.filter(x=>!x.grand);
 set(card('<span class="sm">Yutuq ballingiz</span><div class="y8big">'+r.yb+'</div>'+note('Ball faqat kunlik kazusdan: to‘g‘ri javob 10 + tezlik 10 gacha. Tanga va Premium ball bermaydi.'))+
 grand.map(x=>card('<span class="sm">Bosh sovrin'+(S?' · '+E(S.name):'')+'</span><div class="y8big">'+E(x.n)+'</div>'+note(S?'Mavsum yakunida reytingda 1-o‘ringa. '+new Date(S.until).toLocaleDateString('ru-RU')+' gacha.':'Mavsum hali ochilmagan.')+(r.admin?btn('y9del','O‘chirish','wh',' data-id="'+x.id+'"'):''))).join('')+
 (S&&S.top.length?card('<b>Mavsum reytingi</b>'+S.top.slice(0,10).map((x,i)=>'<div class="row'+(x.me?' y8me':'')+'"><b>'+(i+1)+'</b><span class="tx">'+E(x.name)+'</span><b>'+x.yb+'</b></div>').join('')):'')+
 '<div class="h2">Sovg‘alar</div>'+(items.length?items.map(x=>card('<b>'+E(x.n)+'</b>'+note(E(x.d)+' · qoldi: '+x.q)+btn('y9buy',x.p+' ball',x.q&&r.yb>=x.p?'yl':'wh',' data-id="'+x.id+'"')+(r.admin?btn('y9del','O‘chirish','wh',' data-id="'+x.id+'"'):''))).join(''):card(note('Sovg‘alar tez orada qo‘shiladi.')))+
 (r.orders.length?'<div class="h2">Buyurtmalar</div>'+r.orders.map(o=>card('<b>'+E(o.item)+'</b>'+note((o.name?E(o.name)+' · ':'')+ST[o.st])+(r.admin&&o.st==='new'?btn('y9ord','Topshirildi','yl',' data-op="ok" data-id="'+o.id+'"')+btn('y9ord','Rad etish','wh',' data-op="no" data-id="'+o.id+'"'):''))).join(''):'')+
 btn('y9gift','Do‘stga tanga sovg‘a qilish','wh')+btn('y8go','Kosmetika — tanga do‘koni','wh',' data-tab="4"')+(r.admin?btn('y9admin','Boshqaruv (admin)','wh'):''))}
A.y9shop=async()=>{const r=await load('Sovg‘alar','y9.shop');if(r)shopDraw(r)};
const adm=async o=>{const r=await call('y9.adm',o,12000);if(!bad9(r)){shopDraw(r);toast('Saqlandi')}};
A.y9buy=e=>busy(e,async()=>{const r=await call('y9.buy',{id:e.dataset.id},12000);if(!bad9(r)){shopDraw(r);toast('Buyurtma qabul qilindi')}});
A.y9del=e=>busy(e,()=>adm({op:'del',id:e.dataset.id}));
A.y9ord=e=>busy(e,()=>adm({op:e.dataset.op,id:e.dataset.id}));
A.y9admin=()=>set(card('<b>Mavsum ochish</b>'+inp('y9sn','Nomi, masalan Bahor 2027')+inp('y9sd','Necha kun')+btn('y9season','Ochish (reyting noldan)'))+
 card('<b>Sovg‘a qo‘shish</b>'+inp('y9n','Nomi')+inp('y9d','Izoh')+inp('y9p','Narxi (ball)')+inp('y9q','Soni')+btn('y9add','Qo‘shish')+btn('y9add','Bosh sovrin qilib qo‘shish','wh',' data-g="1"'))+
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
 '<div class="h2">Mavsum yo‘li</div>'+(P?card('<b>'+E(P.name)+' · '+P.level+'-pog‘ona / '+P.max+'</b>'+bar(P.yb%P.step||(P.level===P.max?P.step:0),P.step)+note('Har '+P.step+' yutuq balli — bitta pog‘ona. Bepul: +'+P.free+', Premium: yana +'+P.prem+' tanga.')+
  claim('free','Bepul mukofotni olish',P.level>P.claimed.f,P.level>0&&P.level<=P.claimed.f)+(P.premium?claim('prem','Premium mukofotini olish',P.level>P.claimed.p,P.level>0&&P.level<=P.claimed.p):btn('y10prem','Premium qatorini ochish','wh'))):card(note('Mavsum hali ochilmagan.')))+
 '<div class="h2">OTM maqsadi</div>'+(g?card('<b>'+E(g.name)+'</b>'+bar(g.xp,g.need)+note(g.xp+' / '+g.need+' XP · hissa qo‘shganlarga +'+g.coin+' tanga')+claim('goal','Mukofotni olish',g.xp>=g.need&&g.mine,g.got)):card(note('OTM ni tanlang.')+btn('y8liga','OTM tanlash','wh'))))}
A.y10home=async()=>{const r=await load('Vazifalar','y10.home');if(r)taskDraw(r)};
A.y10c=e=>busy(e,async()=>{const r=await call('y10.claim',{id:e.dataset.id},12000);if(!bad9(r)){taskDraw(r);toast('+'+r.got+' tanga')}});
A.y10prem=()=>paySheet('Mavsum yo‘lining ikkinchi qatori — Premium va VIP uchun.');
})();
