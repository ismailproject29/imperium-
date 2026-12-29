import { accounts } from "@/core/nation/economy";
import { SPENDING, type Spend } from "@/core/nation/types";
import { record } from "@/core/history";
import type { GameState } from "@/core/types";
import { updateGame } from "@/state/store";
import { num } from "../format";

export default function Budget({ game }: { game: GameState }) {
  const a = accounts(game);
  const n = game.nation!, p = game.politics!;
  const symbol = p.identity.symbol;
  const mayTax = p.constitution.legislature === "tiada" || p.constitution.power === "mutlak" || p.legislatureSupport >= 40;
  const money = (v: number) => `${symbol} ${num(v)} miliar`;

  const setTax = (tax: number) => updateGame((g) => record({ ...g, nation: { ...g.nation!, budget: { ...g.nation!.budget, tax } } }, `Tarif pajak efektif ditetapkan ${num(tax)}% PDB.`));
  const setSpend = (k: Spend, v: number) => updateGame((g) => ({ ...g, nation: { ...g.nation!, budget: { ...g.nation!.budget, spend: { ...g.nation!.budget.spend, [k]: v } } } }));
  const step = (value: number, apply: (v: number) => void, min: number, max: number, label: string, disabled = false) => (
    <div className="flex items-center gap-2">
      <button className="btn w-10" aria-label={`Kurangi ${label}`} disabled={disabled || value - 0.5 < min} onClick={() => apply(Math.round((value - 0.5) * 10) / 10)}>−</button>
      <span className="w-14 text-center">{num(value)}%</span>
      <button className="btn w-10" aria-label={`Tambah ${label}`} disabled={disabled || value + 0.5 > max} onClick={() => apply(Math.round((value + 0.5) * 10) / 10)}>+</button>
    </div>
  );

  const rows: [string, number][] = [["Pendapatan", a.revenue], ["Belanja program", a.programs], ["Bunga utang", a.interest], ["Pemeliharaan", a.upkeep], ["Belanja proyek", a.capital], [a.balance >= 0 ? "Surplus" : "Defisit", Math.abs(a.balance)]];
  return (
    <div className="flex flex-col gap-4">
      <section className="panel text-sm">
        <h2 className="title">Anggaran tahunan</h2>
        <dl className="mt-2 space-y-1">{rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{money(v)}</dd></div>)}</dl>
        <p className="mt-2 text-slate-400">Utang {money(game.world.economy.debt)} ({num(a.debtRatio)}% PDB). Di atas 120% PDB, proyek berhenti.</p>
      </section>
      <section className="panel flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-2"><span>Pajak (% PDB)</span>{step(n.budget.tax, setTax, 5, 50, "pajak", !mayTax)}</div>
        {!mayTax && <p className="text-red-300">Legislatif menolak perubahan pajak (dukungan di bawah 40%).</p>}
        <h3 className="title mt-2">Belanja (% PDB)</h3>
        {(Object.keys(SPENDING) as Spend[]).map((k) => (
          <div key={k} className="flex items-center justify-between gap-2"><span>{SPENDING[k]}</span>{step(n.budget.spend[k], (v) => setSpend(k, v), 0, 25, SPENDING[k])}</div>
        ))}
        <p className="text-slate-400">Dampaknya terasa bertahap, bulan demi bulan.</p>
      </section>
    </div>
  );
}
