import { useState } from "react";
import type { Flag } from "@/core/politics/state";
import FlagView, { PATTERNS, SHAPES } from "./FlagView";

const MAX = 5;

export default function FlagEditor({ flag, onChange }: { flag: Flag; onChange: (f: Flag) => void }) {
  const [active, setActive] = useState(0);
  const symbol = flag.symbols[active];
  const edit = (patch: Partial<Flag["symbols"][number]>) =>
    onChange({ ...flag, symbols: flag.symbols.map((s, i) => (i === active ? { ...s, ...patch } : s)) });

  return (
    <div className="flex flex-col gap-3">
      <FlagView flag={flag} className="mx-auto w-full max-w-sm rounded border border-slate-600"
        onPick={symbol ? (x, y) => edit({ x, y }) : undefined} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className="field" aria-label="Pola" value={flag.pattern} onChange={(e) => onChange({ ...flag, pattern: e.target.value })}>
          {Object.entries(PATTERNS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {flag.colors.map((color, i) => (
          <input key={i} type="color" className="h-10 w-12" aria-label={`Warna ${i + 1}`} value={color}
            onChange={(e) => onChange({ ...flag, colors: flag.colors.map((c, k) => (k === i ? e.target.value : c)) as Flag["colors"] })} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {flag.symbols.map((s, i) => (
          <button type="button" key={i} className={`btn ${i === active ? "btn-on" : ""}`} onClick={() => setActive(i)}>{SHAPES[s.shape]}</button>
        ))}
        <button type="button" className="btn" disabled={flag.symbols.length >= MAX}
          onClick={() => { onChange({ ...flag, symbols: [...flag.symbols, { shape: "bintang", color: "#ffffff", x: 45, y: 30, size: 10 }] }); setActive(flag.symbols.length); }}>
          + Simbol
        </button>
      </div>
      {symbol && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select className="field" aria-label="Bentuk simbol" value={symbol.shape} onChange={(e) => edit({ shape: e.target.value })}>
            {Object.entries(SHAPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input type="color" className="h-10 w-12" aria-label="Warna simbol" value={symbol.color} onChange={(e) => edit({ color: e.target.value })} />
          <label className="flex items-center gap-2">Ukuran
            <input type="range" min={3} max={28} value={symbol.size} onChange={(e) => edit({ size: Number(e.target.value) })} />
          </label>
          <button type="button" className="btn" onClick={() => { onChange({ ...flag, symbols: flag.symbols.filter((_, i) => i !== active) }); setActive(0); }}>Hapus simbol</button>
          <p className="w-full text-xs text-slate-400">Ketuk bendera untuk memindahkan simbol.</p>
        </div>
      )}
    </div>
  );
}
