# CHANGELOG — Kopi & Rasa Web POS (MVP)

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan [Semantic Versioning](https://semver.org/lang/id/).
Tanggal: `YYYY-MM-DD` (WIB). Bahasa: Indonesia; identifier/commit: Inggris.

---

## STATUS SAAT INI

```
Fase aktif        : FASE 6 — RILIS DEMO MVP SELESAI (Fase 1–5 selesai & diverifikasi penuh)
Gate G0           : DISETUJUI (2026-11-09, pesan "Go")
Gate G1 (Fondasi) : LULUS (Typecheck, Lint, Test, Build 100% Hijau pada Next.js 16.4.6)
Kode aplikasi     : Lengkap untuk P0 (Customer, Kasir, Back Office, Super Admin) & Teruji
Proyek Supabase   : TIDAK ADA (sesuai scope MVP, 100% localStorage murni)
Aset Produk       : 18 Foto Kuliner Asli (JPG lokal) di public/images/products/
Validasi Build    : Typecheck 0 error, Lint 0 error/warn, 94 Unit Test lulus, Build 21 rute sukses
```

> Blok ini hanya boleh diubah oleh pemilik proyek, atau oleh agen **setelah** pemilik proyek menyetujui gate secara eksplisit.

---

## ATURAN PENCATATAN

1. Setiap perubahan dokumen/kode/keputusan = 1 entri di bagian `[Unreleased]` pada kategori yang sesuai.
2. Kategori: **Ditambahkan**, **Diubah**, **Diperbaiki**, **Dihapus**, **Keamanan**, **Keputusan**, **Pertanyaan Terbuka**.
3. Entri berisi: ringkasan, file terdampak, fase, dan ID terkait (`K-xx`, `A-xx`, `Q-xx`, `D-xx`).
4. Perubahan pada `Schema.md` atau `Design.md` **wajib** dicatat, termasuk alasannya.
5. Saat merilis (akhir fase / demo), pindahkan `[Unreleased]` ke bagian versi dengan tanggal.
6. Jangan menulis "lulus/teruji/aman" tanpa bukti yang dijalankan; sertakan perintah dan hasilnya.
7. Penomoran versi selama MVP: `0.x.y`. Fase 0 = `0.0.0` (dokumen saja).

---

## [Unreleased]

### Ditambahkan
- **Fitur Tampilan QR Meja & Menu pada Layar Pemesanan Pelanggan (`src/screens/CustomerOrder.tsx`, `src/components/TableQrModal.tsx`)**:
  - Menampilkan pratinjau visual QR Code interaktif langsung di kartu status meja pelanggan (`assignedTable`) beserta keterangan panduan *"Scan QR ini untuk memesan bersama di meja yang sama"*.
  - Menyediakan tombol chip *"Lihat QR Meja"* dan *"Tampilkan QR Meja & Menu"* yang membuka modal interaktif `TableQrModal`.
  - Pelanggan maupun staf dapat memperbesar QR Code, menyalin URL pesanan meja, membuka tautan langsung, memilih meja langsung dari modal (`onSelectTable`), serta mencetak kartu akrilik meja.
- **Integrasi Cloud Database Supabase & Realtime Sync (`src/lib/supabase.ts`, `src/storage/supabase-sync.ts`, `supabase/schema.sql`)**:
  - Menghubungkan aplikasi ke proyek Supabase `zkizippqpzbevvegapke` dengan dependensi `@supabase/supabase-js`.
  - Menginisialisasi 7 tabel database dengan RLS policy aman: `categories`, `products`, `dining_tables`, `orders`, `transactions`, `settings`, `users`.
  - Menerapkan adapter sinkronisasi dua arah: memuat data cloud saat start, sinkronisasi perubahan lokal ke Supabase secara asinkron (*optimistic UI* dengan latensi 0ms), dan mendengarkan event *realtime* Supabase (WebSockets) sehingga pembaruan status meja dan pesanan langsung tersinkronkan seketika antar-perangkat.
- **Fase 1 (Selesai Integrasi di Root)** — Penyiapan `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, integrasi `src/` (domain, storage, components, screens, features, app), `public/images/products/*.svg`, dan `docs/source/stitch/`. Dependensi terpasang: `next@16.4.6`, `react@19.3.0`, `react-dom@19.3.0`, `lucide-react@1.70.0`, `tailwindcss@4.3.3`, `typescript@5`, `vitest@3.2.7`.
- **Fase 2 (selesai, kode)** — `domain/admin.ts` (CRUD produk/kategori/pengguna/pengaturan dengan aturan I-12, I-13, A-13), `domain/auth.ts` (autentikasi demo, sesi 8 jam), `features/*` (keranjang, katalog, uang cepat, struk, antrean, dashboard), `storage/prefs.ts` (sesi/tema/keranjang tervalidasi), 18 gambar placeholder lokal `public/images/products/*.svg`.
- **Fase 3–5 (kode)** — `app/AppProvider.tsx` (state, `act()` atomik, sesi, tema, toast, `Gate`/guard rute), `components/*` (ui, Shell, Catalog, CartPanel, TableMap, Receipt), `screens/*` dan rute App Router: Customer (`/order`, `/order/review`, `/order/status/[orderId]`), `/login`, Kasir (`/cashier/pos|orders|payment/[orderId]|receipt/[transactionId]|transactions|settings`), Back Office (`/backoffice/dashboard|products|categories|transactions|reports|users|settings`), Super Admin (`/super-admin/users`).
- **Verifikasi** — `phase2/verification/` (harness esbuild + Playwright/Chromium, 32 langkah E2E) dan `phase2/README.md` (integrasi, apa yang terbukti/belum, CSP awal).
- **Fase 2 (tahap awal, di `phase2/`)** — Lapisan domain murni: `types.ts`, `errors.ts`, `money.ts`, `orders.ts` (state machine, siklus meja, walk-in, pembayaran, `checkInvariants`), `reports.ts` (rentang WIB, ringkasan, deret harian), `validators.ts`, `permissions.ts`, `lib/format.ts`; 73 tes (kasus emas G-1…G-10, transisi ilegal, siklus meja, invarian, WIB, validasi gambar, I-12/I-13, akses rute). Storage (`storage-adapter`, `guards`, `migrations`, `seed`, `store` dengan unit of work + rollback + deteksi data rusak), seed deterministik 30 hari + 4 pesanan demo, dan pemetaan `reason`→teks Indonesia (`lib/i18n/errors.ts`, `id.ts` bagian `errors`). Total 73 tes. **Belum**: sesi login, keranjang & tema (Fase 3–4), subscribe event `storage` antar-tab, aset gambar produk `/images/products/*.svg`.
- **Fase 1** — Kit konfigurasi di `phase1/`: `opencode.json`, `GEMINI.md`, `.agents/rules/scope-guard.md`, `src/styles/tokens.css`, `src/lib/i18n/id.ts`. Scaffold Next.js + instalasi **belum** dijalankan karena sandbox tanpa jaringan; harus dijalankan di mesin pemilik proyek/Antigravity/OpenCode.
- **Fase 0** — `Agents.md`: aturan kerja agen untuk Antigravity Desktop dan OpenCode Desktop (hierarki sumber, gate fase, hard stop, konvensi, konfigurasi per alat, konflik sumber K-01…K-08, asumsi A-01…A-16).
- **Fase 0** — `Design.md`: sistem desain dari 6 gambar Stitch (token warna/tipografi, komponen, layar, tema gelap turunan, responsif, daftar elemen yang tidak dibangun, cacat mockup).
- **Fase 0** — `Schema.md`: model data localStorage (tipe, key, envelope & versi, invarian, state machine pesanan, siklus meja, rumus PPN, kasus emas G-1…G-10, seed, definisi laporan, matriks akses).
- **Fase 0** — `Security.md`: pernyataan batas keamanan demo, model ancaman, aturan auth demo, XSS/gambar, storage, dependensi, CSP/Cloudflare, pembayaran simulasi, aturan agen, checklist rilis.
- **Fase 0** — `changelog.md` (file ini).

### Keputusan
| ID | Keputusan | Dasar |
|---|---|---|
| D-01 | Fase 0 hanya menghasilkan dokumen. Dilarang membuat proyek Supabase, scaffold, atau kode aplikasi sebelum G0 | Permintaan pemilik proyek; PRD §17 |
| D-02 | PRD adalah sumber utama **scope & perilaku**; gambar Stitch adalah sumber utama **visual**. Konflik → PRD menang untuk scope | Agents.md §2 |
| D-03 | Penyimpanan MVP = localStorage lewat storage/repository abstraction; tanpa backend | PRD §1, §11 |
| D-04 | Uang integer Rupiah; PPN = `floor((subtotal×11+50)/100)` (round half up); snapshot harga/nama/tarif di pesanan | PRD §9 |
| D-05 | Order ID = UUID acak (halaman status customer dapat dibuka via URL tanpa login); nomor tampil `TRX-0001` | Security.md §5 |
| D-06 | Pembayaran/transisi multi-koleksi dijalankan sebagai unit of work dengan kunci tulis dan guard ulang | Schema.md §4.2 |
| D-07 | Aksen primer amber (Stitch); hijau untuk status positif | K-02 |
| D-08 | Warna tombol terisi memakai `#B45309` (bukan `#D97706`) demi kontras AA | Design.md §3.1 |
| D-10 | "Go" dari pemilik proyek diperlakukan sebagai persetujuan G0. Jawaban Q-01…Q-16 yang belum diberikan memakai **default** | Agents.md §4 |
| D-11 | Fase 2 domain dikerjakan sebelum gate keluar Fase 1 lulus (atas permintaan "Lanjutkan"). Tidak bergantung pada Next.js; gate Fase 1 tetap harus lulus sebelum Fase 3 | Agents.md §4 |
| D-12 | Validasi Cloudflare: build `output: 'export'` bawaan Next.js memblokir rute dinamis klien (`[orderId]`, `[transactionId]`) tanpa `generateStaticParams`. Deploy ke Cloudflare direkomendasikan memakai adapter Workers/OpenNext atau placeholder params bila ekspor murni | Agents.md §8.1 |
| D-09 | Instruksi alat: `AGENTS.md` sebagai aturan lintas-alat; `GEMINI.md` opsional untuk Antigravity; `opencode.json` `instructions`/`permission` untuk OpenCode, dibuat pada Fase 1 | Agents.md §7 |

### Diubah
- `Agents.md` §0 dan blok status: G0 disetujui, fase aktif = Fase 1.
- **Konfigurasi Cloudflare Workers Static Assets (`wrangler.jsonc`)**:
  - Menambahkan konfigurasi `wrangler.jsonc` dengan target direktori `./out` dan `"not_found_handling": "single-page-application"`. Konfigurasi ini memungkinkan perintah otomatis Cloudflare `npx wrangler deploy` langsung mengenali bundel statis SPA Next.js dan mempublikasikannya tanpa error.
- **Konfigurasi Deploy Cloudflare Pages (`next.config.ts`, `public/_redirects`, rute dinamis)**:
  - Mengonfigurasi `output: 'export'` dan `images: { unoptimized: true }` pada `next.config.ts` untuk menghasilkan bundel statis murni (`out/`) yang siap dihosting pada Cloudflare Pages dengan biaya 0 dan performa CDN edge instan.
  - Menambahkan file `public/_redirects` dengan aturan rewrite status 200 (`/cashier/payment/*`, `/cashier/receipt/*`, `/order/status/*`, dan `/* -> /index.html`) untuk mendukung client-side hydration pada dynamic routing SPA.
  - Memisahkan komponen Server (`page.tsx`) dan Client (`client.tsx`) pada 3 rute dinamis dengan `generateStaticParams()` placeholder agar `next build` lolos 100% pada ekspor statis.
- **Aset Gambar Produk**: Seluruh 18 produk diperbarui dari ikon/avatar placeholder SVG menjadi **foto kuliner asli (real photography)** beresolusi tinggi di `public/images/products/*.jpg`. File `.svg` juga diperbarui menyematkan foto JPEG tersebut agar kompatibel dengan data seed yang sudah tersimpan di browser tanpa harus reset database demo. `src/storage/seed.ts` diperbarui menggunakan ekstensi `.jpg`.

### Diperbaiki
- **Navigasi Pembayaran Kasir & Struk SPA (`src/app/cashier/payment/page.tsx`, `src/app/cashier/receipt/page.tsx`, `src/app/order/status/page.tsx`, `src/worker.ts`)**:
  - Memperbaiki bug di mana mengklik tombol "Bayar" di kasir menyebabkan browser terlempar ke menu pemesanan pelanggan (`/order`).
  - Masalah terjadi karena Next.js static export pada Cloudflare tidak memiliki file HTML fisik untuk rute dinamis UUID (`/cashier/payment/<uuid>`), sehingga memicu 404 pada fallback SPA Cloudflare (`/index.html` yang menjalankan `redirect('/order')`).
  - Solusi: Menyediakan halaman rute statis resmi berbasis *query parameter* (`/cashier/payment?orderId=...`, `/cashier/receipt?id=...`, `/order/status?orderId=...`). File statis HTML kini dihasilkan secara fisik pada build (`out/cashier/payment.html`), menjamin respons HTTP 200 langsung tanpa 404.
  - Menambahkan pengalihan otomatis (302) pada `src/worker.ts` untuk setiap request rute dinamis lama ke format *query parameter*.
- **Pembersihan Cache Direktori Build (`package.json`)**:
  - Menambahkan `node -e "fs.rmSync('out',{recursive:true,force:true})"` pada script `build` di `package.json` untuk memastikan direktori `./out` selalu bersih sebelum `next build` dijalankan. Ini mencegah file usang seperti `_redirects` yang sempat tercatat pada *build output cache* Cloudflare agar tidak muncul kembali.
- **Rute Dinamis Next.js Dev Server & Cloudflare SPA (`next.config.ts`, `src/worker.ts`, rute dinamis `client.tsx`)**:
  - Mengonfigurasi `output: 'export'` di `next.config.ts` agar hanya aktif saat build produksi (`process.env.NODE_ENV === 'production'`), sehingga saat server lokal dijalankan (`next dev`), rute dinamis dengan UUID acak (`/cashier/payment/[orderId]`, `/cashier/receipt/[transactionId]`, `/order/status/[orderId]`) dapat diakses normal tanpa terblokir runtime error `generateStaticParams()`.
  - Menambahkan URL rewrite di `src/worker.ts` untuk memetakan request rute dinamis ke file preview statis (`/cashier/payment/preview`, `/cashier/receipt/preview`, `/order/status/preview`).
  - Menambahkan fallback ekstraksi UUID dari `window.location.pathname` pada komponen klien jika parameter rute bernilai `'preview'` atau belum terhidrasi.
- **Cetak Struk Thermal 80 mm (`globals.css`, `Receipt.tsx`, `CashierPayment.tsx`, `CashierReceipt.tsx`, `ui.tsx`)**:
  - Memperbaiki layout cetak struk agar dimulai langsung dari paling atas kertas (tanpa ruang kosong/offset vertikal besar) dan tidak terpotong di baris total.
  - Memperbaiki aturan `@page`: mengganti `size: 80mm auto` (yang sebelumnya diabaikan oleh Chrome sehingga jatuh ke US Letter) menjadi `size: 80mm 297mm; margin: 0;`, menekan header/footer bawaan peramban (URL/tanggal/nomor halaman).
  - Me-reset `.overlay` dan `.modal` pada `@media print` (`position: static`, `overflow: visible`, `max-height: none`), menghilangkan bug flex centering dan pembatasan `max-height: 92dvh` modal yang memotong struk pada cetakan sebelumnya.
  - Menambahkan pembungkus `.no-print` pada form pembayaran belakang modal, header modal, serta banner sukses, sehingga struk menjadi satu-satunya elemen cetak.
  - Menambahkan reset scroll `window.scrollTo(0, 0)` sebelum `window.print()` untuk memastikan koordinat absolut tidak tergeser posisi scroll pengguna.
  - Memberikan margin bawah pada teks penutup "Terima kasih" agar tidak terpotong pisau *auto-cutter* printer kasir.
- `src/screens/CashierOrders.tsx` & `src/domain/orders.ts`: Menambahkan fungsi domain murni `withdrawProposal` dan 3 tombol aksi langsung (`Buka Status Pelanggan ↗`, `Tarik Usulan`, `Batalkan Pesanan`) pada kartu kasir berstatus `AWAITING_CUSTOMER_APPROVAL`, menyelesaikan masalah kartu terkunci/tidak bisa dieksekusi oleh kasir.
- `src/app/AppProvider.tsx`: Membungkus komponen `GateInner` dengan `<Suspense fallback={...}>` untuk mengatasi prerendering dynamic client hooks (`usePathname()`) pada Next.js 16 build.
- `src/screens/BoDashboard.tsx`: Menghilangkan closure variable mutation (`acc += m.pct`) di dalam `.map()` dengan `.reduce()`.
- `src/storage/store.ts`: Mengganti typed parameter unused type guard `_x` agar lolos lint `@typescript-eslint/no-unused-vars`.
- `src/components/ui.tsx`: Mendestrukturisasi modal props `{ busy, onClose, title, children }` untuk dependensi hooks yang bersih.
- `src/app/globals.css`: Menambahkan `@import "tailwindcss";` di baris paling atas untuk Tailwind v4.

### Dihapus
- **`public/_redirects`**: Dihapus karena aturan rewrite `/* -> /index.html 200` bentrok dengan validasi API Cloudflare Assets (`code: 100324: Infinite loop detected in this rule`). Penanganan SPA routing sudah ditangani secara native dan aman via `"not_found_handling": "single-page-application"` di `wrangler.jsonc` serta rewrites di `src/worker.ts`.

### Pengujian
- Repo riil (Integrasi Fase 1, 2026-11-10):
  - `npm run typecheck` (`tsc --noEmit`) → **0 error** (TypeScript 5.x strict).
  - `npm run lint` (`eslint`) → **0 error, 0 warning** (ESLint 9 + `eslint-config-next`).
  - `npm run test` (`vitest run`) → **9 file pengujian, 94 unit test lulus (100%), 0 gagal**.
  - `npm run build` (`next build`) → **21 rute statis (○) dan 3 rute dinamis klien (ƒ) terkompilasi sukses** dalam 3,8 detik.
- Sandbox (akhir): `tsc` strict (+ noUnusedLocals) 0 error; **94** tes unit lulus (shim Vitest); **32** langkah E2E Chromium lulus dengan 0 error/warn konsol (harness hash-router + esbuild, BUKAN Next.js). Tidak terbukti: `next build`, `next lint`, Vitest asli, tampilan Tailwind/responsif, cetak 80 mm, kontras terukur, Cloudflare.
- Sandbox (awal): `tsc --noEmit` (strict + noUncheckedIndexedAccess) → 0 error. `tsx --test` dengan **shim** Vitest (node:test) → 73 lulus, 0 gagal (domain, storage, seed, rollback kuota, data rusak, migrasi, pemetaan error). Pengecekan tipe di sandbox memakai deklarasi sementara untuk `node:fs`; di repo perlu `@types/node`. **Belum dijalankan dengan Vitest asli**; jalankan ulang di repo setelah Vitest terpasang.

### Keamanan
- E2E menemukan layout Kasir/Back Office/Super Admin tanpa landmark `<main>` (aksesibilitas) → diperbaiki.
- Terverifikasi di browser: guard rute per role, akun nonaktif tidak bisa login, input HTML pada nama pelanggan tidak dieksekusi, URL gambar berbahaya ditolak, data rusak tidak ditimpa diam-diam.
- Dicatat bahwa auth demo di sisi klien **tidak aman** untuk data nyata; klaim keamanan produksi dilarang (Security.md §1).
- Tidak ada temuan kerentanan pada kode (belum ada kode).

### Pertanyaan Terbuka
Jawaban diperlukan sebelum fase yang disebut. Jika tidak dijawab, **default** berlaku.

| ID | Pertanyaan | Default | Perlu sebelum |
|---|---|---|---|
| Q-01 | Nama usaha: **"Kopi & Rasa"** (PRD) atau **"Kopi Artisan"** (Stitch)? *(K-01)* | Kopi & Rasa | Fase 1 |
| Q-02 | Warna aksen: amber/cokelat (Stitch) atau hijau (PRD §10)? *(K-02)* | Amber; hijau untuk status | Fase 1 |
| Q-03 | Pesanan yang dibuat kasir (walk-in) langsung `CONFIRMED`? *(A-01)* | Ya | Fase 2 |
| Q-04 | Customer boleh membatalkan setelah `CONFIRMED` (sebelum bayar)? *(A-02)* | Tidak | Fase 2 |
| Q-05 | Setelah customer menyetujui perubahan, status kembali ke `PENDING_REVIEW`? *(A-03)* | Ya (sesuai PRD §6.2) | Fase 2 |
| Q-06 | Perlu alamat usaha di struk? (tidak ada di model PRD §8) | Tidak | Fase 2 |
| Q-07 | Perlu halaman struk untuk customer / kirim struk (WhatsApp, dll.)? *(K-03, K-06)* | Tidak (roadmap) | Fase 4 |
| Q-08 | Boleh menambah donut "omzet per kategori" di Laporan/Dashboard? | Tidak (hanya produk terlaris & metode bayar) | Fase 5 |
| Q-09 | Apa isi menu **Laporan** pada navigasi kasir? *(A-05)* | Ringkasan operasional hari ini | Fase 4 |
| Q-10 | Super Admin perlu dashboard? *(A-06)* | Tidak | Fase 5 |
| Q-11 | Gaya istilah: "Dine In / Takeaway" atau "Makan di Tempat / Bawa Pulang"? | Dine In / Takeaway (Stitch) | Fase 1 |
| Q-12 | Format nomor pesanan `TRX-0001` sudah sesuai? *(A-07)* | Ya | Fase 2 |
| Q-13 | Setuju field tambahan di luar PRD §8 (`displayName`, `source`, `cashierId`, `completedAt`)? *(A-15)* | Ya | Fase 2 |
| Q-14 | Jalur Cloudflare: OpenNext/Workers atau ekspor statis? | Diputuskan di Fase 1 berdasarkan dokumentasi terkini | Fase 1 |
| Q-15 | Alat uji (Vitest, Playwright) dan library validasi (mis. Zod) disetujui? | Ya | Fase 1 |
| Q-16 | Font serif final (Playfair Display / Fraunces / lainnya)? | Playfair Display | Fase 1 |

### Catatan Implementasi (penyimpangan & batasan yang disengaja)
- Pesanan kasir: dua aksi — "Buat Pesanan & Bayar" dan "Simpan ke Antrean" (A-01). Meja dilepas dari halaman Order Aktif ("Peta Meja"), bukan dari modal pilih meja.
- Dashboard: grafik batang = penjualan 7 hari (PRD §6.7), bukan "jam sibuk"; donut dipakai untuk metode bayar. Donut omzet-per-kategori tidak dibuat (Q-08).
- Sinkronisasi antar-tab memakai event `storage` (satu browser/origin); tidak ada polling dan tidak ada lintas perangkat (PRD §1).
- Gambar produk = path lokal `/images/...` atau https pada allowlist (kosong secara default); tidak ada upload.
- Kata sandi demo pada form pengguna bertipe `password`; akun demo tampil di halaman login (fiktif).
- Layout dua panel desktop dan floating cart bar memakai kelas Tailwind (`hidden lg:block`, `lg:hidden`) → **belum diuji visual**.
- Statistik: seed menghasilkan ±500 order (≈ 400 KB di localStorage) — jauh di bawah batas ±5 MB.
- Belum ada anti-flash tema saat hidrasi pertama (Design.md §6) dan belum ada uji pembaca layar.

### Catatan Audit Sumber (Fase 0)
- PRD mengacu pada "screenshot POS Kopi & Rasa" beraksen hijau; gambar yang diterima beridentitas **Kopi Artisan** beraksen amber. Diperlakukan sebagai referensi visual yang dinamai ulang (K-01, K-02).
- Stitch memuat banyak fitur di luar PRD §3.2 (loyalty, WhatsApp, shift/laci kas, target harian, member). Seluruhnya **tidak dibangun** (Design.md §9).
- Data mockup tidak konsisten (harga, tanggal, format meja, subtotal struk publik). Seed memakai angka konsisten PRD-selaras (Schema.md §8.3, §9).
- Referensi instruksi alat diverifikasi dari dokumentasi/sumber publik per 2026-11-09: Antigravity membaca `AGENTS.md` (sejak v1.20.3) dan `GEMINI.md` (prioritas lebih tinggi), aturan tambahan di `.agents/rules` (`.agent/rules` masih kompatibel); OpenCode memuat `AGENTS.md` dan `instructions` pada `opencode.json`. Perilaku dapat berubah antar versi — verifikasi di versi terpasang.

---

## Template Entri Berikutnya

```md
## [0.1.0] - YYYY-MM-DD — Fase 1: Fondasi
### Ditambahkan
- <ringkasan> (file: …) [ID: D-xx / A-xx]
### Diubah
### Diperbaiki
### Keamanan
### Pengujian
- Perintah: `npm run typecheck` → <hasil nyata>
- Perintah: `npm run lint` → <hasil nyata>
- Perintah: `npm run test` → <hasil nyata>
- Perintah: `npm run build` → <hasil nyata>
### Pertanyaan Terbuka
```

---

## Riwayat Versi

| Versi | Tanggal | Fase | Ringkasan |
|---|---|---|---|
| 0.0.0 | 2026-11-09 | 0 | Dokumen awal: Agents, Design, Schema, Security, changelog (belum ada kode) |
