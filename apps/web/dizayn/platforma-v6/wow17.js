/* ---------- 17.11 (WOW tahlili: 16-poll + «mayda matn» tuzatishi, docs/WOW-TAHLIL-1711.md): mehmon Boshi — «har rolning o'z qog'ozi».
   Manba: tasdiqlangan namuna docs/maket/wow-v2. Kirgan foydalanuvchiga avvalgi Bosh (st12) qoladi.
   Shadow DOM: namuna sinflari (.card, .sheet, .stage, .ghost…) sayt CSS'i bilan to'qnashmasin. Shriftlar — wow17.css. ---------- */
const W17I = n => `url(/sayt/wow/${n}.webp?v=${IMH})`;
const W17CSS = () => `
:host{--paper:#FBF8F0;--sheet:#FFFEFA;--manila:#EFD9A0;--manila-d:#DCC384;--ink:#111;--ink2:#57534A;--rule:#E2D9C3;--y:#F5B400;--red:#E0001B;--ok:#0B8F5F;
 --f:Dg17,system-ui,sans-serif;--doc:"Times New Roman",Times,Georgia,serif;--it:Ds17,"Times New Roman",serif;--hand:Dh17,"Bradley Hand",cursive;
 --spring:cubic-bezier(.3,1.6,.5,1);--lift:0 1px 0 rgba(17,17,17,.07),0 14px 22px -14px rgba(70,45,0,.42);
 --d1:${W17I('d-abituriyent')};--d2:${W17I('d-talaba')};--d3:${W17I('d-ekspert')};--d4:${W17I('d-ustoz')};
 --mk-y:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'%3E%3Cpath d='M2 8C40 3 120 7 198 4L199 33C150 38 60 34 1 37Z' fill='%23F5B400'/%3E%3C/svg%3E");
 --pen-red:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 14' preserveAspectRatio='none'%3E%3Cpath d='M2 8C30 2 52 12 82 6S142 3 198 8' fill='none' stroke='%23E0001B' stroke-width='3.4' stroke-linecap='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E");
 --ink-line:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 14' preserveAspectRatio='none'%3E%3Cpath d='M1 4C60 3 140 5 199 3M3 11C70 10 150 12 197 10' fill='none' stroke='%23111' stroke-width='2.4' stroke-linecap='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E");
 display:block;color-scheme:light}
*{box-sizing:border-box;margin:0}
.pg{position:relative;isolation:isolate;background:var(--paper);color:var(--ink);font:450 1.0625rem/1.55 var(--f);-webkit-font-smoothing:antialiased;overflow-x:clip}
.pg::before{content:"";position:absolute;inset:0;z-index:90;pointer-events:none;opacity:.055;
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E")}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:inherit}
ul,ol{list-style:none;padding:0}
img{display:block;max-width:100%}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:6px}
.wrap{width:min(100% - 64px,75rem);margin-inline:auto}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.hand{font:700 1.5rem/1.08 var(--hand);color:#25211a}
.d{background:center bottom/contain no-repeat}
.d1{background-image:var(--d1)}.d2{background-image:var(--d2)}.d3{background-image:var(--d3)}.d4{background-image:var(--d4)}
.brand{display:flex;align-items:center;gap:9px;font:700 1.1875rem/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em}

.btn{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;min-height:54px;padding:0 30px;border-radius:999px;background:var(--ink);color:#fff;
 font:700 1.0938rem/1 var(--f);font-stretch:88%;transition:transform .22s var(--spring),background .15s}
.btn:hover{transform:translateY(-2px)}
.btn:active{transform:scale(.97)}
.btn-y{background:var(--y);color:var(--ink)}
.act{display:flex;align-items:center;gap:16px;flex-wrap:wrap}

.hero{padding-top:clamp(16px,3.4vh,44px)}
${HSCSS17('.hero')}
.hero .hero-top{display:none}   /* namuna: sarlavha → qidiruv → 4 qahramon; matn SEO uchun DOMda qoladi */
h1{font:800 clamp(2.9rem,min(8.3vw,15.4vh),7.1rem)/.89 var(--f);font-stretch:75%;letter-spacing:-.02em}
h1 em{font:italic 400 1.05em/.9 var(--it);letter-spacing:-.022em;padding:0 .1em 0 .04em;margin-left:-.04em;
 background:var(--mk-y) no-repeat 0 72%/100% 60%;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.hero-top{display:grid;grid-template-columns:minmax(0,35rem) auto 1fr;align-items:center;gap:clamp(20px,3vw,48px);margin-top:clamp(14px,2.6vh,28px)}
.hero .lead{max-width:35rem;font-size:1.25rem;line-height:1.45;color:var(--ink2)}
.hero .act{justify-content:flex-end}
.note{position:relative;width:11.5rem;margin-left:-1.25rem;padding:14px 16px 18px;background:#FFE680;transform:rotate(3.5deg);box-shadow:2px 12px 14px -9px rgba(70,45,0,.5)}
.note::before{content:"";position:absolute;left:50%;top:-11px;width:74px;height:22px;margin-left:-37px;background:rgba(255,255,255,.55);box-shadow:0 1px 1px rgba(0,0,0,.08);transform:rotate(-3deg)}
.note svg{position:absolute;left:14px;bottom:-62px;width:92px;height:70px;overflow:visible}
.lineup{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:clamp(6px,1.6vh,20px);border-bottom:1.5px solid var(--ink)}
.who{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;text-align:center}
.who .d{width:min(100%,clamp(9.5rem,27.5vh,17rem));aspect-ratio:620/600;transform-origin:50% 100%;transition:transform .4s var(--spring);
 animation:pop .7s var(--spring) backwards;animation-delay:calc(var(--k)*95ms + 120ms)}
@keyframes pop{from{transform:translateY(34%) scale(.88)}}
.who:hover .d,.who:focus-visible .d{transform:translateY(-12px) rotate(-3deg)}
.who .tab{position:relative;z-index:1;flex:1;width:min(88%,15rem);margin:-12px 0 -1.5px;padding:15px 8px 16px;background:var(--manila);border:1.5px solid var(--ink);border-bottom-color:var(--manila);
 border-radius:14px 14px 0 0;transition:background .15s,border-color .15s}
.who:hover .tab,.who:focus-visible .tab{background:var(--y);border-bottom-color:var(--y)}
.who b{display:block;font:800 1.5625rem/1 var(--f);font-stretch:75%;letter-spacing:-.012em}

.story{position:relative}
.story .wrap{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(32px,6.5vw,104px);align-items:start}
.stage{position:sticky;top:var(--top,0px);height:calc(100vh - var(--top,0px));display:flex;align-items:center;justify-content:flex-start;z-index:1}
.ghost{position:absolute;left:-.05em;top:5vh;z-index:-1;pointer-events:none;white-space:nowrap;
 font:italic 400 clamp(7rem,15.5vw,15.5rem)/.8 var(--it);letter-spacing:-.03em;color:rgba(17,17,17,.06)}
.ghost span{position:absolute;left:0;top:0;opacity:0;transform:translateY(.1em);transition:opacity .45s,transform .6s cubic-bezier(.2,.8,.2,1)}
.ghost span.on{opacity:1;transform:none}
.file{position:relative;width:min(100%,27rem)}
.idx{display:flex;gap:4px;padding:0 14px}
.idx a{flex:1;padding:10px 2px 14px;text-align:center;font:700 clamp(1rem,1.42vw,1.0625rem)/1 var(--f);font-stretch:78%;background:var(--manila-d);border:1.5px solid var(--ink);border-bottom:0;
 border-radius:10px 10px 0 0;transform:translateY(7px);transition:transform .3s var(--spring),background .2s}
.idx a:hover{transform:translateY(3px)}
.idx a.on{background:var(--y);transform:none}
.folder{position:relative;z-index:1;background:var(--manila);border:1.5px solid var(--ink);border-radius:6px 6px 12px 12px;padding:14px 14px 18px;box-shadow:0 24px 30px -24px rgba(70,45,0,.55)}
.sheets{position:relative;width:100%;aspect-ratio:400/476;max-height:calc(100vh - var(--top,0px) - 117px);min-height:300px}
.dossier{position:absolute;inset:0;padding:18px 22px;background:var(--sheet);border-radius:3px;box-shadow:var(--lift);font-family:var(--doc);
 opacity:0;transform:translate(7%,3%) rotate(5deg);pointer-events:none;transition:opacity .3s,transform .55s cubic-bezier(.2,.9,.25,1)}
.dossier.on{opacity:1;transform:rotate(-1.2deg);pointer-events:auto;z-index:2}
.dossier header{display:flex;justify-content:space-between;align-items:baseline;padding:0 0 7px 30px;border-bottom:1.5px solid var(--ink);font-size:1.125rem;line-height:1.2}
.dossier header b{letter-spacing:.045em}
.photo{position:relative;height:clamp(30%,calc(100% - 11rem),60%);margin:8px 0 6px}
.photo .an{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.photo .d{position:absolute;inset:0 0 2%;z-index:1;transform-origin:50% 100%}
.dossier.on .photo .d{animation:hop .6s var(--spring) .12s backwards}
@keyframes hop{from{transform:translateY(16%) scale(.9) rotate(4deg)}}
.fields{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:1.25rem;line-height:1.28}
.fields dt{font-style:italic;color:#6b6659}
.fields dd{padding-bottom:2px;border-bottom:1px dotted #a39b88;font-weight:700}
.dossier .hand{position:absolute;left:22px;right:118px;bottom:14px;transform:rotate(-2.2deg)}
.seal{position:absolute;right:8px;bottom:6px;width:110px;height:110px;transform:rotate(-13deg)}
.clip{position:absolute;top:-17px;left:18px;z-index:3;width:22px;height:58px;transform:rotate(7deg)}

.scenes{position:relative;z-index:2}
.scene{min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:22px;padding:80px 0;scroll-margin-top:calc(var(--top,0px) - 40px)}
.scene h2{font:800 clamp(2.5rem,4.9vw,4.4rem)/.95 var(--f);font-stretch:75%;letter-spacing:-.03em;text-wrap:balance}
.scene h2 em{font:italic 400 1.07em/1 var(--it);letter-spacing:-.015em;padding:0 .09em 0 .05em}
#abituriyent h2 em,#ustoz h2 em{background:var(--mk-y) no-repeat 0 70%/100% 60%}
#talaba h2 em{background:var(--pen-red) no-repeat 0 100%/100% .24em;padding-bottom:.08em}
#ekspert h2 em{background:var(--ink-line) no-repeat 0 100%/100% .2em;padding-bottom:.1em}
.scene .lead{max-width:33rem;font-size:1.25rem;text-wrap:balance;color:var(--ink2)}
.mob-head{display:none}

.sheet{position:relative;background:var(--sheet);border-radius:3px;box-shadow:var(--lift);font-family:var(--doc);color:var(--ink)}
.sheet > header{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-bottom:9px;border-bottom:1.5px solid var(--ink);font-size:1.125rem;line-height:1.2}
.sheet > header b{letter-spacing:.03em}
.sheet .q{font:700 1.25rem/1.32 var(--doc)}
.stamp{position:absolute;right:-10px;top:-58px;z-index:3;width:150px;height:56px;transform:rotate(-8deg);animation:slam .24s cubic-bezier(.2,.7,.3,1) both;pointer-events:none}
.stamped .q{padding-bottom:58px}
.stamp.ok{color:var(--ok)}.stamp.no{color:var(--red)}
@keyframes slam{0%{transform:rotate(-8deg) scale(2);opacity:0}65%{transform:rotate(-8deg) scale(.93);opacity:1}100%{transform:rotate(-8deg) scale(1)}}
.link{font:700 1.125rem/1 var(--doc);text-decoration:underline;text-underline-offset:3px;padding:8px 0}

.omr{width:min(100%,35rem);padding:26px 30px 24px;transform:rotate(-.8deg);display:grid;gap:14px}
.omr::before,.omr::after,.omr .reg::before,.omr .reg::after{content:"";position:absolute;width:11px;height:11px;background:var(--ink)}
.omr::before{left:9px;top:9px}.omr::after{right:9px;top:9px}.omr .reg::before{left:9px;bottom:9px}.omr .reg::after{right:9px;bottom:9px}
.bubbles{position:relative;display:grid}
.bubbles button{display:grid;grid-template-columns:30px 1fr;align-items:center;gap:14px;width:100%;padding:10px 6px;border-bottom:1px dotted #a39b88;font:400 1.125rem/1.25 var(--doc);transition:background .15s}
.bubbles button:first-child{border-top:1px dotted #a39b88}
.bubbles button:not([disabled]):hover{background:rgba(245,180,0,.2)}
.bubbles i{display:grid;place-items:center;width:30px;height:30px;border:1.5px solid var(--ink);border-radius:50%;font:700 1.0625rem/1 var(--doc);font-style:normal}
.bubbles .pick i{color:transparent;border-color:#2a2a2a;border-radius:47% 53% 50% 50%/52% 48% 52% 48%;
 background:radial-gradient(circle at 42% 40%,#3b3b3b,#1d1d1d 62%,#2e2e2e);animation:fill .3s cubic-bezier(.2,.7,.3,1)}
@keyframes fill{from{transform:scale(.3) rotate(-40deg);opacity:.2}}
.bubbles .key{font-weight:700}
.bubbles .key i{box-shadow:0 0 0 3px var(--sheet),0 0 0 5.5px var(--ok)}
.bubbles .miss{text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px;color:#6b6659}
.after{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;min-height:0}
.sticky{max-width:21rem;padding:12px 14px 14px;background:#FFE680;transform:rotate(-1.4deg);box-shadow:2px 10px 12px -9px rgba(70,45,0,.5);animation:note .4s var(--spring) both}
@keyframes note{from{transform:translateY(10px) rotate(3deg);opacity:0}}

.case{position:relative;width:min(100%,36rem);padding-top:34px}
.case .ft{position:absolute;top:0;height:36px;padding:8px 14px 0;border:1.5px solid var(--ink);border-bottom:0;border-radius:10px 10px 0 0;font:700 1.0625rem/1.1 var(--f);font-stretch:80%;white-space:nowrap}
.case .ft.a{left:0;z-index:2;background:var(--y)}
.case .ft.b{left:8.3rem;background:var(--manila)}
.case-body{position:relative;z-index:1;background:var(--y);border:1.5px solid var(--ink);border-radius:0 12px 12px 12px;padding:16px 16px 18px;box-shadow:0 24px 30px -24px rgba(70,45,0,.55)}
.case .sheet{padding:20px 24px 18px;transform:rotate(.6deg);display:grid;gap:12px}
.case .sheet > header{padding-left:26px}
.opts{position:relative;display:grid;gap:8px}
.opts button{display:grid;grid-template-columns:28px 1fr;align-items:center;gap:12px;width:100%;padding:9px 10px;border:1.5px solid var(--ink);border-radius:3px;font:400 1.125rem/1.25 var(--doc);transition:background .15s,transform .2s var(--spring)}
.opts button:not([disabled]):hover{background:rgba(245,180,0,.22);transform:translateX(4px)}
.opts i{display:grid;place-items:center;width:28px;height:28px;background:var(--ink);color:#fff;font:700 1.0625rem/1 var(--doc);font-style:normal}
.opts .c{border-color:var(--ok);box-shadow:inset 0 0 0 1.5px var(--ok);font-weight:700}.opts .c i{background:var(--ok)}
.opts .w{border-color:var(--red);color:#6b6659;text-decoration:line-through;text-decoration-color:var(--red);text-decoration-thickness:2px}.opts .w i{background:var(--red)}
.opts .dim{opacity:.45}
.shake{animation:shake .36s}
@keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.hint{display:flex;gap:10px;align-items:flex-start;color:var(--red);animation:note .4s var(--spring) both}
.hint .d{flex:none;width:52px;height:50px}
.asos{font:400 1.125rem/1.42 var(--doc);padding-top:10px;border-top:1px dotted #a39b88}

.deck{position:relative;width:min(100%,31rem);aspect-ratio:496/372;margin:6px 0 4px}
.card{position:absolute;left:0;bottom:0;width:84%;padding:10px 10px 0;background:var(--sheet);border-radius:4px;box-shadow:var(--lift);transform-origin:18% 100%;margin:0;
 transform:translate(calc(var(--p)*26px),calc(var(--p)*-13px)) rotate(calc(var(--p)*2.6deg - 2.6deg));z-index:calc(9 - var(--p));opacity:calc(1 - (var(--p) - 2)*.5);
 transition:transform .55s cubic-bezier(.2,.9,.25,1),opacity .4s}
.card.leave{transform:translate(-46%,5%) rotate(-15deg);opacity:0;transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .4s}
.card img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:2px}
.card figcaption{padding:12px 4px 15px;font:700 1.25rem/1.2 var(--f);font-stretch:86%;letter-spacing:-.005em}
.card::before{content:"";position:absolute;left:50%;top:-10px;width:80px;height:22px;margin-left:-40px;background:rgba(245,180,0,.62);transform:rotate(-2.5deg);box-shadow:0 1px 1px rgba(0,0,0,.08)}

.board{position:relative;width:min(100%,40rem);background:#141414;color:#F6F2E7;border-radius:12px;padding:16px 22px 30px;box-shadow:0 26px 30px -24px rgba(0,0,0,.7)}
.board::after{content:"";position:absolute;left:0;right:0;bottom:0;height:12px;border-radius:0 0 12px 12px;
 background:linear-gradient(90deg,transparent 0 62%,#F5B400 62% 68%,transparent 68% 71%,#F6F2E7 71% 75%,transparent 75%) 0 3px/100% 6px no-repeat,#2B2620}
.btabs{display:flex;gap:22px;margin-bottom:16px;border-bottom:1px solid rgba(246,242,231,.16)}
.btabs button{position:relative;padding:4px 0 10px;font:700 1.625rem/1 var(--hand);color:rgba(246,242,231,.5);transition:color .2s}
.btabs button:hover{color:#F6F2E7}
.btabs button[aria-selected="true"]{color:var(--y)}
.btabs button::after{content:"";position:absolute;left:0;bottom:-1.5px;height:3px;width:0;border-radius:2px;background:var(--y)}
.board.run .btabs button[aria-selected="true"]::after{width:100%;transition:width var(--dur,5.2s) linear}
.board.still .btabs button[aria-selected="true"]::after{width:100%}
.board :focus-visible{outline-color:var(--y)}
.bpans{display:grid;grid-template-columns:minmax(0,1fr)}
.bpan{grid-area:1/1;display:grid;visibility:hidden}
.board[data-p="0"] .bpan[data-i="0"],.board[data-p="1"] .bpan[data-i="1"],.board[data-p="2"] .bpan[data-i="2"],.board[data-p="3"] .bpan[data-i="3"]{visibility:visible}
.bq{font:600 1.25rem/1.34 var(--f);margin-bottom:14px;text-wrap:balance}
.bars{display:grid;gap:8px}
.bars li{position:relative;display:flex;justify-content:space-between;gap:10px;padding:9px 12px;border:1px solid rgba(246,242,231,.2);border-radius:8px;font-size:1.125rem;overflow:hidden}
.bars li i{position:absolute;inset:0 auto 0 0;width:0;background:rgba(246,242,231,.14)}
.bars li.ok{border-color:var(--ok)}.bars li.ok i{background:rgba(11,143,95,.55)}
.bars li span,.bars li b{position:relative}
.run .bars li i,.still .bars li i{width:var(--v)}
.run .bars li i{transition:width 1.1s cubic-bezier(.2,.8,.2,1) .35s}
.games{grid-template-columns:repeat(3,1fr);gap:12px;align-content:start}
.games figure{position:relative;margin:0}
.games img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:8px}   /* 17.11: height atributi aspect-ratio'ni bosib, rasm cho'zilardi */
.games figure{cursor:pointer}
.games figcaption{margin-top:6px;font:700 1.125rem/1.1 var(--f);font-stretch:86%}
.run .games figure::after{content:"";position:absolute;inset:-4px -4px auto;aspect-ratio:16/9;border:3px solid var(--y);border-radius:11px;opacity:0;animation:pick 4.8s linear infinite;animation-delay:calc(var(--k)*.8s)}
@keyframes pick{0%,14%{opacity:1}17%,100%{opacity:0}}
.ai{gap:14px;align-content:start}
.prompt{padding:12px 14px;border:1px solid rgba(246,242,231,.28);border-radius:10px;font-size:1.125rem;min-height:3rem}
.prompt span{color:rgba(246,242,231,.6)}
.caret{display:inline-block;width:2px;height:1.1em;margin-left:2px;vertical-align:-.18em;background:var(--y);animation:blink 1s steps(2) infinite}
@keyframes blink{50%{opacity:0}}
.gen{display:grid;gap:8px;counter-reset:g}
.gen li{counter-increment:g;display:grid;grid-template-columns:1.6rem 1fr;gap:6px;padding:9px 12px;background:rgba(246,242,231,.07);border-radius:8px;font-size:1.125rem;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .45s var(--spring)}
.gen li::before{content:counter(g) ".";color:var(--y);font-weight:700}
.gen li.in,.still .gen li{opacity:1;transform:none}
.done{font:700 1.5rem/1.1 var(--hand);color:var(--y);opacity:0;transition:opacity .4s}
.done.in,.still .done{opacity:1}
.jur{gap:12px;align-content:start}
.heat{display:grid;grid-template-columns:minmax(8rem,1.3fr) repeat(5,1fr);gap:5px;font-size:1.125rem;align-items:center}
.heat .th{font:700 1.125rem/1.1 var(--f);font-stretch:80%;color:rgba(246,242,231,.8);text-align:center}
.heat .c{height:32px;border-radius:5px;background:rgba(246,242,231,.1)}
.heat .c.l3{background:var(--y)}.heat .c.l2{background:rgba(245,180,0,.42)}.heat .c.l1{background:var(--red)}
.run .heat .c{animation:cell .45s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--n)*38ms + .2s)}
@keyframes cell{from{transform:scale(.5);opacity:0}}
.legend{display:flex;gap:16px;font-size:1.125rem;color:rgba(246,242,231,.8)}
.legend i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:6px;vertical-align:-1px}

.end{background:var(--ink);color:#fff;margin-top:40px}
.end .wrap{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:32px;padding-top:88px}
.end h2{font:800 clamp(2.75rem,6.4vw,5.6rem)/.92 var(--f);font-stretch:75%;letter-spacing:-.034em}
.end h2 em{font:italic 400 1.06em/1 var(--it);color:var(--y);letter-spacing:-.015em}
.end p{margin:18px 0 26px;font-size:1.25rem;color:rgba(255,255,255,.72)}
.end p span{display:block}
.end .act{padding-bottom:72px}
.end :focus-visible,.foot :focus-visible{outline-color:var(--y)}
.crew{display:flex;align-items:flex-end}
.crew .d{width:clamp(6rem,11vw,9.5rem);aspect-ratio:620/600;margin-left:-18px}
.foot{background:var(--ink);color:rgba(255,255,255,.6);font-size:1.0625rem}
.foot .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px 26px;justify-content:flex-end;padding:20px 0 24px;border-top:1px solid rgba(255,255,255,.14)}
.foot .brand{color:#fff;margin-right:auto}
.foot a:hover{color:#fff}

@media (min-width:901px){.deck{aspect-ratio:496/330}.bars li{padding:6px 12px}.ai{gap:20px}.gen{gap:12px}}
@media (min-width:901px) and (max-width:1000px){.idx{padding:0 6px;gap:2px}}
@media (max-height:460px) and (min-width:901px){.file{transform:scale(.84)}}
@media (max-width:1263px){.note{display:none}.hero-top{grid-template-columns:minmax(0,1fr) auto}}
@media (max-width:900px){
 .wrap{width:min(100% - 32px,40rem)}
 .hero{padding-top:18px}
 h1{font-size:clamp(2.75rem,14vw,4.6rem);line-height:.9}
 h1 br{display:none}
 .hero-top{grid-template-columns:1fr;gap:18px;margin-top:16px}
 .hero .lead{font-size:1.125rem}
 .hero .act .btn{flex:1 1 100%}
 .lineup{margin-top:22px}
 .who .d{width:128%}
 .who .tab{width:96%;padding:10px 1px 11px;margin-top:-6px;border-radius:9px 9px 0 0}
 .who b{font-size:clamp(.875rem,4.45vw,1.125rem)}
 .story .wrap{display:block}
 .stage{display:none}
 .scene{min-height:0;padding:56px 0 8px;gap:18px;position:relative}
 .scene::before{content:attr(data-ghost);position:absolute;right:-10px;top:18px;z-index:-1;font:italic 400 5.4rem/.8 var(--it);letter-spacing:-.03em;color:rgba(17,17,17,.06);white-space:nowrap}
 .mob-head{display:flex;align-items:flex-end;align-self:stretch;gap:10px}
 .mob-head p{flex:1;border-bottom:1.5px solid var(--ink)}
 .mob-head .d{flex:none;width:6.6rem;aspect-ratio:620/600}
 .mob-head b{display:inline-block;padding:5px 12px 6px;background:var(--y);border:1.5px solid var(--ink);border-radius:8px 8px 0 0;margin-bottom:-1.5px;font:800 1.125rem/1 var(--f);font-stretch:78%}
 .scene h2{font-size:clamp(2.35rem,11vw,3.4rem)}
 .scene .lead{font-size:1.125rem}
 .scene .act{align-self:stretch}
 .after{flex-wrap:wrap;justify-content:flex-end}
 .sticky{flex:1 1 100%;max-width:none}
 .link{padding:13px 0}
 .omr,.case .sheet{transform:none}
 .omr{padding:24px 20px 20px}
 .case .ft{font-size:1rem}.case .ft.b{left:7.9rem}
 .case-body{padding:10px 10px 12px}
 .case .sheet{padding:20px 16px 18px}
 .stamp{right:-6px;top:-46px;width:128px;height:48px}
 .stamped .q{padding-bottom:44px}
 .card{width:86%;transform:translate(calc(var(--p)*15px),calc(var(--p)*-10px)) rotate(calc(var(--p)*2.2deg - 2deg))}
 .board{padding:14px 14px 28px}
 .btabs{gap:clamp(8px,3.2vw,12px);flex-wrap:wrap}.btabs button{font-size:clamp(1.25rem,6.4vw,1.5rem);min-height:44px;white-space:nowrap}
 .bq{font-size:1.125rem;margin-bottom:20px}
 .bars{gap:14px}
 .bars li,.games figcaption,.prompt,.gen li{font-size:1.0625rem}
 .heat{grid-template-columns:6rem repeat(3,minmax(0,1fr));gap:4px;font-size:1rem}
 .heat .th{font-size:1rem}
 .heat>:nth-child(6n+5),.heat>:nth-child(6n){display:none}
 .heat .c{height:40px}
 .legend{font-size:1rem;gap:12px}
 .scene .act .btn{flex:1 1 100%}
 .end .wrap{grid-template-columns:1fr;padding-top:56px}
 .end p{font-size:1.125rem}
 .end .act{padding-bottom:28px}
 .end .act .btn{flex:1 1 100%}
 .crew{justify-content:center}.crew .d{width:22%;margin:0}
 .foot{font-size:1rem}
 .foot .wrap{padding-bottom:calc(104px + env(safe-area-inset-bottom));justify-content:flex-start;row-gap:0}
 .foot a{padding:10px 0}
}
@media (max-width:479px){.games{grid-template-columns:repeat(2,1fr)}}
@media (max-width:345px){.prompt{min-height:5rem}}
@media (max-width:319px){.who b{font-size:.75rem}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}`;

