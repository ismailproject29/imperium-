import { useState } from "react";
import { CATALOG, projectType } from "@/core/command/catalog";
import { interpret, type Region } from "@/core/command/interpret";
import { approve, consult, costOf, importFactor, legalCheck, propose, reject, reviseProposal } from "@/core/command/proposal";
import { MINISTRIES } from "@/core/cabinet/candidates";
import { ruleAdvisor } from "@/core/ai/advisor";
import { enact, ruling, type Change } from "@/core/politics/state";
import type { Proposal } from "@/core/nation/types";
import type { GameState } from "@/core/types";
import { getGame, setGame, updateGame } from "@/state/store";
import { num } from "../format";

const EXAMPLES = ["Bangun bandara internasional dekat ibu kota", "Kembangkan sistem pendidikan nasional", "Turunkan pengangguran di bawah 5 persen",
  "Canangkan program pembangunan pertanian", "Prioritaskan energi terbarukan", "Bangun kawasan industri di wilayah utara"];
const STANCE = { setuju: "text-emerald-300", catatan: "text-amber-300", menolak: "text-red-300" };
type Ask = { ids: string[]; region: Region; province: string | null; command: string };

function ProposalCard({ game, p }: { game: GameState; p: Proposal }) {
  const type = projectType(p.projectId);
  const legal = legalCheck(game, p);
  const effects = Object.entries(type.effects).filter(([k]) => k !== "road");
  const names: Record<string, string> = { infrastructure: "infrastruktur", industry: "industri", agriculture: "pertanian", unemployment: "pengangguran", trade: "perdagangan",
    education: "pendidikan", health: "kesehatan", environment: "lingkungan", energy: "energi", defense: "pertahanan", tech: "teknologi", tourism: "pariwisata", housing: "perumahan" };
  const run = () => {
    if (!legal.ok && !confirm(`${legal.notes.at(-1)}\n\nTetap jalankan? Ini melanggar konstitusi.`)) return;
    updateGame((g) => approve(g, p.id, !legal.ok));
  };
  return (
    <article className="panel flex flex-col gap-2 text-sm">
      <h3 className="title">{type.name}</h3>
      <p className="text-slate-400">Perintah: “{p.command}”</p>
      <p>Penanggung jawab: Kementerian {MINISTRIES[type.ministry].label}<br />
        Anggaran: {num(costOf(game, type, p.scale))} miliar{importFactor(game, type) > 1 ? " (bahan diimpor)" : ""} · Pemeliharaan {num(type.upkeep * p.scale)}% PDB/tahun<br />
        Tenaga kerja: {num(type.workers * p.scale)} · Sekitar {num(Math.round(type.days * Math.sqrt(p.scale)))} hari<br />
        Sumber daya: {type.needs}<br />
        Dampak: {effects.map(([k, v]) => `${names[k]} ${v! > 0 ? "+" : ""}${num(v! * p.scale)}`).join(", ")}</p>
      {p.sites.length > 0 && (
        <label className="flex flex-col gap-1">Lokasi usulan
          <select className="field" value={p.site} onChange={(e) => updateGame((g) => reviseProposal(g, p.id, { site: Number(e.target.value) }))}>
            {p.sites.map((s, i) => <option key={s.tile} value={i}>{i + 1}. {s.reason}</option>)}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1">Skala
        <select className="field" value={p.scale} onChange={(e) => updateGame((g) => reviseProposal(g, p.id, { scale: Number(e.target.value) }))}>
          <option value={0.6}>Kecil</option><option value={1}>Normal</option><option value={1.6}>Besar</option>
        </select>
      </label>
      <p className="text-xs text-slate-500">Kajian menteri · {ruleAdvisor.label}</p>
      <ul className="space-y-2">
        {p.advice.map((a) => (
          <li key={a.ministry} className="border-l-2 border-slate-600 pl-2">
            <p><b>{MINISTRIES[a.ministry].label}</b> · {a.minister} · <span className={STANCE[a.stance]}>{a.stance}</span></p>
            <p className="text-slate-300">{a.text}</p>
          </li>
        ))}
      </ul>
      {legal.notes.map((n) => <p key={n} className="text-slate-400">⚖ {n}</p>)}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-on" onClick={run}>Setujui</button>
        <button className="btn" disabled={p.consulted} onClick={() => updateGame((g) => consult(g, p.id))}>{p.consulted ? "Sudah dikonsultasikan" : "Konsultasi publik (+30 hari)"}</button>
        <button className="btn" onClick={() => updateGame((g) => reject(g, p.id))}>Tolak</button>
      </div>
    </article>
  );
}

export default function Command({ game }: { game: GameState }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);

  const draft = (id: string, command: string, region: Region, province: string | null) => {
    const current = getGame();
    if (!current) return;
    const out = propose(current, id, command, region, province);
    setGame(out.state);
    setMessage(out.message);
    setAsk(null);
  };

  const unlawful = (order: "bubarkan" | "bredel" | "tangkap") => {
    const change: Change = order === "bubarkan" ? { kind: "amend", field: "legislature", value: "tiada" } : { kind: "right", right: order === "bredel" ? "pers" : "berkumpul" };
    const p = game.politics!;
    const already = change.kind === "right" ? !p.constitution.rights.includes(change.right) : p.constitution.legislature === "tiada";
    if (already) return setMessage("Konstitusi sudah tidak melindungi hal itu; tidak ada perubahan yang perlu diperintahkan.");
    const verdict = ruling(game, change);
    if (!confirm(`Menteri Dalam Negeri: ${verdict.lawful ? "perintah ini memerlukan amandemen, dan syaratnya terpenuhi." : `saya menolak. ${verdict.detail}`}\n\n${verdict.lawful ? "Sahkan amandemen?" : "Paksakan dan langgar konstitusi?"}`)) {
      return setMessage("Perintah dibatalkan.");
    }
    const next = enact(game, change, !verdict.lawful);
    setGame(next);
    setMessage(next === game ? "Sistem pemerintahan ini tidak memungkinkan perintah tersebut." : next.history.at(-1)!.text);
  };

  const send = (command: string) => {
    setAsk(null);
    const intent = interpret(command, game.world.provinces.map((p) => p.name));
    if (intent.kind === "unclear") return setMessage(intent.message);
    if (intent.kind === "unlawful") return unlawful(intent.order);
    if (intent.kind === "options") {
      setMessage(intent.message);
      return setAsk({ ids: intent.projectIds, region: intent.region, province: intent.province, command });
    }
    draft(intent.projectId, command, intent.region, intent.province);
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="panel flex flex-col gap-2">
        <h2 className="title">Perintah presiden</h2>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text.trim().slice(0, 200)); }}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tulis instruksi Anda…" aria-label="Instruksi presiden" />
          <button className="btn btn-on" disabled={!text.trim()}>Instruksikan</button>
        </form>
        <p className="text-sm text-amber-200" role="status">{message}</p>
        {ask && <div className="flex flex-wrap gap-2">{ask.ids.map((id) => <button key={id} className="btn" onClick={() => draft(id, ask.command, ask.region, ask.province)}>{projectType(id).name}</button>)}</div>}
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((x) => <button key={x} className="btn text-left text-xs" onClick={() => setText(x)}>{x}</button>)}</div>
        <details className="text-sm">
          <summary className="min-h-8 cursor-pointer">Katalog semua proyek dan program</summary>
          <div className="mt-2 flex flex-wrap gap-2">{CATALOG.map((c) => <button key={c.id} className="btn text-xs" onClick={() => draft(c.id, `Susun usulan ${c.name}`, null, null)}>{c.name}</button>)}</div>
        </details>
      </section>
      {[...game.nation!.proposals].reverse().map((p) => <ProposalCard key={p.id} game={game} p={p} />)}
    </div>
  );
}
