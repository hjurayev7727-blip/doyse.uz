/* Jonli seminar xonasi — m6 ekranlari (25.11.2026, docs/ESKI-YOPISH.md «25.11» jadvali).
   Dvigatel index.html da qoladi va o‘zgarmaydi: aloqa (RT, rpc, WebSocket /ws), qo‘shilish (liveSync → join), javob (sendAns → ans),
   dalillar (evRefresh → roomev), anti-cheat (lvx* → exit), savol (qView/qResult). Bu fayl faqat m6 da yuklanadi va xona
   KO‘RINISHINI bir xil nomli global funksiyalar bilan almashtiradi (dvigatel ularni nomi bilan chaqiradi). Ranglar — faqat m6.css tokenlari.
   Zaxira: ?room=KOD&eski=1 — eski interfeys (index.html M6 regexi). */
(function(){
'use strict';
const W=window,D=document,K=W.m6k;if(!K)return;
const {E,ic,XDs,toast,sheet,closeSheet}=K;
const xn=()=>D.getElementById('k-xn'),live=()=>D.getElementById('clsLive');
// jamoa belgisi: bosh harf, rang nomdan (6 ta token, qizil emas — u faqat «jonli» belgisi)
const tcol=n=>'xt'+[...String(n||'')].reduce((a,c)=>a+c.charCodeAt(0),0)%6;
const shield=t=>'<span class="xsd '+tcol(t)+'" aria-hidden="true">'+E(String(t||'?').trim().slice(0,1).toUpperCase())+'</span>';
const gauge=(p,th)=>'<span class="xg"><i style="width:'+Math.min(100,Math.max(0,+p||0))+'%"></i>'+(th?'<em style="left:'+th+'%"></em>':'')+'</span>';
const fin=()=>!!(META&&(META.ph==='end'||META.ended));
function sbar(){const cur=STAGES.indexOf(META.stg),all=['vote','ve','end'].includes(META.ph);
 return '<div class="qd xbar" aria-hidden="true">'+STAGES.map((s,i)=>'<i class="'+(i<cur||all?'ok':i===cur?'cur':'')+'"></i>').join('')+'</div>'}
function roomUrl(c){try{const u=new URL(location.href);if(c)u.searchParams.set('room',c);else u.searchParams.delete('room');u.searchParams.delete('eski');history.replaceState(null,'',u.toString())}catch(e){}}
// tasdiq oynasi (m6 sheet): sahifa ichida — fokus ketmaydi, anti-cheat chiqish deb hisoblamaydi
function ask(t,ok,no){return new Promise(res=>{sheet('<p style="font-weight:700">'+E(t)+'</p><button type="button" class="btn yl" data-y="1">'+E(ok)+'</button><button type="button" class="btn wh" data-y="0">'+E(no||'Bekor qilish')+'</button>');
 const d=[...K.R().querySelectorAll(':scope>.dim')].pop();let done=0;const end=v=>{if(done)return;done=1;closeSheet();res(v)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(b)end(b.dataset.y==='1');else if(e.target===d)end(false)})})}

/* ---------- kirish, qatlam, chiqish ---------- */
async function m6Room(code){
 if(KO)return toast('👁 Talaba ko‘zi rejimida jonli seminarga qo‘shilmaysiz — proyektorda ko‘rinib qolmaslik uchun.');
 const c=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
 if(c.length<4){toast('Xona kodi 5 ta belgidan iborat.');return roomUrl('')}
 if(CR===c&&xn())return;
 let r;try{r=await api({a:'room',room:c})}catch(e){r={err:'net'}}
 if(!r||!r.ok){toast(errTxt((r&&r.err)||'net'));roomUrl('');return K.tab(3)}
 if(r.lec||r.gst)LEC=1;   // ma'ruza / masofaviy guruh: kanal talabi yo'q
 if(CR&&CR!==c)rtStop();
 CR=c;sv('leftRoom','');roomUrl(c);openRoom();try{sWIN()}catch(e){}
}
function openRoom(){K.closeOver();closeSheet();let o=xn();
 if(!o){o=D.createElement('div');o.id='k-xn';o.className='xn';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Jonli seminar');o.addEventListener('click',onX);K.R().append(o)}
 o.innerHTML='<div class="top"><span class="lvm"><i></i>JONLI</span><b>Seminar · <span data-nl>'+E(CR)+'</span></b><button type="button" class="pill" data-x="ev">'+ic('doc')+' Dalillar</button><button type="button" class="k-x" data-x="leave" aria-label="Seminardan chiqish">×</button></div>'+
  '<div class="qz" id="clsLive"><div class="emp">'+XDs('salom',90)+'<b>Ulanmoqda…</b></div></div>';
 K.backBtn();lastKey='';JOINED='';rtStart(CR)}
function closeRoom(){if(CR)sv('leftRoom',CR);CR=null;lastKey='';JOINED='';rtStop();roomUrl('');
 const o=xn();if(o)o.remove();['lvxWm','lvIntro'].forEach(id=>{const e=D.getElementById(id);if(e)e.remove()});D.body.classList.remove('lvxHid');K.tab(3)}
async function leaveRoom(){if(!fin()&&!await ask('Jonli seminardan chiqasizmi? Xona kodi bilan qayta kira olasiz.','Chiqish','Qolish'))return;closeRoom()}
W.m6Room=m6Room;W.m6RoomBack=()=>{if(xn())leaveRoom()};
W.joinRoom=m6Room;W.leaveRoom=leaveRoom;
W.renderCls=function(){if(CR)openRoom();else K.tab(3)};
W.yToast=t=>toast(String(t||''));   // WS «watch» (👀 Ustoz kuzatyapti)
W.yInv=()=>{const H=K.H();return (H&&H.inv)||{}};   // 50/50 va maslahat jokerlari — v33.home.inv

/* ---------- holat xabarlari, ism, jamoa ---------- */
const MOOD={pend:'oylayapti',net:'oylayapti',pz:'oylayapti',lk:'salom',rej:'hechqisi',noroom:'hechqisi',kick:'hechqisi',jerr:'hechqisi',tg:'salom',prem:'salom'};
const XB={rej:'<button type="button" class="btn yl" data-x="retry">Qayta so‘rash</button>',prem:'<button type="button" class="btn yl" data-x="prem">'+ic('star')+' Premium</button>'};
const SHUT=new Set(['noroom','kick','tg','prem']);   // dvigatel aloqani to'xtatgan holatlar — faqat yopish
W.clsMsg=function(icn,t,sub,key){const box=live();if(!box)return;if(key&&lastKey===key)return;lastKey=key||'';clearInterval(LT);LT=null;
 sub=String(sub||'').replace(/<br>|<button[\s\S]*?<\/button>/g,'');   // eski tugmalar (onclick) o'rniga m6 tugmalari
 box.innerHTML='<div class="emp xmsg">'+(MOOD[key]?XDs(MOOD[key],96):'<span class="xem" aria-hidden="true">'+icn+'</span>')+'<b>'+t+'</b>'+(sub?'<span class="sm">'+sub+'</span>':'')+(XB[key]||'')+
  (SHUT.has(key)?'<button type="button" class="btn wh" data-x="close">Yopish</button>':'')+'</div>'};
W.nameForm=function(){const box=live();if(!box)return;lastKey='nameform';
 box.innerHTML='<div class="cd xc"><b class="xh">Familiya va ismingiz</b><span class="sm">Jurnal va natijalarda shu nom bilan ko‘rinasiz.</span><label class="sm" for="k-nfIn">Familiya Ism</label>'+
  '<input id="k-nfIn" class="xin" maxlength="40" autocomplete="name" value="'+E(nameOk(ME.name)?ME.name:'')+'" placeholder="Masalan: Karimov Aziz"><span class="err" id="k-nfE" role="alert" hidden></span><button type="button" class="btn yl" data-x="name">Davom etish</button></div>';
 const i=D.getElementById('k-nfIn');i.onkeydown=e=>{if(e.key==='Enter')X.name()}};
let TF={teams:[],ag:0};
W.teamForm=async function(){const box=live();if(!box)return;lastKey='teamform';
 box.innerHTML='<div class="emp">'+XDs('oylayapti',80)+'<span class="sm">Jamoalar yuklanmoqda…</span></div>';
 let teams=[],ag=0;try{const r=await api({a:'room',room:CR});teams=r.teams||[];ag=r.ag?1:0}catch(e){}
 if(!ag&&teams.length===1){ME.team=teams[0];sv('me',ME);TEAMS=teams;sv('teams',TEAMS);hdr();JOINED='';lastKey='';return liveSync()}
 TF={teams,ag};const gr=ag||LEC;
 box.innerHTML='<div class="cd xc"><b class="xh">'+(gr?'Guruhingizni tanlang':'Jamoangizni tanlang')+'</b><span class="sm">'+(ag?'Natija akademik guruhlar kesimida ham ko‘rinadi.':LEC?'Ma’ruzada guruhlar o‘zaro bellashadi.':'O‘qituvchi jamoalar ro‘yxatini o‘zgartirgan.')+'</span>'+
  (teams.length?teams.map((t,i)=>'<button type="button" class="op xtp'+(ag&&t===ME.ag?' on':'')+'" data-x="team" data-k="'+i+'">'+shield(t)+'<span>'+E(t)+'</span></button>').join(''):'<span class="sm">Jamoalar topilmadi.</span>')+'</div>'};

/* ---------- lobbi ---------- */
W.docHTML=function(d,locked){if(!d)return '';
 if(locked)return '<div class="paper xdoc"><div class="ph2"><span>'+E(d.n)+'</span><span class="stamp">YOPIQ</span></div><span class="sm">Bu dalil guruh bosqichni '+UNLOCK_PCT+'% dan yuqori natija bilan yutganda ochiladi.</span></div>';
 return '<div class="paper xdoc"><div class="ph2"><span>'+E(d.n)+' · '+E(String(d.tur||'').toUpperCase())+'</span><span>'+E(d.sana)+'</span><span class="stamp">'+(/konvert/i.test(d.tur)?'MUHRLANGAN':'MAXFIY')+'</span></div><b class="qt">'+E(d.sarlavha)+'</b><div class="xdm">'+E(d.matn)+'</div></div>'};
W.openDoc=function(id){const d=evGet(id);if(d)sheet(K.shh('doc','o','Dalil','')+docHTML(d,false)+'<button type="button" class="btn wh" data-a="close">Yopish</button>')};
async function evSheet(){await evRefresh();const L=(EVOPEN||[]).map(evGet).filter(Boolean);
 sheet(K.shh('doc','o','Dalillar',L.length?L.length+' ta ochiq':'')+(L.length?'<div class="xdl">'+L.map(d=>docHTML(d,!!d._locked)).join('')+'</div>':'<div class="emp">'+XDs('oylayapti',80)+'<span class="sm">Hali dalil ochilmagan. Bosqichlarda jamoangiz natijasi bilan ochiladi.</span></div>')+'<button type="button" class="btn wh" data-a="close">Yopish</button>')}
W.introScreen=function(box){
 const m=mById(META.mid),c=CASE.m[META.mid]||{oldin:[],vazifa:''},e1=evGet(META.mid+'e1'),TM=(Array.isArray(META.teams)&&META.teams.length?META.teams:TEAMS)||[];
 box.innerHTML='<div class="hero xlob"><span class="k">Jonli · '+E(K.fanName())+' · '+E((ME.gr||'')+'-guruh')+'</span><b class="big">'+Number(m.n)+'-missiya seminari</b><span class="sm">'+E(m.nom)+'</span>'+
  '<div class="xcd"><div><span class="sm">Xona kodi</span><b data-nl>'+E(CR)+'</b></div><div><b id="lobCnt" data-x="1">'+Number(META.n||0)+'</b><span class="sm">kishi ulandi</span></div></div></div>'+
  (META.ind?'<div class="cd xc">'+XDs('salom',72)+'<b class="xh">'+E(ME.name)+'</b><span class="sm">Bugun har kim o‘zi uchun ishlaydi. Eng yaxshi 10 talaba ekranda ko‘rsatiladi.</span></div>'
   :'<div class="cd xl"><div class="row"><b class="tx">Jamoangiz</b><span class="sm">'+TM.length+' jamoa</span></div>'+TM.map(t=>'<div class="row xtm'+(t===ME.team?' me':'')+'">'+shield(t)+'<div class="tx"><b>'+E(t)+'</b><span class="sm">'+(t===ME.team?'Siz · '+E(shortName(ME.name)):'jamoa')+'</span></div>'+(t===ME.team?ic('check'):'')+'</div>').join('')+'</div>')+
  '<div class="xrd">'+ic('check')+(META.ind?'Tayyorman':E(ME.team)+' — tayyorman')+'</div><span class="sm xwt">'+(stKind(META.plan,'a')==='a'?'Ustoz BLITS bosqichini boshlashini kuting':'Ustoz birinchi bosqichni boshlashini kuting')+'</span>'+
  (META.plan?'<div class="cd xc"><span class="k">Bugungi reja</span><div class="xpl">'+STAGES.filter(x=>META.plan[x]).map(x=>{const s=stMeta(META.plan,x);return '<span class="pill">'+s[1]+' '+E(s[0])+'</span>'}).join('')+'</div></div>':'')+
  '<div class="cd xc"><span class="k">O‘tgan safar</span>'+c.oldin.map(x=>'<span class="xli">'+E(x)+'</span>').join('')+'<span class="k">Bugungi vazifa</span><b>'+E(c.vazifa)+'</b></div>'+
  '<span class="k xk">'+ic('doc')+' Bugungi 1-dalil</span>'+docHTML(e1,!!(e1&&e1._locked))+
  '<span class="sm">Keyingi dalil har jamoaga o‘z natijasi bilan ochiladi: BLITS 50%, BRIFING 60%, EKSPERTIZA 70%. Har bosqich 20 ball. Savol paytida ilovadan chiqmang — bu qayd etiladi.</span>'};

/* ---------- bosqich ochilishi (3-2-1) va kech kirgan ---------- */
let liT=0;
W.stageIntro=function(st,qq){
 if(Number(st.qi)!==0||!qq)return;const key=CR+'|'+st.stg;if(LAST_INTRO===key)return;
 const total=Math.round((qq.sec||60)*(qq.g?1000:800))+6000,left=Number(qq.left)||0,rem=Math.min(6000,6000-(total-left));
 if(rem<900)return;LAST_INTRO=key;
 const k=stKind(st.plan,st.stg),m=STAGE_META[k]||STAGE_META[st.stg]||['',''];
 const TT=(st.tot||[]).slice().sort((a,b)=>b.p-a.p),pl=TT.findIndex(x=>x.n===ME.team),cap=(st.cap||{})[ME.team];
 let o=D.getElementById('lvIntro');if(!o){o=D.createElement('div');o.id='lvIntro';o.className='xsi';o.setAttribute('role','status');K.R().append(o)}
 o.innerHTML='<span class="ie" aria-hidden="true">'+m[1]+'</span><b class="in">'+E(m[0])+'</b><span class="it">'+E(GAME_INTRO[k]||'')+'</span>'+
  '<span class="pill">'+(pl>=0?(st.ind?'Siz':E(ME.team))+' — '+(pl+1)+'-o‘rinda · '+TT[pl].p+' ball':E(ME.team||''))+'</span>'+
  (cap&&!st.ind?'<span class="pill">'+ic('crown')+' Sardor: '+E(cap)+'</span>':'')+
  (LAST_SE?'<span class="sm">Oldingi bosqich ('+E(LAST_SE.nm)+'): '+(st.ind?'siz '+LAST_SE.pct+'%':'jamoangiz '+LAST_SE.pct+'%'+(LAST_SE.mp!=null?' · siz '+LAST_SE.mp+' ball':''))+'</span>':'')+
  '<b class="cdn" id="liCd"></b>';
 o.classList.add('on');try{sDOC();vib([30,40,30])}catch(e){}
 const t0=Date.now(),cd=D.getElementById('liCd');clearInterval(liT);
 liT=setInterval(()=>{const r=rem-(Date.now()-t0);if(r<=0||!xn()){clearInterval(liT);o.classList.remove('on');return}
  if(r<=3000){const n=Math.ceil(r/1000);if(cd.textContent!==String(n)){cd.textContent=n;try{sTICK();vib(20)}catch(e){}}}},100)};
W.lateRules=function(){sheet(K.shh('','','Seminar davom etmoqda','')+'<div class="xli2"><span>Faqat siz qo‘shilgandan keyin ochilgan savollar hisoblanadi.</span><span>Har savolga birinchi javobingiz qabul qilinadi.</span><span>To‘g‘ri/xato — o‘qituvchi javobni ochganda ko‘rinadi.</span><span>Ilovadan chiqmang: 1-marta ogohlantirish, 2-marta savol 0 ball, 3-marta javob yopiladi.</span><span>Jamoangiz foizi yangi dalil ochadi.</span></div><button type="button" class="btn yl" data-a="close">Tushundim</button>')};

/* ---------- savol ---------- */
W.xWaitHtml=function(done){const TT=((META&&META.tot)||[]).slice().sort((a,b)=>b.p-a.p),mx=Math.max(1,...TT.map(x=>x.p||0)),qi=Number(META&&META.qi)||0,qn=Number(META&&META.qn)||0;
 return '<div class="row">'+XDs('oylayapti',52)+'<div class="tx"><b>'+(done?'Javob qabul qilindi':'Javob yuborilmoqda…')+'</b><span class="sm">Natija ustoz ochganda chiqadi</span></div></div>'+
  TT.slice(0,6).map((x,i)=>'<div class="xst'+(x.n===ME.team?' me':'')+'"><span>'+(i+1)+'</span><span class="nm">'+E(x.n)+'</span>'+gauge((x.p||0)/mx*100)+'<b>'+Number(x.p||0)+'</b></div>').join('')+
  '<div class="row sm">'+ic('clock')+'<span class="tx">'+(qi+1<qn?'Keyingi: '+(qi+2)+'/'+qn+'-savol':'Bosqich yakuni')+'</span><b id="xWtT"></b></div>'};
W.duelBanner=function(d){if(d&&d.sw)return swBanner(d);if(!d||!d.a)return '';const nm=d.two?(d.k+1)+'-RAUND':['1-YARIM FINAL','2-YARIM FINAL','FINAL'][d.k]||'',mine=d.a===ME.team||d.b===ME.team;
 const tn=t=>'<b'+(t===ME.team?' class="me"':'')+'>'+E(t)+'</b>';
 return '<div class="xdu"><span class="lvm">'+ic('swords')+' '+E(nm)+'</span><span>'+tn(d.a)+' vs '+tn(d.b)+'</span><span class="sm">'+(mine?(META.ind?'Siz maydondasiz!':'Jamoangiz maydonda!'):(META.ind?'Bu raundda kuzatuvchisiz — baribir javob bering, ball hisoblanadi.':'Jamoangiz bu raundda kuzatuvchi — baribir javob bering, shaxsiy ball hisoblanadi.'))+'</span></div>'};
W.swBanner=function(d){const x=(d.p||[]).find(p=>p[0]===ME.team||p[1]===ME.team),Wn=d.wn||{},me=META.ind?'Siz':'Jamoangiz',nm=d.ph==='sw'?'RAUND '+(d.k+1)+'/'+d.ns:d.ph==='sf'?'YARIM FINAL':'FINAL';
 if(!x)return '<div class="xdu"><span class="lvm">'+ic('swords')+' '+nm+'</span><span class="sm">'+me+' bu raundda juftliksiz — javob bering, ball hisoblanadi.</span></div>';
 const op=x[0]===ME.team?x[1]:x[0],so=op==='~';
 return '<div class="xdu"><span class="lvm">'+ic('swords')+' '+nm+'</span><span>raqib: <b>'+(so?'Soya':E(op))+'</b>'+(d.ph==='sw'?' · '+(Wn[ME.team]||0)+'–'+(so?'?':(Wn[op]||0)):'')+'</span>'+
  '<span class="sm">'+(so?'Soya — shu raunddagi o‘rtacha natija. Undan ko‘p to‘g‘ri yoki tezroq javob bering.':d.ph==='sw'?'Raund 3 savol: ko‘p to‘g‘ri javob yutadi, teng bo‘lsa — tezlik.':'TOP-4 maydonda — hamma sizni kuzatyapti!')+'</span></div>'};
W.duelWatch=function(st){const d=st.duel,q=st.q||{},nm=d.ph==='sf'?'Yarim final':'Final';
 return '<div class="emp xmsg">'+XDs('oylayapti',90)+'<b>'+nm+' — tomosha</b><span class="sm">TOP-4 maydonda. Siz bu bosqichda javob bermaysiz — Swiss natijangiz saqlangan.</span></div>'+
  (d.p||[]).map(x=>'<div class="cd xvs">'+shield(x[0])+'<b>'+E(x[0])+'</b><span class="lvm">'+ic('swords')+'</span><b>'+E(x[1])+'</b>'+shield(x[1])+'</div>').join('')+
  (q.t?'<div class="paper"><div class="ph2"><span>SAVOL</span></div><div class="qt">'+E(q.t)+'</div></div>':'')};
// qView belgilari m6 ko'rinishida: .dim — m6 da sheet qatlami (yopilganda o'chiriladi), shuning uchun .xm; variantlarga m6 .op va harf
function qFix(b,qq){b.querySelectorAll('.dim').forEach(e=>{e.classList.remove('dim');e.classList.add('xm')});
 const g=b.querySelector('.glass');if(g){g.className='paper xq';g.removeAttribute('style')}
 const L='ABCDEFGH',lt=['mc','tf','sort'].includes(qq.typ)&&qq.g!=='T';let k=0;
 b.querySelectorAll('.opt').forEach(o=>{o.classList.add('op');if(lt)o.insertAdjacentHTML('afterbegin','<i aria-hidden="true">'+L[k++]+'</i>')})}
W.liveRender=async function(st,bc){
 if(!CR||!st)return;const box=live();if(!box)return;
 if(st.err==='room'){clsMsg('','Seminar topilmadi','Kod: '+E(CR)+'. Xona yopilgan bo‘lishi mumkin.','noroom');rtStop();return}
 if(st.err)return;
 if(lastKey==='nameform'||lastKey==='teamform')return;
 if(JOINED!==CR&&(lastKey==='pend'||lastKey==='rej')){if(lastKey==='pend'&&bc)pollKick(300);return}
 META=st;
 if(st.kicked||(st.kk||[]).includes(ME.sid)){clsMsg('','Seminardan chetlatildingiz','O‘qituvchiga murojaat qiling.','kick');rtStop();return}
 if(Array.isArray(st.teams)&&st.teams.length&&!st.teams.includes(ME.team)){
  let t=ME.team,h=0;const ren=st.ren||{};while(!st.teams.includes(t)&&ren[t]&&h++<10)t=ren[t];
  if(st.teams.includes(t)){ME.team=t;sv('me',ME);hdr()}else{JOINED='';return teamForm()}}
 if(JOINED!==CR)return;
 const evs=[...new Set((st.ev||[]).concat(((st.evT||{})[ME.team])||[]))],ek=evs.slice().sort().join(',');
 if(st.ex!=null)lvxInit(st.ex);
 if(ek!==evKeyL){const had=new Set(EVOPEN);const need=evs.some(id=>!had.has(id)||!EVTXT[id]);evKeyL=ek;if(need){await evRefresh();lastKey=''}}
 if(st.lk){clsMsg('','O‘qituvchini tinglang','Ekran o‘qituvchi tomonidan vaqtincha qulflandi.','lk');return}
 if(st.pz){clsMsg('','Pauza','O‘qituvchi o‘yinni vaqtincha to‘xtatdi.','pz');return}
 const ph=st.ph||'lobby',openId=st.open||'';
 if(ph==='end'||st.ended){const k='end'+(st.fin?1:0);if(lastKey!==k){const first=!String(lastKey).startsWith('end');lastKey=k;clearInterval(LT);endScreen(box,st);if(first){sWIN();vib(30)}}if(st.fin)rtStop();else if(!box._finT)box._finT=setTimeout(rtStop,30000);return}
 if(ph==='lobby'){const k='lobby|'+st.mid+'|'+(EVTXT[st.mid+'e1']?1:0)+'|'+JSON.stringify(st.plan||'');if(lastKey!==k){lastKey=k;introScreen(box)}else{const c=D.getElementById('lobCnt');if(c)c.textContent=Number(st.n||0)}return}
 if(ph==='se'){const my=((st.res||{}).t||{})[ME.team]||{},k='se|'+st.stg+'|'+(st.ne||'')+'|'+st.pct+'|'+(my.o?1:0)+'|'+(my.by||'')+'|'+(st.ne&&EVTXT[st.ne]?1:0)+'|'+((st.res||{}).mvp?1:0);if(lastKey!==k){lastKey=k;clearInterval(LT);stageEndScreen(box);if(my.o&&st.ne){sDOC();vib([40,60,40])}}return}
 if(ph==='vote'||ph==='ve'){const my=(st.my&&st.my.a!=null)?st.my.a:((clsAns[CR+'|'+openId]||{}).a);const k='vote|'+ph+'|'+openId+'|'+(my!=null?my:'');if(lastKey!==k){lastKey=k;clearInterval(LT);voteScreen(box,openId,my)}return}
 const qq=st.q;
 if(qq&&LVX.lock){if(lastKey!=='cheat'){lastKey='cheat';clearInterval(LT);box.innerHTML='<div class="emp xmsg">'+XDs('hechqisi',96)+'<b>Javob berish yopildi</b><span class="sm">Siz savol paytida ilovadan 3 marta chiqdingiz. Seminarning qolgan qismida javob bera olmaysiz. O‘qituvchiga xabar yuborildi.</span></div>'}return}
 if(!qq){if(lastKey!=='wait'){lastKey='wait';clearInterval(LT);box.innerHTML='<div class="emp xmsg">'+XDs('oylayapti',90)+'<b>Keyingi savol…</b></div>'}return}
 if(st.duel&&st.duel.on&&!st.duel.on.includes(ME.team)){const k='watch|'+openId;if(lastKey!==k){lastKey=k;clearInterval(LT);box.innerHTML=duelWatch(st)}return}
 if(qq.evo)evLoad(qq.evo);
 const key=CR+'|'+openId,loc=clsAns[key];
 if(st.my&&st.my.a!=null&&!loc){clsAns[key]={a:st.my.a};sv('cans',clsAns)}
 const myA=(st.my&&st.my.a!=null)?st.my.a:(loc?loc.a:undefined);
 if(lastKey!=='q|'+openId){
  lastKey='q|'+openId;box._w5=0;stageIntro(st,qq);
  const sm=({Q:['QUIZ',''],D:['DUEL','']})[st.kind]||STAGE_META[String(qq.st).slice(3)]||['SAVOL',''],tp=((st.tot||[]).find(x=>x.n===ME.team)||{}).p;
  box.innerHTML='<div class="cd xqh">'+sbar()+'<div class="row">'+shield(ME.team)+'<b class="tx">'+E(ME.team)+(tp!=null?' · '+Number(tp)+' ball':'')+'</b><span class="pill">'+E(sm[0])+' · '+(Number(st.qi)+1)+'/'+Number(st.qn)+'</span></div>'+
   '<div class="row"><span class="sm tx">Javob vaqti</span><b id="lvT" class="xtim" aria-live="off"></b></div><div class="xtb"><b id="xTb"></b></div>'+
   (qq.g&&Number(st.qi)===0?'<span class="sm">'+E(GAME_INTRO[qq.g]||'')+'</span>':'')+duelBanner(st.duel)+'</div><div id="lvQ"></div>';
  const QB=D.getElementById('lvQ');
  qCtl=qView(QB,qq,'SAVOL',async a=>{
   clsAns[key]={a};sv('cans',clsAns);sTICK();vib(25);{const os=QB.querySelector('.opts.kt');if(os)os.classList.add('has')}
   const w=D.createElement('div');w.className='cd xwait';w.id='lvWait';w.innerHTML=xWaitHtml(0);QB.appendChild(w);
   const r=await sendAns(openId,a);
   const ww=D.getElementById('lvWait');
   if(r&&r.ok){if(ww)ww.innerHTML=xWaitHtml(1);chnNudge();return}
   if(ww){ww.className='ex no';ww.textContent=errTxt(r&&r.err)}
   if(r&&r.err==='nojoin'){JOINED='';liveSync()}
   if(r&&r.err==='cheat'){LVX.lock=1;lvxSave();lastKey='';liveRender(META,true);return}
   if(r&&['paused','bad','locked','net','srv','slow','nojoin'].includes(r.err)){delete clsAns[key];sv('cans',clsAns);
    setTimeout(()=>{if(lastKey==='q|'+openId&&!META.reveal){lastKey='';liveRender(META,true)}},1800)}
  });
  qFix(QB,qq);
  box._end=Date.now()+(Number(qq.left)||0);box._q=openId;
  ktTiles(qq);
  if(myA!==undefined&&myA!==null){qCtl.lock();markMine(QB,qq,myA);const os=QB.querySelector('.opts.kt');if(os)os.classList.add('has')}
  sTICK();vib(15);lvxWm();
 }else if(!st.reveal)box._end=Date.now()+(Number(qq.left)||0);
 lvSoya(st,qq,openId,(clsAns[key]||{}).a);
 lvHelp(st,qq,openId,(clsAns[key]||{}).a);   // lvSoya dan keyin — u .gone ni qayta hisoblaydi
 clearInterval(LT);LT=null;
 const T=D.getElementById('lvT');
 if(!st.reveal&&T){const tk=()=>{const left=Math.max(0,Math.ceil(((box._end||0)-Date.now())/1000));T.textContent=left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'0:00';
   const tb=D.getElementById('xTb');if(tb)tb.style.transform='scaleX('+Math.min(1,left/(Number(qq.sec)||60)).toFixed(3)+')';const wt=D.getElementById('xWtT');if(wt)wt.textContent=left+' s';
   T.classList.toggle('w5',left>0&&left<=5);if(left>0&&left<=5&&!box._w5&&!(clsAns[CR+'|'+openId])){box._w5=1;vib([60,40,60]);sTICK()}
   if(!left){clearInterval(LT);LT=null;pollKick(RT.open?4500:3300)}};tk();LT=setInterval(tk,1000)}
 const QB=D.getElementById('lvQ');
 if(st.reveal&&qq.c!==undefined&&QB&&!QB.dataset.rv){
  QB.dataset.rv=1;if(qCtl)qCtl.lock();{const os=QB.querySelector('.opts.kt');if(os){os.classList.remove('has');os.classList.add('rv')}}const w=D.getElementById('lvWait');if(w)w.remove();if(T)T.textContent='';
  const a=(myA===undefined)?null:myA,ok=qResult(QB,qq,a);
  if(st.bonus){const b=D.createElement('div');b.className='ex ok';b.innerHTML='<b>BONUS ×2 savol edi!</b> Bu savol ikki baravar hisoblanadi.';QB.appendChild(b)}
  clsRes[CR]=clsRes[CR]||{};clsRes[CR][openId]=ok?1:0;sv('cres',clsRes);
  if(ok){sOK();vib(20)}else{sBAD();vib([60,40,60]);if(Q[qq.id])pushMist(qq.id)}
 }};

/* ---------- jamoa sardori: SOYA maslahati; do'kon jokerlari (50/50, maslahat) ---------- */
let SO=null,HL=null;
W.lvSoya=function(st,qq,openId,myA){const box=D.getElementById('lvQ');if(!box)return;
 const h=(st.hide||{})[ME.team];box.querySelectorAll('[data-o]').forEach(b=>b.classList.toggle('gone',h!=null&&Number(b.dataset.o)===Number(h)));
 let el=D.getElementById('lvCap');const cap=(st.cap||{})[ME.team],me=cap&&SEMSCORE.pkey(cap)===SEMSCORE.pkey(ME.name);
 const n=qq.typ==='err'?errFrags(qq.t).length:(qq.o||[]).length,typOk=['mc','multi','ev','err','sort'].includes(qq.typ)&&n>=3;
 const can=me&&!st.reveal&&typOk&&!(st.soyaU||[]).includes(ME.team)&&(myA===undefined||myA===null)&&!LVX.lock;
 if(!cap){if(el)el.remove();return}
 if(!el){el=D.createElement('div');el.id='lvCap';el.className='xcap';box.parentNode.insertBefore(el,box.nextSibling)}
 SO={st,qq,openId,myA};const k=[cap,can?1:0,h==null?'':h].join('|');if(el.dataset.k===k)return;el.dataset.k=k;
 el.innerHTML='<span class="sm">'+ic('crown')+' '+(me?'Siz — jamoa sardori (shu bosqichda)':'Jamoa sardori: '+E(cap))+'</span>'+(h!=null?'<span class="sm">SOYA maslahati: bitta noto‘g‘ri variant olib tashlandi</span>':'')+
  (can?'<button type="button" class="btn wh" data-x="soya">SOYA maslahati — bitta noto‘g‘ri variantni olib tashlash (jamoa −2 ball)</button>':'')};
W.lvHelp=function(st,qq,openId,myA){const box=D.getElementById('lvQ');if(!box)return;
 const k=CR+'|'+openId,u=LVH[k]||{},sk=CR+'|'+st.stg;
 if(u.hide)box.querySelectorAll('[data-o]').forEach(b=>{if(u.hide.includes(Number(b.dataset.o)))b.classList.add('gone')});
 const n=qq.typ==='err'?errFrags(qq.t).length:(qq.o||[]).length,zk=(st.kind||st.stg)==='z'&&(!st.fan||st.fan==='jh');
 let el=D.getElementById('lvHelp');
 const inv=yInv(),n5=Number(inv.h5)||0,nh=Number(inv.hn)||0,c5=qq.typ==='mc'&&n>=4;
 // m6 do'koni bu jokerlarni sotmaydi (m6.js SHOP_OLD) — inventarda bo'lmasa qator ko'rinmaydi
 if(!ME.stok||qq.g||zk||!['mc','tf','num','err','ev'].includes(qq.typ)||(!u.hint&&!nh&&!(c5&&n5))){if(el)el.remove();return}
 if(!el){el=D.createElement('div');el.id='lvHelp';el.className='xhelp';box.parentNode.insertBefore(el,box.nextSibling)}
 const off=st.reveal||myA!=null||LVX.lock||LVH[sk],key=[n5,nh,off?1:0,u.hint||'',el.dataset.e||''].join('|');HL={st,qq,openId,inv,n5,nh,k,sk,el};if(el.dataset.k===key)return;el.dataset.k=key;
 el.innerHTML=(u.hint?'<div class="ex ok">'+E(u.hint)+'</div>':'')+'<div class="jk">'+(c5&&n5?'<button type="button" data-x="help" data-h="50"'+(off?' disabled':'')+'>½ 50/50 ('+n5+')</button>':'')+
  (nh?'<button type="button" data-x="help" data-h="hint"'+(off?' disabled':'')+'>'+ic('bulb')+' Maslahat ('+nh+')</button>':'')+'</div>'+(el.dataset.e?'<span class="sm">'+E(el.dataset.e)+'</span>':'')};

/* ---------- bosqich yakuni, ovoz, yakun ---------- */
W.stageEndScreen=function(box){
 const s=META.stg,nm=stMeta(META.plan,s)[0],Rr=META.res||{},T=Rr.t||{},th=Rr.th||(SEMSCORE.TH[s]||0),my=T[ME.team]||{p:0},pct=Number(my.p)||0,ne=META.ne||(STAGE_EV[s]?META.mid+'e'+STAGE_EV[s]:''),me=SEMSCORE.pkey(ME.name);
 let h='<div class="cd xse">'+sbar()+'<span class="k">'+E(nm)+' yakunlandi</span><b class="xbig'+(!th||pct>=th?' ok':'')+'">'+pct+'%</b><span class="sm">'+(META.ind?'sizning natijangiz':'jamoangiz ('+E(ME.team)+') natijasi')+(th?' · chegara '+th+'%':'')+'</span>'+gauge(pct,th)+
  (META.ind?'':Object.keys(T).map(t=>'<div class="xst'+(t===ME.team?' me':'')+'"><span class="nm">'+E(t)+'</span>'+gauge(T[t].p||0,th)+'<b>'+(T[t].p||0)+'%</b>'+(STAGE_EV[s]?'<span class="xo" aria-label="'+(T[t].o?'dalil ochildi':'dalil yopiq')+'">'+ic(T[t].o?'check':'lock')+'</span>':'')+'</div>').join(''))+
  '<span class="sm">guruh: '+(Number(Rr.pct!=null?Rr.pct:META.pct)||0)+'%</span></div>';
 if(Rr.duel&&Rr.duel.champ)h+='<div class="cd xc">'+ic('swords')+'<span class="k">DUEL chempioni</span><b class="xh">'+E(Rr.duel.champ)+'</b>'+(Rr.duel.champ===ME.team?'<span class="pill">'+(META.ind?'Bu siz!':'Bu sizning jamoangiz!')+'</span>':'')+'</div>';
 if(Rr.mvp){const mine=SEMSCORE.pkey(Rr.mvp.n)===me;h+='<div class="cd xc">'+ic('star')+'<span class="k">Eng yaxshi ishtirokchi</span><b class="xh">'+E(Rr.mvp.n)+'</b>'+(META.ind?'':'<span class="sm">'+E(Rr.mvp.tm)+'</span>')+(mine?'<span class="pill">Bu siz! Shaxsiy ligaga +3 ball</span>':'')+'</div>'}
 if(STAGE_EV[s]&&my.o){const d=evGet(ne);h+='<span class="k xk">'+ic('doc')+' '+(META.ind?'Sizga':'Jamoangizga')+' yangi dalil ochildi'+(my.by?' (sotib olindi ← '+E(my.by)+')':'')+'</span>'+docHTML(d,!!(d&&d._locked))}
 else if(STAGE_EV[s])h+='<div class="emp xmsg">'+ic('lock')+'<b>'+(META.ind?'Dalil sizga yopiq qoldi':'Dalil jamoangizga yopiq qoldi')+'</b><span class="sm">'+(META.ind?'Siz chegaraga yetmadingiz. Keyingi bosqichda ko‘proq to‘g‘ri javob bering — dalilni o‘qituvchi ham ochib berishi mumkin.':'Jamoangiz chegaraga yetmadi. Dalilni ochgan jamoadan sotib olish mumkin (−5 ball) — bu haqda o‘qituvchi qaror qiladi.')+'</span></div>';
 const mp=(Rr.pp||{})[me];
 if(mp)h+='<div class="cd xc"><span class="sm">Sizning bosqich natijangiz</span><b class="xbig">'+mp[0]+' <small>/ 20</small></b><span class="sm">'+Math.round(mp[1])+' / '+mp[3]+' to‘g‘ri</span></div>';
 const TT=(META.tot||[]).slice().sort((a,b)=>b.p-a.p),myI=TT.findIndex(x=>x.n===ME.team);
 if(TT.length)h+='<div class="cd xl"><span class="k">'+(META.ind?'TOP-10'+(myI>=10?' · siz '+(myI+1)+'-o‘rinda':''):'Umumiy hisob')+'</span>'+(META.ind?TT.slice(0,10):TT).map((x,i)=>'<div class="row xtm'+(x.n===ME.team?' me':'')+'"><b class="xn1">'+(i+1)+'</b><b class="tx">'+E(x.n)+(x.n===ME.team?' · siz':'')+'</b><b>'+x.p+'</b></div>').join('')+'</div>';
 LAST_SE={nm,pct,mp:mp?mp[0]:null};
 h+='<span class="sm xwt">Keyingi bosqichni o‘qituvchi boshlaydi…</span>';
 box.innerHTML=h};
let VQ='';
W.voteScreen=function(box,openId,my){const closed=META.ph==='ve';VQ=openId;
 box.innerHTML='<div class="cd xc">'+sbar()+'<span class="k">Gumon ovozi · DOYSE '+E(mById(META.mid).n)+'</span><b class="xh">Sizningcha, «SOYA» kim?</b><span class="sm">Bugungi dalillarga tayanib ovoz bering. To‘g‘ri javob faqat oxirgi seminarda konvert ochilganda ma’lum bo‘ladi.</span></div>'+
  CASE.gumon.map((id,i)=>{const p=person(id);return '<button type="button" class="op xsus'+(my!=null&&Number(my)===i?' on':'')+'" data-x="vote" data-v="'+i+'"'+(my!=null||closed?' disabled':'')+'><i>'+E(p.q)+'</i><span><b>'+E(p.ism)+'</b><span class="sm">'+E(p.rol)+'</span></span></button>'}).join('')+
  (my!=null?'<div class="ex ok"><b>Ovozingiz qabul qilindi.</b> Natija proyektorda.</div>':closed?'<div class="ex">Ovoz berish yopildi.</div>':'')+'<span class="err" id="k-voteE" role="alert" hidden></span>'};
function pod(f){const t=((f&&f.t)||[]).slice(0,3);if(t.length<2)return '';const ord=t.length===3?[1,0,2]:[1,0];
 return '<div class="xpod">'+ord.map(r=>{const x=t[r];return '<div class="xpd p'+(r+1)+(x.n===ME.team?' me':'')+'">'+(r===0?XDs('golib',56):'')+'<b>'+(r+1)+'</b><span>'+E(x.n)+'</span><span class="sm">'+Number(x.p)+' ball</span></div>'}).join('')+'</div>'+
  ((f.mv||[]).length?'<div class="cd xl"><span class="k">'+ic('star')+' Eng yaxshi ishtirokchilar</span>'+f.mv.map(m=>'<div><b>'+E(m.n)+'</b><span class="sm"> · '+E(m.t)+(m.k>1?' · ×'+m.k:'')+'</span></div>').join('')+'</div>':'')}
W.endScreen=function(box,st){
 const Rr=clsRes[CR]||{},ids=Object.keys(Rr);let ok=ids.filter(k=>Rr[k]).length,tot=ids.length,sp='';
 const ps=st&&st.fin&&st.fin.ps&&st.fin.ps[SEMSCORE.pkey(ME.name)];
 if(ps){ok=ps[0];tot=ps[1];sp='<span class="sm">Seminar bali: <b>'+ps[2]+'</b> / 100 · +'+ps[3]+' prestij</span>'}
 const f=st&&st.fin,T=(f&&f.t)||[],m=mById(META&&META.mid),nm=dueMist().length,rk=f&&ME.team?(T.findIndex(x=>x.n===ME.team)+1):0;
 SH={ok,tot,sc:ps?ps[2]:null,rk};
 box.innerHTML='<div class="xend"><span class="sm">'+(m.n?Number(m.n)+'-missiya seminari yakunlandi':'Seminar yakunlandi')+'</span><b class="xh">'+(T[0]&&T[0].p>0?E(T[0].n)+' g‘olib!':'Ish yopildi')+'</b></div>'+pod(f)+
  '<div class="cd xc"><div class="row">'+shield(ME.team)+'<div class="tx"><span class="sm">Sizning hissangiz</span><b class="xbig">'+(ps?'+'+ps[2]+' ball':ok+' to‘g‘ri')+'</b></div><div class="xr"><b>'+ok+' / '+tot+'</b><span class="sm">to‘g‘ri</span></div></div>'+
  (ids.length?'<div class="qd" aria-hidden="true">'+ids.slice(0,20).map(k=>'<i class="'+(Rr[k]?'ok':'no')+'"></i>').join('')+'</div>':'')+sp+'</div>'+
  '<button type="button" class="btn yl" data-x="mist">'+(nm?nm+' ta xatoni ko‘rish':'Xatolarim ustida ishlash')+'</button>'+(nm?'<span class="sm xwt">Xatolar jildiga qo‘shildi</span>':'')+
  '<button type="button" class="btn wh" data-x="ev">Ochilgan dalillarni o‘qish</button><button type="button" class="btn wh" data-x="share">'+ic('share')+' Natijani ulashish</button><button type="button" class="btn wh" data-x="close">Seminardan chiqish</button>'};
let SH=null;

/* ---------- anti-cheat suv belgisi: faqat xona qatlami ochiq bo'lsa (eski: #cls ko'rinishi) ---------- */
W.lvxWm=function(){let w=D.getElementById('lvxWm');const on=lvxOn()&&!!xn();
 if(!on){if(w)w.style.display='none';return}
 if(!w){w=D.createElement('div');w.id='lvxWm';w.setAttribute('aria-hidden','true');D.body.appendChild(w)}
 w.style.display='';const d=new Date(),l=E((ME&&ME.name)||'')+' · '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(x=>String(x).padStart(2,'0')).join(':');
 if(w.dataset.l!==l){w.dataset.l=l;w.innerHTML=Array(40).fill('<div>'+Array(4).fill(l).join(' &nbsp; ')+'</div>').join('')}};

/* ---------- tugmalar (data-x; m6 data-a ga aralashmaydi) ---------- */
const X={
 ev:()=>evSheet(),leave:()=>leaveRoom(),close:()=>closeRoom(),retry:()=>joinRetry(),prem:()=>K.paySheet('Bu seminar — Premium bilan'),
 name:()=>{const i=D.getElementById('k-nfIn'),er=D.getElementById('k-nfE');if(!i)return;const v=i.value.replace(/[<>"`\\{}]/g,'').replace(/\s+/g,' ').trim().slice(0,40);
  if(!nameOk(v)){er.textContent=errTxt('name');er.hidden=false;return}
  const k0=meKey();ME.name=v;sv('me',ME);if(ld('owner','')===k0)sv('owner',meKey());hdr();JOINED='';lastKey='';liveSync();pushMe()},
 team:b=>{const t=TF.teams[+b.dataset.k];if(t==null)return;
  if(TF.ag){ME.ag=t;ME.agR=CR;sv('me',ME);JOINED='';lastKey='';return liveSync()}
  ME.team=t;sv('me',ME);TEAMS=TF.teams;sv('teams',TEAMS);hdr();JOINED='';lastKey='';
  if(ME.tg&&TGW&&TGW.initData)api({a:'tg.team',init:TGW.initData,fan:ME.fan,team:t},8000,0,true).catch(()=>{});liveSync()},
 vote:async b=>{const i=+b.dataset.v,q=VQ,er=D.getElementById('k-voteE');if(!await ask(person(CASE.gumon[i]).ism+' — ovozingizni tasdiqlaysizmi?','Ovoz berish'))return;
  const B=[...live().querySelectorAll('[data-x=vote]')];B.forEach(x=>{x.disabled=true});
  const r=await sendAns(q,i);
  if(r&&r.err){if(er){er.textContent=errTxt(r.err);er.hidden=false}B.forEach(x=>{x.disabled=false});if(r.err==='nojoin'){JOINED='';liveSync()}return}
  clsAns[CR+'|'+q]={a:i};sv('cans',clsAns);sOK();lastKey='';liveRender(META,true)},
 soya:async b=>{const s=SO;if(!s||!await ask('SOYA maslahati: joriy savolning bitta noto‘g‘ri varianti butun jamoangiz uchun yashiriladi. Jamoa −2 ball. Bosqichda faqat 1 marta. Davom etasizmi?','Davom etish'))return;
  b.disabled=true;let r;try{r=await rpc({a:'soya',q:s.openId},6000)}catch(e){r={err:'net'}}
  if(r&&r.ok){sOK();vib(20);s.st.hide=Object.assign({},s.st.hide,{[ME.team]:r.o});s.st.soyaU=(s.st.soyaU||[]).concat([ME.team]);lvSoya(s.st,s.qq,s.openId,s.myA)}else{b.disabled=false;toast(errTxt(r&&r.err))}},
 help:async b=>{const h=HL;if(!h)return;const kind=b.dataset.h;h.el.querySelectorAll('[data-x=help]').forEach(x=>{x.disabled=true});
  let r;try{r=await api(Object.assign({a:'ses.help',room:CR,q:h.openId,kind},idp()),8000,0,true)}catch(e){r={err:'net'}}
  if(r&&r.ok){LVH[h.k]={hide:r.hide,hint:r.hint};LVH[h.sk]=1;h.inv[kind==='50'?'h5':'hn']=Math.max(0,(kind==='50'?h.n5:h.nh)-1);h.el.dataset.e='';vib([20,30,20])}
  else{if(r&&(r.err==='used'||r.err==='answered'))LVH[h.sk]=1;if(r&&r.err==='none')h.inv[kind==='50'?'h5':'hn']=0;h.el.dataset.e=HPE[r&&r.err]||errTxt(r&&r.err);vib([60,40,60])}
  h.el.dataset.k='';lvHelp(META,h.qq,h.openId,(clsAns[h.k]||{}).a)},
 mist:()=>{closeRoom();K.tab(1)},
 share:()=>{const s=SH||{};K.share(K.botU(),'Jinoyat huquqi seminari: '+(s.sc!=null?s.sc+'/100 ball':s.ok+'/'+s.tot+' to‘g‘ri')+(s.rk?(META.ind?' · '+s.rk+'-o‘rin':' · jamoamiz '+s.rk+'-o‘rinda'):'')+'\nDOYSE’da sen ham sinab ko‘r')}
};
function onX(e){const b=e.target.closest('[data-x]');if(!b||b.disabled)return;const f=X[b.dataset.x];if(f){e.preventDefault();f(b)}}
})();