const W17LOGO = (w, h) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 58 50" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg>`;
const W17CLIP =
  '<svg class="clip" viewBox="0 0 22 58" fill="none" stroke="#7d828a" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 14v28a5.5 5.5 0 0 0 11 0V11a7.5 7.5 0 0 0-15 0v33"/></svg>';
const W17SEAL = (k, w, fs) =>
  `<svg class="seal" viewBox="0 0 120 120"><g filter="url(#ink)" fill="#E0001B"><circle cx="60" cy="60" r="55" fill="none" stroke="#E0001B" stroke-width="3"/><circle cx="60" cy="60" r="37" fill="none" stroke="#E0001B" stroke-width="1.5"/><path id="sp${k}" d="M14 60a46 46 0 1 1 92 0a46 46 0 1 1-92 0" fill="none"/><text font-family="Times New Roman,serif" font-size="9.4" font-weight="700"><textPath href="#sp${k}" textLength="280" lengthAdjust="spacing">Doyse.uz ★ HUQUQIY TA’LIM PLATFORMASI ★</textPath></text><text x="60" y="58" text-anchor="middle" font-family="Times New Roman,serif" font-size="${fs}" font-weight="700">${w}</text><text x="60" y="72" text-anchor="middle" font-family="Times New Roman,serif" font-size="9">2026</text></g></svg>`;
