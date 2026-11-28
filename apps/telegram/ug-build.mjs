// 28.11 (DOY-0034): saytdagi 18 o'yin dvigatelini (site/oyin.js pleyeri + dizayn/platforma-v6/oyin12.js) Mini App uchun
// bitta ug-engine.js ga yig'adi. Manba o'zgarmaydi — pleyer saytdagidek; faqat o'yin boshlanganda yuklanadi.
// Pleyer Shadow DOM ichida ishlaydi: saytning global CSS'i (body, *, .op …) Mini App'ga tegmaydi.
import fs from 'node:fs';
import path from 'node:path';

const cut = (s, a, b) => {
  const i = s.indexOf(a);
  const j = b ? s.indexOf(b, i) : s.length;
  if (i < 0 || j < 0) throw new Error('ug-build: manbada topilmadi: ' + (i < 0 ? a : b));
  return s.slice(i, j);
};
// 29.11 (egasi poll): sayt o'yinlarining to'q yashil mavzusi Mini App'ning yorug' krem-sariq ko'rinishiga o'tkaziladi.
const DARKBG = /#(?:030f0d|041512|06110e|06201a|071a16|072019|0a2620|0b231e|0d4136|0e2f28|0e3a31)\b/gi;
// to'q fon uchun tanlangan och matn ranglari yorug' fonda ko'rinmaydi: sariqlari to'q oltinga, qolgani qoraga
const ink = (all, a, hex) => {
  const [r, g, b] = [0, 2, 4].map(i => Number.parseInt(hex.slice(i, i + 2), 16));
  if (0.3 * r + 0.59 * g + 0.11 * b < 150) return all;
  return a + (r - b > 60 ? '#8a6100' : '#111111');
};
export const lighten = css =>
  css
    .replace(/((?:^|[;{\s])color:\s*)#([0-9a-f]{6})\b/gi, ink)
    .replace(/((?:^|[;{\s])color:\s*)var\(--(?:a|gold2)\)/g, '$1#8a6100')
    .replace(/rgba\((?:255,\s*255,\s*255|243,\s*246,\s*241),/g, 'rgba(17, 17, 17,')
    .replace(/rgba\(3,\s*15,\s*13,/g, 'rgba(252, 246, 241,')
    .replace(/(background[^;{}]*?)(#[0-9a-f]{6})/gi, (all, a, c) => (c.match(DARKBG) ? a + '#fcf6f1' : all))
    .replace(/#(?:2bd4a4|2bd4b4)\b/gi, '#ffc800')
    // eski oltin gradient (tugma, karta) o'rniga ilovaning tekis sarig'i
    .replace(/(background[^;{}]*?)linear-gradient\([^;{}]*?#(?:f8ebcb|e6cf97|c9a35c|e2cc98|b9975b)[^;{}]*?\)(?=\s*[;}!])/gi, '$1#ffc800');
export const LIGHT = `
:host{--bg:#fcf6f1;--bg2:#f4eee2;--card:#fff;--card2:#f6f0e3;--gold:#e3a600;--gold2:#111;--txt:#111;--dim:#5f5a50;--line:rgba(17,17,17,.12);--ok:#17703a;--no:#c0392b;--a:#8a6100!important;--mono:'M6 N',system-ui,sans-serif}
.dyb,.dyb *{font-family:'M6 N',system-ui,sans-serif!important}
.dyb,.pl{background:#fcf6f1!important;color:#111}
.pl:before{display:none}
.pt{background:#fcf6f1!important}
.qq,.intro h2,.intro h1{text-shadow:none!important;color:#111!important}
.intro .art{box-shadow:none!important;background:#fff1c2!important;color:#111!important}
.art:before,.art:after{display:none!important}
.op,.p12-lad li,.res{box-shadow:0 8px 20px -14px rgba(90,60,0,.35)}
.op{background:#fff!important;color:#111!important}
.p12-box:not(.open){background:#ffc800!important;color:#111!important;box-shadow:0 8px 20px -14px rgba(90,60,0,.5)!important}
.btn,.go,.intro button{background:#ffc800!important;color:#111!important;border:0!important}
`;

const swap = (s, a, b) => {
  if (s.split(a).length !== 2) throw new Error('ug-build: bir marta uchramadi: ' + a);
  return s.replace(a, () => b);
};

export function buildEngine(web) {
  const read = f => fs.readFileSync(path.join(web, f), 'utf8');
  const oy = read('site/oyin.js');
  const o12 = swap(read('dizayn/platforma-v6/oyin12.js'), '15 bosqich, savollar qiyinlashib boradi.', 'Bosqichma-bosqich, savollar qiyinlashib boradi.');
  const shell = read('dizayn/platforma-v6/shell-src.html');
  const css = lighten(read('site/oyin.css') + '\n' + read('dizayn/platforma-v6/oyin12.css'))
    .replace(/:root/g, ':host')
    .replace(/url\([^)]*\/(?:oyin|sayt)\/[^)]*\)/g, 'none')
    .replace(/(^|[{},]\s*|\*\/\s*)(?:html|body)(?=[\s.{:,[])/gm, '$1.dyb');

  const symbols = ['i-star', 'i-snd', 'i-mute', 'i-play']
    .map(id => (shell.match(new RegExp('<symbol id="' + id + '"[\\s\\S]*?</symbol>')) || [''])[0])
    .join('');
  const markup = '<div class="dyb"><svg width="0" height="0" style="position:absolute">' + symbols + '</svg>' +
    cut(shell, '<div class="pl" id="pl"', '<script');

  const base = cut(oy, 'function el(', 'var FANS=') + cut(oy, 'var I={', 'var SOON=');
  let player = cut(oy, 'var mute=false;', '\n})();');
  player = swap(player, '({quiz:quiz,tasnif:tasnif,xotira:xotira})[g.type]()', '(PLAYERS[g.type]||{quiz:quiz,tasnif:tasnif,xotira:xotira}[g.type])()');
  player = swap(player, "g.items?g.items.length+' savol':g.pairs.length+' juft'", 'PCOUNT(g)');
  player = swap(player, "g.type=='quiz'?'20 soniya'", "g.type=='quiz'?(g.tm||20)+' soniya'");
  player = swap(player, 'var x=it[i],sec=20,', 'var x=it[i],sec=G.tm||20,S0=sec,');
  player = swap(player, "<b>20</b>'", "<b>'+sec+'</b>'");
  player = swap(player, 'C*(1-sec/20)', 'C*(1-sec/S0)');
  player = swap(player, 'G=null;document.onkeydown=null}', 'G=null;document.onkeydown=null;DYX()}');
  player = swap(player, 'function again(){var id=G.id,n=G.n;open({id:id,n:n,type:G.type,fan:G.fan,title:G.title})}', 'function again(){DYAGAIN()}');
  player = swap(player, "var m=$('plm');", "DYHAP(c);var m=$('plm');");

  const styles = css + '\n.dyb{height:100%;margin:0}.art .dyart{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}.art .dyart svg{position:static;width:96px;height:96px}.pl.on{padding-top:env(safe-area-inset-top)}' + LIGHT;

  // har o'yinda yangi Shadow DOM va yangi dvigatel nusxasi — eski taymer/holat qolmaydi
  return `/* yig'ilgan: apps/telegram/ug-build.mjs — qo'lda tahrirlanmaydi */
window.DYUG=(function(){'use strict';
var STYLE=${JSON.stringify(styles)},MARK=${JSON.stringify(markup + '</div>')},NOW=null;
function make(R,HOST,CUR,OPT){
var TOK=1,ME=null,LAST=null,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(i){return R.getElementById(i)}
function api(){return Promise.resolve({})}
function login(){}
function flyCoin(){}
var tt;function toast(m){var t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2400)}
var FANS={u:['O‘yin','#FFC800']},IMG={};
${base}
function art(type){return '<span class="dyart">'+(I[type]||I.quiz)+'</span>'}
function saveRes(x){Promise.resolve(OPT.onResult&&OPT.onResult(x)).catch(function(){return false}).then(function(ok){var s=R.querySelector('.save');if(s){s.textContent='';s.appendChild(el('span','saved',ok?'✓ Natija saqlandi':'Natija saqlanmadi — internetni tekshiring'))}})}
function DYHAP(c){try{var h=window.Telegram&&window.Telegram.WebApp&&window.Telegram.WebApp.HapticFeedback;if(h&&!mute)h.notificationOccurred(c=='ok'?'success':'error')}catch(e){}}
function DYX(){if(NOW===HOST)NOW=null;if(!HOST.isConnected)return;HOST.remove();OPT.onClose&&OPT.onClose()}
function DYAGAIN(){var o=OPT;OPT={};close();dyStart(CUR,o)}
${o12}
${player}
var x=JSON.parse(JSON.stringify(CUR));if(x.set&&x.set.sh!==0&&x.items&&x.type!='tartib')x.items=shuffle(x.items);x.tm=(x.set&&x.set.tm)||0;x.fan='u';open(x);
return {close:close,types:Object.keys(PLAYERS)};
}
function dyStart(g,opt){
 stop();
 var host=document.createElement('div');host.id='dyug';host.style.cssText='position:fixed;inset:0;z-index:2147483000';
 var R=host.attachShadow({mode:'open'}),sh=new CSSStyleSheet();sh.replaceSync(STYLE);R.adoptedStyleSheets=[sh];R.innerHTML=MARK;
 document.body.appendChild(host);NOW=host;
 var run=make(R,host,g,opt||{});host.dyClose=run.close;
}
function stop(){if(NOW&&NOW.dyClose){var h=NOW;NOW=null;h.dyClose()}}
return {play:dyStart,stop:stop};
})();
`;
}
