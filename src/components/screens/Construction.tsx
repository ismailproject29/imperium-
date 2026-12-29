import { projectType } from "@/core/command/catalog";
import { cancelProject } from "@/core/command/proposal";
import type { GameState } from "@/core/types";
import { SIZE } from "@/core/world/types";
import { updateGame } from "@/state/store";
import { num } from "../format";

export default function Construction({ game }: { game: GameState }) {
  const list = [...game.nation!.projects].reverse();
  if (!list.length) return <p className="panel">Belum ada proyek. Beri instruksi di Kantor Presiden, lalu setujui usulannya.</p>;
  return (
    <div className="flex flex-col gap-3">
      {list.map((p) => {
        const type = projectType(p.projectId);
        const where = p.tile === null ? "Nasional" : game.world.provinces[game.world.tiles[p.tile].prov].name + ` (${p.tile % SIZE}, ${(p.tile / SIZE) | 0})`;
        return (
          <article key={p.id} className="panel text-sm">
            <p><b>{type.name}</b> · {where}</p>
            <p className="text-slate-400">{num(p.cost)} miliar · {p.done ? "selesai" : p.stalled ? "terhenti: utang melampaui batas" : `sisa ${p.duration - p.progress} hari`}</p>
            <progress className="h-2 w-full" max={p.duration} value={p.progress} />
            {!p.done && <button className="btn mt-1" onClick={() => confirm("Hentikan proyek ini?") && updateGame((g) => cancelProject(g, p.id))}>Hentikan</button>}
          </article>
        );
      })}
    </div>
  );
}
