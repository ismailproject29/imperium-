const A = ["Ar", "Bel", "Cen", "Dar", "Eka", "Gir", "Han", "Ira", "Jaya", "Kal", "Lum", "Mer", "Nir", "Or", "Pra", "Ras", "Sur", "Tir", "Umb", "Wan"];
const B = ["a", "i", "u", "e", "an", "en", "ar", "or"];
const C = ["wati", "dara", "mora", "ngga", "lan", "ris", "tama", "vara", "sena", "loka", "mandu", "rata"];

export function makeName(rng: () => number, used: Set<string>): string {
  const pick = (l: string[]) => l[Math.floor(rng() * l.length)];
  let name: string;
  do name = pick(A) + pick(B) + pick(C); while (used.has(name));
  used.add(name);
  return name;
}
