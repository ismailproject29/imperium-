import { MINISTRY_KEYS, MINISTRIES } from "../cabinet/candidates";
import { minister, relationOf } from "../cabinet/actions";
import { record } from "../history";
import { defaultConstitution, type SystemKey, SYSTEMS } from "../politics/government";
import { GROUPS, type Group } from "../politics/ideology";
import { approval, groupSupport } from "../politics/state";
import { clamp, createRng } from "../rng";
import type { GameState } from "../types";
import { figures } from "./figures";
import type { Choice, GameEvent, Indicator } from "./types";

type Draft = Omit<GameEvent, "id" | "day" | "resolved" | "critical"> & { critical?: boolean };

function push(state: GameState, d: Draft): GameState {
  const n = state.nation!;
  const event: GameEvent = { critical: false, ...d, id: n.nextId, day: state.clock.day, resolved: null };
  const clock = event.critical ? { ...state.clock, speed: "paused" as const } : state.clock;
  return { ...state, clock, nation: { ...n, nextId: n.nextId + 1, events: [...n.events, event].slice(-60) } };
}

const freshMood = () => Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0])) as Record<Group, number>;

/** A constitutional hand-over: the institutions stay, the cabinet and mandate are new. */
function succession(state: GameState, text: string): GameState {
  const p = state.politics!, n = state.nation!;
  return record({
    ...state,
    politics: { ...p, legitimacy: clamp(p.legitimacy + 5), legislatureSupport: p.constitution.legislature === "tiada" ? 0 : 55, emergencySince: null },
    nation: { ...n, cabinet: {}, proposals: [], mood: freshMood(), regime: n.regime + 1, violations: 0, termStart: state.clock.day, terms: 1, coupWarned: null },
  }, text);
}

/** Coup or revolution: the constitution and institutions are replaced. */
function overthrow(state: GameState, system: SystemKey, text: string): GameState {
  const p = state.politics!, n = state.nation!;
  const constitution = defaultConstitution(system);
  const support = groupSupport(state.world, p.ideology, constitution);
  return record({
    ...state,
    politics: { ...p, system, constitution, support, legitimacy: 45, militaryLoyalty: system === "militer" ? 75 : 55,
      legislatureSupport: constitution.legislature === "tiada" ? 0 : 50, emergencySince: null, lastAmendmentDay: null },
    nation: { ...n, cabinet: {}, proposals: [], events: n.events.map((e) => (e.resolved ? e : { ...e, resolved: "Gugur bersama pemerintahan lama" })),
      mood: freshMood(), regime: n.regime + 1, violations: 0, termStart: state.clock.day, terms: 1, calmSince: state.clock.day, coupWarned: null },
  }, text);
}

export function resolveEvent(state: GameState, eventId: number, choiceId: string): GameState {
  const n = state.nation!, p = state.politics!;
  const event = n.events.find((e) => e.id === eventId && !e.resolved);
  const choice = event?.choices.find((c) => c.id === choiceId);
  if (!event || !choice) return state;
  const e = { ...state.world.economy };
  e.debt = Math.round((e.debt + (e.gdp * (choice.cost ?? 0)) / 100) * 1000) / 1000;
  const mood = { ...n.mood };
  const support = { ...p.support };
  for (const [g, v] of Object.entries(choice.mood ?? {})) {
    mood[g as Group] += v!;
    support[g as Group] = clamp(support[g as Group] + v!);
  }
  const indicators = { ...n.indicators };
  for (const [k, v] of Object.entries(choice.indicators ?? {})) indicators[k as Indicator] = clamp(indicators[k as Indicator] + v!);
  let cabinet = n.cabinet;
  if (event.data !== undefined && choice.id === "pecat") {
    cabinet = { ...n.cabinet };
    delete cabinet[MINISTRY_KEYS[event.data]];
  }
  const next: GameState = {
    ...state,
    world: { ...state.world, economy: e },
    politics: { ...p, support, legitimacy: clamp(p.legitimacy + (choice.legitimacy ?? 0)), militaryLoyalty: clamp(p.militaryLoyalty + (choice.military ?? 0)),
      legislatureSupport: p.constitution.legislature === "tiada" ? 0 : clamp(p.legislatureSupport + (choice.legislature ?? 0)) },
    nation: { ...n, cabinet, mood, indicators, shock: n.shock + (choice.shock ?? 0), violations: n.violations + (choice.violation ? 1 : 0),
      events: n.events.map((x) => (x.id === eventId ? { ...x, resolved: choice.label } : x)) },
  };
  return record(next, `${choice.violation ? "PELANGGARAN: " : ""}${event.title} — ${choice.label}.`);
}

