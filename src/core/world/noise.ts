import { createRng } from "../rng";

/** Fractal value noise in [0,1]. */
export function fbm(seed: number, scale: number) {
  const G = 64;
  const rng = createRng(seed);
  const grid = Array.from({ length: G * G }, rng);
  const at = (x: number, y: number) => grid[(y % G) * G + (x % G)];
  const smooth = (v: number) => v * v * (3 - 2 * v);
  const value = (x: number, y: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
    const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
    const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  return (x: number, y: number) =>
    (value(x / scale, y / scale) + value((2 * x) / scale, (2 * y) / scale) / 2 + value((4 * x) / scale, (4 * y) / scale) / 4) / 1.75;
}
