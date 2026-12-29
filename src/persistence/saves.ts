import type { GameState } from "@/core/types";
import { migrate } from "./migrations";

export const SLOTS = ["auto", "1", "2", "3", "4", "5"] as const;
export type SlotId = (typeof SLOTS)[number];

export interface SaveRecord {
  slot: SlotId;
  savedAt: number;
  data: GameState;
}

const DB = "presidential";
const STORE = "saves";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "slot" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveGame(slot: SlotId, state: GameState): Promise<void> {
  const record: SaveRecord = { slot, savedAt: Date.now(), data: state };
  await run("readwrite", (s) => s.put(record));
}

export const listSaves = () => run<SaveRecord[]>("readonly", (s) => s.getAll());

export async function loadGame(slot: SlotId): Promise<GameState> {
  const record = await run<SaveRecord | undefined>("readonly", (s) => s.get(slot));
  if (!record) throw new Error("Slot kosong.");
  const state = migrate(record.data);
  return { ...state, clock: { ...state.clock, speed: "paused" } };
}

export async function deleteSave(slot: SlotId): Promise<void> {
  await run("readwrite", (s) => s.delete(slot));
}
