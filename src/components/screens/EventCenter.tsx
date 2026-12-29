import { formatGameDate } from "@/core/date";
import { resolveEvent } from "@/core/nation/events";
import type { GameState } from "@/core/types";
import { updateGame } from "@/state/store";

export default function EventCenter({ game }: { game: GameState }) {
  const events = [...game.nation!.events].reverse();
  if (!events.length) return <p className="panel">Belum ada peristiwa. Peristiwa muncul sesuai kondisi negara saat waktu berjalan.</p>;
  return (
    <div className="flex flex-col gap-3">
      {events.map((e) => (
        <article key={e.id} className={`panel text-sm ${!e.resolved && e.critical ? "border-red-400" : ""}`}>
          <h3 className="title">{e.title}</h3>
          <p className="text-slate-400">{formatGameDate(e.day)}</p>
          <p className="my-1">{e.text}</p>
          {e.resolved ? <p className="text-slate-400">Tindakan: {e.resolved}</p> : (
            <>
              <p className="mb-2 text-xs text-slate-500">Jika dibiarkan 30 hari, pilihan terakhir berlaku.</p>
              <div className="flex flex-col gap-2">
                {e.choices.map((c) => (
                  <button key={c.id} className="btn text-left" onClick={() => updateGame((g) => resolveEvent(g, e.id, c.id))}>
                    {c.label}{c.violation ? " — melanggar konstitusi" : ""}
                  </button>
                ))}
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
