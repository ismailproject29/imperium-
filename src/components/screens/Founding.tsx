import { useState } from "react";
import { AXES, DEFAULT_IDEOLOGY, GROUPS, optionOf, type Axis, type Group, type Ideology } from "@/core/politics/ideology";
import { FIELDS, RIGHTS, SYSTEMS, constitutionError, defaultConstitution, type Constitution, type Field, type SystemKey } from "@/core/politics/government";
import { found, groupSupport, type Identity } from "@/core/politics/state";
import type { GameState } from "@/core/types";
import { setGame, updateGame } from "@/state/store";
import FlagEditor from "../FlagEditor";

const STEPS = ["Identitas", "Ideologi", "Pemerintahan", "Konstitusi"];
const TEXT: [Exclude<keyof Identity, "flag">, string, number][] = [
  ["capital", "Ibu kota", 30], ["identity", "Identitas nasional (mis. bangsa maritim)", 60], ["demonym", "Sebutan warga negara", 30],
  ["currency", "Nama mata uang", 20], ["symbol", "Simbol mata uang", 4], ["motto", "Semboyan", 80],
];

export default function Founding({ game }: { game: GameState }) {
  const [step, setStep] = useState(0);
  const [identity, setIdentity] = useState<Identity>(() => ({
    capital: game.world.provinces.find((p) => p.x === game.world.capital.x && p.y === game.world.capital.y)?.name ?? "",
    identity: "", demonym: "", currency: "", symbol: "", motto: "",
    flag: { pattern: "dua", colors: ["#c1121f", "#ffffff", "#1d4ed8"], symbols: [] },
  }));
  const [ideology, setIdeology] = useState<Ideology>(DEFAULT_IDEOLOGY);
  const [system, setSystem] = useState<SystemKey>("presidensial");
  const [constitution, setConstitution] = useState<Constitution>(() => defaultConstitution("presidensial"));

  const missing = TEXT.filter(([k]) => !identity[k].trim()).map(([, label]) => label.split(" (")[0]);
  const error = constitutionError(system, constitution);
  const support = groupSupport(game.world, ideology, constitution);
  const chosen = SYSTEMS[system];

  const finish = () => updateGame((g) => found(g, { identity, ideology, system, constitution }));

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <h1 className="title text-center">Pendirian {game.country.name}</h1>
      <div className="flex flex-wrap justify-center gap-2">
        {STEPS.map((s, i) => (
          <button key={s} className={`btn ${i === step ? "btn-on" : ""}`} onClick={() => setStep(i)}>{i + 1}. {s}</button>
        ))}
      </div>

      {step === 0 && (
        <section className="panel flex flex-col gap-3">
          {TEXT.map(([key, label, max]) => (
            <label key={key} className="flex flex-col gap-1 text-sm">{label}
              <input className="field" maxLength={max} value={identity[key]} onChange={(e) => setIdentity({ ...identity, [key]: e.target.value })} />
            </label>
          ))}
          <h2 className="title">Bendera</h2>
          <FlagEditor flag={identity.flag} onChange={(flag) => setIdentity({ ...identity, flag })} />
        </section>
      )}

      {step === 1 && (
        <section className="panel flex flex-col gap-3">
          {(Object.keys(AXES) as Axis[]).map((axis) => (
            <label key={axis} className="flex flex-col gap-1 text-sm">{AXES[axis].label}
              <select className="field" value={ideology[axis]} onChange={(e) => setIdeology({ ...ideology, [axis]: e.target.value })}>
                {Object.entries(AXES[axis].options).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
              </select>
              <span className="text-xs text-slate-400">{optionOf(axis, ideology[axis]).policy}</span>
            </label>
          ))}
        </section>
      )}

      {step === 2 && (
        <section className="panel flex flex-col gap-2 text-sm">
          <select className="field" aria-label="Sistem pemerintahan" value={system}
            onChange={(e) => { const k = e.target.value as SystemKey; setSystem(k); setConstitution(defaultConstitution(k)); }}>
            {Object.entries(SYSTEMS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
          <p>{chosen.executive}.</p>
          <p className="text-slate-400">{chosen.accountability}.</p>
          <p className="text-slate-400">Mengganti sistem akan mengatur ulang konstitusi ke bawaannya.</p>
        </section>
      )}

      {step === 3 && (
        <section className="panel flex flex-col gap-3">
          {(Object.keys(FIELDS) as Field[]).map((f) => (
            <label key={f} className="flex flex-col gap-1 text-sm">{FIELDS[f].label}
              <select className="field" value={constitution[f]} disabled={chosen.allowed[f].length === 1}
                onChange={(e) => setConstitution({ ...constitution, [f]: e.target.value })}>
                {chosen.allowed[f].map((v) => <option key={v} value={v}>{(FIELDS[f].options as Record<string, string>)[v]}</option>)}
              </select>
            </label>
          ))}
          <fieldset className="grid gap-1 text-sm sm:grid-cols-2">
            <legend className="mb-1">Hak sipil yang dijamin</legend>
            {Object.entries(RIGHTS).map(([k, label]) => (
              <label key={k} className="flex min-h-8 items-center gap-2">
                <input type="checkbox" checked={constitution.rights.includes(k)}
                  onChange={(e) => setConstitution({ ...constitution, rights: e.target.checked ? [...constitution.rights, k] : constitution.rights.filter((r) => r !== k) })} />
                {label}
              </label>
            ))}
          </fieldset>
        </section>
      )}

      <section className="panel text-sm">
        <h2 className="title">Perkiraan dukungan awal</h2>
        <ul className="mt-2 grid grid-cols-2 gap-x-4">
          {(Object.keys(GROUPS) as Group[]).map((g) => (
            <li key={g} className="flex justify-between"><span>{GROUPS[g]}</span><span>{support[g]}%</span></li>
          ))}
        </ul>
      </section>

      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      {missing.length > 0 && <p className="text-sm text-slate-400">Belum diisi: {missing.join(", ")}.</p>}
      <div className="flex gap-2">
        {step < 3 && <button className="btn flex-1" onClick={() => setStep(step + 1)}>Lanjut</button>}
        <button className="btn btn-on flex-1" disabled={!!error || missing.length > 0} onClick={finish}>Sahkan konstitusi</button>
      </div>
      <button className="btn" onClick={() => confirm("Batalkan pendirian negara ini?") && setGame(null)}>Ke menu utama</button>
    </main>
  );
}
