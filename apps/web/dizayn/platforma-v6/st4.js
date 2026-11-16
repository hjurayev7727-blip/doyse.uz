/* ---------- 10.11 kech (24-poll): tozalash qatlami. Rol shishasi = bo'lim (ochiluvchi ro'yxat yo'q), «Kod bilan kirish» va qidiruv olib tashlandi,
   Bosh — bitta «joriy doyse» kartasi (Mini App yo'li), profil — Mini App tuzilmasi, admin — faqat avatar menyusida, A+/DOYSE simulyatsiyasi ajratildi,
   footer — bir qator, cookie rozilik paneli. Oldingi qatlamlar o'zgarmaydi; bu fayl oxirida turadi. ---------- */

/* ---------- 1. HEADER: 4 rol = 4 bo'lim ---------- */
// 16.11 audit: nav lug'ati — Mini App v6 nomlariga yaqin (Mashq, Dars); tayyorlov — «A+» (tekshiruv sahifasi — «Guvohnoma»). Manzillar o'zgarmaydi
const RL4=[['tal','Mashq','#/talaba'],['abt','A+','#/abituriyent'],['ust','Dars','#/ustoz'],['eks','Kurslar','#/ekspert']];   // 14.11: bo'lim nomlari — «kim» emas, «nima»; manzillar o'zgarmaydi
// qaysi sahifa qaysi rolga tegishli — tepada o'sha shisha yonib turadi
const RLMAP4={abituriyent:'abt',aplus:'abt',talaba:'tal',doyse:'tal',kashf:'tal',kazus:'tal',video:'tal',konspekt:'tal',sim:'tal',yozma:'tal',darslar:'tal',o:'tal',
 ustoz:'ust',sinf:'ust',creator:'ust',yarat:'ust',metodika:'ust',pult:'ust',ekspert:'eks',kurs:'eks',akademiya:'eks'};
