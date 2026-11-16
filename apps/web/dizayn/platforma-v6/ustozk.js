/* ---------- 14.11 (8-poll): 1) telefonda pastki panel (Bosh · Sertifikat · Fanlar · Kurslar · Studiya); menyudagi «Bosh» — st4.js nav4.
   2) Ustoz studiyasi hammaga ko'rinadi: ustoz bo'lmagan (va mehmon) — namuna rejimida. Ko'rish ochiq, amal tugmasi — qulf oynasi:
      mehmon → Kirish; Premium → bir bosishda ochish (web.ust.prem); qolganlar → ariza (bepul) yoki Premium. ---------- */
const BB14=[['','Bosh','#/','<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
 ['abt','Sertifikat','#/abituriyent','<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/>'],
 ['tal','Fanlar','#/talaba','<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 8h7"/>'],
 ['eks','Kurslar','#/ekspert','<circle cx="12" cy="9" r="5"/><path d="M9 13.5L8 21l4-2 4 2-1-7.5"/>'],
 ['ust','Studiya','#/ustoz','<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8"/>']];
const bbPaint14=()=>{let n=document.querySelector('.bb14');if(!n){n=document.createElement('nav');n.className='bb14 lg-s';n.setAttribute('aria-label','Asosiy menyu');document.body.appendChild(n)}
 const c=rlNow4(),home=/^#?\/?$/.test(location.hash);
 n.innerHTML=BB14.map(([k,t,u,d])=>{const cur=k?k===c:home;return `<a href="${u}"${k?` data-rol3="${k}"`:''}${cur?' class="on14" aria-current="page"':''}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg><span>${t}</span></a>`}).join('');
 document.body.classList.toggle('nobb14',/^#\/(live|pult|ustoz\/efir)/.test(location.hash))};   // o'yin va efirda ekran to'liq o'yinga qoladi (o'yin oynasi .o3play o'zi panel ustida)
window.addEventListener('hashchange',bbPaint14);bbPaint14();

/* ----- namuna rejimi ----- */
const DM14=()=>{const tp=TP.find(t=>t.fan==='jh')||TP[0],set=tp?`${tp.fan}-${tp.t}`:'',nm=tp?.title||'Zaruriy mudofaa',t=Date.now(),
  N=['Aliyeva Madina','Karimov Jasur','Tosheva Nilufar','Rahimov Bekzod','Yusupova Zarina','Saidov Otabek','Nazarova Dilnoza','Ergashev Sardor'],B=[92,85,78,71,64,58,88,46],b2=i=>Math.max(35,B[i]-8);
 const [s1,s2,s3]=STU14.tpl(set),rows=f=>N.map((n,i)=>({n,tg:i+1,b:f(i)})).sort((a,c)=>c.b-a.b);
 return {dr:{ok:1,live:null,ai:{used:3,lim:20},les:[{id:'namuna1',nm,set,tags:['Namuna sinf'],sg:s1},{id:'namuna2',nm:'Tushuntirish darsi',set,tags:[],sg:s2},{id:'namuna3',nm:'Nazorat darsi',set,tags:[],sg:s3}]},
  runs:[{id:'nr1',les:'namuna1',nm,ts:t-2*864e5,n:8,acc:73,sg:7,tags:['Namuna sinf'],hard:[],rows:rows(i=>B[i])},{id:'nr2',les:'namuna3',nm:'Nazorat darsi',ts:t-9*864e5,n:8,acc:66,sg:3,tags:['Namuna sinf'],hard:[],rows:rows(b2)}],
  us:{ust:{holat:'ok',ism:'Namuna'},cls:[{id:'namuna01',nom:'Namuna sinf',fan:tp?.fan||'',kod:'namuna',on:1}]},
  rm:{'c:namuna01':{rows:N.map((name,i)=>({name,avg:B[i],c:[B[i],b2(i),i%3===2?null:Math.min(100,B[i]+5)]})),cols:[{t:'d',title:nm,d:t-2*864e5},{t:'d',title:'Nazorat darsi',d:t-9*864e5},{t:'v',title:'Uyga vazifa',d:t+2*864e5,open:1}]}}}};
let DMO14=null;   // namuna ma'lumoti (studiya holatiga STU14 ko'prigi orqali qo'yiladi)
const dmOff14=()=>{if(DMO14)STU14.off(DMO14);DMO14=null};
const dmBtn14=()=>guest?'<button class="bn3 bp3" data-login>Kirish</button>':ME.premium?'<button class="bn3 bp3" data-up14>Studiyani ochish</button>':'<a class="bn3 bp3" href="#/ustoz/ariza" data-x>Ariza topshirish</a><a class="bn3 bg3" href="#/narx" data-x>Premium</a>';
const dmBar14=()=>`<div class="dmb14"><p><b>Namuna rejimi.</b> Studiyaning hamma bo‘limi ochiq; ichidagi dars, sinf va natijalar — namuna. O‘z darsingizni boshlash uchun ${guest?'saytga kiring':ME.premium?'studiyani oching — sizda Premium bor':'ariza topshiring (bepul) yoki Premium oling'}.</p><span>${dmBtn14()}</span></div>`;
const lock14=()=>mdl(`<h3>Bu funksiya ustozlar uchun</h3><p class="sub2">Studiya namuna rejimida: hammasini ko‘rasiz, lekin dars boshlash, sinf ochish va saqlash ustozlarga ochiq. ${guest?'Avval saytga kiring.':ME.premium?'Sizda Premium bor — studiya bir bosishda ochiladi.':'Ariza bepul ko‘rib chiqiladi; Premium bilan studiya darhol ochiladi.'}</p><div class="gl14">${dmBtn14()}</div>`);
const _usK=V.ustoz;V.ustoz=a=>{const k=a?.[1],ld='<div class="stu"><p class="stu-mu">Yuklanmoqda…</p></div>';
 if(k==='ariza'||(k==='sinf'&&a[2]))return _usK(a);   // ariza blankasi va sinfga qo'shilish havolasi — eski qatlamlar
 if(!guest&&!US7){us7Load();return ld}
 if(!guest&&isUst8()){dmOff14();return _usK(a)}
 if(!DMO14||DMO14.n!==TP.length){DMO14=DM14();DMO14.n=TP.length}   // mavzular kechroq kelsa (yoki ochiq fan bo'lmasa) — namuna shunga moslanadi
 STU14.on(DMO14);
 const keep=US7;US7=DMO14.us;let h;try{h=STU14.draw(k,a?.[2])}finally{US7=keep}   // US7 — faqat chizish paytida: Profil menyusi namuna ustozni ko'rmasin
 if(k==='efir')setTimeout(lock14,0);
 return `<div class="demo14">${dmBar14()}${h.replace(/ contenteditable="true"| draggable="true"/g,'')}</div>`};
// namuna ichida: ko'rinishni almashtiruvchi tugmalar ishlaydi, qolgan har amal — qulf oynasi (studiya.js tinglovchisidan oldin, capture)
const DMOK14=['pickl','rview','rtag','shelf','stud','cell'];
document.addEventListener('click',e=>{if(!e.target.closest('.demo14')||e.target.closest('.dmb14'))return;const b=e.target.closest('button,[data-stu]');
 if(!b||DMOK14.includes(b.dataset.stu))return;e.preventDefault();e.stopPropagation();lock14()},true);
document.addEventListener('click',e=>{if(!e.target.closest('[data-up14]'))return;api({a:'web.ust.prem',token:SES}).then(r=>{if(!r.ok){toast(r.err==='prem'?'Premium topilmadi. Narxlar bo‘limidan oling.':'Ochib bo‘lmadi. Qayta urinib ko‘ring.');return}
 closeAll();dmOff14();US7=null;us7Load(1);toast('Studiya ochildi')})});
