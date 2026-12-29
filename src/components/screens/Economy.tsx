import type { Point } from "@/core/nation/types";
import type { GameState } from "@/core/types";
import { num } from "../format";

function Spark({ title, series, pick, unit }: { title: string; series: Point[]; pick: (p: Point) => number; unit: string }) {
  const v = series.map(pick);
  const min = Math.min(...v), max = Math.max(...v);
  const points = v.map((x, i) => `${(i / Math.max(1, v.length - 1)) * 100},${max === min ? 15 : 28 - ((x - min) / (max - min)) * 26}`).join(" ");
  return (
    <section className="panel">
      <p className="text-xs uppercase tracking-widest text-slate-400">{title}</p>
      <p className="text-xl text-amber-100">{num(v.at(-1)!)}{unit}</p>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-10 w-full" role="img" aria-label={`Tren ${title}`}>
        <polyline points={points} fill="none" stroke="#fcd34d" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="text-xs text-slate-500">min {num(min)} · maks {num(max)}</p>
    </section>
  );
}

export default function Economy({ game }: { game: GameState }) {
  const e = game.world.economy, n = game.nation!;
  const s = n.series;
  const rows: [string, string][] = [
    ["PDB per kapita", num(e.gdpPerCapita)], ["Pertumbuhan", `${num(n.growth)}%/tahun`], ["Neraca dagang", `${num(n.tradeBalance)} miliar`],
    ["Pendapatan pajak", `${num(e.revenue)} miliar`], ["Produktivitas industri", `${e.industrialCapacity}/100`], ["Produktivitas tani", `${e.agriculturalProductivity}/100`],
    ["Produksi energi", `${num(n.indicators.energy)}/100`], ["Infrastruktur", `${num(e.infrastructure)}/100`],
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Spark title="PDB (miliar)" series={s} pick={(p) => p.gdp} unit="" />
        <Spark title="Inflasi" series={s} pick={(p) => p.inflation} unit="%" />
        <Spark title="Pengangguran" series={s} pick={(p) => p.unemployment} unit="%" />
        <Spark title="Kemiskinan" series={s} pick={(p) => p.poverty} unit="%" />
        <Spark title="Utang / PDB" series={s} pick={(p) => p.debt} unit="%" />
        <Spark title="Dukungan rakyat" series={s} pick={(p) => p.approval} unit="%" />
      </div>
      <section className="panel text-sm">
        <dl className="space-y-1">{rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-400">{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      {s.length < 2 && <p className="text-sm text-slate-400">Grafik terisi setiap bulan game. Jalankan waktu.</p>}
    </div>
  );
}
