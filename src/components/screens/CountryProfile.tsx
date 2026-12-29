import { resourceSummary } from "@/core/world/generate";
import type { Share, World } from "@/core/world/types";

const num = (v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 });
const list = (s: Share[]) => s.map((x) => `${x.name} ${num(x.share)}%`).join(", ");

function Block({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="panel">
      <h2 className="title">{title}</h2>
      <dl className="mt-2 space-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-slate-400">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function CountryProfile({ world, currency = "US$" }: { world: World; currency?: string }) {
  const { economy: e, society: s } = world;
  const money = (b: number) => `${currency} ${num(b)} miliar`;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Block title="Geografi" rows={[
        ["Bentang alam", world.landform], ["Iklim", world.climate], ["Template peta", `#${world.templateId + 1} dari 1.000`],
        ["Provinsi", String(world.provinces.length)],
        ["Distrik", String(world.provinces.reduce((a, p) => a + p.districts.length, 0))],
      ]} />
      <Block title="Sumber daya (petak)" rows={resourceSummary(world).map(([k, v]) => [k, v ? num(v) : "tidak ada"])} />
      <Block title="Ekonomi" rows={[
        ["PDB", money(e.gdp)], ["PDB per kapita", `${currency} ${num(e.gdpPerCapita)}`], ["Pendapatan negara", money(e.revenue)],
        ["Utang", `${money(e.debt)} (${num((e.debt / e.gdp) * 100)}% PDB)`],
        ["Tani / industri / jasa", `${num(e.sectors.agriculture)} / ${num(e.sectors.industry)} / ${num(e.sectors.services)}%`],
        ["Kapasitas industri", `${e.industrialCapacity}/100`], ["Produktivitas tani", `${e.agriculturalProductivity}/100`],
        ["Infrastruktur", `${e.infrastructure}/100`], ["Potensi dagang", `${e.tradePotential}/100`],
        ["Pengangguran", `${num(e.unemployment)}%`], ["Kemiskinan", `${num(e.poverty)}%`],
      ]} />
      <Block title="Masyarakat" rows={[
        ["Penduduk", num(s.population)], ["Urbanisasi", `${num(s.urbanization)}%`], ["Usia", list(s.ages)],
        ["Pendidikan", list(s.education)], ["Budaya", list(s.cultures)], ["Bahasa", list(s.languages)],
        ["Keyakinan", list(s.religions)], ["Pendapatan per seperlima", s.incomeQuintiles.map((q) => `${num(q)}%`).join(" · ")],
        ["Tradisi", s.traditions.join(", ")],
      ]} />
    </div>
  );
}
