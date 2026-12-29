import { useEffect, useMemo, useRef, useState } from "react";
import { projectType } from "@/core/command/catalog";
import type { Project } from "@/core/nation/types";
import type { GameState } from "@/core/types";
import { SIZE, type Tile } from "@/core/world/types";
import { drawTile, HEIGHT, TH, TW, WIDTH, project2d, unproject, drawProject } from "../render/iso";

export default function IsoMap({ game }: { game: GameState }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1.5);
  const [view, setView] = useState(() => project2d(game.world.capital.x, game.world.capital.y));
  const [picked, setPicked] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 360, h: 420 });
  const dpr = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const { tiles } = game.world;
  const projects = game.nation!.projects;
  // Redraw the world only when something visible changes, not every game day.
  const stamp = projects.map((p) => `${p.id}:${p.done ? "x" : Math.floor((p.progress / p.duration) * 4)}`).join();

  const scene = useMemo(() => {
    const layer = document.createElement("canvas");
    layer.width = WIDTH;
    layer.height = HEIGHT;
    const ctx = layer.getContext("2d")!;
    const byTile = new Map<number, Project>(projects.flatMap((p) => (p.tile === null ? [] : [[p.tile, p]])));
    for (let sum = 0; sum < SIZE * 2 - 1; sum++) {
      for (let x = Math.max(0, sum - SIZE + 1); x <= Math.min(sum, SIZE - 1); x++) {
        const i = (sum - x) * SIZE + x;
        const built = byTile.get(i);
        drawTile(ctx, tiles[i], x, sum - x, !built, i === game.world.capital.y * SIZE + game.world.capital.x);
        if (built) drawProject(ctx, built, x, sum - x);
      }
    }
    return layer;
  }, [tiles, stamp]); // eslint-disable-line

  useEffect(() => {
    const el = canvas.current!;
    const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, (size.w / 2 - view.x * zoom) * dpr, (size.h / 2 - view.y * zoom) * dpr);
    ctx.drawImage(scene, 0, 0);
    if (picked !== null) {
      const p = project2d(picked % SIZE, (picked / SIZE) | 0);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - TH / 2); ctx.lineTo(p.x + TW / 2, p.y); ctx.lineTo(p.x, p.y + TH / 2); ctx.lineTo(p.x - TW / 2, p.y);
      ctx.closePath();
      ctx.stroke();
    }
  }, [scene, zoom, view, picked, size, dpr]);

  const at = (e: React.PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    return unproject((e.clientX - box.left - size.w / 2) / zoom + view.x, (e.clientY - box.top - size.h / 2) / zoom + view.y);
  };

  const tile: Tile | null = picked === null ? null : tiles[picked];
  const built = picked === null ? undefined : projects.find((p) => p.tile === picked);

  return (
    <section className="panel">
      <div className="mb-2 flex flex-wrap gap-2">
        <button className="btn" onClick={() => setZoom((z) => Math.min(3, z * 1.4))}>Perbesar</button>
        <button className="btn" onClick={() => setZoom((z) => Math.max(0.2, z / 1.4))}>Perkecil</button>
        <button className="btn" onClick={() => setView(project2d(game.world.capital.x, game.world.capital.y))}>Ke ibu kota</button>
      </div>
      <canvas ref={canvas} width={size.w * dpr} height={size.h * dpr} role="img" aria-label="Peta isometrik"
        className="h-[60vh] w-full touch-none rounded bg-slate-950"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 6) return;
          drag.current = { x: e.clientX, y: e.clientY, moved: true };
          setView((v) => ({ x: v.x - dx / zoom, y: v.y - dy / zoom }));
        }}
        onPointerUp={(e) => {
          if (drag.current && !drag.current.moved) {
            const { x, y } = at(e);
            setPicked(x >= 0 && y >= 0 && x < SIZE && y < SIZE ? y * SIZE + x : null);
          }
          drag.current = null;
        }} />
      <p className="mt-2 text-sm" role="status">
        {!tile ? "Geser untuk menjelajah, ketuk petak untuk detail." : [
          tile.t + (tile.river ? " (sungai)" : ""),
          tile.prov >= 0 && `Provinsi ${game.world.provinces[tile.prov].name}`,
          tile.pop > 0 && `${tile.pop.toLocaleString("id-ID")} jiwa`,
          built && `${projectType(built.projectId).name}: ${built.done ? "selesai" : `${Math.floor((built.progress / built.duration) * 100)}%`}`,
        ].filter(Boolean).join(" · ")}
      </p>
      <p className="text-xs text-slate-500">Bangunan berkerangka kuning sedang dibangun. ★ ibu kota.</p>
    </section>
  );
}
