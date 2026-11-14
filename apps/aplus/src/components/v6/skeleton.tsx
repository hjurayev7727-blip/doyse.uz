// v6g skelet (dizayn/v6g/04): bloklar yangi ekran o'lchamida, yaltirash — bitta qatlam, bitta cheksiz animatsiya.
// role/aria-label — ClientLog ($RS tiklash) shunga qaraydi.
import type { CSSProperties, ReactNode } from "react";

const S = ({ s, className = "sk" }: { s: CSSProperties; className?: string }) => <span className={className} style={{ display: "block", ...s }} />;

function Wrap({ sec, children }: { sec: string; children: ReactNode }) {
  return (
    <div className={`A ${sec} skw mx-auto max-w-lg`} role="status" aria-label="Yuklanmoqda" aria-busy="true" data-live>
      {children}
      <i className="sweep" aria-hidden />
      <span className="sr-only">Yuklanmoqda…</span>
    </div>
  );
}

const white = { background: "rgba(255,255,255,.7)" };

export function BoshSkeleton() {
  return (
    <Wrap sec="sec-bosh">
      <div className="hdrow"><S s={{ width: 84, height: 42, borderRadius: 14 }} /><S s={{ width: 72, height: 42, borderRadius: 14 }} /></div>
      <div className="sk blue" style={{ height: 200, borderRadius: 28, marginBottom: 13, boxShadow: "0 6px 0 #B9CBFA", padding: "14px 16px" }}>
        <S s={{ width: "56%", height: 40, borderRadius: 14, ...white }} />
        <S s={{ width: "52%", height: 24, marginTop: 10, ...white }} />
        <S s={{ height: 16, marginTop: 14, ...white }} />
        <S s={{ height: 56, marginTop: 12, borderRadius: 18, ...white }} />
      </div>
      <div className="skc" style={{ height: 136 }}>
        <div className="skrow" style={{ alignItems: "center", gap: 12 }}><S s={{ width: 46, height: 52, borderRadius: 14 }} /><S s={{ width: "60%", height: 20 }} /></div>
        <div className="skrow" style={{ gap: 6, marginTop: 12 }}>{Array.from({ length: 7 }, (_, i) => <S key={i} s={{ flex: 1, height: 30, borderRadius: 10 }} />)}</div>
      </div>
      <div className="skrow" style={{ marginBottom: 10 }}>{[0, 1, 2].map((i) => <S key={i} s={{ flex: 1, height: 109, borderRadius: 20, boxShadow: "0 5px 0 var(--skel)" }} />)}</div>
      <S s={{ height: 44, borderRadius: 18 }} />
    </Wrap>
  );
}

/** Bo'lim sarlavhasi + kartalar (Tayyorlov, A+, Profil, Dars) */
export function ListSkeleton({ sec, cards = 4, hero = 150 }: { sec: string; cards?: number; hero?: number }) {
  return (
    <Wrap sec={sec}>
      <div className="skrow" style={{ alignItems: "center", gap: 10, margin: "2px 0 12px" }}>
        <S s={{ width: 42, height: 42, borderRadius: 13 }} /><S s={{ width: 140, height: 24 }} />
      </div>
      <div className="skc" style={{ height: hero }} />
      {Array.from({ length: cards }, (_, i) => <div key={i} className="skc" style={{ height: 68 }} />)}
    </Wrap>
  );
}

/** Mashq: progress, savol va 4 variant */
export function QuestionSkeleton() {
  return (
    <Wrap sec="sec-tay">
      <div className="skrow" style={{ alignItems: "center", gap: 12, margin: "4px 0 16px" }}>
        <S s={{ width: 28, height: 28, borderRadius: 8 }} /><S s={{ flex: 1, height: 18, borderRadius: 10 }} /><S s={{ width: 36, height: 22 }} />
      </div>
      <S s={{ width: 72, height: 30, borderRadius: 10, marginBottom: 14 }} />
      <S s={{ height: 22, marginBottom: 8 }} /><S s={{ width: "70%", height: 22, marginBottom: 18 }} />
      {[0, 1, 2, 3].map((i) => <div key={i} className="skc" style={{ height: 58, borderRadius: 18, marginBottom: 10 }} />)}
    </Wrap>
  );
}
