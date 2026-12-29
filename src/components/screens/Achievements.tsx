import { formatGameDate } from "@/core/date";
import { ACHIEVEMENTS, reputation } from "@/core/nation/achievements";
import type { GameState } from "@/core/types";

export default function Achievements({ game }: { game: GameState }) {
  const n = game.nation!;
  return (
    <div className="flex flex-col gap-3">
      <section className="panel">
        <h2 className="title">Reputasi internasional: {reputation(game)}/100</h2>
        <p className="text-sm text-slate-400">Pemerintahan ke-{n.regime}. Semua lembaga di sini fiktif; penghargaan tidak memberi bonus ekonomi.</p>
      </section>
      {ACHIEVEMENTS.map((a) => {
        const got = n.achievements.find((x) => x.id === a.id);
        return (
          <article key={a.id} className={`panel text-sm ${got ? "border-amber-300" : "opacity-60"}`}>
            <p><b>{got ? "★ " : ""}{a.title}</b> · {a.by}</p>
            <p>{got ? `Diraih ${formatGameDate(got.day)}` : a.need}</p>
          </article>
        );
      })}
    </div>
  );
}