// [kalit, rol, sahifa, ruh so'z, maqsad, qo'lyozma, muhr shrifti, rasm bezagi]
const W17R = [
  [
    'abituriyent',
    'Abituriyent',
    '#/abituriyent',
    'Sertifikat',
    'Milliy sertifikat',
    'Har kuni ozgina — imtihonda xotirjam.',
    10.4,
    '<svg class="an" viewBox="0 0 360 200" preserveAspectRatio="none"><path d="M46 186C120 178 236 192 318 182" fill="none" stroke="#F5B400" stroke-width="22" stroke-linecap="round" opacity=".85"/></svg>',
  ],
  [
    'talaba',
    'Talaba',
    '#/talaba',
    'Fanlar',
    'Fan imtihonlari',
    'Yodlama. Ishda qo‘lla!',
    12.5,
    '<svg class="an" viewBox="0 0 360 200" preserveAspectRatio="none"><path d="M190 8C292 2 346 54 338 108C330 180 244 198 172 196C84 194 22 158 26 96C30 34 112 4 206 12" fill="none" stroke="#E0001B" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>',
  ],
  [
    'ekspert',
    'Ekspert',
    '#/ekspert',
    'Kurslar',
    'Yangi ko‘nikma',
    'Ertaga ishda kerak bo‘ladi.',
    12.5,
    '<svg class="an" viewBox="0 0 360 200" preserveAspectRatio="none" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"><path d="M40 190C130 187 240 192 322 188" vector-effect="non-scaling-stroke"/><path d="M52 197C140 195 236 198 310 196" vector-effect="non-scaling-stroke"/><path d="M6 26V6h20M354 26V6h-20" vector-effect="non-scaling-stroke"/></svg>',
  ],
  [
    'ustoz',
    'Ustoz',
    '#/ustoz',
    'Studiya',
    'Sehrli dars',
    'Zerikarli dars bekor qilindi.',
    13,
    '<svg class="an" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax meet" fill="#F5B400"><path d="M44 40l5 13 13 5-13 5-5 13-5-13-13-5 13-5zM318 120l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM70 150l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM296 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M40 190C130 184 240 194 322 186" fill="none" stroke="#F5B400" stroke-width="16" stroke-linecap="round" opacity=".85"/></svg>',
  ],
];
const W17DA = [
  'Ryukzakli Doysecha javoblar varaqasi bilan',
  'Ko‘zoynakli Doysecha daftar va marker bilan',
  'Galstukli Doysecha portfel bilan',
  'Sehrgar shlyapali Doysecha ko‘rsatkich bilan',
];
const W17K = [
  ['k-ai-yurist', 'AI bilan xavfsiz va tez ishlashni o‘rganasiz', 'Yurist noutbukda AI yordamchisi bilan ishlamoqda'],
  [
    'k-intellektual-mulk',
    'Brend, kod va kontentni himoya qilasiz',
    'Yurist mijozga tovar belgisi guvohnomasini ko‘rsatmoqda',
  ],
  ['k-sud-yuristi', 'Nizoni sudda yuritishni o‘rganasiz', 'Yurist sud zalida so‘zlamoqda'],
  [
    'k-legal-english-shartnoma',
    'Ingliz tilida shartnoma yozasiz',
    'Yurist ingliz tilidagi shartnomani tahrir qilmoqda',
  ],
  ['k-korporativ-ma', 'M&amp;A bitimini boshidan oxirigacha yuritasiz', 'Ikki tomon bitim bo‘yicha qo‘l berishmoqda'],
  ['k-legal-design', 'Hujjatni tushunarli va chiroyli qilasiz', 'Yurist sodda va tushunarli shartnomani ko‘rsatmoqda'],
];
const W17G = [
  ['g-quiz', 'Viktorina'],
  ['g-mill', 'Millioner'],
  ['g-bal', 'Sharlar'],
  ['g-maze', 'Labirint'],
  ['g-xot', 'Xotira'],
  ['g-plane', 'Samolyot'],
];
const w17img = n => `/sayt/wow/${n}.webp?v=${IMH}`;

