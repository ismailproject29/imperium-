import type { Flag } from "@/core/politics/state";

export const PATTERNS: Record<string, string> = { polos: "Polos", dua: "Dua pita", tiga: "Tiga pita", tegak: "Tiga tegak", diagonal: "Diagonal", salib: "Silang tegak" };
export const SHAPES: Record<string, string> = { bintang: "Bintang", lingkaran: "Lingkaran", sabit: "Sabit", segitiga: "Segitiga", persegi: "Persegi", matahari: "Matahari" };

const star = (points: number, inner: number) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2, r = i % 2 ? inner : 1;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(" ");

function Shape({ shape }: { shape: string }) {
  if (shape === "bintang") return <polygon points={star(5, 0.4)} />;
  if (shape === "matahari") return <polygon points={star(12, 0.65)} />;
  if (shape === "segitiga") return <polygon points="0,-1 0.87,0.5 -0.87,0.5" />;
  if (shape === "persegi") return <rect x={-0.8} y={-0.8} width={1.6} height={1.6} />;
  if (shape === "sabit") return <path d="M0.5,-0.87 A1,1 0 1 0 0.5,0.87 A0.8,0.8 0 1 1 0.5,-0.87Z" />;
  return <circle r={1} />;
}

/** 90 x 60 canvas. */
export default function FlagView({ flag, className, onPick }: { flag: Flag; className?: string; onPick?: (x: number, y: number) => void }) {
  const [a, b, c] = flag.colors;
  return (
    <svg viewBox="0 0 90 60" className={className} role="img" aria-label="Bendera negara"
      onClick={onPick && ((e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onPick(Math.round(((e.clientX - box.left) / box.width) * 90), Math.round(((e.clientY - box.top) / box.height) * 60));
      })}>
      <rect width={90} height={60} fill={a} />
      {flag.pattern === "dua" && <rect y={30} width={90} height={30} fill={b} />}
      {flag.pattern === "tiga" && <><rect y={20} width={90} height={20} fill={b} /><rect y={40} width={90} height={20} fill={c} /></>}
      {flag.pattern === "tegak" && <><rect x={30} width={30} height={60} fill={b} /><rect x={60} width={30} height={60} fill={c} /></>}
      {flag.pattern === "diagonal" && <polygon points="90,0 90,60 0,60" fill={b} />}
      {flag.pattern === "salib" && <><rect x={24} width={12} height={60} fill={b} /><rect y={24} width={90} height={12} fill={b} /></>}
      {flag.symbols.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) scale(${s.size})`} fill={s.color}><Shape shape={s.shape} /></g>
      ))}
    </svg>
  );
}
