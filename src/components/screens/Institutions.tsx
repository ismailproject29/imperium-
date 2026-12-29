import { useState } from "react";
import { AXES, GROUPS, optionOf, type Axis, type Group } from "@/core/politics/ideology";
import { FIELDS, RIGHTS, SYSTEMS, constitutionError, type Field } from "@/core/politics/government";
import { approval, changed, enact, ruling, type Change } from "@/core/politics/state";
import type { GameState } from "@/core/types";
import { updateGame } from "@/state/store";

const label = (f: Field, v: string) => (FIELDS[f].options as Record<string, string>)[v];
const APPOINT = { kepala: "Ditunjuk kepala pemerintahan", persetujuan: "Ditunjuk dengan persetujuan legislatif", parlemen: "Dipilih parlemen" };
const DISMISS = { bebas: "Bisa diberhentikan kapan saja", mosi: "Bisa diberhentikan atau dijatuhkan mosi", dewan: "Perlu persetujuan dewan partai" };

export default function Institutions({ game }: { game: GameState }) {
  const p = game.politics!;
  const system = SYSTEMS[p.system];
  const [field, setField] = useState<Field>("power");
  const [value, setValue] = useState("");
  const [right, setRight] = useState("pers");

  // only values that keep the constitution coherent
  const options = system.allowed[field].filter(
    (v) => v !== p.constitution[field] && !constitutionError(p.system, changed(p.constitution, { kind: "amend", field, value: v })),
  );
  const picked = options.includes(value) ? value : options[0];

  const act = (change: Change) => {
    const verdict = ruling(game, change);
    if (!verdict.lawful && !confirm(`${verdict.detail}\n\nPaksakan? Ini melanggar konstitusi dan ada akibatnya.`)) return;
    updateGame((g) => enact(g, change, !verdict.lawful));
  };

  const meters: [string, number][] = [
    ["Legitimasi", p.legitimacy], ["Dukungan rakyat", approval(game.world, p.support)], ["Loyalitas militer", p.militaryLoyalty],
    ...(p.constitution.legislature === "tiada" ? [] : [["Dukungan parlemen", p.legislatureSupport] as [string, number]]),
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="panel">
        <h2 className="title">{system.label}</h2>
        <p className="mt-1 text-sm">{system.executive}. {system.accountability}.</p>
        <p className="text-sm text-slate-400">Menteri: {APPOINT[system.appointment]}. {DISMISS[system.dismissal]}.</p>
        <div className="mt-3 space-y-2">
          {meters.map(([name, v]) => (
            <div key={name} className="text-sm">
              <div className="flex justify-between"><span>{name}</span><span>{v}%</span></div>
              <meter className="h-3 w-full" min={0} max={100} low={35} high={65} optimum={90} value={v} />
            </div>
          ))}
        </div>
      </section>

      <section className="panel text-sm">
        <h2 className="title">Konstitusi</h2>
        <dl className="mt-2 space-y-1">
          {(Object.keys(FIELDS) as Field[]).map((f) => (
            <div key={f} className="flex justify-between gap-4"><dt className="text-slate-400">{FIELDS[f].label}</dt><dd className="text-right">{label(f, p.constitution[f])}</dd></div>
          ))}
          <div className="flex justify-between gap-4"><dt className="text-slate-400">Hak sipil</dt><dd className="text-right">{p.constitution.rights.map((r) => RIGHTS[r]).join(", ") || "Tidak ada"}</dd></div>
        </dl>
      </section>

      <section className="panel flex flex-col gap-2 text-sm">
        <h2 className="title">Ajukan amandemen</h2>
        <div className="flex flex-wrap gap-2">
          <select className="field" aria-label="Pasal" value={field} onChange={(e) => setField(e.target.value as Field)}>
            {(Object.keys(FIELDS) as Field[]).map((f) => <option key={f} value={f}>{FIELDS[f].label}</option>)}
          </select>
          <select className="field" aria-label="Nilai baru" value={picked ?? ""} disabled={!picked} onChange={(e) => setValue(e.target.value)}>
            {options.map((v) => <option key={v} value={v}>{label(field, v)}</option>)}
          </select>
          <button className="btn" disabled={!picked} onClick={() => act({ kind: "amend", field, value: picked })}>Ajukan</button>
        </div>
        {!picked && <p className="text-slate-400">Sistem ini tidak mengizinkan nilai lain untuk pasal tersebut.</p>}
        <div className="flex flex-wrap gap-2">
          <select className="field" aria-label="Hak sipil" value={right} onChange={(e) => setRight(e.target.value)}>
            {Object.entries(RIGHTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="btn" onClick={() => act({ kind: "right", right })}>{p.constitution.rights.includes(right) ? "Cabut" : "Jamin"}</button>
        </div>
        <p className="text-slate-400">{ruling(game, { kind: "right", right }).detail}</p>
      </section>

      <section className="panel text-sm">
        <h2 className="title">Keadaan darurat</h2>
        <p className="my-2 text-slate-400">
          {p.emergencySince === null ? ruling(game, { kind: "emergency" }).detail : `Berlaku ${game.clock.day - p.emergencySince} hari. Lebih dari 90 hari menggerus legitimasi.`}
        </p>
        <button className="btn" onClick={() => (p.emergencySince === null ? act({ kind: "emergency" }) : updateGame((g) => enact(g, { kind: "emergency" })))}>
          {p.emergencySince === null ? "Berlakukan" : "Cabut"}
        </button>
      </section>

      <section className="panel text-sm">
        <h2 className="title">Ideologi dan basis dukungan</h2>
        <ul className="mt-2 space-y-1">
          {(Object.keys(AXES) as Axis[]).map((a) => <li key={a}><span className="text-slate-400">{AXES[a].label}:</span> {optionOf(a, p.ideology[a]).label} — {optionOf(a, p.ideology[a]).policy}</li>)}
        </ul>
        <ul className="mt-3 grid grid-cols-2 gap-x-4">
          {(Object.keys(GROUPS) as Group[]).map((g) => <li key={g} className="flex justify-between"><span>{GROUPS[g]}</span><span>{p.support[g]}%</span></li>)}
        </ul>
      </section>
    </div>
  );
}