// 21.11 (egasi 4-poll): AI ustoz qatori — mehmon va kirgan Boshda bir xil (bugun.js ham ishlatadi); uslubi wow17.css da
const HSCSS17 =
  p => `${p} .hsrch{display:flex;align-items:center;gap:14px;margin:clamp(16px,2.6vh,30px) 0 6px;padding:10px 10px 10px 12px;background:#FBF9F2;border:4px solid #1D1C19;border-radius:999px;box-shadow:0 6px 0 #1D1C19,0 2px 0 #1D1C19 inset}
${p} .hsrch select{appearance:none;-webkit-appearance:none;font-family:inherit;font-weight:800;font-size:1.125rem;line-height:1;padding:16px 46px 16px 22px;border:3px solid #1D1C19;border-radius:999px;background:#F0DC9C url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231D1C19' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 14px center/20px;color:#1D1C19;cursor:pointer;max-width:16rem}
${p} .hsrch>span{color:#F5B400;font-size:1.7rem;line-height:1}
${p} .hsrch input{flex:1;min-width:0;font-family:inherit;font-weight:600;font-size:1.375rem;line-height:1.2;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;color:#1D1C19;padding:10px 4px}
${p} .hsrch input::placeholder{color:#6B675D;opacity:1}
${p} .hsrch button{flex:none;width:60px;height:60px;border:3px solid #1D1C19;border-radius:50%;background:#F5B400;color:#1D1C19;font-family:inherit;font-weight:800;font-size:1.7rem;line-height:1;cursor:pointer;box-shadow:0 4px 0 #1D1C19;transition:transform .12s}
${p} .hsrch button:hover{transform:translateY(-2px)}${p} .hsrch button:active{transform:translateY(3px);box-shadow:0 1px 0 #1D1C19}
${p} .hsrch .hmic{width:48px;height:48px;border:0;box-shadow:none;background:transparent;color:#1D1C19;display:grid;place-items:center}${p} .hsrch .hmic:hover{transform:none;background:#F3EBD2}${p} .hsrch .hmic.on{color:#E5322D;animation:hmicP 1s infinite}@keyframes hmicP{50%{opacity:.45}}
${p} .hsrch .sl9{width:auto;height:auto;max-width:16rem;padding:16px 46px 16px 22px;border-radius:999px;background:#F0DC9C;font-size:1.125rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:none}   /* kirgan Boshda st9.js sel9 native select o'rniga tugma qo'yadi */
${p} .hsrch:focus-within{outline:4px solid #E5322D;outline-offset:4px}
@media (max-width:700px){${p} .hsrch{flex-wrap:wrap;border-radius:28px;gap:10px}${p} .hsrch select{flex:1;max-width:none}${p} .hsrch>span{display:none}${p} .hsrch input{flex-basis:calc(100% - 74px);order:3}${p} .hsrch button{order:4;width:54px;height:54px}${p} .hsrch .sl9~.hmic{order:0}${p} .hsrch .sl9{order:0;flex:1;max-width:none;height:auto;width:auto}}`; // p — '.hero' (mehmon, shadow DOM ichida) yoki '.yx' (kirgan Bosh)
const HSRCH17 = () =>
  `<form class="hsrch" role="search"><select aria-label="Fan">${['Jinoyat huquqi', 'Fuqarolik huquqi', 'Mehnat huquqi', 'Konstitutsiyaviy huquq', 'Maʼmuriy huquq', 'Oila huquqi'].map(x => `<option>${x}</option>`).join('')}</select><span aria-hidden="true">✦</span><input maxlength="480" placeholder="Zaruriy mudofaa chegarasi qachon buziladi?" aria-label="AI ustozga savol" autocomplete="off"><button type="button" class="hmic" data-hmic aria-label="Ovoz bilan so‘rash"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button type="submit" aria-label="Savol berish">→</button></form>`;
