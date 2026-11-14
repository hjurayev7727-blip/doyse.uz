/* ---------- 10.11 (24-poll 17–20 + 4-poll): Ekspert — Akademiya kurslarini sotish. 3 daraja, 1-modul bepul, obuna yo'q.
   akademiya.js o'zgarmaydi: kurs sahifasidagi darajalar bloki o'rniga sotib olish, yopiq darsni web.ak.dars dan olish. ---------- */
let AKM=null,AKML=0;
function akMe(){if(AKM||AKML||!SES)return;AKML=1;api({a:'web.ak.me',token:SES}).then(r=>{AKM=r.ok?r:{kurslar:{},daraja:null,kutish:[]};AKML=0;if(/^#\/(kurs|akademiya)/.test(location.hash))route()})}
const akOwn=kod=>AKM?.kurslar?.[kod];
/* yopiq dars: sotib olganga POST orqali (edge keshsiz) */
const _akGet3=akGet;akGet=(kod,dars)=>{const x=_akGet3(kod,dars),full=!dars&&x?.kurs?.test_yopiq;if(!full&&(!dars||x?.err!=='lock'))return x;akMe();if(!akOwn(kod))return x;   // test_yopiq — sotib olganga to'liq kurs (yakuniy test bilan)
 const q=akQ(kod,dars);if(!AKW[`p${q}`]){AKW[`p${q}`]=1;api({a:'web.ak.dars',token:SES,kod,dars}).then(r=>{AKD[q]=r;AKW[`p${q}`]=0;if(/^#\/(kurs|akademiya)/.test(location.hash))route()})}return null};
const DR3=[['asosiy','Asosiy'],['optimal','Optimal'],['ekspert','Ekspert']];
function akBuyBlock(kod,c){const own=akOwn(kod),D=AKM?.daraja,wait=AKM?.kutish?.includes(kod);
 if(!c.tayyor)return '';
 if(/Bepul/i.test(c.turi||'')||kod==='kelajak-yuristi')return `<div class="dyx3"><span>${ic2(I3.ok,18)}</span><p><b>Bepul kurs.</b> Barcha darslar ochiq.</p></div>`;
 const head=own?`<div class="dyx3"><span>${ic2(I3.ok,18)}</span><p><b>Kurs ochiq · ${esc(DR3.find(x=>x[0]===own.d)?.[1]||'')}</b> Barcha modullar va yakuniy test.</p></div>`:
  `<p class="nt3">1-modul bepul. To‘liq kurs — darajalardan birini tanlang.${wait?' <b>To‘lovingiz tasdiq kutmoqda.</b>':''}</p>`;
 if(!D&&!guest){akMe();return head}
 const N={asosiy:149000,optimal:249000,ekspert:449000},T={asosiy:'Barcha darslar, testlar va sertifikat',optimal:'Asosiy + amaliy topshiriqlarni ustoz tekshiradi',ekspert:'Optimal + ustoz bilan shaxsiy sessiya'};
 const rk=own?DR3.findIndex(x=>x[0]===own.d):-1;
 return `${head}<div class="pr3 ak3">${DR3.map(([k,n],i)=>{const d=D?.[k]||{narx:N[k],t:T[k]},up=i>rk,diff=own?d.narx-(D?.[own.d]?.narx||N[own.d]):d.narx;
  return `<div class="pc3${k==='optimal'?' hot':''}">${k==='optimal'?'<em>Tavsiya</em>':''}<b>${n}</b><strong>${fmt2(d.narx)} so‘m</strong><small>${esc(d.t)}</small>`+
   `${up?`<button class="bn3 ${k==='optimal'?'bp3':'bg3'}" data-akb="${kod}:${k}" data-aks="${diff}">${own?`Oshirish · +${fmt2(diff)}`:'Sotib olish'}</button>`:'<span class="bn3 bg3 off3">Ochiq</span>'}</div>`}).join('')}</div>`}
/* 12.11 (qaror 26): Optimal — ustoz tekshiruvi, Ekspert — u ham, shaxsiy sessiya ham: so'rov navbati (web.ak.req → admin panel + bot) */
const AKTR=[['tekshiruv','Ustoz tekshiruvi','optimal'],['sessiya','Shaxsiy sessiya','ekspert']],AKST={new:'navbatda',done:'ko‘rib chiqildi'};
function akReqBlock(kod){const own=akOwn(kod),rk=own?DR3.findIndex(x=>x[0]===own.d):-1,T=AKTR.filter(t=>rk>=DR3.findIndex(x=>x[0]===t[2]));if(!T.length)return '';
 const L=(AKG?.r||[]).filter(r=>r.kod===kod);
 return `<div class="ak-box gl"><b>Ustozga so‘rov</b><p class="sub2">Topshiriq havolasi yoki savolingizni yozing — ustoz ko‘rib chiqib, Telegram orqali bog‘lanadi.</p>`+
  `<textarea class="ad2-in" data-akrm rows="4" maxlength="1500" placeholder="Masalan: 2-modul topshirig‘i — havola…"></textarea><div class="acts2" style="margin-top:10px">${T.map(t=>`<button class="pill sm" data-akr="${kod}:${t[0]}">${t[1]}</button>`).join('')}</div>`+
  (L.length?`<ul class="ak-eq" style="margin-top:10px">${L.map(r=>`<li class="gl">${esc(AKTR.find(t=>t[0]===r.tur)?.[1]||r.tur)} · ${dd(r.ts)} · <b>${AKST[r.st]||r.st}</b></li>`).join('')}</ul>`:'')+'</div>'}
document.addEventListener('click',e=>{const b=e.target.closest('[data-akr]');if(!b)return;e.preventDefault();const [kod,tur]=b.dataset.akr.split(':'),matn=document.querySelector('[data-akrm]')?.value||'';
 if(matn.trim().length<10){toast('Kamida 10 ta belgi yozing.');return}b.disabled=true;
 api({a:'web.ak.req',token:SES,kod,tur,matn}).then(r=>{b.disabled=false;const M={daraja:'Bu so‘rov sizning darajangizda yo‘q.',navbat:'Navbatda 3 ta so‘rovingiz bor. Ular ko‘rib chiqilgach yozing.',slow:'Biroz kutib, qayta urinib ko‘ring.'};
  if(!r.ok){toast(M[r.err]||'Yuborilmadi. Qayta urinib ko‘ring.');return}toast('So‘rov yuborildi. Ustoz Telegram orqali bog‘lanadi.');if(AKG){AKG.r=[r.r,...(AKG.r||[])]}route()})});
const _akV3=V.akademiya;V.akademiya=a=>{const h=_akV3(a),kod=a?.[1],ds=a?.[2];akMe();
 const top=`<div class="v3 ah3"><nav class="bc3"><span>Ekspert</span><span>/</span><b>Akademiya — yangi huquq sohalari</b></nav></div>`;
 if(!kod)return top+h;
 if(ds&&!akOwn(kod)&&(ds==='test'?AKD[akQ(kod,'')]?.kurs?.test_yopiq:AKD[akQ(kod,ds)]?.err==='lock'))return `${top}<div class="v3 kz3"><div class="lk3">${ic2(I3.lock,22)}<b>Bu dars — to‘liq kursda</b><p>1-modul bepul. Qolgan modullar, yakuniy test va sertifikat kursni sotib olgach ochiladi.</p>${bt3(`#/kurs/${kod}`,'Darajalarni ko‘rish')}</div></div>`;
 if(ds)return top+h;
 const c=AKD[akQ(kod,'')]?.kurs;if(!c)return top+h;
 const i=h.indexOf('<div class="ak-tfs">'),j=h.indexOf('<div class="hd"><h2>Dastur',i);   // eski darajalar matni o'rniga sotib olish bloki
 return top+(i<0||j<0?h+akBuyBlock(kod,c)+akReqBlock(kod):`${h.slice(0,i)}<section class="ks3 ak3s"><div class="kt3"><h2>Darajalar</h2></div>${akBuyBlock(kod,c)}${akReqBlock(kod)}</section>${h.slice(j)}`)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-akb]');if(!b)return;e.preventDefault();if(guest||!SES){login(true);return}
 const [kod,d]=b.dataset.akb.split(':'),man=AKM?.manual||'';
 mdl(`<h3>To‘lov · ${esc(DR3.find(x=>x[0]===d)?.[1]||d)}</h3><p class="sub2">Summa: <b>${fmt2(+b.dataset.aks)} so‘m</b>. Quyidagi rekvizitga o‘tkazing, so‘ng «To‘lov qildim» ni bosing — ustoz tasdiqlagach kurs ochiladi va Telegram’ga xabar keladi.</p>`+
  `<pre class="mn3">${esc(man||'To‘lov rekvizitlari hozircha ko‘rsatilmagan.')}</pre><label class="yf3"><b>Izoh</b><small>Karta oxirgi 4 raqami yoki to‘lov vaqti</small><input data-akn maxlength="150"></label>`+
  `<div class="acts2" style="margin-top:14px"><button class="ghost" data-x>Yopish</button><button class="pill" data-akok="${kod}:${d}"${man?'':' disabled'}>To‘lov qildim</button></div><p class="sub2" style="margin-top:12px">Yoki kartadan darhol: <button class="bn3 bp3 bs3" data-pmak="${kod}:${d}">Payme orqali to‘lash</button></p>`)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-akok]');if(!b)return;const [kod,daraja]=b.dataset.akok.split(':'),note=document.querySelector('[data-akn]')?.value||'';b.disabled=true;
 api({a:'web.ak.buy',token:SES,kod,daraja,note}).then(r=>{const M={owned:'Bu daraja allaqachon ochiq.',method:'To‘lov hozircha qabul qilinmayapti.',slow:'Juda ko‘p urinish. Birozdan keyin.',kurs:'Bu kurs sotuvda emas.'};
  mdl(r.ok?`<h3>Tasdiq kutilmoqda</h3><p class="sub2">${r.dup?'So‘rovingiz avvalroq yuborilgan. ':''}Ustoz to‘lovni tekshirib tasdiqlaydi — kurs ochilgach Telegram’ga xabar keladi.</p><div class="acts2"><button class="pill" data-x>Yaxshi</button></div>`:`<h3>Yuborilmadi</h3><p class="sub2">${M[r.err]||'Xato. Qayta urinib ko‘ring.'}</p><div class="acts2"><button class="pill" data-x>Yopish</button></div>`);
  AKM=null;akMe()})});
