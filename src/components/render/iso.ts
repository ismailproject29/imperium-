import type { Project } from "@/core/nation/types";
import { SIZE, type Tile } from "@/core/world/types";

export const TW = 32, TH = 16;
const TOP = 48;
export const WIDTH = SIZE * TW, HEIGHT = SIZE * TH + TOP + 16;

export const project2d = (x: number, y: number) => ({ x: WIDTH / 2 + ((x - y) * TW) / 2, y: TOP + ((x + y) * TH) / 2 });
export function unproject(px: number, py: number) {
  const a = (px - WIDTH / 2) / (TW / 2), b = (py - TOP) / (TH / 2);
  return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) };
}

const GROUND: Record<Tile["t"], string> = { laut: "#1b4d7e", danau: "#3b82c4", dataran: "#8fae5d", pertanian: "#d6bd4f", hutan: "#4c7d46", gurun: "#d9b98a", tundra: "#cdd8dc", perbukitan: "#a08a5a", pegunungan: "#7d746c" };

type Ctx = CanvasRenderingContext2D;
function poly(ctx: Ctx, color: string, points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}
const diamond = (ctx: Ctx, color: string, x: number, y: number, s = 1) => poly(ctx, color, [x, y - (TH / 2) * s, x + (TW / 2) * s, y, x, y + (TH / 2) * s, x - (TW / 2) * s, y]);

/** A shaded box standing on the tile; roof: flat, or a pitched cap. */
function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, roof?: string) {
  const d = w / 2;
  poly(ctx, color, [x - w, y, x, y + d, x, y + d - h, x - w, y - h]);
  poly(ctx, color, [x + w, y, x, y + d, x, y + d - h, x + w, y - h]);
  poly(ctx, "rgba(0,0,0,.3)", [x + w, y, x, y + d, x, y + d - h, x + w, y - h]);
  poly(ctx, roof ?? "#e5e7eb", [x - w, y - h, x, y - h - d, x + w, y - h, x, y - h + d]);
}
const tree = (ctx: Ctx, x: number, y: number) => poly(ctx, "#1f4d2b", [x - 4, y, x, y - 10, x + 4, y]);

export function drawTile(ctx: Ctx, t: Tile, tx: number, ty: number, decorate: boolean, capital: boolean) {
  const { x, y } = project2d(tx, ty);
  diamond(ctx, GROUND[t.t], x, y);
  if (t.river) diamond(ctx, "#60a5fa", x, y, 0.55);
  if (t.road) diamond(ctx, "#44403c", x, y, 0.4);
  if (!decorate) return;
  const seed = (tx * 31 + ty * 17) % 7;
  if (capital) {
    box(ctx, x, y, 11, 22, "#e7d7a8", "#b91c1c");
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", x, y - 28);
  } else if (t.pop > 25000) box(ctx, x, y, 7, 12 + seed * 2, "#94a3b8");
  else if (t.pop > 6000 && seed < 4) box(ctx, x, y, 5, 5, "#e2c9a0", "#b45309");
  else if (t.t === "pegunungan") {
    poly(ctx, "#5b534d", [x - 14, y, x, y - 18 - seed, x + 14, y, x, y + 6]);
    poly(ctx, "#f1f5f9", [x - 4, y - 13 - seed, x, y - 18 - seed, x + 4, y - 13 - seed]);
  } else if (t.t === "perbukitan" && seed < 3) poly(ctx, "#8a7448", [x - 10, y, x, y - 8, x + 10, y]);
  else if (t.t === "hutan") { tree(ctx, x - 6, y + 1); tree(ctx, x + 5, y - 1); if (seed > 3) tree(ctx, x, y + 4); }
}