const W17HTML = () => `<style>${W17CSS()}</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="ink" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".07 .1" numOctaves="2" seed="9" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.3 0 0 0 2.7" result="k"/><feComposite in="d" in2="k" operator="in"/></filter></defs></svg>
<div class="pg">
<section class="hero" data-i="1"><div class="wrap">
 <h1>Doyse AI — yuristlar uchun<br> <em>ta’lim platformasi</em></h1>
 ${HSRCH17()}
 <div class="hero-top">
  <p class="lead">Abituriyent Milliy sertifikatga, talaba fanlarga tayyorlanadi. Ekspert kurslarda o‘qiydi. Ustoz darsini sehrli qiladi.</p>
  <div class="note hand" aria-hidden="true">Qaysi biri sizsiz?<svg viewBox="0 0 92 70" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M70 2C74 30 52 54 12 60"/><path d="M12 60l14-11M12 60l15 6"/></svg></div>
 </div>
 <nav class="lineup" aria-label="Kim uchun">${W17R.map((r, i) => `<a class="who" href="${r[2]}" data-sc="${r[0]}" style="--k:${i}"><i class="d d${i + 1}" role="img" aria-label="${W17DA[i]}"></i><span class="tab"><b>${r[1]}</b></span></a>`).join('')}</nav>
</div></section>
<section class="story" id="story" data-scene="1"><div class="wrap">
 <div class="stage">
  <div class="ghost" aria-hidden="true">${W17R.map((r, i) => `<span${i ? '' : ' class="on"'} data-of="${i + 1}">${r[3]}</span>`).join('')}</div>
  <div class="file">
   <nav class="idx" aria-label="Rollar">${W17R.map((r, i) => `<a${i ? '' : ' class="on"'} data-of="${i + 1}" href="${r[2]}" data-sc="${r[0]}">${r[1]}</a>`).join('')}</nav>
   <div class="folder" aria-hidden="true"><div class="sheets">${W17R.map((r, i) => `<div class="dossier${i ? '' : ' on'}" data-of="${i + 1}">${W17CLIP}<header><b>SHAXSIY VARAQA</b></header><div class="photo">${r[7]}<i class="d d${i + 1}"></i></div><dl class="fields"><dt>Maqsad</dt><dd>${r[4]}</dd></dl><p class="hand">${r[5]}</p>${W17SEAL(i + 1, r[1].toUpperCase(), r[6])}</div>`).join('')}</div></div>
  </div>
 </div>
 <div class="scenes">
  <article class="scene" id="abituriyent" data-i="1" data-ghost="Sertifikat">
   <div class="mob-head"><i class="d d1" aria-hidden="true"></i><p><b>Abituriyent</b></p></div>
   <h2><span class="vh">Abituriyent uchun: </span>Milliy sertifikatga <em>kunlik reja</em> bilan</h2>
   <div class="sheet omr" id="omr"><span class="reg" aria-hidden="true"></span><header><b>Namuna savol</b></header>
    <p class="q">O‘zbekiston Respublikasi Konstitutsiyasi qachon qabul qilingan?</p>
    <div class="bubbles" role="group" aria-label="Javob variantlari"><button type="button" data-o="0"><i>A</i>1991-yil 31-avgust</button><button type="button" data-o="1"><i>B</i>1992-yil 8-dekabr</button><button type="button" data-o="0"><i>C</i>1995-yil 1-sentabr</button><button type="button" data-o="0"><i>D</i>2000-yil 9-may</button></div>
    <div class="after" id="omr-after" aria-live="polite"></div></div>
   <div class="act"><a class="btn" href="#/abituriyent">Variant yechish</a></div>
  </article>
  <article class="scene" id="talaba" data-i="2" data-ghost="Fanlar">
   <div class="mob-head"><i class="d d2" aria-hidden="true"></i><p><b>Talaba</b></p></div>
   <h2><span class="vh">Talaba uchun: </span>29 fan — har biri <em>kazus</em> orqali</h2>
   <div class="case"><span class="ft a">Jinoyat huquqi</span><span class="ft b" aria-hidden="true">Fuqarolik huquqi</span><div class="case-body"><div class="sheet" id="ish" aria-live="polite"></div></div></div>
   <div class="act"><a class="btn" href="#/talaba">Fanlarni ochish</a></div>
  </article>
  <article class="scene" id="ekspert" data-i="3" data-ghost="Kurslar">
   <div class="mob-head"><i class="d d3" aria-hidden="true"></i><p><b>Ekspert</b></p></div>
   <h2><span class="vh">Ekspert uchun: </span>Amaliyot uchun <em>29 kurs</em></h2>
   <div class="deck" id="deck">${W17K.map(([n, c, a], i) => `<figure class="card" style="--p:${i}"><img src="${w17img(n)}" alt="${a}" width="640" height="360" loading="lazy" decoding="async"><figcaption>${c}</figcaption></figure>`).join('')}</div>
   <div class="act"><a class="btn" href="#/ekspert">Kurslarni ko‘rish</a></div>
  </article>
  <article class="scene" id="ustoz" data-i="4" data-ghost="Studiya">
   <div class="mob-head"><i class="d d4" aria-hidden="true"></i><p><b>Ustoz</b></p></div>
   <h2><span class="vh">Ustoz uchun: </span>Darsingiz <em>sehrli</em> bo‘lsin</h2>
   <div class="board" id="doska" data-p="0">
    <div class="btabs" role="tablist" aria-label="Studiya imkoniyatlari">${['Seminar', 'O‘yinlar', 'AI mashq', 'Jurnal'].map((t, i) => `<button type="button" role="tab" id="bt${i}" aria-controls="bp${i}" aria-selected="${!i}" data-t="${i}">${t}</button>`).join('')}</div>
    <div class="bpans">
     <div class="bpan sem" data-i="0" id="bp0" role="tabpanel" aria-labelledby="bt0"><div><p class="bq">Mastlik holatida jinoyat sodir etish JK 56-moddasi 1-qismining qaysi bandida jazoni og‘irlashtiruvchi holat deb nazarda tutilgan?</p>
      <ul class="bars"><li style="--v:0%"><i></i><span>«a» bandida</span><b>0%</b></li><li class="ok" style="--v:80%"><i></i><span>«o» bandida</span><b>80%</b></li><li style="--v:20%"><i></i><span>«m» bandida</span><b>20%</b></li><li style="--v:0%"><i></i><span>«d» bandida</span><b>0%</b></li></ul></div></div>
     <div class="bpan games" data-i="1" id="bp1" role="tabpanel" aria-labelledby="bt1">${W17G.map(([n, t], i) => `<figure style="--k:${i}" data-w17login role="button" tabindex="0" aria-label="${t} — boshlash uchun kiring"><img src="${w17img(n)}" alt="" width="480" height="270" loading="lazy" decoding="async"><figcaption>${t}</figcaption></figure>`).join('')}</div>
     <div class="bpan ai" data-i="2" id="bp2" role="tabpanel" aria-labelledby="bt2"><p class="prompt"><span>Mavzu:</span> <b id="typ"></b><i class="caret" aria-hidden="true"></i></p>
      <ul class="gen"><li>Jinoyatda ishtirokchilik deganda nima tushuniladi?</li><li>Ishtirokchilarning qanday turlari bor?</li><li>Tashkilotchi bilan dalolatchining farqi nimada?</li></ul>
      <p class="done">Mashq tayyor. Guruhga yuborish mumkin.</p></div>
     <div class="bpan jur" data-i="3" id="bp3" role="tabpanel" aria-labelledby="bt3"><div class="heat" id="heat"></div>
      <p class="legend"><span><i style="background:#F5B400"></i>biladi</span><span><i style="background:rgba(245,180,0,.42)"></i>o‘rtacha</span><span><i style="background:#E0001B"></i>bilmaydi</span></p>
      <p class="done in">Ertaga nimani qayta tushuntirish kerakligi ko‘rinadi.</p></div>
    </div>
   </div>
   <div class="act"><a class="btn" href="#/ustoz">Dars yaratish</a></div>
  </article>
 </div>
</div></section>
<section class="end" data-i="4"><div class="wrap">
 <div><h2>Bugungi doyse <em>ochiq</em></h2><div class="act">${guest ? '<a class="btn btn-y" href="#/" data-w17login>Telegram bilan kirish</a>' : '<a class="btn btn-y" href="#/talaba">Davom etish</a>'}</div></div>
 <div class="crew" aria-hidden="true"><i class="d d1"></i><i class="d d2"></i><i class="d d3"></i><i class="d d4"></i></div>
</div></section>
<footer class="foot"><div class="wrap">
 <a class="brand" href="#/" aria-label="Doyse">${W17LOGO(26, 22)}Doyse</a><span>© 2026 Doyse, huquqiy ta’lim platformasi</span>
 <a href="#/ustoz">Ustozlar uchun</a><a href="#/yordam">Savollar</a><a href="https://t.me/doyse_uz_bot" target="_blank" rel="noopener">Telegram bot</a><a href="https://t.me/huquq_juraev" target="_blank" rel="noopener">Kanal</a><a href="/maxfiylik">Maxfiylik</a><a href="/shartlar">Shartlar</a>
</div></footer>
</div>`;