const rlNow4=()=>RLMAP4[location.hash.replace(/^#\/?/,'').split('/')[0]]||'';
const nav4=()=>{const c=rlNow4(),h=/^#?\/?$/.test(location.hash);return `<a class="rb4${h?' cur4':''}" href="#/"${h?' aria-current="page"':''}>Bosh</a>`+RL4.map(([k,n,u])=>`<a class="rb4${k===c?' cur4':''}" href="${u}" data-rol3="${k}"${k===c?' aria-current="page"':''}>${n}</a>`).join('')+`<a class="rb4${/^#\/narx/.test(location.hash)?' cur4':''}" href="#/narx">Narxlar</a>`};
function navPaint4(){const n=document.querySelector('header.tb .nav8');if(n){n.classList.add('nv4');n.innerHTML=nav4()}}
const _sh4=shell;shell=()=>{_sh4();navPaint4();for(const x of document.querySelectorAll('[data-kod2],.srch8'))x.remove()};
addEventListener('hashchange',navPaint4);
// ⌘K qidiruvi o'chirildi (24-poll, 3): v8 tinglovchisidan oldin ushlanadi
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')e.stopImmediatePropagation()},true);
mmFill=()=>{const m=$('mm9');if(!m)return;const c=rlNow4();
 m.innerHTML=`<nav class="mm3">${RL4.map(([k,n,u])=>`<a href="${u}" data-rol3="${k}"${k===c?' class="rl"':''}>${n}</a>`).join('')}</nav>`+
  `<div class="mm9f">${guest?'<button class="pill" data-login>Kirish</button>':`<a class="pill" href="#/profil">${esc((ME.name||'Profil').split(' ')[0])}</a>`}</div>`};

/* ---------- 2. ROL SAHIFALARI: bo'limlar bitta sahifada ketma-ket ---------- */
const card4=(u,i,h,p)=>`<a class="cd4" href="${u}"><span>${ic2(i,22)}</span><b>${h}</b><small>${p}</small></a>`;

// 16-poll (3, 13): bo'lim = sarlavha + bir so'zli kartalar to'ri, izoh va bloklarsiz
const tile4=(u,i,n,c)=>`<a class="tl4" href="${u}"${c?` style="--c:${c}"`:''}><span>${ic2(i,26)}</span><b>${n}</b></a>`;
const page4=(h,tiles,extra='')=>{setTimeout(fx2,0);return `<div class="v2 v3 rp4"><header class="rh4"><h1>${h}</h1></header><section class="sb4x"><div class="tg4">${tiles.join('')}</div></section>${extra}${foot2()}</div>`};
V.ustoz=()=>{if(!guest&&!WHO&&!V._wl8){V._wl8=1;whoLoad()}
 return page4('Ustoz',[tile4('#/dars',I3.sem,'Seminar'),tile4('#/sinf',I3.doc,'Sinflar'),tile4('#/yarat',I3.bolt,'Konstruktor'),tile4('#/creator',I3.mq,'Mashqlarim'),tile4('#/metodika',I3.kurs,'Metodikalar')])};
function apSim4(){if(!guest&&!AP){apLoad();const t=setInterval(()=>{if(AP){clearInterval(t);if(/^#\/(abituriyent|aplus\/sim)/.test(location.hash))route()}},400);setTimeout(()=>clearInterval(t),15000)}return apSim()}
V.abituriyent=()=>{setTimeout(fx2,0);   // 2-bosqichda A+ bento bilan almashtiriladi
 return `<div class="v2 v3 rp4"><header class="rh4"><h1>Abituriyent</h1></header>`+
  `<section class="sb4x">${_ap3(['aplus'])}</section><section class="sb4x">${apSim4()}</section><section class="sb4x">${_ap3(['aplus','dars'])}</section>${foot2()}</div>`};
const akNom4=k=>AKD[akQ(k,'')]?.kurs?.nom||(AKD[akQ('','')]?.kurslar||[]).find(c=>c.kod===k)?.nom||k;
// katalog fon yuklansa, akademiya.js faqat #/kurs da qayta chizadi — #/ekspert uchun o'zimiz kutamiz
function akWait4(){if(AKD[akQ()])return;akGet();const t=setInterval(()=>{if(AKD[akQ()]){clearInterval(t);if(location.hash.startsWith('#/ekspert'))route()}},300);setTimeout(()=>clearInterval(t),15000)}
V.ekspert=()=>{if(!guest)akMe();AKF='';akWait4();
 const own=guest?[]:Object.keys(AKM?.kurslar||{}),cat=V.akademiya([]).replace(/^<div class="v3 ah3">[\s\S]*?<\/nav><\/div>/,'');
 return page4('Ekspert',own.map(k=>tile4(`#/kurs/${k}`,I3.kurs,esc(akNom4(k)))),`<section class="sb4x ek4">${cat}</section>`)};

/* ---------- 3. SIMULYATSIYA: A+ va DOYSE ajratildi (24-poll, 24) ---------- */
simSetup=_ss3;if(SMF==='aplus')SMF=OPENF[0]||'jh';
apTabs=()=>'';
const _ap4=V.aplus;V.aplus=a=>a?.[1]==='sim'?`<div class="v3 kz3">${sh3('A+ · simulyatsiya','Milliy sertifikat formatida','Variant, Blits yoki kunlik test. Natija A+ profilingizga yoziladi.')}${apSim4()}</div>`:_ap4(a);

/* ---------- 4. BOSH (kirgan): vaqtga mos salom + bitta «joriy doyse» kartasi (Mini App yo'li) ---------- */
const hello4=()=>{const h=new Date().getHours();return h<5?'Xayrli tun':h<11?'Xayrli tong':h<17?'Xayrli kun':'Xayrli kech'};
function cur4(){const p=autoPick(),t=p?.[0]||nextTopic();if(!t)return '';const [d,n]=tpProg(t),fn=(STATS.fans||[]).find(f=>f.id===t.fan)?.n||'',i=TP.filter(x=>x.fan===t.fan).indexOf(t)+1;
 const why=p?.[1]==='Navbatdagi mavzu'?'Navbatdagi doyse':p?.[1]||'Navbatdagi doyse';
 return `<a class="yo4 rv2" href="#/darslar/m/${t.k}" style="--c:${fanColor(t.fan)}"><span class="fd4"><b>${i||'•'}</b></span>`+
  `<span class="yx4"><small>${esc(fn)} · ${esc(why)}</small><b>${esc(t.title)}</b><span class="st4" aria-label="${d} / ${n} mashq bajarildi">${Array.from({length:n},(_,j)=>`<i class="${j<d?'on':''}"></i>`).join('')}<em>${d} / ${n}</em></span></span>`+
  `<span class="bn3 bp3">${d?'Davom etish':'Boshlash'}${ic2(I3.go,16)}</span></a>`}
dash2=()=>{const fn=esc((ME.name||'').split(' ')[0]),s=ME.ob?.sana,dl=s?Math.ceil((new Date(`${s}T00:00:00`)-Date.now())/864e5):-1;
 return `<section class="db2 db4"><div class="dg4 rv2"><span class="k3">${hello4()}${fn?`, ${fn}`:''}</span><h1>Bugun qaysi ishni yopamiz?</h1>`+
  `${MEOK?`<div class="ch4"><span>🔥 ${ME.streak||0} kun</span><span>${fmt2(ME.xp)} XP</span>${dl>=0?`<span>Imtihongacha ${dl} kun</span>`:''}</div>`:''}</div>${cur4()}`+
  `<div class="cg4 rv2"><div class="cd4 jn4"><span>${ic2(I3.sem,22)}</span><b>Seminarga qo‘shilish</b><small>Ustoz doskadagi kodni kiriting</small>${joinBox()}</div>`+
  `${card4('#/talaba',I3.fan,`${OPENF.length} ta fan ochiq`,'Mavzular, mashqlar, kazuslar')}${card4('#/imtihon',I3.tm,'Fan imtihoni','50 savol, 60 daqiqa, baho oxirida')}</div></section>`};

/* ---------- 5. PROFIL: Mini App tuzilmasi. Admin — faqat avatar menyusida (22–23) ---------- */
ptabs19=k=>k==='admin'?'':`<div class="stabs" role="tablist"><button role="tab" data-go="#/profil" aria-selected="${k==='profil'}">Men</button><button role="tab" data-go="#/reyting" aria-selected="${k==='reyting'}">Reyting</button></div>`;
const row4=(u,h,s,x)=>`<a class="pr4r" href="${u}"${/^https/.test(u)?' target="_blank" rel="noopener"':''}><span><b>${h}</b>${s?`<small>${s}</small>`:''}</span>${x||ic2(I3.go,16)}</a>`;
function pf4(){if(!WHO&&!V._wl8){V._wl8=1;whoLoad()}if(typeof apLoad==='function'&&!AP)apLoad();
 const r=rankOf(ME.xp||0),i=RANKS.indexOf(r),nx=RANKS[i+1],pc=nx?Math.round(((ME.xp||0)-r[3])/(nx[3]-r[3])*100):100;
 const role=WHO?.admin?'Admin':ME.staff?'Ustoz':'Talaba',R=Object.keys(MYRES).map(id=>[BY[id],MYRES[id]]).filter(x=>x[0]),F=fans7();   // 14.11: fan tanlash yo'q — hamma ochiq fan
 let h=`<section class="pf4"><span class="pa4">${esc(((ME.name||'D').trim()[0]||'D').toUpperCase())}</span><div><h1>${esc(ME.name||'Foydalanuvchi')}</h1><p>${role}${AP?.profile_no?` · ID ${hjno(AP.profile_no)}`:''}${ME.premium?' · <b>Premium</b>':''}</p></div></section>`;
 h+=`<div class="kp4"><div><b>${r[2]} ${esc(r[1])}</b><small>unvon</small></div><div><b>🔥 ${ME.streak||0}</b><small>seriya</small></div><div><b>${fmt2(ME.xp||0)}</b><small>XP</small></div></div>`+
  `${nx?`<div class="nx4"><i style="width:${pc}%"></i></div><p class="nt3">Keyingi unvon «${esc(nx[1])}»: yana ${fmt2(nx[3]-(ME.xp||0))} XP</p>`:''}`;
 h+=`<h3 class="sl4">Fanlar</h3><div class="pr4">${F.length?F.map(f=>row4('#/doyse',esc(f.n),`${fanTopics(f.id).length} ta doyse`)).join(''):row4('#/fanlar','Fanlar','Hamma fan ochiq')}</div>`;
 h+=`<h3 class="sl4">Natijalar</h3><div class="pr4">${row4('#/reyting','Haftalik reyting',ME.place?`${ME.place}-o‘rin`:'Bu hafta to‘plagan XP bo‘yicha')}${R.length?R.slice(0,5).map(([g,m])=>row4(`#/o/${g.id}`,esc(g.title),esc((FANS[g.fan]||[''])[0]),`<em class="sc4">${m.ok}/${m.n}</em>`)).join(''):''}</div>`;
 h+=`<h3 class="sl4">Premium</h3><div class="pr4">${ME.premium?row4(MINI_PREM,'Premium faol','A+ va barcha fanlar ochiq'):row4('#/narx','Bepul tarif','Premium: chuqur o‘qish, to‘liq video, simulyatsiya')}</div>`;
 if(ME.staff)h+=`<h3 class="sl4">Ustoz vositalari</h3><div class="pr4">${row4('#/ustoz','Seminar va sinflar','Doska, pult, jurnal')}${row4('#/creator','Mashqlarim','Yaratish va statistika')}</div>`;
 h+=`<h3 class="sl4">Sozlamalar</h3><div class="pr4"><i data-lg-tg></i>`+
  `${row4('https://t.me/doyse_uz_bot/app','Telegram ilovasi','Profil va natijalar bir xil')}<button class="pr4r px4" data-logout><span><b>Chiqish</b></span></button></div>`;
 return `<div class="v3 kz3 pp4">${h}<p class="nt3 lg4"><a href="/maxfiylik">Maxfiylik siyosati</a> · <a href="/shartlar">Foydalanish shartlari</a> · <button class="lk3b" data-ck4>Cookie sozlamalari</button></p></div>`}
V.profil=()=>guest?loginNeed():ptabs19('profil')+pf4();

/* ---------- 6. MEHMON BOSH: matnlar (ustoz ohangi, DOYSE — huquqiy ta'lim platformasi) ---------- */
promo3=()=>`<a class="pm3" href="#/abituriyent"><b>A+</b><span>Milliy sertifikat: guruhlarga qabul ochiq</span>${ic2(I3.go,15)}</a>`;
hero3=()=>{const N=STATS.n||{};
 return `<section class="hr3"><div class="hx3"><span class="k3 rv2">Huquqiy ta’lim platformasi</span><h1 class="rv2 hd4"><b>DOYSE</b><em>huquqni haqiqiy ishlarda o‘rgatadi</em></h1>`+
  `<p class="ld3 rv2">Abituriyent sertifikatga, talaba seminarga, ustoz darsga, yurist yangi sohaga shu yerda tayyorlanadi. Har savol tagida kodeks moddasi.</p>`+
  `<div class="ct3 rv2">${bt3('#/','Bepul boshlash','p',' data-login')}${bt3('#/kazus/zm','Namuna kazus','g')}</div>`+
  `<p class="sp3 rv2">${N.talaba?`<b>${fmt2(N.talaba)}</b> talaba · `:''}${OPENF.length?`<b>${OPENF.length}</b> ochiq fan · `:''}Telegram va saytda 1 profil</p></div>`+
  `<div class="hm3 rv2"><div class="vf3"><video autoplay muted loop playsinline preload="metadata" poster="/sayt/seminar.webp" aria-hidden="true"><source src="${VID2}" type="video/mp4"></video><span class="lv3">● Jonli seminar</span></div>`+
  `<span class="dy3" aria-hidden="true">${XD('salom',150,null,1)}</span></div></section>`};
steps3=()=>{const dz=TP.filter(t=>OPENF.indexOf(t.fan)>=0),mq=dz.reduce((a,t)=>a+t.games.length,0);
 const S=[['01','Vaziyatni o‘qing',`${dz.length} ta doyse`],['02','Javob bering',`${mq} ta mashq`],['03','O‘zingizni sinang','Natija oxirida']];
 return `<section class="sc3">${sh3('Qanday ishlaydi','Har doyse — 3 qadam')}<div class="st3g">${S.map(([n,h,s])=>`<div class="sx3 rv2"><i>${n}</i><h3>${h}</h3><small>${s}</small></div>`).join('')}</div></section>`};
path3=()=>{const P=RL4;
 return `<section class="sc3">${sh3('Bo‘limlar','4 bo‘lim, 1 profilda','Tepadagi menyu bilan istalgan payt almashtirasiz.')}<ol class="pt3 pt4">${P.map(([r,h,u],i)=>`<li class="rv2"><a href="${u}" data-rol3="${r}"><i>${i+1}</i><b>${h}</b></a></li>`).join('')}</ol></section>`};
free3=()=>`<section class="sc3 fr3"><div class="fx3 rv2">${sh3('Ro‘yxatsiz sinang','3 daqiqada 1 kazus yeching','Javobni tanlang. Adashsangiz, Doysecha ishora beradi, siz yana urinasiz.')}<ul class="ck3"><li>${ic2(I3.ok,15)}Har kazusning 1 daqiqalik qisqasi</li><li>${ic2(I3.ok,15)}Har video ma’ruzaning boshi</li><li>${ic2(I3.ok,15)}Mashqlarning bir qismi va duel</li></ul>${bt3('#/kazus','Kazuslar','g')}</div><div class="rv2">${caseHtml()}</div></section>`;
const FT4=[['Kazuslar',I3.case,'Fakt, masala, yechim, qoida. Har birida seminar savollari.','#/kazus'],['Video ma’ruzalar',I3.vid,'Ma’ruza xaritasi: kerakli bobga 1 bosishda.','#/video'],
 ['Notes',I3.doc,'Mavzuning qoidasi, misoli va imtihonda qanday so‘ralishi.','#/konspekt'],['Mashqlar',I3.mq,'11 format, aralash rejim, xatolar tahlili.','#/kashf'],
 ['Fan imtihoni',I3.tm,'Taymer ishlaydi, javoblar oxirida ochiladi.','#/imtihon'],['Jonli seminar',I3.sem,'Ustoz kodini kiriting, jamoa bo‘lib yeching.','#/dars'],
 ['A+ sertifikat',I3.ap,'Guruh, darslar jadvali, haftalik sinov.','#/abituriyent'],['Akademiya',I3.kurs,'AI, IT va shartnoma huquqi kurslari.','#/ekspert']];
feat3=()=>`<section class="sc3">${sh3('Ichkarida nima bor','Hamma vosita 1 joyda')}<div class="fg3">${FT4.map(([h,i,p,u])=>`<a href="${u}" class="fe3 rv2"><span>${ic2(i,22)}</span><b>${h}</b><p>${p}</p></a>`).join('')}</div></section>`;
cta3=()=>`<section class="sc3"><div class="cb3 rv2"><div><h2>Bugungi doyse ochiq</h2><p>1 vaziyat, 1 qaror, 5 daqiqa. Kirish Telegram orqali, 1 bosishda.</p></div>${bt3('#/daraja','Hoziroq boshlash')}<span class="cd3" aria-hidden="true">${XD('golib',120,null,1)}</span></div></section>`;

/* ---------- 7. FOOTER: bitta qator — logo, ©, 5 havola va «Hujjatlar» ochiladigan ro'yxati (uslub: st11.css) ---------- */
foot2=()=>`<footer class="ft4 f11"><a class="brand8" href="#/" aria-label="Doyse"><svg width="26" height="22" viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg><span class="wm18">Doyse</span></a><span class="cp11">© 2026 DOYSE · huquqiy ta’lim platformasi</span>`+
 `<nav aria-label="Pastki menyu">${[['#/narx','Narxlar'],['/ustozlar','Ustozlar uchun'],['/savollar','Savollar'],['https://t.me/doyse_uz_bot','Telegram bot'],['https://t.me/huquq_juraev','Kanal']].map(([u,n])=>`<a href="${u}"${/^https/.test(u)?' target="_blank" rel="noopener"':''}>${n}</a>`).join('')}<details class="dc11"><summary>Hujjatlar</summary><div><a href="/maxfiylik">Maxfiylik</a><a href="/shartlar">Shartlar</a><button data-ck4>Cookie sozlamalari</button></div></details></nav></footer>`;

/* ---------- 8. COOKIE ROZILIGI (19): «Roziman» va «Faqat zarurlari» teng; tanlov dy_ck da. Analitika ulanganda faqat DY_CK==='all' bo'lsa yuklanadi ---------- */
const ckGet=()=>{try{return localStorage.getItem('dy_ck')}catch{return null}};
function ck4(on){document.querySelector('.ck4')?.remove();if(!on)return;
 document.body.insertAdjacentHTML('beforeend',`<div class="ck4" role="dialog" aria-live="polite" aria-label="Cookie roziligi"><p><b>Cookie va brauzer xotirasi.</b> <span class="ckl4">Kirish, tema va tanlovlaringizni eslab qolish uchun zarur fayllardan foydalanamiz. Statistika uchun cookie faqat roziligingiz bilan yoqiladi.</span> <a href="/maxfiylik#cookie">Batafsil</a></p>`+
  `<div><button class="bn3 bg3 bs3" data-ckv="min">Faqat zarurlari</button><button class="bn3 bp3 bs3" data-ckv="all">Roziman</button></div></div>`)}
window.DY_CK=ckGet();
document.addEventListener('click',e=>{const v=e.target.closest('[data-ckv]');if(v){try{localStorage.setItem('dy_ck',v.dataset.ckv)}catch{/* yopiq */}window.DY_CK=v.dataset.ckv;ck4(0);return}
 if(e.target.closest('[data-ck4]'))ck4(1)});
if(!ckGet())setTimeout(()=>ck4(1),1200);

/* fanlar bloki matni (ustoz ohangi) */
const _fans4=fans2;fans2=()=>_fans4().replace('<p>Har fanning o‘z savollar banki va mavzulari bor.</p>','');
const _pr4=price3;price3=()=>_pr4().replace('Har rolga — o‘z yo‘li','Bitta Premium, hamma bo‘lim').replace('Bitta Premium: A+ va fanlar birga. Ustozlar bepul. To‘lov Telegram ilovasida, istalgan vaqtda bekor qilinadi.','A+ va barcha fanlar bitta obunada. Ustozlar bepul foydalanadi. To‘lov Telegram ilovasida, bekor qilish 1 bosishda.');

/* 16-poll (5): Narxlar — avatar menyusida (shishadan olindi) */
document.addEventListener('click',e=>{if(!e.target.closest('[data-acc]'))return;setTimeout(()=>{const m=document.querySelector('.acc19m');if(m&&!m.querySelector('[href="#/narx"]'))m.querySelector('a[href="#/profil"]')?.insertAdjacentHTML('afterend','<a role="menuitem" href="#/narx">Narxlar</a>')},0)});