export function drawProject(ctx: Ctx, p: Project, tx: number, ty: number) {
  const { x, y } = project2d(tx, ty);
  if (!p.done) {
    const done = p.progress / p.duration;
    diamond(ctx, "#a16207", x, y);
    if (done > 0.1) box(ctx, x, y, 8, 4 + done * 16, "#9ca3af");
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 10, y - 26, 20, 26);
    ctx.beginPath(); ctx.moveTo(x - 10, y - 26); ctx.lineTo(x + 10, y); ctx.stroke();
    return;
  }
  diamond(ctx, "#9ca3af", x, y);
  switch (p.projectId) {
    case "bandara": poly(ctx, "#1f2937", [x - 14, y - 1, x - 10, y - 4, x + 14, y + 1, x + 10, y + 4]); box(ctx, x - 6, y + 2, 3, 16, "#e5e7eb", "#38bdf8"); break;
    case "jalan": diamond(ctx, "#1f2937", x, y, 0.7); box(ctx, x, y, 3, 3, "#facc15"); break;
    case "kereta": box(ctx, x - 5, y, 5, 6, "#dc2626"); box(ctx, x + 5, y + 3, 5, 6, "#dc2626"); break;
    case "pelabuhan": box(ctx, x - 5, y + 2, 7, 5, "#0e7490"); box(ctx, x + 6, y - 1, 2, 22, "#f97316"); break;
    case "sekolah": case "vokasi": box(ctx, x, y, 10, 8, "#fbbf24", "#b91c1c"); break;
    case "universitas": box(ctx, x, y, 11, 10, "#d6a77a", "#7c2d12"); box(ctx, x, y - 10, 3, 10, "#fef3c7", "#7c2d12"); break;
    case "rs": case "puskesmas": box(ctx, x, y, 9, p.projectId === "rs" ? 18 : 8, "#f8fafc"); ctx.fillStyle = "#dc2626"; ctx.fillRect(x - 2, y - 27 + (p.projectId === "rs" ? 0 : 10), 4, 12); ctx.fillRect(x - 6, y - 23 + (p.projectId === "rs" ? 0 : 10), 12, 4); break;
    case "rusun": box(ctx, x - 6, y, 5, 18, "#fdba74"); box(ctx, x + 6, y + 2, 5, 14, "#fdba74"); break;
    case "irigasi": poly(ctx, "#d1d5db", [x - 14, y, x + 14, y, x + 10, y - 9, x - 10, y - 9]); diamond(ctx, "#38bdf8", x, y - 9, 0.5); break;
    case "tani": diamond(ctx, "#65a30d", x, y); box(ctx, x, y, 6, 7, "#b91c1c", "#7f1d1d"); break;
    case "industri": case "pltu": box(ctx, x, y, 11, 8, "#78716c", "#44403c"); box(ctx, x + 4, y - 4, 2, p.projectId === "pltu" ? 28 : 18, "#b91c1c"); ctx.fillStyle = "rgba(229,231,235,.7)"; ctx.beginPath(); ctx.arc(x + 6, y - (p.projectId === "pltu" ? 38 : 28), 5, 0, 7); ctx.fill(); break;
    case "surya": for (const dx of [-8, 0, 8]) diamond(ctx, "#1e3a8a", x + dx, y + dx / 4, 0.35); box(ctx, x, y - 2, 1, 20, "#f8fafc"); break;
    case "teknopark": box(ctx, x, y, 9, 14, "#22d3ee", "#a5f3fc"); break;
    case "pangkalan": box(ctx, x, y, 11, 7, "#4d7c0f", "#365314"); box(ctx, x - 8, y - 2, 2, 14, "#365314"); break;
    case "hutan": diamond(ctx, "#166534", x, y); for (const [dx, dy] of [[-7, 0], [0, -3], [7, 1], [0, 4]]) tree(ctx, x + dx, y + dy); break;
    case "wisata": box(ctx, x, y, 8, 7, "#f9a8d4", "#db2777"); tree(ctx, x + 11, y); break;
    default: box(ctx, x, y, 8, 8, "#94a3b8");
  }
}
