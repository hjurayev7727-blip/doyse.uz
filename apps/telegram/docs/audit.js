async () => {
 const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
 const solid=e=>{while(e){const cs=getComputedStyle(e);if(cs.backgroundImage!=='none')return null;const c=cs.backgroundColor;if(c&&!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(c))return c;e=e.parentElement}return getComputedStyle(document.body).backgroundColor};
 const out={};
 for(const t of [0,1,2,3,4]){document.querySelector('nav [data-tab="'+t+'"]').click();await new Promise(r=>setTimeout(r,700));
  const small={},lowc=new Set(),tap=new Set(),nolab=new Set();
  for(const e of document.querySelectorAll('#m6 *')){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||e.closest('[hidden]'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;
   const txt=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');
   if(txt){const fs=Math.round(parseFloat(cs.fontSize));if(fs<15)small[fs]=(small[fs]||0)+1;
    const bg=solid(e);if(bg&&cs.webkitTextFillColor!=='rgba(0, 0, 0, 0)'&&!/rgba\(\d+, \d+, \d+, 0\)/.test(cs.color)){const L1=lum(cs.color),L2=lum(bg);const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05),big=fs>=24||(fs>=19&&+cs.fontWeight>=700);if(cr<(big?3:4.5))lowc.add(txt.slice(0,22)+' '+fs+'px '+cr.toFixed(1))}}
   if(e.matches('button,a,input,label[for],[data-a]')&&!e.matches('.heat i')){if(r.height<44||r.width<44)tap.add((e.textContent.trim().slice(0,14)||e.getAttribute('aria-label')||e.className)+' '+Math.round(r.width)+'x'+Math.round(r.height));
    if(e.matches('button')&&!e.textContent.trim()&&!e.getAttribute('aria-label'))nolab.add(e.className+'|'+e.dataset.a)}}
  out[t]={small,lowc:[...lowc].slice(0,10),tap:[...tap].slice(0,10),nolab:[...nolab]}}
 return out }
