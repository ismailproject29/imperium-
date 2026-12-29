import { figures } from "@/core/nation/figures";
import { INDICATORS, type Indicator } from "@/core/nation/types";
import { GROUPS, type Group } from "@/core/politics/ideology";
import type { GameState } from "@/core/types";
import { num } from "../format";

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section className="panel text-sm">
      <h2 className="title">{title}</h2>
      {rows.map(([k, v]) => (
        <div key={k} className="mt-2">
          <div className="flex justify-between"><span>{k}</span><span>{num(v)}</span></div>
          <div className="h-2 rounded bg-slate-700"><div className="h-2 rounded bg-amber-300" style={{ width: `${Math.min(100, Math.max(0, v))}%` }} /></div>
        </div>
      ))}
    </section>
  );
}

export default function Population({ game }: { game: GameState }) {
  const s = game.world.society, p = game.politics!, n = game.nation!;
  const start = n.series[0].population;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section className="panel text-sm">
        <h2 className="title">Kependudukan</h2>
        <p className="mt-2">{num(s.population)} jiwa ({s.population >= start ? "+" : ""}{num(s.population - start)} dalam catatan)<br />
          Urbanisasi {num(s.urbanization)}% · Pengangguran {num(game.world.economy.unemployment)}%</p>
      </section>
      <Bars title="Usia (%)" rows={s.ages.map((a) => [a.name, a.share])} />
      <Bars title="Pendidikan (%)" rows={s.education.map((a) => [a.name, a.share])} />
      <Bars title="Pendapatan per seperlima (%)" rows={s.incomeQuintiles.map((v, i) => [["Termiskin", "Kedua", "Tengah", "Keempat", "Terkaya"][i], v])} />
      <Bars title="Kepuasan kelompok" rows={(Object.keys(GROUPS) as Group[]).map((g) => [GROUPS[g], p.support[g]])} />
      <Bars title="Kesejahteraan" rows={(Object.keys(INDICATORS) as Indicator[]).map((i) => [INDICATORS[i], n.indicators[i]])} />
      <section className="panel text-sm md:col-span-2">
        <h2 className="title">Tokoh penting</h2>
        <ul className="mt-2 space-y-1">
          {figures(game.seed).map((f) => <li key={f.role}><b>{f.name}</b> — {f.role} · sikap: {p.support[f.group] >= 60 ? "mendukung" : p.support[f.group] >= 40 ? "netral" : "menentang"}</li>)}
        </ul>
      </section>
    </div>
  );
}
