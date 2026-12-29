# IMPERIUM

Simulator pemerintahan presiden berbasis browser. Anda bukan perencana kota; Anda Presiden.

Next.js, React, TypeScript, Tailwind, Canvas, IndexedDB. Tanpa server, database, atau API berbayar.

## Fitur
- 1.000 template peta, negara acak dengan geografi, penduduk, dan ekonomi yang saling terkait
- Identitas, editor bendera, ideologi, 10 sistem pemerintahan, konstitusi dan pelanggarannya
- 500 kandidat, 14 kementerian, menteri berbasis aturan (bukan AI)
- Perintah presiden dalam bahasa Indonesia/Inggris (kata kunci), usulan yang harus disetujui
- Peta isometrik dan peta wilayah, 20 proyek/program, anggaran, ekonomi, penduduk
- Protes, skandal, bencana, pemilu, mosi tidak percaya, kudeta, revolusi
- Prestasi fiktif, reputasi, 5 slot simpan + otomatis

## Menjalankan
Butuh Node.js 20.9 ke atas.
```
npm install
npm run dev      # http://localhost:3000
npm test
npm run build
```

## Push ke GitHub
Buat repositori kosong di GitHub, lalu di folder proyek:
```
git init
git add .
git commit -m "IMPERIUM 1.0"
git branch -M main
git remote add origin https://github.com/NAMA-ANDA/imperium.git
git push -u origin main
```

## Deploy ke Vercel
**Add New → Project**, impor repositori, **Deploy**. Tidak perlu environment variable.

## Penyederhanaan di versi ini
- Perintah dibaca dengan kata kunci; kalimat rumit bisa tidak dikenali.
- Kebutuhan tenaga kerja dan lahan ditampilkan tetapi belum membatasi pembangunan.
- Sumber daya yang tidak dimiliki hanya menaikkan biaya (impor); cadangan tidak habis.
- Otonomi daerah dan jumlah kamar parlemen belum punya efek mekanis.
- Mata uang setara 1:1 dengan US$.
- Simpanan tersimpan di browser masing-masing perangkat.

Arsitektur: `ARCHITECTURE.md`.
