/* Doyse v6 «X — Seminar markazi» (10.10.2026, dizayn/v6f, QARORLAR-TEZLIK-v6 #17–23, 39, 45, 55–58) — umumiy yadro:
   • bitta SVG ikonka to'plami (sprite #i-NOM, Lucide uslubi) + emoji → ikonka almashtirgich (DOM'ga qo'shilgan matn tugunlarida)
   • logo 4 «Jamoa o'yini» (XL.full / XL.small / XL.wm) va Doysecha A «Tergovchi» (XD: 6 kayfiyat, nafas + ko'z qisish)
   • pastdan sheet, tepada toast (2 s), xConfirm/xPrompt (alert/confirm/prompt o'rniga), haptika
   • .lite (reduced-motion / Telegram-Android LOW), fonda (visibilitychange) va ekrandan tashqarida (IntersectionObserver) animatsiya to'xtaydi
   talaba.html, panel.html, shtab.html — har biri o'zi yuklaydi; ekranlar — xt.js (talaba). */
(() => {
  const XI = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    scale:
      '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    flame:
      '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    repeat:
      '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    alert:
      '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    'check-c': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    'x-c': '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    heart:
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    trophy:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0z"/>',
    timer: '<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
    hourglass:
      '<path d="M5 22h14M5 2h14"/><path d="M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
    folder:
      '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    'vol-x': '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    archive:
      '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
    radio:
      '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    fingerprint:
      '<path d="M12 11v3a8 8 0 0 1-1 4"/><path d="M8 13a4 4 0 0 1 8 0v1a12 12 0 0 1-.6 4"/><path d="M5 15a7 7 0 0 1 .6-5.5A7 7 0 0 1 19 13"/><path d="M7.5 4.5A9 9 0 0 1 21 11M3 10a9 9 0 0 1 1.5-3"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    swords:
      '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    crown: '<path d="m2 7 4.5 4L12 4l5.5 7L22 7l-2 12H4z"/>',
    stop: '<path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86z"/><path d="m15 9-6 6M9 9l6 6"/>',
    send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    glasses:
      '<circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0M2.5 13 5 7c.7-1.3 1.4-2 3-2M21.5 13 19 7c-.7-1.3-1.5-2-3-2"/>',
    chart: '<path d="M3 3v18h18M8 17v-6M13 17V7M18 17v-4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.2 10.5 5 2h4l3 6 3-6h4l-3.2 8.5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    sparkles:
      '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4M17 5h4M5 17v4M3 19h4"/>',
    megaphone: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    cap: '<path d="M22 10 12 5 2 10l10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5M22 10v6"/>',
    handshake:
      '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8"/>',
    landmark: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7"/><path d="m12 2 8 5H4z"/>',
    globe:
      '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    scroll:
      '<path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4M10 8h6M10 12h6"/>',
    coins:
      '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
    building:
      '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
    briefcase:
      '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    constitution:
      '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M10 2v8l3-3 3 3V2"/>',
    news: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
    camera:
      '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    board: '<path d="M2 3h20M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3M7 21l5-5 5 5"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h.01M17 21h4v-4"/>',
    play: '<path d="M6 3l14 9-14 9z"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.33 2q2 0 3.67-1.33a1 1 0 0 1 1.6.8v9.53a1 1 0 0 1-.4.8A6 6 0 0 1 16 15c-3 0-5-2-8-2a6 6 0 0 0-4 1.53"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M8 16H3v5"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    printer:
      '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    edit: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.4 2.6a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/>',
    clipboard:
      '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h2l2.7 12.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 1.9-1.6L22 7H5.1"/>',
    stamp:
      '<path d="M5 22h14M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1.5c0-.66-.26-1.3-.73-1.77zM14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13"/>',
    maximize:
      '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    wrench:
      '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    flask: '<path d="M9 3h6M10 3v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9.5V3M7 15h10"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    idcard:
      '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M14 10h4M14 14h4M5 16.5a3 3 0 0 1 6 0"/>',
    gavel: '<path d="m14 13-7.5 7.5a2.12 2.12 0 0 1-3-3L11 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    siren:
      '<path d="M7 18v-6a5 5 0 1 1 10 0v6M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1zM21 12h1M18.5 4.5 18 5M2 12h1M12 2v1M4.93 4.93l.71.71"/>',
    'trend-down': '<path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6"/>',
    eraser:
      '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21zM22 21H7M5 11l9 9"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
    square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
    'sq-check': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    infinity:
      '<path d="M12 12c-2-2.67-4-4-6-4a4 4 0 1 0 0 8c2 0 4-1.33 6-4zm0 0c2 2.67 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.33-6 4z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    'wifi-off':
      '<path d="M12 20h.01M8.5 16.43a5 5 0 0 1 7 0M2 8.82a15 15 0 0 1 4.17-2.65M10.66 5c4.01-.36 8.14.9 11.34 3.76M16.85 11.25a10 10 0 0 1 2.22 1.68M5 13a10 10 0 0 1 5.24-2.76M2 2l20 20"/>',
    'chev-r': '<path d="m9 18 6-6-6-6"/>',
    'chev-l': '<path d="m15 18-6-6 6-6"/>',
    'chev-d': '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    'chev-u': '<path d="m18 15-6-6-6 6"/>',
    cards:
      '<rect x="2" y="6" width="13" height="16" rx="2"/><path d="M8 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M2 14h2M20 14h2"/>',
    puzzle:
      '<path d="M19.4 14.6a2 2 0 1 0 0-2.9L18 11V7a1 1 0 0 0-1-1h-4l.7-1.4a2 2 0 1 0-2.9 0L11.4 6H7a1 1 0 0 0-1 1v4l1.4.7a2 2 0 1 1 0 2.9L6 14v4a1 1 0 0 0 1 1h4l-.7-1.4a2 2 0 1 1 2.9 0L12.6 19H17a1 1 0 0 0 1-1v-4z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    wifi: '<path d="M12 20h.01M2 8.82a15 15 0 0 1 20 0M5 12.86a10 10 0 0 1 14 0M8.5 16.43a5 5 0 0 1 7 0"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    dot: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
    rocket:
      '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    'trend-up': '<path d="m22 7-8.5 8.5-5-5L2 17M16 7h6v6"/>',
    'bell-off':
      '<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7M10.3 21a1.94 1.94 0 0 0 3.4 0M2 2l20 20"/>',
    'stop-sq': '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    's-tri': '<path d="M12 3 22 20H2z" fill="currentColor" stroke="none"/>',
    's-dia': '<path d="M12 2 22 12 12 22 2 12z" fill="currentColor" stroke="none"/>',
    's-cir': '<circle cx="12" cy="12" r="9.5" fill="currentColor" stroke="none"/>',
    's-sq': '<rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" stroke="none"/>',
  };
  window.XI = XI;
  window.IC = (n, c) => '<svg class="ic' + (c ? ' ' + c : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  function sprite() {
    if (document.getElementById('xSprite')) return;
    const d = document.createElement('div');
    d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML =
      '<svg id="xSprite" xmlns="http://www.w3.org/2000/svg"><defs>' +
      Object.entries(XI)
        .map(([k, v]) => '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + v + '</symbol>')
        .join('') +
      '</defs></svg>';
    document.body.prepend(d);
  }

  /* ---------- logo va Doysecha ---------- */
  const EM = '#1A9E89',
    EMD = '#00735F',
    EMDD = '#004A3D',
    EML = '#5FD6C1',
    CO = '#F57A5D',
    INK = '#1D3833',
    CR = '#FFF7EA';
  const FAN = ['#F5B83D', '#12A27A', '#F5C451', '#F28B9C', '#D9D4CB', '#10B981', '#84CC16', '#F97316'];
  const svg = (vb, s, inner, c) =>
    '<svg viewBox="' +
    vb +
    '" width="' +
    s +
    '" height="' +
    s +
    '"' +
    (c ? ' class="' + c + '"' : '') +
    ' aria-hidden="true">' +
    inner +
    '</svg>';
  const XL = {
    FAN, // 15.11 (egasi): logo — saytdagi sariq papka (bosh2.js brand8), rangli chiziqsiz; eski zumrad «jamoa» logosi olib tashlandi
    full: s =>
      '<svg viewBox="0 0 58 50" width="' +
      s +
      '" height="' +
      Math.round((s * 50) / 58) +
      '" aria-hidden="true"><path d="M2 8a6 6 0 0 1 6-6h14l6 6h22a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6z" fill="#F5B400"/><path d="M2 18h54" stroke="#D99A00" stroke-width="3"/></svg>',
    small: s => XL.full(s),
    wm: () => '<span class="xwm"><b>Doyse</b></span>',
  };
  window.XL = XL;
  const S = 'stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
  const sp = (x, y, s, c) =>
    '<path transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    s +
    ')" d="M0-9 2.4-2.4 9 0 2.4 2.4 0 9-2.4 2.4-9 0-2.4-2.4z" fill="' +
    c +
    '" stroke="' +
    INK +
    '" stroke-width="1.5" stroke-linejoin="round"/>';
  const limb = (d, c) =>
    '<path d="' +
    d +
    '" fill="none" stroke="' +
    INK +
    '" stroke-width="9" stroke-linecap="round"/><path d="' +
    d +
    '" fill="none" stroke="' +
    c +
    '" stroke-width="3.6" stroke-linecap="round"/>';
  const hand = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="6.4" fill="' + c + '" ' + S + '/>';
  const gavel = (x, y, r) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    r +
    ')"><rect x="-3" y="-2" width="6" height="30" rx="3" fill="#B7793E" ' +
    S +
    '/><rect x="-14" y="-14" width="28" height="13" rx="4" fill="#8A5A2B" ' +
    S +
    '/><path d="M-14 -10h28" stroke="#C99A62" stroke-width="2"/></g>';
  const loupe = (x, y) =>
    '<path d="M' +
    (x + 9) +
    ' ' +
    (y + 9) +
    'l14 14" stroke="#8A5A2B" stroke-width="7" stroke-linecap="round"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="13" fill="rgba(234,233,231,.35)" stroke="' +
    INK +
    '" stroke-width="3.2"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="10" fill="none" stroke="#C9D3D1" stroke-width="2.6"/>';
  function face(m, cx, cy, o = {}) {
    const L = cx - 16,
      R = cx + 16,
      ey = cy;
    let e,
      b,
      mo,
      fx = '';
    const eyeW = (x, px, py, big) =>
      '<ellipse cx="' +
      x +
      '" cy="' +
      ey +
      '" rx="' +
      (big ? 11 : 8.5) +
      '" ry="' +
      (big ? 12.5 : 10) +
      '" fill="#fff" ' +
      S +
      '/><circle cx="' +
      (x + px) +
      '" cy="' +
      (ey + py) +
      '" r="' +
      (big ? 6 : 4.6) +
      '" fill="' +
      INK +
      '"/><circle cx="' +
      (x + px + 1.6) +
      '" cy="' +
      (ey + py - 1.8) +
      '" r="1.7" fill="#fff"/>';
    const brow = d =>
      '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="4.6" stroke-linecap="round"/>';
    if (m === 'salom') {
      e = eyeW(L, 1, 1) + eyeW(R, 1, 1);
      b = brow('M' + (L - 9) + ' ' + (ey - 15) + 'q9-6 17-1') + brow('M' + (R - 8) + ' ' + (ey - 16) + 'q9-5 17 1');
      mo = '<path d="M' + (cx - 9) + ' ' + (cy + 17) + 'q9 9 18 0" fill="none" ' + S + '/>';
    } else if (m === 'togri') {
      e =
        '<path d="M' +
        (L - 8) +
        ' ' +
        (ey + 2) +
        'q8-10 16 0M' +
        (R - 8) +
        ' ' +
        (ey + 2) +
        'q8-10 16 0" fill="none" stroke="' +
        INK +
        '" stroke-width="4" stroke-linecap="round"/>';
      b = brow('M' + (L - 9) + ' ' + (ey - 17) + 'q9-6 17-2') + brow('M' + (R - 8) + ' ' + (ey - 19) + 'q9-4 17 2');
      mo =
        '<path d="M' +
        (cx - 12) +
        ' ' +
        (cy + 14) +
        'q12 17 24 0z" fill="' +
        INK +
        '" ' +
        S +
        '/><path d="M' +
        (cx - 6) +
        ' ' +
        (cy + 22) +
        'q6 4 12 0" stroke="#FF8A7A" stroke-width="3" stroke-linecap="round"/>';
    } else if (m === 'hechqisi') {
      e = eyeW(L, 0, -2) + eyeW(R, 0, -2);
      b = brow('M' + (L - 10) + ' ' + (ey - 13) + 'l15-6') + brow('M' + (R + 10) + ' ' + (ey - 13) + 'l-15-6');
      mo = '<path d="M' + (cx - 8) + ' ' + (cy + 18) + 'q8 5 16 0" fill="none" ' + S + '/>';
    } else if (m === 'oylayapti') {
      e = eyeW(L, 2, -3) + (o.loupe ? '' : eyeW(R, 2, -3));
      b = brow('M' + (L - 9) + ' ' + (ey - 14) + 'l16 2') + brow('M' + (R - 8) + ' ' + (ey - 20) + 'q9-6 17 0');
      mo = '<path d="M' + (cx - 4) + ' ' + (cy + 19) + 'h11" ' + S + '/>';
    } else if (m === 'hayrat') {
      e = eyeW(L, 0, 0, 1) + eyeW(R, 0, 0, 1);
      b = brow('M' + (L - 10) + ' ' + (ey - 21) + 'q10-7 19-1') + brow('M' + (R - 9) + ' ' + (ey - 22) + 'q10-6 19 1');
      mo = '<ellipse cx="' + cx + '" cy="' + (cy + 20) + '" rx="5.5" ry="7" fill="' + INK + '"/>';
    } else {
      e =
        '<path d="M' +
        (L - 8) +
        ' ' +
        ey +
        'q8-6 16 0" fill="none" stroke="' +
        INK +
        '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M' +
        (R - 8) +
        ' ' +
        ey +
        'q8-6 16 0" fill="none" stroke="' +
        INK +
        '" stroke-width="4" stroke-linecap="round"/>';
      b = brow('M' + (L - 10) + ' ' + (ey - 12) + 'l17 3') + brow('M' + (R + 10) + ' ' + (ey - 12) + 'l-17 3');
      mo =
        '<path d="M' +
        (cx - 12) +
        ' ' +
        (cy + 14) +
        'q12 13 24 0z" fill="' +
        INK +
        '" ' +
        S +
        '/><path d="M' +
        (cx - 10) +
        ' ' +
        (cy + 15) +
        'h20" stroke="#fff" stroke-width="3"/>';
    }
    return (
      b +
      '<g class="xey">' +
      e +
      '</g><ellipse cx="' +
      (L - 6) +
      '" cy="' +
      (cy + 15) +
      '" rx="5.5" ry="3.6" fill="#FF8A7A" opacity=".55"/><ellipse cx="' +
      (R + 6) +
      '" cy="' +
      (cy + 15) +
      '" rx="5.5" ry="3.6" fill="#FF8A7A" opacity=".55"/>' +
      mo
    );
  }
  /* Variant A — Tergovchi papka: qisqich, bo'yin tasmasi + guvohnoma (unvon), qosh, bolg'a/lupa */
  function mA(m, tab = CO) {
    const body = EM,
      shade = '#00917A',
      back = EMD;
    let arms = '',
      fx = '',
      tilt = '',
      front = '';
    const AR = (d, hx, hy) => limb(d, body) + hand(hx, hy, body);
    if (m === 'salom') arms = AR('M22 92q-12 8-12 20', 10, 114) + AR('M118 86q14-6 14-26', 132, 58);
    if (m === 'togri') {
      arms = AR('M22 86Q8 70 12 50', 12, 48) + AR('M118 86q16-16 10-38', 128, 46);
      fx = sp(24, 24, 1, '#FFC94D') + sp(118, 18, 0.8, CO) + sp(70, 8, 0.6, EML);
    }
    if (m === 'hechqisi') {
      tilt = 'rotate(-6 70 92)';
      arms =
        AR('M22 92q-12 8-12 20', 10, 114) +
        AR('M118 92q14 0 16-14', 134, 76) +
        '<path d="M131 70v-8" stroke="' +
        INK +
        '" stroke-width="3.6" stroke-linecap="round"/>';
    }
    if (m === 'oylayapti') {
      arms = AR('M22 92q-12 8-12 20', 10, 114) + AR('M118 96q14-4 4-22', 108, 74);
      front =
        loupe(80, 74) +
        '<circle cx="80" cy="74" r="7.5" fill="' +
        INK +
        '"/><circle cx="82.5" cy="71" r="2.4" fill="#fff"/>';
      fx =
        '<circle cx="122" cy="26" r="4" fill="#fff" ' + S + '/><circle cx="130" cy="13" r="7" fill="#fff" ' + S + '/>';
    }
    if (m === 'hayrat') {
      arms = AR('M22 86Q10 78 12 62', 12, 60) + AR('M118 86q12-8 10-24', 128, 60);
      fx =
        '<path d="M24 36l-7-6M30 26l-3-9M116 36l7-6M110 26l3-9" stroke="' +
        INK +
        '" stroke-width="3" stroke-linecap="round"/>';
    }
    if (m === 'golib') {
      arms = AR('M22 92q-12 8-12 20', 10, 114) + AR('M118 86q16-10 12-32', 130, 52);
      front = gavel(132, 48, -30);
      fx = sp(22, 26, 0.9, '#FFC94D') + sp(100, 10, 0.6, CO);
    }
    const lanyard =
      '<path d="M96 94v-6" stroke="' +
      CO +
      '" stroke-width="3.4" stroke-linecap="round"/><circle cx="96" cy="87" r="2.6" fill="#C9D3D1" ' +
      S +
      '/><g transform="rotate(8 106 104)"><rect x="92" y="93" width="26" height="20" rx="3.5" fill="' +
      CR +
      '" ' +
      S +
      '/><rect x="95.5" y="96.5" width="7.5" height="9" rx="1.5" fill="' +
      CO +
      '"/><path d="M106 98h8M106 103h6M95 109h19" stroke="' +
      INK +
      '" stroke-width="1.8" stroke-linecap="round"/></g>';
    return (
      fx +
      '<g class="xbr"><g transform="' +
      tilt +
      '"><path d="M50 120v9M90 120v9" stroke="' +
      INK +
      '" stroke-width="7" stroke-linecap="round"/><ellipse cx="46" cy="130" rx="8" ry="4" fill="' +
      INK +
      '"/><ellipse cx="94" cy="130" rx="8" ry="4" fill="' +
      INK +
      '"/>' +
      '<path d="M20 50V38a7 7 0 0 1 7-7h18a6 6 0 0 1 5 2.6l5 7.4h56a8 8 0 0 1 8 8v66H20z" fill="' +
      back +
      '" ' +
      S +
      '/><path d="M20 50V38a7 7 0 0 1 7-7h18a6 6 0 0 1 5 2.6l5 7.4" fill="' +
      tab +
      '" ' +
      S +
      '/>' +
      '<rect x="42" y="26" width="60" height="26" rx="3" fill="#fff" ' +
      S +
      '/><path d="M50 34h26M50 41h36" stroke="#B9CFCA" stroke-width="2.4" stroke-linecap="round"/>' +
      arms +
      '<rect x="16" y="46" width="108" height="74" rx="15" fill="' +
      body +
      '" ' +
      S +
      '/><path d="M18 104q52 14 104 0v2a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14z" fill="' +
      shade +
      '"/><rect x="16" y="46" width="108" height="74" rx="15" fill="none" ' +
      S +
      '/>' +
      '<path d="M27 54h60" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/><path d="M104 58l10 3" stroke="' +
      EMDD +
      '" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M62 18h16v12a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill="#C9D3D1" ' +
      S +
      '/><path d="M64 18q6-12 12 0" fill="none" stroke="' +
      INK +
      '" stroke-width="2.6"/>' +
      face(m, 64, 74, { loupe: m === 'oylayapti' }) +
      lanyard +
      '</g></g>' +
      front
    );
  }
  // XD(kayfiyat, o'lcham, yorliq rangi, jonli) — kayfiyatlar: salom, togri, hechqisi, oylayapti, hayrat, golib. Jonli faqat ekrandagi birinchi maskot (#39).
  window.XD = (m, s, tab, live) =>
    '<svg viewBox="-6 -4 152 140" width="' +
    s +
    '" height="' +
    s +
    '" class="xd' +
    (live ? ' live' : '') +
    '" role="img" aria-label="Doysecha">' +
    mA(m || 'salom', tab || CO) +
    '</svg>';

  /* ---------- toast, sheet, tasdiq, haptika ---------- */
  const $x = id => document.getElementById(id);
  window.xHap = k => {
    if (H.classList.contains('lite')) return;
    try {
      const H = window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback;
      if (H && Telegram.WebApp.initData) {
        if (k === 'success' || k === 'error' || k === 'warning') H.notificationOccurred(k);
        else if (k === 'sel') H.selectionChanged();
        else H.impactOccurred(k || 'light');
        return;
      }
    } catch (e) {}
    try {
      navigator.vibrate && navigator.vibrate(k === 'error' ? [50, 40, 50] : k === 'success' ? [20, 30, 20] : 12);
    } catch (e) {}
  };
  const TI = { ok: 'check-c', err: 'x-c', warn: 'alert', net: 'wifi-off', info: 'sparkles' };
  window.xToast = (m, k) => {
    let t = $x('xToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'xToast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    m = String(m == null ? '' : m);
    if (window.T) m = T(m);
    k = k || (/^(✅|✓)/.test(m) ? 'ok' : /^(⚠|❌|Xato|Internet)/.test(m) ? 'warn' : 'info');
    t.className = 'k-' + k;
    t.innerHTML = IC(TI[k] || 'sparkles') + '<span></span>';
    t.lastChild.textContent = m.replace(/^\s*(✅|⚠️?|❌|✓|🎁|⏳)\s*/u, '');
    void t.offsetWidth;
    t.classList.add('on');
    xHap(k === 'ok' ? 'success' : k === 'warn' || k === 'err' ? 'warning' : 'light');
    clearTimeout(xToast.t);
    xToast.t = setTimeout(() => t.classList.remove('on'), Math.max(2000, Math.min(6000, m.length * 55)));
  };
  // pastdan sheet: xSheet(html) → ochiq element; xSheetClose(). Fon bosilsa yopiladi (o:{lock:1} bo'lsa — yo'q)
  window.xSheet = (html, o) => {
    o = o || {};
    let d = $x('xDim'),
      s = $x('xSh');
    if (!d) {
      d = document.createElement('div');
      d.id = 'xDim';
      document.body.appendChild(d);
      s = document.createElement('div');
      s.id = 'xSh';
      s.setAttribute('role', 'dialog');
      s.setAttribute('aria-modal', 'true');
      document.body.appendChild(s);
    }
    d.onclick = () => {
      if (!(xSheet.o || {}).lock) xSheetClose(null);
    };
    xSheet.o = o;
    s.innerHTML = '<div class="gr"></div>' + html;
    clearTimeout(s._t);
    s._t = setTimeout(() => {
      d.classList.add('on');
      s.classList.add('on');
    }, 16);
    return s;
  };
  window.xSheetClose = v => {
    const d = $x('xDim'),
      s = $x('xSh');
    if (s) clearTimeout(s._t);
    if (d) d.classList.remove('on');
    if (s) s.classList.remove('on');
    const f = xSheet.done;
    xSheet.done = null;
    if (f) f(v);
  };
  const xe = s =>
    String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // confirm() o'rniga: await xConfirm('Matn', {ok:'Ha', no:'Bekor', danger:1})
  window.xConfirm = (m, o) =>
    new Promise(r => {
      o = o || {};
      if (xSheet.done) xSheet.done(false);
      m = String(m);
      if (window.T) m = T(m);
      xSheet(
        '<div class="xcf">' +
          (o.ic ? '<span class="xcfi">' + IC(o.ic, 'lg') + '</span>' : '') +
          '<p>' +
          xe(m).replace(/\n/g, '<br>') +
          '</p><div class="xbtns"><button class="xb ghost" data-v="0">' +
          xe(o.no || 'Bekor qilish') +
          '</button><button class="xb' +
          (o.danger ? ' danger' : '') +
          '" data-v="1">' +
          xe(o.ok || 'Tasdiqlash') +
          '</button></div></div>',
      );
      xSheet.done = r;
      $x('xSh')
        .querySelectorAll('[data-v]')
        .forEach(b => {
          b.onclick = () => {
            xHap(b.dataset.v === '1' ? 'medium' : 'light');
            xSheetClose(b.dataset.v === '1');
          };
        });
      xHap('warning');
    });
  // prompt() o'rniga: await xPrompt('Savol', 'qiymat') → matn yoki null
  window.xPrompt = (m, v, o) =>
    new Promise(r => {
      o = o || {};
      if (xSheet.done) xSheet.done(null);
      m = String(m);
      if (window.T) m = T(m);
      xSheet(
        '<div class="xcf"><p>' +
          xe(m).replace(/\n/g, '<br>') +
          '</p><input id="xPin" class="xin" ' +
          (o.type ? 'type="' + o.type + '" ' : '') +
          'value="' +
          xe(v == null ? '' : v) +
          '" autocomplete="off"><div class="xbtns"><button class="xb ghost" data-v="0">Bekor qilish</button><button class="xb" data-v="1">' +
          xe(o.ok || 'Saqlash') +
          '</button></div></div>',
      );
      const i = $x('xPin');
      xSheet.done = r;
      setTimeout(() => {
        try {
          i.focus();
          i.select();
        } catch (e) {}
      }, 300);
      const go = y => {
        const val = i.value;
        xSheet.done = null;
        xSheetClose();
        r(y ? val : null);
      };
      i.onkeydown = e => {
        if (e.key === 'Enter') go(1);
      };
      $x('xSh')
        .querySelectorAll('[data-v]')
        .forEach(b => {
          b.onclick = () => go(b.dataset.v === '1');
        });
    });
  // alert() → toast (uzun matn — sheet). Sinxron alert bloklamas edi, chaqiruvchi kod natija kutmaydi — xavfsiz almashtirish.
  window.alert = m => {
    m = String(m == null ? '' : m);
    if (m.length > 140)
      xSheet(
        '<div class="xcf"><p>' +
          xe(window.T ? T(m) : m).replace(/\n/g, '<br>') +
          '</p><div class="xbtns"><button class="xb" data-x="1">Tushunarli</button></div></div>',
      ),
        ($x('xSh').querySelector('[data-x]').onclick = xSheetClose);
    else xToast(m);
  }; // 17.11 CSP: inline onclick yo'q

  /* ---------- emoji → SVG ikonka (bitta to'plam, IKONKALAR.md) ---------- */
  const EMJ = {
    '🔥': 'flame f-fire',
    '⭐': 'star f-gold fill',
    '★': 'star f-gold fill',
    '☆': 'star',
    '🔒': 'lock',
    '🔐': 'lock',
    '🔓': 'unlock',
    '🔁': 'repeat',
    '🔄': 'refresh',
    '↻': 'refresh',
    '↺': 'refresh',
    '✓': 'check',
    '✔': 'check',
    '✅': 'check-c f-ok',
    '☑': 'sq-check',
    '✗': 'x',
    '✕': 'x',
    '❌': 'x-c f-no',
    '🙅': 'x-c',
    '⚠': 'alert f-warn',
    '⚡': 'zap',
    '💥': 'zap',
    '❤': 'heart f-no fill',
    '🖤': 'heart f-mute',
    '👥': 'users',
    '🧑‍🏫': 'cap',
    '👨‍🏫': 'cap',
    '👤': 'user',
    '🏆': 'trophy',
    '🥇': 'medal f-gold',
    '🥈': 'medal f-silver',
    '🥉': 'medal f-bronze',
    '🏅': 'medal',
    '🎖': 'medal',
    '👑': 'crown f-gold',
    '⏱': 'timer',
    '⏳': 'hourglass',
    '⌛': 'hourglass',
    '⏰': 'clock',
    '📁': 'folder',
    '📂': 'folder',
    '🗂': 'archive',
    '🗃': 'archive',
    '🗳': 'archive',
    '📄': 'file',
    '🧾': 'file',
    '📝': 'edit',
    '📖': 'book',
    '📚': 'book',
    '📘': 'book',
    '📗': 'book',
    '🎯': 'target',
    '🔇': 'vol-x',
    '🔊': 'vol',
    '🔕': 'bell-off',
    '📡': 'radio',
    '👁': 'eye',
    '👀': 'eye',
    '🔎': 'search',
    '🔍': 'search',
    '🔬': 'search',
    '🕳': 'search',
    '🕵': 'fingerprint',
    '📱': 'phone',
    '📲': 'phone',
    '📞': 'phone',
    '🚫': 'ban',
    '⛔': 'stop',
    '⚔': 'swords',
    '🛡': 'shield',
    '⚖': 'scale',
    '🏛': 'landmark',
    '🌐': 'globe',
    '🇺🇿': 'constitution',
    '📜': 'scroll',
    '💰': 'coins',
    '🪙': 'coins',
    '🏠': 'home',
    '👷': 'briefcase',
    '📰': 'news',
    '🔔': 'bell',
    '📤': 'share',
    '📥': 'download',
    '✈': 'send',
    '📨': 'mail',
    '✉': 'mail',
    '💬': 'chat',
    '📸': 'camera',
    '📷': 'camera',
    '🖥': 'monitor',
    '🏫': 'board',
    '💳': 'card',
    '🔳': 'qr',
    '▶': 'play',
    '⏯': 'play',
    '🎬': 'play',
    '⏸': 'pause',
    '⏹': 'stop-sq',
    '🏁': 'flag',
    '🗑': 'trash',
    '🖨': 'printer',
    '⬇': 'download',
    '✏': 'pencil',
    '✍': 'pencil',
    '✎': 'pencil',
    '📋': 'clipboard',
    '💾': 'save',
    '🎲': 'dice',
    '🛒': 'cart',
    '🔏': 'stamp',
    '🔑': 'key',
    '🗝': 'key',
    '⛶': 'maximize',
    '↩': 'undo',
    '⌫': 'undo',
    '🛠': 'wrench',
    '⚙': 'wrench',
    '🎛': 'wrench',
    '🎚': 'wrench',
    '🧮': 'chart',
    '🙋': 'hand',
    '👋': 'hand',
    '✋': 'hand',
    '👆': 'hand',
    '🕊': 'hand',
    '🧪': 'flask',
    '❓': 'help',
    '📇': 'idcard',
    '🪪': 'idcard',
    '🔨': 'gavel',
    '🚨': 'siren',
    '📉': 'trend-down',
    '📈': 'trend-up',
    '📊': 'chart',
    '📅': 'calendar',
    '🗓': 'calendar',
    '🎁': 'gift',
    '🔗': 'link',
    '📎': 'link',
    '🕸': 'link',
    '✨': 'sparkles',
    '🎉': 'sparkles f-gold',
    '👏': 'sparkles',
    '⚛': 'sparkles',
    '🆕': 'sparkles',
    '📣': 'megaphone',
    '🎓': 'cap',
    '🤝': 'handshake',
    '🧹': 'eraser',
    '🧭': 'compass',
    '🕶': 'glasses',
    '☐': 'square',
    '⬜': 'square',
    '👉': 'chev-r',
    '👇': 'chev-d',
    '➡': 'chev-r',
    '➕': 'plus',
    '＋': 'plus',
    '⋯': 'more',
    '☰': 'menu',
    '📶': 'wifi',
    '🃏': 'cards',
    '🤖': 'bot',
    '🚪': 'logout',
    '⎋': 'logout',
    '🧩': 'puzzle',
    '🚀': 'rocket',
    '💪': 'zap',
    '♾': 'infinity',
    '💯': 'target',
    '💡': 'bulb',
    '😴': 'moon',
    '🟢': 'dot f-ok',
    '🔴': 'dot f-no',
    '🟡': 'dot f-gold',
    '▲': 's-tri',
    '◆': 's-dia',
    '■': 's-sq',
    '○': 'circle',
    '›': 'chev-r sm',
    '‹': 'chev-l sm',
    '▸': 'chev-r sm',
    '◂': 'chev-l sm',
    '◀': 'chev-l sm',
    '▾': 'chev-d sm',
    '▼': 'chev-d sm',
    '▴': 'chev-u sm',
    '⬆': 'chev-u',
  };
  window.XEMJ = EMJ;
  const ks = Object.keys(EMJ)
    .sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const ERX = new RegExp(
      '(?:' + ks.join('|') + ')\\uFE0F?|\\p{Extended_Pictographic}(?:\\uFE0F|\\u200D\\p{Extended_Pictographic})*',
      'gu',
    ),
    ET = new RegExp(ERX.source, 'u');
  const SKIP = {
    SCRIPT: 1,
    STYLE: 1,
    TEXTAREA: 1,
    INPUT: 1,
    OPTION: 1,
    SELECT: 1,
    TITLE: 1,
    CANVAS: 1,
    svg: 1,
    SVG: 1,
    CODE: 1,
    NOSCRIPT: 1,
  };
  const tpl = document.createElement('template');
  function icFor(e) {
    const k = e.replace(/️/g, '');
    const v = EMJ[k] || EMJ[k.replace(/‍.*/, '')] || 'dot f-mute';
    const p = v.split(' ');
    return (
      '<svg class="ic e' +
      (p.length > 1 ? ' ' + p.slice(1).join(' ') : '') +
      '" aria-hidden="true"><use href="#i-' +
      p[0] +
      '"/></svg>'
    );
  }
  function fixText(t) {
    const p = t.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('.noic'))) return;
    const v = t.nodeValue;
    if (!ET.test(v)) return;
    tpl.innerHTML = xe(v).replace(ERX, icFor);
    p.replaceChild(tpl.content, t);
  }
  // «Yuklanmoqda…» yozuvi — skelet (#45): matn o'rniga 3 ta och chiziq (faqat transform/opacity puls)
  const SK = /^(🏆\s*)?(Liga )?[Yy]uklanmoqda…$/;
  function skel(n) {
    if (n.nodeType !== 1 || n.childElementCount || !SK.test(n.textContent.trim())) return false;
    n.classList.add('xskw');
    n.setAttribute('aria-busy', 'true');
    n.setAttribute('aria-label', 'Yuklanmoqda');
    n.innerHTML =
      '<i class="xsk" style="display:block;height:14px;width:72%"></i><i class="xsk" style="display:block;height:14px;width:92%;margin-top:8px"></i><i class="xsk" style="display:block;height:14px;width:56%;margin-top:8px"></i>';
    return true;
  }
  function scan(n) {
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (p && skel(p)) return;
      return fixText(n);
    }
    if (skel(n)) return;
    if (n.nodeType === 1 && n.querySelectorAll) {
      n.querySelectorAll('.dim,div,span').forEach(e => {
        if (!e.childElementCount && e.textContent.length < 30) skel(e);
      });
    }
    if (n.nodeType !== 1 || SKIP[n.nodeName] || (n.classList && n.classList.contains('noic'))) return;
    if (!ET.test(n.textContent)) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT),
      L = [];
    while (w.nextNode()) if (ET.test(w.currentNode.nodeValue)) L.push(w.currentNode);
    L.forEach(fixText);
  }
  window.xIcons = scan;

  /* ---------- unumdorlik: .lite, fon, ekrandan tashqari ---------- */
  const H = document.documentElement;
  // v32 (#5–6): ko'rinish rejimi (iOS da deviceMemory yo'q va yadro soni kesilgan — u yerda faqat ≤2 yadro) — «Oddiy» (.lite) / «Animatsiyali» (.rich). Tanlov qurilmada (dy_view); bo'lmasa telefon quvvatidan avtomatik
  const VK = 'dy_view',
    vGet = () => {
      try {
        return localStorage.getItem(VK) || '';
      } catch (e) {
        return '';
      }
    };
  const vAuto = () => {
    try {
      const n = navigator,
        c = n.connection;
      return (
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        /Telegram-Android\/[^ ]+ \([^)]*;\s*LOW\)/i.test(n.userAgent) ||
        (n.deviceMemory > 0 && n.deviceMemory <= 3) ||
        (n.hardwareConcurrency > 0 && n.hardwareConcurrency <= (n.deviceMemory ? 4 : 2)) ||
        !!(c && c.saveData)
      );
    } catch (e) {
      return false;
    }
  };
  window.xView = v => {
    if (v)
      try {
        localStorage.setItem(VK, v);
      } catch (e) {}
    const s = v || vGet(),
      lite = /[?&]lite=1/.test(location.search) || (s ? s === 'lite' : vAuto());
    H.classList.toggle('lite', lite);
    H.classList.toggle('rich', !lite);
    return lite;
  };
  xView.saved = () => !!vGet();
  window.xLite = () => H.classList.contains('lite');
  xView();
  document.addEventListener('visibilitychange', () => H.classList.toggle('paused', document.hidden));
  const IO =
    'IntersectionObserver' in window
      ? new IntersectionObserver(es =>
          es.forEach(e => {
            e.target.classList.toggle('off', !e.isIntersecting);
          }),
        )
      : null;
  // har ekranda faqat birinchi ko'rinadigan Doysecha jonli (#39); JONLI nuqta bor ekranda — hammasi jim
  function alive() {
    const all = [...document.querySelectorAll('svg.xd.live')];
    let one = false;
    const hasLive = !!document.querySelector('.xlive:not(.off)');
    all.forEach(s => {
      if (IO && !s._io) {
        s._io = 1;
        IO.observe(s);
      }
      const vis = s.getClientRects().length > 0;
      const on = !one && vis && !hasLive;
      s.classList.toggle('still', !on);
      if (on) one = true;
    });
  }
  let aT = 0;
  const aliveSoon = () => {
    if (!aT)
      aT = requestAnimationFrame(() => {
        aT = 0;
        alive();
      });
  };
  window.xAlive = aliveSoon;

  function boot() {
    sprite();
    if (/\bx[ps]\b/.test(H.className))
      document.querySelectorAll('#hdr .logo,.hd .logo,#gate .logo').forEach(e => {
        e.innerHTML = XL.full(34) + XL.wm();
        e.setAttribute('aria-label', 'Doyse');
      });
    scan(document.body);
    new MutationObserver(ms => {
      let a = 0;
      for (const m of ms) {
        if (m.type === 'characterData') {
          fixText(m.target);
          continue;
        }
        m.addedNodes.forEach(n => {
          scan(n);
          if (
            n.nodeType === 1 &&
            ((n.matches && n.matches('svg.xd')) || (n.querySelector && n.querySelector('svg.xd')))
          )
            a = 1;
        });
      }
      if (a) aliveSoon();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    try {
      const tg = window.Telegram && Telegram.WebApp;
      const dk = () => H.classList.toggle('dk', !!(tg && tg.initData && tg.colorScheme === 'dark'));
      dk();
      tg && tg.onEvent && tg.onEvent('themeChanged', dk);
    } catch (e) {}
  }
  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