/* Jinoyat huquqi bankidan haqiqiy savollar (apps/api/src/oyin_data.mjs) */
const W17BANK = [
  {
    q: 'Jinoyatning bir qismi O‘zbekistonda yuz bergan bo‘lsa, u qayerda sodir etilgan deb topiladi?',
    o: ['O‘zbekiston hududida', 'Chet davlatda', 'Ikki davlatda teng', 'Aniqlab bo‘lmaydi'],
    e: 'JK 11-moddasi 2-qismi «g» bandiga ko‘ra bir necha qilmishdan iborat jinoyatning bir qismi O‘zbekistonda yuz bergan bo‘lsa, u shu yerda sodir etilgan.',
  },
  {
    q: 'Aybsiz holda zarar yetkazish qaysi moddada nazarda tutilgan?',
    o: ['JK 24-modda', 'JK 20-modda', 'JK 22-modda', 'JK 23-modda'],
    e: 'Kazus (aybsiz holda zarar yetkazish) JK 24-moddada tartibga solingan.',
  },
  {
    q: 'Retsidivni aniqlash qaysi JK moddasi bilan bog‘liq?',
    o: ['34-modda', '33-modda', '64-modda', '78-modda'],
    e: 'Retsidiv JK 34-moddasida: ilgari uncha og‘ir bo‘lmagan, og‘ir yoki o‘ta og‘ir jinoyat sodir etilganiga qarab belgilanadi.',
  },
];
const w17stamp = ok =>
  `<svg class="stamp ${ok ? 'ok' : 'no'}" viewBox="0 0 150 56" aria-hidden="true"><g filter="url(#ink)" fill="none" stroke="currentColor"><rect x="3" y="3" width="144" height="50" rx="6" stroke-width="3.5"/><rect x="8.5" y="8.5" width="133" height="39" rx="3" stroke-width="1.2"/><text x="75" y="37" text-anchor="middle" font-family="Times New Roman,serif" font-weight="700" font-size="${ok ? 24 : 27}" letter-spacing="2" fill="currentColor" stroke="none">${ok ? 'TO‘G‘RI' : 'XATO'}</text></g></svg>`;