const c = (id: string, label: string, effect: Omit<Choice, "id" | "label"> = {}): Choice => ({ id, label, ...effect });

function disaster(state: GameState, rng: () => number): Draft | null {
  const w = state.world, n = state.nation!;
  const share = (f: (t: (typeof w.tiles)[number]) => boolean) => w.tiles.filter((t) => t.prov >= 0 && f(t)).length / w.tiles.length;
  const where = w.provinces[Math.floor(rng() * w.provinces.length)].name;
  const wet = w.climate === "Tropis" || w.climate === "Subtropis";
  const dry = w.climate === "Arid" || w.climate === "Mediterania";
  const aid = (title: string, text: string, group: Group): Draft => ({
    type: "bencana", title, text, choices: [
      c("penuh", "Bantuan penuh (0,4% PDB)", { cost: 0.4, legitimacy: 3, mood: { [group]: 5 } }),
      c("terbatas", "Bantuan terbatas (0,15% PDB)", { cost: 0.15, mood: { [group]: -3 }, shock: -0.3 }),
      c("abai", "Serahkan ke daerah", { legitimacy: -6, mood: { [group]: -12 }, shock: -0.8, indicators: { health: -2 } }),
    ],
  });
  if (share((t) => t.river) > 0.01 && rng() < (wet ? 0.03 : 0.01)) return aid(`Banjir di ${where}`, "Sungai meluap dan merendam permukiman.", "desa");
  if (share((t) => t.t === "pertanian") > 0.04 && rng() < (dry ? 0.03 : 0.006)) return aid(`Kekeringan di ${where}`, "Panen terancam gagal.", "petani");
  if (rng() < share((t) => t.t === "pegunungan") * 0.08) return aid(`Gempa bumi di ${where}`, "Bangunan runtuh di zona pegunungan.", "desa");
  if (rng() < Math.max(0, 65 - n.indicators.health) * 0.0006) return aid(`Wabah penyakit di ${where}`, "Layanan kesehatan kewalahan.", "kota");
  return null;
}

