import { useEffect, useRef, useState } from "react";
import { projectType } from "@/core/command/catalog";
import type { Project } from "@/core/nation/types";
import { SIZE, type Tile, type World } from "@/core/world/types";

const LAYERS = { terrain: "Medan", provinces: "Provinsi", resources: "Sumber daya", population: "Penduduk", infrastructure: "Infrastruktur" } as const;
type Layer = keyof typeof LAYERS;

const TERRAIN_COLOR: Record<Tile["t"], string> = { laut: "#17406b", danau: "#3b82c4", dataran: "#8fae5d", pertanian: "#d6bd4f", hutan: "#2f6b3f", gurun: "#d9b98a", tundra: "#cdd8dc", perbukitan: "#9a7b52", pegunungan: "#6e6660" };
const PROVINCE_COLOR = ["#c0504d", "#4f81bd", "#9bbb59", "#8064a2", "#f79646", "#4bacc6", "#d99694", "#b7a57a"];
const MINERALS = { minyak: ["Minyak", "#111111"], gas: ["Gas", "#e5e7eb"], batubara: ["Batu bara", "#6b7280"], besi: ["Besi", "#b91c1c"], tembaga: ["Tembaga", "#ea580c"], emas: ["Emas", "#facc15"], tanahJarang: ["Tanah jarang", "#d946ef"] } as const;
const PX = 12;

export default function MapScreen({ world, projects = [] }: { world: World; projects?: Project[] }) {
  const [layer, setLayer] = useState<Layer>("terrain");
  const [picked, setPicked] = useState<number | null>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => setPicked(null), [world]);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const max = Math.max(...world.tiles.map((t) => t.pop));
    const fill = (x: number, y: number, color: string, inset = 0, size = PX) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * PX + inset, y * PX + inset, size - inset * 2, size - inset * 2);
    };
    world.tiles.forEach((t, i) => {
      const x = i % SIZE, y = (i / SIZE) | 0;
      const water = t.prov < 0;
      let color = TERRAIN_COLOR[t.t];
      if (!water && layer === "provinces") color = PROVINCE_COLOR[t.prov % PROVINCE_COLOR.length];
      if (!water && (layer === "population" || layer === "resources" || layer === "infrastructure")) color = "#334155";
      if (!water && layer === "population") color = `hsl(${55 - 55 * Math.sqrt(t.pop / max)} 85% ${18 + 45 * Math.sqrt(t.pop / max)}%)`;
      fill(x, y, color);
      if (t.river && (layer === "terrain" || layer === "infrastructure")) fill(x, y, "#60a5fa", 3);
      if (layer === "resources" && t.mineral) fill(x, y, MINERALS[t.mineral][1], 1);
      if (layer === "infrastructure" && t.road) fill(x, y, "#fbbf24", 4);
      if (layer === "provinces" && !water) {
        // district borders
        const right = world.tiles[i + 1], down = world.tiles[i + SIZE];
        ctx.fillStyle = "rgba(0,0,0,.55)";
        if (x < SIZE - 1 && right.prov === t.prov && right.dist !== t.dist) ctx.fillRect(x * PX + PX - 1, y * PX, 1, PX);
        if (down && down.prov === t.prov && down.dist !== t.dist) ctx.fillRect(x * PX, y * PX + PX - 1, PX, 1);
      }
    });
    const mark = (x: number, y: number, label: string, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * PX + PX / 2, y * PX + PX / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x * PX + PX / 2, y * PX + PX / 2 + 1);
    };
    if (layer === "infrastructure") {
      world.ports.forEach((p) => mark(p.x, p.y, "P", "#7dd3fc"));
      mark(world.airport.x + 2 < SIZE ? world.airport.x + 2 : world.airport.x - 2, world.airport.y, "U", "#e9d5ff");
    }
    if (layer === "infrastructure") {
      // development zones: every approved project with a location
      for (const p of projects) {
        if (p.tile !== null) mark(p.tile % SIZE, (p.tile / SIZE) | 0, projectType(p.projectId).name[0], p.done ? "#86efac" : "#fdba74");
      }
    }
    mark(world.capital.x, world.capital.y, "★", "#fde68a");
    if (picked !== null) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.strokeRect((picked % SIZE) * PX, ((picked / SIZE) | 0) * PX, PX, PX);
    }
  }, [world, layer, picked, projects]);

  function pick(e: React.MouseEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(SIZE - 1, Math.floor(((e.clientX - box.left) / box.width) * SIZE));
    const y = Math.min(SIZE - 1, Math.floor(((e.clientY - box.top) / box.height) * SIZE));
    setPicked(y * SIZE + x);
  }

  const tile = picked === null ? null : world.tiles[picked];
  const province = tile && tile.prov >= 0 ? world.provinces[tile.prov] : null;

  return (
    <section className="panel">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(LAYERS) as Layer[]).map((key) => (
          <button key={key} aria-pressed={layer === key} className={`btn ${layer === key ? "btn-on" : ""}`} onClick={() => setLayer(key)}>
            {LAYERS[key]}
          </button>
        ))}
      </div>
      <canvas ref={ref} width={SIZE * PX} height={SIZE * PX} onClick={pick} role="img"
        aria-label={`Peta ${LAYERS[layer]}`} className="mx-auto mt-3 w-full max-w-2xl rounded" />
      <p className="mt-2 text-sm" role="status">
        {!tile ? "Ketuk peta untuk melihat detail petak." : [
          tile.t + (tile.river ? " (sungai)" : ""),
          province && `Provinsi ${province.name}, distrik ${province.districts[tile.dist].name}`,
          province && `${tile.pop.toLocaleString("id-ID")} jiwa`,
          tile.mineral && MINERALS[tile.mineral][0],
          tile.road && "ada jalan",
          ...projects.filter((p) => p.tile === picked).map((p) => `${projectType(p.projectId).name} (${p.done ? "selesai" : "dibangun"})`),
        ].filter(Boolean).join(" · ")}
      </p>
      {layer === "resources" && (
        <ul className="mt-2 flex flex-wrap gap-3 text-xs">
          {Object.values(MINERALS).map(([name, color]) => (
            <li key={name} className="flex items-center gap-1"><span className="inline-block size-3 border border-slate-500" style={{ background: color }} />{name}</li>
          ))}
        </ul>
      )}
      {layer === "provinces" && (
        <ul className="mt-2 flex flex-wrap gap-3 text-xs">
          {world.provinces.map((p, k) => (
            <li key={p.name} className="flex items-center gap-1"><span className="inline-block size-3" style={{ background: PROVINCE_COLOR[k % PROVINCE_COLOR.length] }} />{p.name}</li>
          ))}
        </ul>
      )}
      {layer === "infrastructure" && <p className="mt-2 text-xs text-slate-400">Kuning: jalan · P: pelabuhan · U: bandara · ★: ibu kota · huruf hijau/jingga: proyek selesai/berjalan</p>}
    </section>
  );
}
