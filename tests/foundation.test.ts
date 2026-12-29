import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { newGame, renameCountry, setSpeed } from "@/core/actions";
import { tick, type System } from "@/core/engine";
import { createRng } from "@/core/rng";
import { migrate } from "@/persistence/migrations";
import { deleteSave, listSaves, loadGame, saveGame } from "@/persistence/saves";

describe("mesin", () => {
  it("RNG deterministik", () => {
    const a = createRng(42), b = createRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("jeda menghentikan waktu; normal dan cepat maju sesuai laju", () => {
    const g = newGame("Nusa", 1);
    expect(tick(g, 5000).state.clock.day).toBe(0);
    expect(tick(setSpeed(g, "normal"), 2500)).toMatchObject({ remainderMs: 500, state: { clock: { day: 2 } } });
    expect(tick(setSpeed(g, "fast"), 1000).state.clock.day).toBe(5);
  });
  it("sistem terdaftar berjalan sekali per hari", () => {
    let calls = 0;
    const count: System = (s) => (calls++, s);
    tick(setSpeed(newGame("Nusa", 1), "fast"), 600, [count]);
    expect(calls).toBe(3);
  });
  it("nama divalidasi dan keputusan dicatat", () => {
    expect(() => newGame("   ", 1)).toThrow();
    const g = renameCountry(newGame("Nusa", 1), "  Nusa   Raya ");
    expect(g.country.name).toBe("Nusa Raya");
    expect(g.history).toHaveLength(2);
    expect(renameCountry(g, "")).toBe(g);
  });
});

describe("simpanan", () => {
  it("simpan, daftar, muat (dalam keadaan jeda), hapus", async () => {
    const g = setSpeed(newGame("Nusa", 7), "fast");
    await saveGame("1", g);
    await saveGame("2", renameCountry(g, "Lain"));
    expect(await listSaves()).toHaveLength(2);
    expect(await loadGame("1")).toEqual(setSpeed(g, "paused"));
    await deleteSave("1");
    await expect(loadGame("1")).rejects.toThrow("Slot kosong");
  });
  it("migrasi menaikkan versi lama; menolak versi baru dan data rusak", () => {
    const g = newGame("Nusa", 1);
    const { world, politics, nation, ...v1 } = g;
    const up = migrate({ ...v1, schemaVersion: 1 });
    expect(up.schemaVersion).toBe(4);
    expect(up.nation).toBe(nation);
    expect(up.politics).toBe(politics);
    expect(up.world).toEqual(world);
    expect(() => migrate({ ...g, schemaVersion: 99 })).toThrow("lebih baru");
    expect(() => migrate({ schemaVersion: 4 })).toThrow("rusak");
    expect(() => migrate(null)).toThrow("rusak");
  });
});