// savol moddani so'rasa, modda ishorasi javobni ochib qo'yadi — unda umumiy ishora
function w17hint(e, q) {
  const m = /(JK|FK|MK|Konstitutsiya)\s*(\d+)-modda\S*(?:\s+(\d+)-qism)?/.exec(e || '');
  return m && !/modda/i.test(q)
    ? `${m[1]} ${m[2]}-modda${m[3] ? `, ${m[3]}-qism` : ''}ni qayta o‘qing.`
    : 'Savol aynan nimani so‘rayapti? Kalit so‘zni toping.';
}

let w17Off = null;
function w17Mount() {
  const host = document.getElementById('w17');
  if (!host || host.shadowRoot) return;
  w17Off?.();
  const R = host.attachShadow({ mode: 'open' }),
    $$ = s => [...R.querySelectorAll(s)],
    RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  R.innerHTML = W17HTML();
  window.dyAI?.bind?.(R); // AI ustoz qatori (yuborish, mikrofon) — gai.js
  const T = [],
    O = []; // taymerlar va kuzatuvchilar — sahifa qayta chizilganda o'chiriladi
  const off = () => {
    T.forEach(t => {
      clearInterval(t);
      clearTimeout(t);
    });
    O.forEach(o => {
      o.disconnect();
    });
  };
  w17Off = off;
  const alive = () => host.isConnected || (off(), false);
  // sayt sarlavhasi yopishib tursa, «Shaxsiy varaqa» uning ostida to'xtaydi
  const tb = document.querySelector('header.tb');
  host.style.setProperty(
    '--top',
    `${tb && /sticky|fixed/.test(getComputedStyle(tb).position) ? tb.offsetHeight : 0}px`,
  );
  heroMeta11();

  /* sahna kuzatuvchisi: varaq, ruh so'z va yorliq almashadi */
  const story = R.getElementById('story'),
    ofs = $$('[data-of]');
  const setScene = i => {
    if (story.dataset.scene === i) return;
    story.dataset.scene = i;
    ofs.forEach(el => {
      el.classList.toggle('on', el.dataset.of === i);
    });
  };
  const so = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (e.isIntersecting) setScene(e.target.dataset.i);
      }),
    { rootMargin: '-45% 0px -45% 0px' },
  );
  $$('.scene,.hero,.end').forEach(s => {
    so.observe(s);
  });
  O.push(so);
  const watch = (el, fn) => {
    const o = new IntersectionObserver(es => fn(es[0].isIntersecting), { threshold: 0.35 });
    o.observe(el);
    O.push(o);
  };

  R.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('figure[data-w17login]')) {
      e.preventDefault();
      if (guest) login(true);
      else location.hash = '#/kashf';
    }
  });
  R.addEventListener('click', e => {
    if (e.target.closest('[data-w17login]')) {
      e.preventDefault();
      if (guest) login(true);
      else location.hash = e.target.closest('figure') ? '#/kashf' : '#/talaba';
      return;
    } // kirgan: o'yin → O'yinlar, «Davom etish» → Fanlar
    const s = e.target.closest('[data-sc]'); // rol yorlig'i — sahifa ichida sahnaga; JS'siz href rol sahifasiga olib boradi
    if (s) {
      e.preventDefault();
      R.getElementById(s.dataset.sc)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    }
  });

  /* 1. Javoblar varaqasi */
  const omr = R.getElementById('omr'),
    oa = R.getElementById('omr-after');
  omr.addEventListener('click', e => {
    if (e.target.closest('[data-reset]')) {
      omr.querySelectorAll('.bubbles button').forEach(b => {
        b.className = '';
        b.disabled = false;
      });
      oa.innerHTML = '';
      omr.classList.remove('stamped');
      omr.querySelector('.stamp')?.remove();
      return;
    }
    const b = e.target.closest('.bubbles button');
    if (!b || b.disabled) return;
    const ok = b.dataset.o === '1';
    omr.querySelectorAll('.bubbles button').forEach(x => {
      x.disabled = true;
      if (x.dataset.o === '1') x.classList.add('key');
    });
    b.classList.add('pick');
    if (!ok) b.classList.add('miss');
    omr.classList.add('stamped');
    omr.querySelector('.bubbles').insertAdjacentHTML('beforeend', w17stamp(ok));
    oa.innerHTML = `<p class="sticky hand">${ok ? 'Barakalla! ' : 'Hechqisi yo‘q. '}8-dekabr — Konstitutsiya kuni. Sanani bayramdan eslab qoling.</p><button type="button" class="link" data-reset>Qaytadan</button>`;
  });

  /* 2. Ish varag'i: birinchi xatoda ishora, keyin «Asos» */
  const ish = R.getElementById('ish');
  let ki = 0,
    K;
  const drawCase = () => {
    const a = K.a,
      ok = a === K.c;
    let h =
      `${W17CLIP}<header><b>ISH № ${K.no}</b></header><p class="q">${esc(K.b.q)}</p><div class="opts" role="group" aria-label="Javob variantlari">` +
      K.o
        .map((o, i) => {
          const cl = a == null ? (i === K.h ? 'w' : '') : i === K.c ? 'c' : i === a ? 'w' : 'dim';
          return `<button type="button" class="${cl}" data-i="${i}"${a != null || i === K.h ? ' disabled' : ''}><i>${'ABCD'[i]}</i>${esc(o)}</button>`;
        })
        .join('') +
      (a != null ? w17stamp(ok) : '') +
      '</div>';
    if (a == null && K.h != null)
      h += `<div class="hint"><i class="d d2" aria-hidden="true"></i><p class="hand" style="color:inherit">Javobni aytmayman. ${esc(w17hint(K.b.e, K.b.q))}</p></div>`;
    if (a != null)
      h += `<p class="asos"><b>Asos.</b> ${esc(K.b.e)}</p><button type="button" class="link" data-next>Yana bir ish</button>`;
    ish.classList.toggle('stamped', a != null);
    ish.innerHTML = h;
  };
  const newCase = () => {
    const b = W17BANK[ki++ % W17BANK.length],
      ix = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    K = { b, o: ix.map(i => b.o[i]), c: ix.indexOf(0), a: null, h: null, no: 100 + Math.floor(Math.random() * 900) };
    drawCase();
  };
  ish.addEventListener('click', e => {
    if (e.target.closest('[data-next]')) {
      newCase();
      return;
    }
    const b = e.target.closest('.opts button');
    if (!b || b.disabled || K.a != null) return;
    const i = +b.dataset.i;
    if (i !== K.c && K.h == null) {
      K.h = i;
      drawCase();
      ish.querySelector('.opts .w')?.classList.add('shake');
      return;
    }
    K.a = i;
    drawCase();
  });
  newCase();

  /* 3. Kurslar dastasi — ko'rinib turgandagina o'zi varaqlanadi */
  const deck = R.getElementById('deck'),
    cards = [...deck.children];
  let dOn = false,
    dHold = false;
  const deal = () => {
    if (!alive() || !dOn || dHold) return;
    const top = cards.find(c => c.style.getPropertyValue('--p') === '0');
    top.classList.add('leave');
    T.push(
      setTimeout(() => {
        cards.forEach(c => {
          const p = +c.style.getPropertyValue('--p');
          c.style.setProperty('--p', p === 0 ? cards.length - 1 : p - 1);
        });
        top.classList.remove('leave');
      }, 430),
    );
  };
  watch(deck, v => {
    dOn = v;
  });
  T.push(setInterval(deal, 2900));
  // 17.11 (egasi 6-poll): o'zi almashadi + surish; bosilganda to'xtaydi (qayta bosish — davom)
  let dx0 = null;
  const dealNow = () => {
    const h = dHold,
      o = dOn;
    dHold = false;
    dOn = true;
    deal();
    dHold = h;
    dOn = o;
  };
  deck.addEventListener('pointerdown', e => {
    dx0 = e.clientX;
  });
  deck.addEventListener('pointerup', e => {
    if (dx0 == null) return;
    const dx = e.clientX - dx0;
    dx0 = null;
    if (Math.abs(dx) > 40) dealNow();
    else dHold = !dHold;
  });
  deck.style.touchAction = 'pan-y';

  /* 4. Doska: 4 yorliq o'zi almashadi; ustiga kelganda yoki fokusda to'xtaydi */
  const board = R.getElementById('doska'),
    tabs = $$('[role=tab]'),
    typ = R.getElementById('typ'),
    TOPIC = 'Jinoyatda ishtirokchilik',
    DUR = 5200;
  let bOn = false,
    bHold = false,
    bT = 0,
    tyT = 0;
  const names = ['Saidova G.', 'Mirzayev O.', 'Islomov Sh.', 'Karimova D.', 'Tursunov J.'],
    th = ['Prinsip', 'Jinoyat', 'Subyekt', 'Ayb', 'Ishtirok'],
    L = [
      [3, 3, 2, 3, 3],
      [3, 2, 2, 1, 3],
      [2, 3, 3, 2, 1],
      [3, 3, 1, 2, 2],
      [2, 1, 3, 3, 2],
    ];
  R.getElementById('heat').innerHTML =
    `<span></span>${th.map(t => `<span class="th">${t}</span>`).join('')}` +
    names
      .map(
        (nm, r) =>
          `<span>${nm}</span>${L[r].map((l, c) => `<span class="c l${l}" style="--n:${r + c}"></span>`).join('')}`,
      )
      .join('');
  const aiPlay = () => {
    clearInterval(tyT);
    const gen = board.querySelectorAll('.gen li'),
      done = board.querySelector('.ai .done');
    gen.forEach(l => {
      l.classList.remove('in');
    });
    done.classList.remove('in');
    if (RM) {
      typ.textContent = TOPIC;
      return;
    }
    let n = 0;
    typ.textContent = '';
    tyT = setInterval(() => {
      typ.textContent = TOPIC.slice(0, ++n);
      if (n < TOPIC.length) return;
      clearInterval(tyT);
      gen.forEach((l, i) => {
        T.push(setTimeout(() => l.classList.add('in'), 350 + i * 420));
      });
      T.push(setTimeout(() => done.classList.add('in'), 350 + gen.length * 420 + 200));
    }, 48);
    T.push(tyT);
  };
  const show = i => {
    board.dataset.p = i;
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', k === i);
    });
    board.classList.remove('run', 'still');
    void board.offsetWidth;
    if (RM || !bOn) {
      board.classList.add('still');
      if (i === 2) typ.textContent = TOPIC;
      return;
    }
    const d = i === 2 ? DUR + 1400 : DUR;
    board.style.setProperty('--dur', `${d}ms`);
    board.classList.add('run');
    if (i === 2) aiPlay();
    clearTimeout(bT);
    bT = setTimeout(next, d);
    T.push(bT);
  };
  function next() {
    if (!alive() || !bOn) return;
    if (bHold) {
      bT = setTimeout(next, 900);
      T.push(bT);
      return;
    }
    show((+board.dataset.p + 1) % 4);
  }
  tabs.forEach(t => {
    t.addEventListener('click', () => show(+t.dataset.t));
  });
  board.addEventListener('pointerenter', () => {
    bHold = true;
  });
  board.addEventListener('pointerleave', () => {
    bHold = false;
  });
  board.addEventListener('focusin', () => {
    bHold = true;
  });
  board.addEventListener('focusout', () => {
    bHold = false;
  });
  watch(board, v => {
    const was = bOn;
    bOn = v;
    if (v && !was) show(+board.dataset.p);
    if (!v) clearTimeout(bT);
  });
  show(0);
}

/* 18.11 (10-poll, 2): Bosh hamma uchun bitta — mehmon Boshi. Kirgan foydalanuvchida faqat tugmalar o'zgaradi («Davom etish»).
   Eski kirgan Boshlar (real.js, bosh2, st3, st5, st12, w18) bu yerdan chaqirilmaydi. */
V.home = a => {
  if (ME.ob?.nw) {
    ME.ob.nw = 0;
    setTimeout(() => {
      location.hash = '#/abituriyent';
    }, 0);
  } // kirish.js dan: A+ foydalanuvchisi birinchi kirishda — Abituriyent bo'limiga
  document.documentElement.classList.add('w17on');
  setTimeout(w17Mount, 0);
  return fioBar14() + '<div class="w17" id="w17"></div>'; // fioBar14: kirgan, ismi tasdiqlanmagan foydalanuvchiga ism qatori (kirish.js)
};
addEventListener('hashchange', () => {
  if (!/^#\/?$/.test(location.hash)) document.documentElement.classList.remove('w17on');
});
