/* 17.11 xavfsizlik: inline onclick="…" o'rniga data-act="…" + bitta tinglovchi — script-src 'unsafe-inline'siz CSP.
   Atributlar: data-act (click), data-act-in (input), data-act-ch (change), data-act-enter (keydown Enter), data-act-pd (pointerdown), data-act-tg (toggle).
   Qiymat grammatikasi (eval yo'q): fn(arg,…);fn2(…) — arg: son, 'satr', true/false/null, this, event, this.value, this.checked, this.parentNode, this.dataset.X.
   Faqat sahifaning o'z funksiyalari chaqiriladi (brauzerning native funksiyalari — fetch, open, eval va h.k. — yo'q). */
(function () {
  const ARG = { true: true, false: false, null: null };
  function parse(s) {
    const out = [];
    let i = 0;
    const n = s.length,
      ws = () => {
        while (i < n && /\s/.test(s[i])) i++;
      },
      err = m => {
        throw new Error(m + ' @' + i + ': ' + s);
      };
    while (true) {
      ws();
      if (i >= n) break;
      const m = /^[A-Za-z_$][\w$]*/.exec(s.slice(i));
      if (!m) err('nom');
      const name = m[0];
      i += name.length;
      ws();
      if (s[i] !== '(') err('(');
      i++;
      const args = [];
      ws();
      while (s[i] !== ')') {
        ws();
        let a;
        const c = s[i];
        if (c === "'" || c === '"') {
          let v = '';
          i++;
          while (i < n && s[i] !== c) {
            if (s[i] === '\\') {
              i++;
              const e = s[i];
              v += e === 'n' ? '\n' : e === 't' ? '\t' : e;
            } else v += s[i];
            i++;
          }
          if (s[i] !== c) err('satr');
          i++;
          a = { v };
        } else {
          const t = /^(-?\d+(\.\d+)?(e-?\d+)?|[A-Za-z_$][\w$.]*)/.exec(s.slice(i));
          if (!t) err('arg');
          i += t[0].length;
          const w = t[0];
          if (/^-?\d/.test(w)) a = { v: +w };
          else if (w in ARG) a = { v: ARG[w] };
          else if (
            w === 'this' ||
            w === 'event' ||
            w === 'this.value' ||
            w === 'this.checked' ||
            w === 'this.parentNode' ||
            /^this\.dataset\.\w+$/.test(w)
          )
            a = { r: w };
          else err('arg ' + w);
        }
        args.push(a);
        ws();
        if (s[i] === ',') i++;
        else if (s[i] !== ')') err(',');
      }
      i++;
      out.push([name, args]);
      ws();
      if (s[i] === ';') i++;
      else if (i < n) err(';');
    }
    return out;
  }
  const C = new Map();
  function run(el, attr, e) {
    const s = el.getAttribute(attr);
    if (!s) return;
    let p = C.get(s);
    if (!p) {
      try {
        p = parse(s);
      } catch (x) {
        console.error('act:', x.message);
        return;
      }
      C.set(s, p);
    }
    for (const [name, args] of p) {
      const f = window[name];
      if (typeof f !== 'function' || /\[native code\]/.test(Function.prototype.toString.call(f))) {
        console.error("act: funksiya yo'q — " + name);
        return;
      }
      f.apply(
        el,
        args.map(a =>
          'v' in a
            ? a.v
            : a.r === 'this'
              ? el
              : a.r === 'event'
                ? e
                : a.r === 'this.value'
                  ? el.value
                  : a.r === 'this.checked'
                    ? el.checked
                    : a.r === 'this.parentNode'
                      ? el.parentNode
                      : el.dataset[a.r.slice(13)],
        ),
      );
    }
  }
  function on(type, attr, cap, test) {
    document.addEventListener(
      type,
      e => {
        if (test && !test(e)) return;
        let el = e.target && e.target.closest ? e.target.closest('[' + attr + ']') : null;
        while (el) {
          run(el, attr, e);
          if (e.cancelBubble) break;
          el = el.parentElement && el.parentElement.closest('[' + attr + ']');
        }
      },
      cap,
    );
  }
  on('click', 'data-act');
  on('input', 'data-act-in');
  on('change', 'data-act-ch');
  on('pointerdown', 'data-act-pd');
  on('keydown', 'data-act-enter', false, e => e.key === 'Enter');
  on('toggle', 'data-act-tg', true);
  window.actParse = parse; // test uchun
})();
