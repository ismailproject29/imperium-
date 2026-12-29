import { formatGameDate } from "@/core/date";
import type { GameState } from "@/core/types";

export default function Overview({ game }: { game: GameState }) {
  const stats = [
    ["Hari menjabat", String(game.clock.day + 1)],
    ["Penduduk", `${(game.world.society.population / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} juta`],
    ["Legitimasi", `${game.politics?.legitimacy ?? 0}%`],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="panel">
            <p className="text-xs uppercase tracking-widest text-slate-400">{label}</p>
            <p className="mt-1 text-2xl text-amber-100">{value}</p>
          </div>
        ))}
      </div>
      {game.politics && (
        <section className="panel text-center">
          <p className="font-serif text-lg italic text-amber-100">“{game.politics.identity.motto}”</p>
          <p className="mt-1 text-sm text-slate-400">
            {game.politics.identity.identity} · warga {game.politics.identity.demonym} · ibu kota {game.politics.identity.capital} · mata uang {game.politics.identity.currency} ({game.politics.identity.symbol})
          </p>
        </section>
      )}
      <section className="panel">
        <h2 className="title">Tantangan nasional</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {game.world.challenges.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>
      <section className="panel">
        <h2 className="title">Catatan sejarah</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {[...game.history].reverse().map((h) => (
            <li key={h.id}>
              <span className="text-slate-400">{formatGameDate(h.day)}</span> — {h.text}
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-slate-400">
        Mulai dengan melantik kabinet, beri instruksi di Kantor Presiden, lalu jalankan waktu.
      </p>
    </div>
  );
}