/** Monthly checks. Every crisis needs a real cause in the state; chance only decides the timing. */
function monthly(state: GameState): GameState {
  const rng = createRng(state.seed ^ (state.clock.day * 2654435761));
  let s = state;
  const day = s.clock.day;

  // unanswered events resolve as the last (most passive) option
  for (const ev of s.nation!.events) {
    if (!ev.resolved && day - ev.day >= 30) s = resolveEvent(s, ev.id, ev.choices.at(-1)!.id);
  }
  const has = (type: string) => s.nation!.events.some((e) => e.type === type && (!e.resolved || day - e.day < 180));
  const p = s.politics!, n = s.nation!, e = s.world.economy;
  const app = approval(s.world, p.support);
  const people = figures(s.seed);
  const who = (g: Group) => people.find((f) => f.group === g)?.name ?? "Tokoh masyarakat";

  // --- revolution and coup ---
  if (app < 22 && p.legitimacy < 22) {
    if (has("revolusi") && rng() < 0.35) return overthrow(s, "parlementer", "REVOLUSI: pemerintahan digulingkan rakyat. Konstitusi baru berlaku dan kabinet bubar. Anda memimpin pemerintahan transisi.");
    if (!has("revolusi")) return push(s, { type: "revolusi", critical: true, title: "Gerakan revolusi", text: `${who("oposisi")} menyerukan pergantian pemerintahan.`, choices: [
      c("reformasi", "Janjikan reformasi dan subsidi (1% PDB)", { cost: 1, legitimacy: 14, mood: { pekerja: 10, mahasiswa: 12, oposisi: 10, kota: 8 } }),
      c("represi", "Tindak keras", { violation: true, legitimacy: -8, military: -6, mood: { oposisi: -15, mahasiswa: -12 } }),
      c("diam", "Tidak menanggapi", { legitimacy: -5 })] });
  }
  if (p.system !== "militer" && p.militaryLoyalty < 30 && p.legitimacy < 38) {
    if (n.coupWarned !== null && day - n.coupWarned >= 60 && rng() < 0.3) return overthrow(s, "militer", "KUDETA: militer mengambil alih. Konstitusi diganti, kabinet dibubarkan, hak sipil dicabut. Anda menjadi kepala pemerintahan boneka yang harus membangun ulang pengaruh.");
    if (n.coupWarned === null || !has("kudeta")) {
      s = push(s, { type: "kudeta", critical: true, title: "Peringatan intelijen: rencana kudeta", text: `Loyalitas militer ${p.militaryLoyalty}%. ${who("militer")} menggelar rapat tertutup.`, choices: [
        c("anggaran", "Naikkan kesejahteraan militer (0,8% PDB)", { cost: 0.8, military: 22 }),
        c("dialog", "Dialog terbuka dengan panglima", { military: 8, legitimacy: 2 }),
        c("bersih", "Pecat perwira yang dicurigai", { violation: true, military: -10, legitimacy: -4 }),
        c("abai", "Abaikan")] });
      return { ...s, nation: { ...s.nation!, coupWarned: day } };
    }
  }

  // --- elections and terms ---
  const term = Number(p.constitution.term);
  if (term && p.constitution.election !== "tiada" && day - n.termStart >= term * 360) {
    const limit = Number(p.constitution.limit);
    const vote = Math.round(p.constitution.election === "langsung" ? (app + p.legitimacy) / 2 : p.constitution.election === "parlemen" ? p.legislatureSupport : p.legislatureSupport + 10);
    if (limit && n.terms >= limit) return succession(s, "Masa jabatan mencapai batas konstitusi. Penerus terpilih; Anda melanjutkan sebagai presiden berikutnya dengan kabinet baru.");
    if (vote >= 45) return record({ ...s, nation: { ...n, termStart: day, terms: n.terms + 1 }, politics: { ...p, legitimacy: clamp(p.legitimacy + 8) } }, `Pemilihan: Anda terpilih kembali dengan ${vote}% dukungan.`);
    return succession(s, `Pemilihan: Anda kalah (${vote}% dukungan). Oposisi membentuk pemerintahan; Anda melanjutkan permainan sebagai pemimpin penerus.`);
  }
  if (SYSTEMS[p.system].dismissal === "mosi" && p.constitution.legislature !== "tiada" && p.legislatureSupport < 40) {
    if (has("mosi") && p.legislatureSupport < 33 && rng() < 0.4) return succession(s, "Mosi tidak percaya disahkan. Kabinet jatuh dan pemerintahan baru dibentuk.");
    if (!has("mosi")) return push(s, { type: "mosi", critical: true, title: "Ancaman mosi tidak percaya", text: `Dukungan parlemen tinggal ${p.legislatureSupport}%.`, choices: [
      c("koalisi", "Bagi konsesi untuk koalisi (0,5% PDB)", { cost: 0.5, legislature: 18 }),
      c("lobi", "Lobi fraksi", { legislature: 7 }),
      c("tantang", "Tantang parlemen", { legislature: -6 })] });
  }
  if (n.violations >= 2 && p.constitution.judiciary !== "tunduk" && !has("krisis")) {
    return push(s, { type: "krisis", critical: true, title: "Krisis konstitusi", text: "Mahkamah dan pemerintah saling menyangkal kewenangan.", choices: [
      c("patuh", "Patuhi putusan mahkamah", { legitimacy: 10, legislature: 6 }),
      c("lawan", "Abaikan mahkamah", { violation: true, legitimacy: -15, military: -5 })] });
  }

  // --- protests from the unhappiest group ---
  const [worst, level] = (Object.entries(p.support) as [Group, number][]).filter(([g]) => g !== "militer").sort((a, b) => a[1] - b[1])[0];
  if (level < 40 && !has("protes") && rng() < (40 - level) / 40 + 0.1) {
    return push(s, { type: "protes", critical: level < 20, title: app < 32 ? "Demonstrasi massa" : `Protes ${GROUPS[worst].toLowerCase()}`, text: `${who(worst)} memimpin aksi; dukungan ${GROUPS[worst].toLowerCase()} hanya ${level}%.`, choices: [
      c("negosiasi", "Negosiasi dan konsesi (0,3% PDB)", { cost: 0.3, mood: { [worst]: 12 }, legitimacy: 2 }),
      c("konsultasi", "Konsultasi publik", { mood: { [worst]: 5 } }),
      ...(p.constitution.judiciary !== "tunduk" ? [c("hukum", "Selesaikan lewat pengadilan", { mood: { [worst]: -3 }, legitimacy: 3 })] : []),
      c("bubarkan", "Bubarkan paksa", { violation: p.constitution.rights.includes("berkumpul"), legitimacy: -8, mood: { [worst]: -10, oposisi: -8 }, shock: -0.3 }),
      c("abai", "Biarkan", { mood: { [worst]: -4 }, shock: -0.4, legitimacy: -3 })] });
  }
  const conflict = n.projects.find((pr) => !pr.done && pr.tile !== null && pr.progress > 60);
  if (conflict && n.mood.desa < -6 && !has("sengketa")) {
    return push(s, { type: "sengketa", title: "Sengketa lahan proyek", text: "Warga menggugat ganti rugi pembebasan lahan.", choices: [
      c("ganti", "Tambah ganti rugi (0,2% PDB)", { cost: 0.2, mood: { desa: 8 } }),
      c("hukum", "Hadapi di pengadilan", { mood: { desa: -2 } }),
      c("gusur", "Gusur paksa", { violation: true, legitimacy: -5, mood: { desa: -10 } })] });
  }

  // --- cabinet ---
  for (let k = 0; k < MINISTRY_KEYS.length; k++) {
    const m = MINISTRY_KEYS[k], who2 = minister(s, m);
    if (!who2) continue;
    if (relationOf(s, who2) < 30 && rng() < 0.03) {
      const cabinet = { ...s.nation!.cabinet };
      delete cabinet[m];
      return record({ ...s, nation: { ...s.nation!, cabinet, barred: [...s.nation!.barred, who2.id] } }, `${who2.name} mengundurkan diri dari ${MINISTRIES[m].label} karena hubungan yang retak.`);
    }
    if (who2.conflict && who2.traits.integrity < 45 && !has("skandal") && rng() < 0.05) {
      return push(s, { type: "skandal", data: k, title: `Skandal menteri ${MINISTRIES[m].label}`, text: `${who2.name}: ${who2.conflict.toLowerCase()}.`, choices: [
        c("pecat", "Berhentikan dan usut", { legitimacy: 5 }),
        c("bela", "Bela menteri", { legitimacy: -8, legislature: -5, mood: { oposisi: -8 } })] });
    }
  }
  const seated = MINISTRY_KEYS.flatMap((m) => minister(s, m) ?? []);
  if (seated.length >= 4 && new Set(seated.map((x) => x.ideology)).size >= 4 && !has("sengketaKabinet") && rng() < 0.03) {
    return push(s, { type: "sengketaKabinet", title: "Perselisihan kabinet", text: `${seated[0].name} dan ${seated[1].name} berbeda arah kebijakan secara terbuka.`, choices: [
      c("tengahi", "Tengahi sendiri", { legitimacy: 1 }),
      c("diam", "Biarkan", { legitimacy: -3, legislature: -3, shock: -0.2 })] });
  }

  // --- economy and nature ---
  if (!has("resesi") && rng() < 0.004 + Math.max(0, (e.debt / e.gdp) * 100 - 80) * 0.001) {
    return push(s, { type: "resesi", title: "Guncangan ekonomi", text: "Pasar melemah dan investasi tertahan.", choices: [
      c("stimulus", "Stimulus (1% PDB)", { cost: 1, shock: -0.8 }),
      c("hemat", "Berhemat", { shock: -2, mood: { pekerja: -6 } }),
      c("tunggu", "Tunggu pasar", { shock: -2.5 })] });
  }
  if (n.indicators.energy < 35 && !has("krisisEnergi") && rng() < 0.25) {
    return push(s, { type: "krisisEnergi", title: "Kelangkaan energi", text: "Pemadaman bergilir mengganggu industri.", choices: [
      c("impor", "Impor bahan bakar (0,6% PDB)", { cost: 0.6, indicators: { energy: 8 } }),
      c("gilir", "Teruskan pemadaman", { shock: -1, mood: { pengusaha: -10, kota: -8 } })] });
  }
  const d = disaster(s, rng);
  return d ? push(s, d) : s;
}

export function eventSystem(state: GameState): GameState {
  if (!state.nation || !state.politics || state.clock.day % 30 !== 0) return state;
  return monthly(state);
}
