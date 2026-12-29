import { useState } from "react";
import { appoint, appointmentCheck, dismiss, dismissalCheck, minister, relationOf } from "@/core/cabinet/actions";
import { MINISTRIES, MINISTRY_KEYS, TRAITS, candidates, type Candidate, type Ministry, type Trait } from "@/core/cabinet/candidates";
import { AXES, optionOf } from "@/core/politics/ideology";
import type { GameState } from "@/core/types";
import { updateGame } from "@/state/store";

function Profile({ c, game }: { c: Candidate; game: GameState }) {
  return (
    <details className="text-sm">
      <summary className="min-h-8 cursor-pointer text-slate-300">Profil lengkap</summary>
      <p>{c.gender}, {c.age} tahun · {c.education}<br />{c.career} · asal {c.region} · {c.culture}<br />
        Ideologi: {optionOf("economy", c.ideology).label} ({AXES.economy.label.toLowerCase()}) · {c.alliance}<br />
        Ambisi: {c.goal} · Reputasi {c.reputation} · Hubungan {relationOf(game, c)}<br />
        Konflik kepentingan: {c.conflict ?? "tidak ada"}</p>
      <ul className="mt-1 grid grid-cols-2 gap-x-4">
        {(Object.keys(TRAITS) as Trait[]).map((t) => <li key={t} className="flex justify-between"><span>{TRAITS[t]}</span><span>{c.traits[t]}</span></li>)}
      </ul>
    </details>
  );
}

const rank = (c: Candidate) => c.expertise * 2 + c.traits.admin + c.traits.integrity;

export default function Cabinet({ game }: { game: GameState }) {
  const [open, setOpen] = useState<Ministry | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("rank");
  const all = candidates(game.seed, game.world);
  const seated = Object.values(game.nation!.cabinet);
  const out = dismissalCheck(game);

  const fillAll = () => updateGame((g) => MINISTRY_KEYS.reduce((s, m) => {
    if (s.nation!.cabinet[m] !== undefined) return s;
    const best = all.filter((c) => c.field === m && appointmentCheck(s, c).ok).sort((a, b) => rank(b) - rank(a))[0];
    return best ? appoint(s, m, best.id) : s;
  }, g));

  if (open) {
    const key = (c: Candidate) => sort === "integrity" ? c.traits.integrity : sort === "loyalty" ? c.traits.loyalty : sort === "expertise" ? c.expertise : rank(c);
    const list = all.filter((c) => c.field === open && !seated.includes(c.id) && !game.nation!.barred.includes(c.id) &&
      `${c.name} ${c.specialization}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => key(b) - key(a));
    return (
      <div className="flex flex-col gap-3">
        <div className="panel flex flex-wrap gap-2">
          <h2 className="title w-full">Kandidat Menteri {MINISTRIES[open].label}</h2>
          <input className="field" placeholder="Cari nama atau keahlian" aria-label="Cari kandidat" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="field" aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rank">Terbaik keseluruhan</option><option value="expertise">Keahlian</option><option value="integrity">Integritas</option><option value="loyalty">Loyalitas</option>
          </select>
          <button className="btn" onClick={() => setOpen(null)}>Kembali ke kabinet</button>
        </div>
        {list.map((c) => {
          const check = appointmentCheck(game, c);
          return (
            <article key={c.id} className="panel flex flex-col gap-1">
              <p><b>{c.name}</b> · {c.specialization}</p>
              <p className="text-sm text-slate-400">Keahlian {c.expertise} · Integritas {c.traits.integrity} · Loyalitas {c.traits.loyalty}{c.conflict ? " · ⚠ konflik kepentingan" : ""}</p>
              <Profile c={c} game={game} />
              <p className="text-xs text-slate-400">{check.detail}</p>
              <button className="btn" disabled={!check.ok} onClick={() => { updateGame((g) => appoint(g, open, c.id)); setOpen(null); }}>Lantik</button>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="panel flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="title">Ruang kabinet</h2><p className="text-sm text-slate-400">{seated.length}/14 kursi terisi · 500 kandidat</p></div>
        <button className="btn" disabled={seated.length === 14} onClick={fillAll}>Isi kursi kosong dengan kandidat terbaik</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {MINISTRY_KEYS.map((m) => {
          const c = minister(game, m);
          return (
            <article key={m} className="panel flex flex-col gap-1">
              <p className="text-xs uppercase tracking-widest text-slate-400">{MINISTRIES[m].label}</p>
              <p>{c ? `${c.name} · ${c.specialization}` : <span className="text-slate-500">Kosong</span>}</p>
              {c && <Profile c={c} game={game} />}
              {c ? (
                <button className="btn" disabled={!out.ok} title={out.detail}
                  onClick={() => confirm(`Berhentikan ${c.name}?`) && updateGame((g) => dismiss(g, m))}>{out.ok ? "Berhentikan" : out.detail}</button>
              ) : (
                <button className="btn" onClick={() => { setOpen(m); setQuery(""); }}>Cari kandidat</button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
