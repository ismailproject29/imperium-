import type { Group } from "../politics/ideology";
import { createRng, pick } from "../rng";

const ROLES: [string, Group][] = [["Pemimpin oposisi", "oposisi"], ["Ketua partai pendukung", "asn"], ["Pengusaha besar", "pengusaha"], ["Ketua serikat buruh", "pekerja"],
  ["Tokoh tani", "petani"], ["Aktivis mahasiswa", "mahasiswa"], ["Panglima angkatan bersenjata", "militer"], ["Ketua mahkamah", "tokoh"], ["Pemuka agama", "religius"], ["Tokoh adat", "desa"]];
const F = ["Surya", "Ratna", "Bagas", "Melati", "Hendra", "Sekar", "Wira", "Ayu", "Darma", "Kirana"];
const L = ["Adiwangsa", "Purnama", "Kertajaya", "Sasmita", "Wiratama", "Hapsari", "Nalendra", "Cakrawala"];

export function figures(seed: number) {
  const rng = createRng(seed ^ 0xf16);
  return ROLES.map(([role, group]) => ({ role, group, name: `${pick(rng, F)} ${pick(rng, L)}` }));
}
