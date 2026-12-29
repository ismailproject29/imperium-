import { useState } from "react";
import { NAME_MAX, cleanName, newGame } from "@/core/actions";
import type { GameState } from "@/core/types";
import { setGame } from "@/state/store";
import CountryProfile from "./CountryProfile";
import MapScreen from "./MapScreen";
import SaveLoad from "./SaveLoad";

export default function MainMenu({ onStart }: { onStart: () => void }) {
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<GameState | null>(null);

  const generate = () => setDraft(newGame(name, crypto.getRandomValues(new Uint32Array(1))[0]));

  if (draft) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
        <h1 className="title text-center">Negara {draft.country.name}</h1>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn btn-on" onClick={() => { onStart(); setGame(draft); }}>Terima mandat</button>
          <button className="btn" onClick={generate}>Acak ulang</button>
          <button className="btn" onClick={() => setDraft(null)}>Kembali</button>
        </div>
        <MapScreen world={draft.world} />
        <CountryProfile world={draft.world} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-4">
      <div className="py-8 text-center">
        <h1 className="font-serif text-4xl tracking-[0.2em] text-amber-200">IMPERIUM</h1>
        <p className="mt-2 text-slate-400">Anda bukan perencana kota. Anda Presiden.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (cleanName(name)) generate(); }} className="panel flex flex-wrap gap-2">
        <input className="field" value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)}
          placeholder="Nama negara" aria-label="Nama negara" />
        <button className="btn btn-on" disabled={!cleanName(name)}>Bentuk negara</button>
      </form>
      <SaveLoad game={null} onLoaded={onStart} />
    </main>
  );
}
