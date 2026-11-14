/* ---------- 10.11 (24-poll, 5–8-savol): Abituriyent = A+ to'liq. A+ logikasi o'zgarmaydi (aplus.js / aplusdars.js → web.aplus proksi);
   bu qatlam: rol sarlavhasi va tablari, simulyatsiyada «A+ Milliy sertifikat» (variantlar, Blits, kunlik test — mavjud data-ap* ishlovchilari). ---------- */
function apTabs(cur){const L=[['#/aplus','A+ dasturi'],['#/aplus/dars','Darslar va guruh'],['#/sim','Simulyatsiya']];
 return `<div class="v3 ah3"><nav class="bc3"><span>Abituriyent</span><span>/</span><b>Huquqshunoslik milliy sertifikati</b></nav><nav class="tl3" aria-label="Abituriyent bo‘limlari">${L.map(([u,n])=>`<a href="${u}"${u===cur?' aria-current="page"':''}>${n}</a>`).join('')}</nav></div>`}
const _ap3=V.aplus;V.aplus=a=>{const h=_ap3(a);if(a?.[1]==='a')return h;return apTabs(a?.[1]==='dars'?'#/aplus/dars':'#/aplus')+h};

/* simulyatsiya: A+ variantlari (sertifikat formati) shu yerda */
function apSim(){if(guest)return `<div class="ye3">${XD('salom',56)}<p>A+ variantlari: rasmiy format, 75 ball, taymer bilan. Natija A+ profilingizga yoziladi.</p><button class="bn3 bp3 bs3" data-login>Variantni boshlaymiz</button></div>`;
 if(!AP){apLoad();const t=setInterval(()=>{if(AP){clearInterval(t);if(/^#\/sim$/.test(location.hash))route()}},400);setTimeout(()=>clearInterval(t),15000);return '<p class="nt3">A+ variantlari yuklanmoqda…</p>'}
 if(AP.err)return `<div class="ye3">${XD('oylayapti',56)}<p>${AP.err==='off'?'A+ bo‘limi ulanmoqda.':'A+ bilan bog‘lanib bo‘lmadi.'} Hozircha A+ ilovasida ishlang.</p></div>`;
 return `<div class="pr3 sp3g">${(AP.variants||[]).map(v=>{const lock=!v.is_free&&!AP.premium;return `<button class="pc3 sx3b" ${lock?'data-aplock':`data-apvar="${v.number}"`}><b>${esc(v.title||`${v.number}-variant`)}</b><strong>Rasmiy format</strong><small>${lock?'Premium':'Ball 75 dan · taymer'}</small>${lock?ic2(I3.lock,16):''}</button>`}).join('')}</div>`+
  `<div class="ct3"><button class="bn3 bg3" data-apgo="blitz.start">Blits · 10 savol</button><button class="bn3 bg3" data-apgo="daily.start">Kunlik test</button><a class="bn3 bg3" href="#/aplus">A+ natijalarim${ic2(I3.go,15)}</a></div>`}
const _ss3=simSetup;simSetup=()=>{const h=_ss3();
 const chip=`<button data-smf="aplus" aria-pressed="${SMF==='aplus'}">A+ Milliy sertifikat</button>`;
 const out=h.replace('<div class="fch3">',`<div class="fch3">${chip}`);
 if(SMF!=='aplus')return out;
 const i=out.indexOf('<h3 class="sl3">Format</h3>'),j=out.indexOf('<p class="nt3">',i);   // A+ tanlanganda DOYSE formatlari o'rniga A+ variantlari
 return i<0||j<0?out:`${out.slice(0,i)}<h3 class="sl3">A+ variantlari</h3>${apSim()}${out.slice(j)}`};
