// v3 ikonlar: Mini App'dagi kabi hajmli rangli plitka ichida chiziqli belgi. Rang — palitradan (sariq, qora, qizil, oq); ko'k yo'q.
const P: Record<string, string> = {
  sun: "M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z",
  coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v10M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.8 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c1.9.8 3.1 2.6 3.5 5.2",
  doc: "M7 3h7l4 4v14H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM14 3v4h4M9 12h6M9 16h6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  send: "M21 3 10 14M21 3l-7 18-4-7-7-4 18-7Z",
  play: "M4 5h16v11H4zM8 20h8M12 16v4M10 8.5v4l3.5-2-3.5-2Z",
  chart: "M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM19 12a7 7 0 0 0-.1-1.3l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.2-1.3L14 3h-4l-.4 2.4a7 7 0 0 0-2.2 1.3l-2.3-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.2 1.3L10 21h4l.4-2.4a7 7 0 0 0 2.2-1.3l2.3.9 2-3.4-2-1.5c.1-.4.1-.9.1-1.3Z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  flag: "M5 21V4M5 4h12l-2 4 2 4H5",
  board: "M3 4h18v12H3zM12 16v4M8 20h8",
  wrench: "M14.5 6.5a4 4 0 0 0-5.3 5.3L3 18l3 3 6.2-6.2a4 4 0 0 0 5.3-5.3L15 12l-3-3 2.5-2.5Z",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 20a2 2 0 0 0 4 0",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
  star: "m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8L12 3Z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c.8-4 4-6 8-6s7.2 2 8 6",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  key: "M15 4a5 5 0 1 0 3.9 8.1L21 12v-2h-2V8h-2.6A5 5 0 0 0 15 4ZM3 21l7.5-7.5M6 18l2 2",
  group: "M4 6h7v5H4zM13 6h7v5h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  swap: "M4 8h14l-3-3M20 16H6l3 3",
  x: "M6 6l12 12M18 6 6 18",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4",
};
export type IcName = keyof typeof P;
export const Ic = ({ n, c = "", lg }: { n: string; c?: "" | "k" | "r" | "w"; lg?: boolean }) => (
  <span className={`ic ${c}${lg ? " lg" : ""}`} aria-hidden="true"><svg viewBox="0 0 24 24"><path d={P[n] ?? P.more} /></svg></span>
);
// Plitkasiz chiziqli belgi (tugma ichida, qidiruv maydonida) — emoji/belgi o'rniga
export const Svg = ({ n }: { n: IcName }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={P[n]} /></svg>;
