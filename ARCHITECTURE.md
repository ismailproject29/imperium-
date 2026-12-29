# IMPERIUM — Arsitektur

## 1. Struktur folder
```
src/
  app/            halaman Next.js (satu halaman, game berjalan di klien)
  core/           MESIN GAME: TypeScript murni, tanpa React/DOM
  state/          store yang menghubungkan mesin ke UI
  persistence/    IndexedDB, migrasi versi save, pengaturan LocalStorage
  components/     UI (shell dan layar)
tests/            tes unit mesin dan save
```
Ditambahkan per fase: `core/world`, `core/politics`, `core/cabinet`, `core/command`,
`core/economy`, `core/construction`, `core/society`, `core/events`,
`core/achievements`, `core/ai` (adapter), `render/` (canvas isometrik).

## 2. Lapisan
```
UI (React) --aksi--> Store --> core (fungsi murni: state lama -> state baru)
                       |
                       +--> persistence (IndexedDB)
```
Aturan: `core/` tidak boleh mengimpor React, DOM, atau penyimpanan. Ini yang
membuat simulasi bisa dites, dan kelak dipindah ke server untuk multiplayer.

## 3. Model data inti (rencana)
`GameState` sekarang berisi `schemaVersion, id, seed, country, clock, history`.
Field berikut ditambahkan lewat migrasi:

| Fase | Entitas | Isi pokok |
|---|---|---|
| 2 | `World` | templateId (0–999), seed, tile[] (tinggi, bioma, sumber daya), provinsi, iklim |
| 2 | `Demographics`, `Economy` | populasi per kelompok, PDB, utang, pengangguran, kemiskinan |
| 3 | `Identity`, `Ideology`, `Government`, `Constitution` | bendera, 4 sumbu ideologi, aturan wewenang |
| 4 | `Candidate`, `Cabinet` | 500 kandidat dibangkitkan dari seed; yang disimpan hanya perubahannya |
| 5 | `Command`, `Proposal` | niat, parameter, kementerian, biaya, risiko, status persetujuan |
| 6 | `Project`, `Building` | lokasi, biaya, tenaga kerja, durasi, dampak |
| 7 | `SocialGroup`, `Figure`, `Crisis`, `GameEvent` | kepuasan, loyalitas militer, pemicu |
| 8 | `Achievement`, `Reputation` | syarat terukur, tanggal diraih |

## 4. Alur simulasi
Satu jam pusat (`useGameLoop`) mengubah waktu nyata menjadi "hari" game.
Setiap hari, `advanceDay` menjalankan daftar `systems` secara berurutan:

harian: konstruksi → kementerian → event/bencana
bulanan: ekonomi → populasi → kepuasan sosial → politik/krisis → prestasi

Sistem baru cukup didaftarkan di pipeline; tidak ada timer tambahan.
Angka acak selalu dari seed + hari, sehingga hasil bisa direproduksi.

## 5. Keputusan desain
- **1.000 peta**: 1.000 templateId parametrik yang dikombinasikan dengan seed, bukan 1.000 file.
- **AI**: interface `MinisterAdvisor` dengan implementasi berbasis aturan. Versi LLM kelak
  berjalan di route server agar API key tidak pernah ada di frontend. UI akan jujur
  menandai jawaban berbasis aturan.
- **Perintah presiden**: teks → niat terstruktur → proposal → persetujuan. Tidak ada
  proyek yang jalan hanya karena teks diketik.

## 6. Status
Fase 1–9 selesai (MVP). Skema save v4 dengan migrasi dari v1–v3.

Urutan sistem harian: konstruksi → ekonomi → masyarakat → politik → peristiwa → prestasi
(selain konstruksi, berjalan tiap 30 hari).

## 7. Titik ekspansi
- AI menteri: implementasikan `MinisterAdvisor` (`core/ai/advisor.ts`) di route server.
- Multiplayer: `core/` murni dan deterministik dari seed, bisa dijalankan di server.
