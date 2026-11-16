"use client";
// Tanlov — radio ro'yxat (native <select> Telegram Android ichki brauzerida ochilmaydi). Ko'p variantda ro'yxat siljiydi.
export function Pick({ name, label, value, options, onChange }: { name: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className={options.length > 6 ? "pick long" : "pick"} role="radiogroup" aria-label={label}>
      {options.map(([v, t]) => (
        <label key={v} className={v === value ? "on" : undefined}>
          <input type="radio" name={name} value={v} checked={v === value} onChange={() => onChange(v)} />{t}
        </label>
      ))}
    </div>
  );
}
