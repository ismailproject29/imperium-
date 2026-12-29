import { useState } from "react";
import { NAME_MAX, cleanName, renameCountry } from "@/core/actions";
import type { GameState } from "@/core/types";
import { updateGame } from "@/state/store";

export default function Office({ game }: { game: GameState }) {
  const [name, setName] = useState(game.country.name);
  const next = cleanName(name);
  return (
    <section className="panel">
      <h2 className="title">Dekret nama negara</h2>
      <form className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => { e.preventDefault(); updateGame((g) => renameCountry(g, name)); setName(next); }}>
        <input className="field" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)}
          aria-label="Nama negara baru" />
        <button className="btn" disabled={!next || next === game.country.name}>Tetapkan</button>
      </form>
    </section>
  );
}
