import { useCallback, useEffect, useState } from "react";
import { formatGameDate } from "@/core/date";
import type { GameState } from "@/core/types";
import { SLOTS, deleteSave, listSaves, loadGame, saveGame, type SaveRecord, type SlotId } from "@/persistence/saves";
import { setGame } from "@/state/store";

export default function SaveLoad({ game, onLoaded }: { game: GameState | null; onLoaded?: () => void }) {
  const [saves, setSaves] = useState<SaveRecord[]>([]);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => setSaves(await listSaves()), []);
  const attempt = async (work: () => Promise<void>) => {
    try {
      setMessage("");
      await work();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Penyimpanan browser tidak bisa diakses.");
    }
  };

  // Refresh when the autosave may have written a new record.
  const day = game?.clock.day;
  useEffect(() => { void attempt(refresh); }, [refresh, day]);

  const save = (slot: SlotId, used: boolean) =>
    attempt(async () => {
      if (!game || (used && !confirm(`Timpa slot ${slot}?`))) return;
      await saveGame(slot, game);
      await refresh();
      setMessage(`Tersimpan di slot ${slot}.`);
    });

  const load = (slot: SlotId) =>
    attempt(async () => {
      if (game && !confirm("Muat simpanan ini? Kemajuan yang belum disimpan akan hilang.")) return;
      const state = await loadGame(slot);
      onLoaded?.();
      setGame(state);
      setMessage("Simpanan dimuat.");
    });

  const remove = (slot: SlotId) =>
    attempt(async () => {
      if (!confirm("Hapus simpanan ini permanen?")) return;
      await deleteSave(slot);
      await refresh();
    });

  return (
    <section className="panel">
      <h2 className="title">Arsip negara</h2>
      <ul className="mt-2 divide-y divide-slate-700">
        {SLOTS.map((slot) => {
          const rec = saves.find((s) => s.slot === slot);
          const label = slot === "auto" ? "Otomatis" : `Slot ${slot}`;
          return (
            <li key={slot} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="text-sm">
                <p>{label}: {rec ? rec.data?.country?.name ?? "data rusak" : <span className="text-slate-500">kosong</span>}</p>
                {rec && Number.isInteger(rec.data?.clock?.day) && (
                  <p className="text-xs text-slate-400">
                    {formatGameDate(rec.data.clock.day)} · disimpan {new Date(rec.savedAt).toLocaleString("id-ID")}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                {game && slot !== "auto" && <button className="btn" onClick={() => save(slot, !!rec)}>Simpan</button>}
                {rec && <button className="btn" onClick={() => load(slot)}>Muat</button>}
                {rec && <button className="btn" onClick={() => remove(slot)}>Hapus</button>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-amber-200" role="status">{message}</p>
      <button className={`btn mt-2 ${game ? "" : "hidden"}`}
        onClick={() => { if (confirm("Kembali ke menu? Kemajuan yang belum disimpan akan hilang.")) setGame(null); }}>
        Ke menu utama
      </button>
    </section>
  );
}
