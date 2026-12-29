import { useState } from "react";
import { ruleAdvisor } from "@/core/ai/advisor";
import { minister, relationOf } from "@/core/cabinet/actions";
import { MINISTRIES, MINISTRY_KEYS, type Ministry } from "@/core/cabinet/candidates";
import { CATALOG } from "@/core/command/catalog";
import { propose } from "@/core/command/proposal";
import type { GameState } from "@/core/types";
import { getGame, setGame } from "@/state/store";

export default function Ministers({ game }: { game: GameState }) {
  const [chosen, setChosen] = useState<Ministry | "">("");
  const [message, setMessage] = useState("");
  const seated = MINISTRY_KEYS.filter((m) => minister(game, m));
  if (!seated.length) return <p className="panel">Belum ada menteri. Lantik dulu di Ruang Kabinet.</p>;
  const m = chosen && seated.includes(chosen) ? chosen : seated[0];
  const c = minister(game, m)!;
  const e = game.world.economy, n = game.nation!;
  const mine = CATALOG.filter((p) => p.ministry === m);
  const notes = n.notes[c.id] ?? [];
  const relation = relationOf(game, c);

  return (
    <div className="flex flex-col gap-3">
      <select className="field" aria-label="Pilih menteri" value={m} onChange={(ev) => { setChosen(ev.target.value as Ministry); setMessage(""); }}>
        {seated.map((k) => <option key={k} value={k}>{MINISTRIES[k].label} — {minister(game, k)!.name}</option>)}
      </select>
      <section className="panel text-sm">
        <h2 className="title">{c.name}</h2>
        <p className="text-xs text-slate-500">{ruleAdvisor.label}</p>
        <p className="mt-2">“{relation < 40 ? "Saya akan bicara terus terang, Presiden." : "Siap, Presiden."} Kondisi yang saya pantau: pengangguran {e.unemployment}%, infrastruktur {Math.round(e.infrastructure)}/100, energi {Math.round(n.indicators.energy)}/100, utang {Math.round((e.debt / e.gdp) * 100)}% PDB.”</p>
      </section>
      <section className="panel text-sm">
        <h2 className="title">Rekomendasi kementerian</h2>
        {!mine.length && <p className="mt-2 text-slate-400">Kementerian ini tidak memimpin proyek; ia memberi kajian pada usulan kementerian lain.</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {mine.map((p) => (
            <button key={p.id} className="btn" onClick={() => {
              const out = propose(getGame()!, p.id, `Minta rekomendasi: ${p.name}`, null, null);
              setGame(out.state);
              setMessage(`${out.message} Tinjau di Kantor Presiden.`);
            }}>Siapkan {p.name.toLowerCase()}</button>
          ))}
        </div>
        <p className="mt-2 text-amber-200" role="status">{message}</p>
      </section>
      <section className="panel text-sm">
        <h2 className="title">Riwayat</h2>
        <ul className="mt-2 space-y-1">{[...notes].reverse().map((t, i) => <li key={i}>{t}</li>)}</ul>
      </section>
    </div>
  );
}
