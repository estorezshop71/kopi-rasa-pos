# AGENTS.md — Kopi & Rasa Web POS (MVP)

> File ini dibaca otomatis oleh **Antigravity Desktop** dan **OpenCode Desktop**.
> Semua agen WAJIB membaca file ini sampai selesai sebelum melakukan tindakan apa pun.
> Bahasa dokumen: Indonesia. Identifier kode, komentar teknis, dan nama commit: Inggris.

---

## 0. STATUS PROYEK SAAT INI

> Larangan nomor 1–4 di bawah **berlaku sampai G0**. Setelah G0, hanya larangan Supabase/backend (nomor 2) dan secret (nomor 4) yang tetap berlaku; scaffold dan dependensi boleh dengan persetujuan §6.4.

```
FASE AKTIF : FASE 6 — RILIS DEMO MVP SELESAI (Fase 1–5 selesai & diverifikasi)
GATE G0    : DISETUJUI pemilik proyek (2026-11-09, pesan "Go")
```

Selama G0 belum disetujui secara **eksplisit oleh pemilik proyek** (lihat §4), agen **DILARANG**:

1. Menulis, membuat, atau men-scaffold kode aplikasi (`create-next-app`, `npm init`, komponen, halaman, hook, util, test, dsb.).
2. Membuat proyek, project ref, schema, atau konfigurasi **Supabase** (atau backend/BaaS lain).
3. Menginstal dependensi atau mengubah `package.json`, lockfile, atau konfigurasi build.
4. Membuat `.env*`, secret, atau kredensial apa pun.

Yang BOLEH pada Fase 0: membaca, mengoreksi, dan memperjelas dokumen (`Agents.md`, `Design.md`, `Schema.md`, `Security.md`, `changelog.md`), serta mengajukan pertanyaan klarifikasi.

Setelah G0 disetujui, pemilik proyek akan mengubah blok di atas menjadi `FASE AKTIF: FASE 1`. **Agen tidak boleh mengubah blok status ini sendiri.**

---

## 1. RINGKASAN PRODUK

**Kopi & Rasa** adalah POS berbasis web untuk cafe/restoran. Alur inti MVP:

```
Customer pilih & kirim pesanan → Kasir review/konfirmasi → Kasir terima pembayaran
→ Struk dicetak (window.print) → Back Office melihat transaksi & laporan sederhana
```

| Item | Nilai |
|---|---|
| Stack | Next.js App Router, React, TypeScript, Tailwind CSS, Lucide Icons |
| Penyimpanan | `localStorage` saja, lewat storage/repository abstraction |
| Backend | **Tidak ada.** Tanpa Supabase pada MVP |
| Bahasa UI | **Seluruhnya Bahasa Indonesia** |
| Target deploy | Cloudflare — kompatibilitas wajib divalidasi, tidak boleh diklaim sebelum build + smoke test lulus |
| Role | Customer (tanpa login), Cashier, Back Office, Super Admin |

---

## 2. HIERARKI SUMBER KEBENARAN

Jika dua sumber bertentangan, ikuti urutan ini dari atas ke bawah:

| # | Sumber | Menentukan |
|---|---|---|
| 1 | `prd_kopi_dan_rasa_pos_mvp_revisi_v1_1_1_.md` (PRD) | **Scope, perilaku, aturan bisnis, acceptance criteria** |
| 2 | `Schema.md` | Model data, state machine, key storage, seed, perhitungan |
| 3 | `Security.md` | Batasan keamanan dan perilaku agen |
| 4 | `Design.md` + gambar Stitch | **Tampilan visual** (bukan scope) |
| 5 | `Agents.md` | Cara kerja agen |

Aturan emas: **gambar Stitch adalah referensi visual, BUKAN persetujuan menambah fitur.**
Jika sebuah elemen di gambar tidak ada di PRD §3.1 / P0, elemen itu **tidak dibangun** (lihat `Design.md` §9).

File sumber yang harus tetap ada di repo (folder `docs/source/`):

```
docs/source/prd_kopi_dan_rasa_pos_mvp_revisi_v1_1_1_.md
docs/source/stitch/kasir_katalog_order.png
docs/source/stitch/pembayaran_struk_kasir_light_mode.png
docs/source/stitch/modal_struk_pembayaran_berhasil.png
docs/source/stitch/dashboard_laporan_penjualan.png
docs/source/stitch/kirim_struk_digital_whatsapp.png      # di luar scope (referensi saja)
docs/source/stitch/receipt_publik_pelanggan.png          # di luar scope (referensi saja)
```

---

## 3. ATURAN KERAS (HARD STOPS)

Agen berhenti dan bertanya jika sebuah tugas menyentuh salah satu hal berikut:

### 3.1 Di luar scope MVP (PRD §3.2) — jangan dibangun, jangan diasumsikan

Inventory/stok numerik/stock opname · supplier/PO · pengurangan stok otomatis · Recipe/BOM/HPP FIFO · biaya operasional/petty cash · **shift opening/closing, modal awal kas, rekonsiliasi laci kas, Z-Report** · jurnal/GL/Trial Balance/laba rugi/neraca · diskon/voucher/**loyalty**/promosi · akun & profil pelanggan · payment gateway/QRIS/EDC/bank sungguhan · **Supabase** & sinkronisasi real-time · multi-cabang · ekspor CSV/PDF (bukan P0).

Elemen Stitch yang termasuk daftar di atas (target harian, member, poin loyalty, laci kasir, "Shift Pagi", kirim WhatsApp, Apple Wallet, ulasan Google, QR validasi/SHA256) **tidak boleh muncul di UI**. Daftar lengkap: `Design.md` §9.

### 3.2 Perilaku

- Jangan memperluas scope secara diam-diam. Ambiguitas → catat di `changelog.md` (bagian *Pertanyaan Terbuka*) dan tanyakan jika memengaruhi perilaku.
- Jangan mengklaim "siap deploy ke Cloudflare", "aman", atau "production-ready" tanpa bukti (build + smoke test untuk Cloudflare; Security.md menyatakan autentikasi hanya demo).
- Jangan menghapus atau melemahkan acceptance criteria demi membuat test lulus.
- Jangan menulis kredensial, data pribadi, atau data nyata di seed. Seluruh data fiktif.
- Jangan memanggil layanan eksternal untuk pembayaran. QRIS dan Debit hanya simulasi dan **harus berlabel simulasi** di UI.

---

## 4. FASE & GATE

| Fase | Isi | Gate keluar |
|---|---|---|
| **0 — Dokumentasi** (sekarang) | 5 dokumen ini | **G0**: pemilik proyek menulis persetujuan eksplisit, mis. "G0 disetujui, mulai Fase 1" |
| **1 — Fondasi** | Scaffold Next.js + Tailwind + Lucide; konfigurasi lint/format/test; **validasi jalur Cloudflare** (lihat §8.4); struktur folder; `ui-strings` Indonesia; token desain | `build` + `lint` + `typecheck` hijau; keputusan adapter Cloudflare tercatat |
| **2 — Domain inti** | Tipe, `money`, formatter, state machine pesanan, siklus meja, storage abstraction, seed, migrasi versi | Unit test domain hijau (kasus emas `Schema.md` §8.3) |
| **3 — Customer** | `/order`, `/order/review`, `/order/status/[orderId]` | Acceptance Criteria *Customer* PRD §14 |
| **4 — Kasir** | `/login`, `/cashier/*` termasuk pembayaran, struk, peta meja | Acceptance Criteria *Kasir* |
| **5 — Back Office & Super Admin** | `/backoffice/*`, `/super-admin/users` | Acceptance Criteria *Back Office* + *Super Admin* |
| **6 — QA & Rilis demo** | Rencana pengujian PRD §15, responsif, print, build produksi, smoke test Cloudflare | Acceptance Criteria *Platform* |

Aturan fase:

- Kerjakan **satu fase pada satu waktu**. Jangan melompat.
- Di akhir tiap fase: ringkas hasil, centang acceptance criteria yang lulus, perbarui `changelog.md`, lalu **berhenti dan minta persetujuan** sebelum fase berikutnya.
- MVP dianggap selesai hanya jika acceptance criteria P0 dan pengujian workflow utama lulus (PRD §17.10).

---

## 5. ALUR KERJA AGEN (WAJIB)

### 5.1 Awal setiap sesi

1. Baca `Agents.md` (file ini) → `changelog.md` (cek fase & pertanyaan terbuka) → dokumen yang relevan dengan tugas (`Schema.md` / `Design.md` / `Security.md`) → bagian PRD yang relevan.
2. Nyatakan dalam satu kalimat: fase aktif, tugas, dan dokumen yang dibaca.
3. Jika fase aktif ≠ tugas yang diminta → **berhenti dan konfirmasi**.

> Catatan alat: tidak semua versi alat memuat file tambahan otomatis. Karena itu langkah 1 dilakukan manual oleh agen walau konfigurasi `instructions` sudah ada (§7).

### 5.2 Sebelum menulis kode (setelah G0)

- Tulis rencana singkat: file yang disentuh, aturan bisnis yang terlibat, test yang akan ditambah.
- Jalankan **Scope Guard**:
  - [ ] Fitur ini ada di PRD §3.1 atau P0?
  - [ ] Tidak ada entitas/field di luar `Schema.md`? (jika perlu field baru → ubah `Schema.md` dulu + catat di changelog)
  - [ ] Semua teks UI berbahasa Indonesia dan berasal dari `ui-strings`?
  - [ ] Tidak menyentuh localStorage di luar storage layer?
  - [ ] Tidak menambah dependensi tanpa persetujuan?

### 5.3 Saat menulis kode

- Perubahan kecil, terfokus, satu tujuan per commit.
- Aturan bisnis di **domain layer murni** (tanpa React, tanpa `window`), UI hanya memanggilnya.
- Tulis test bersama kode untuk setiap aturan bisnis (§6.5).

### 5.4 Selesai tugas

- Jalankan `typecheck`, `lint`, `test` (dan `build` bila menyentuh routing/config). **Laporkan hasil nyata**; jangan menulis "lulus" bila tidak dijalankan.
- Tambah entri `changelog.md` (§9).
- Ringkas: apa yang berubah, apa yang diuji, apa yang belum, pertanyaan terbuka.

### 5.5 Kapan harus bertanya

Tanya (jangan menebak) bila: PRD diam/ambigu pada perilaku yang terlihat pengguna; dua sumber bertentangan dan hierarki §2 tidak menyelesaikan; perlu dependensi baru; perlu menyentuh area di §3.1; perlu tindakan destruktif.

---

## 6. KONVENSI TEKNIS

### 6.1 Struktur folder (dibuat di Fase 1)

```
src/
  app/                      # route (App Router) — tipis, hanya komposisi
    (customer)/order/...
    login/
    cashier/...
    backoffice/...
    super-admin/users/
  domain/                   # MURNI TypeScript, tanpa React/DOM
    money.ts                # integer Rupiah, PPN, pembulatan
    order-state-machine.ts  # transisi status + guard
    table-lifecycle.ts
    payment.ts
    reports.ts
    permissions.ts          # matriks role → rute/aksi
    validators.ts
  storage/                  # SATU-SATUNYA tempat akses localStorage
    storage-adapter.ts      # get/set aman, try/catch, quota, versi
    repositories/           # products, categories, tables, orders, transactions, users, settings
    seed.ts
    migrations.ts
  features/                 # modul per domain UI (customer, cashier, backoffice)
  components/ui/            # komponen reusable (Button, Chip, Badge, Modal, ...)
  lib/
    i18n/id.ts              # SEMUA teks UI Indonesia (sumber tunggal)
    format.ts               # formatRupiah, formatTanggalWIB
  styles/tokens.css         # token desain (lihat Design.md)
docs/source/                # PRD + gambar Stitch
```

### 6.2 Aturan kode

- TypeScript `strict: true`. **Dilarang `any`** (gunakan `unknown` + type guard).
- Uang = **integer Rupiah**. Dilarang `float` untuk uang. Format hanya di lapisan tampilan.
- Seluruh perhitungan lewat `domain/money.ts`. Dilarang menghitung ulang total di komponen.
- Transisi status hanya lewat `order-state-machine.ts`. Dilarang `order.status = ...` di luar domain/service.
- `localStorage` **hanya** diakses dari `src/storage/`. Dilarang di komponen/hook lain.
- **Jangan baca localStorage saat server rendering.** Hidrasi di client (`useEffect` / `useSyncExternalStore`), tampilkan loading skeleton sampai siap.
- Setelah menulis, perbarui state tab saat ini **secara langsung**; event `storage` hanya untuk tab lain (PRD §11).
- Data storage rusak → jatuh aman (fallback + pesan ramah), tanpa stack trace ke pengguna.
- Tidak ada `console.log` data pengguna/kredensial pada kode yang di-commit.
- Dilarang `dangerouslySetInnerHTML`, `eval`, `new Function` (lihat `Security.md`).

### 6.3 UI & bahasa

- Semua teks terlihat pengguna (navigasi, label, tombol, validasi, toast, empty state, dialog, label pembayaran, struk) **wajib Bahasa Indonesia** dan diambil dari `src/lib/i18n/id.ts`. Dilarang string literal UI di komponen.
- Format: `Rp 94.350` (pemisah titik), tanggal/waktu `id-ID`, zona **Asia/Jakarta (WIB)**.
- Ikuti token & komponen `Design.md`. Dilarang warna/ukuran hardcode di luar token.
- Aksesibel: label pada kontrol ikon, fokus terlihat, dapat dioperasikan keyboard, target sentuh ≥ 44×44 px di area kasir.
- Wajib ada state: *loading*, *empty*, *success*, *error* untuk setiap layar data.

### 6.4 Dependensi

- Seminimal mungkin. Menambah dependensi = **minta persetujuan** + catat alasan di `changelog.md`.
- Dependensi runtime harus kompatibel dengan target Cloudflare (hindari API Node-only di kode yang berjalan di runtime server).
- Commit lockfile. Pin versi. Lihat `Security.md` §8.

### 6.5 Pengujian (usulan; konfirmasi di Fase 1)

- **Unit** (Vitest): `money`, state machine, siklus meja, pembayaran, laporan, validator, migrasi.
- **Komponen/integrasi**: keranjang, review pesanan, pembayaran tunai.
- **E2E** (Playwright, opsional namun disarankan): alur Customer→Kasir→Back Office pada satu origin.
- Test wajib mencakup kasus di PRD §15 dan kasus emas `Schema.md` §8.3.

### 6.6 Git

- Branch: `phase-N/<topik-singkat>`. Commit: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- **Jangan** `git push`, `git push --force`, `git reset --hard`, hapus branch, atau ubah remote tanpa persetujuan eksplisit.

---

## 7. INSTRUKSI KHUSUS PER ALAT

> Perilaku alat dapat berubah antar versi. Verifikasi di versi yang terpasang; bila berbeda, tetap patuhi `Agents.md` dan §5.1.

### 7.1 Antigravity Desktop

**Lokasi aturan**

| File | Fungsi |
|---|---|
| `AGENTS.md` (root repo) | Aturan lintas-alat — **file ini**. Dibaca sejak Antigravity v1.20.3 |
| `GEMINI.md` (root repo, opsional) | Override khusus Antigravity; prioritas **tertinggi** bila ada. Jaga isinya minimal dan jangan bertentangan dengan `AGENTS.md` |
| `.agents/rules/*.md` (Antigravity 2.0) atau `.agent/rules/*.md` (lama, masih didukung) | Aturan tambahan per topik, dengan mode aktivasi |

**Setup yang disarankan (dilakukan pemilik proyek, bukan agen):**

1. Buka folder repo sebagai workspace. Pastikan `AGENTS.md` terdeteksi (panel *Customizations → Rules*).
2. Jika memakai `GEMINI.md`, isi minimal:
   ```md
   # GEMINI.md
   Ikuti `AGENTS.md` di root repo tanpa pengecualian. Baca juga `changelog.md`,
   `Schema.md`, `Design.md`, `Security.md` sebelum bekerja. Jangan menulis kode
   aplikasi selama Fase 0 / sebelum Gate G0 disetujui.
   ```
3. (Opsional) Buat `.agents/rules/scope-guard.md` dengan mode **Always On** berisi ringkasan §0 dan §3, agar larangan tetap aktif walau konteks panjang.
4. Kebijakan terminal: gunakan mode yang **meminta persetujuan** untuk perintah berisiko (install paket, hapus file, git push, akses jaringan). Jangan memakai mode yang menjalankan semuanya otomatis.
5. Gunakan **Planning mode**: agen membuat rencana/artifact terlebih dahulu; tinjau sebelum eksekusi.
6. Jangan mengaktifkan akses browser/otomasi pada situs eksternal kecuali diminta untuk tugas tertentu.

**Perilaku agen di Antigravity**

- Tampilkan rencana dan daftar file yang akan diubah **sebelum** edit.
- Saat membuat artifact/screenshot verifikasi UI, gunakan hanya data seed fiktif.
- Jangan membuka atau menjalankan sub-agen yang mengakses internet tanpa persetujuan.

### 7.2 OpenCode Desktop

**Lokasi aturan**

| File | Fungsi |
|---|---|
| `AGENTS.md` (root repo) | Dimuat otomatis ke konteks. Aturan global pribadi ada di `~/.config/opencode/AGENTS.md` |
| `opencode.json` (root repo) | Konfigurasi proyek, termasuk `instructions` dan `permission` |

**Penting:** jangan menjalankan `/init` setelah file ini ada — `/init` dapat menulis ulang `AGENTS.md`. Jika terpaksa, pulihkan dari git.

**Contoh `opencode.json`** (dibuat pemilik proyek pada **Fase 1**, jangan dibuat saat Fase 0):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": ["Design.md", "Schema.md", "Security.md", "changelog.md"],
  "permission": {
    "edit": "ask",
    "bash": {
      "*": "ask",
      "git status": "allow",
      "git diff*": "allow",
      "git log*": "allow",
      "npm run lint": "allow",
      "npm run typecheck": "allow",
      "npm run test*": "allow",
      "rm *": "deny",
      "git push*": "deny",
      "git reset --hard*": "deny",
      "curl *": "deny",
      "wget *": "deny"
    }
  }
}
```

> Sesuaikan sintaks `permission` dengan versi OpenCode yang terpasang. Prinsipnya: default **tanya**, hanya perintah baca-saja dan verifikasi yang diizinkan otomatis, perintah destruktif/jaringan **ditolak**.

**Catatan keandalan:** beberapa versi pernah dilaporkan tidak menerapkan `instructions` pada model tertentu. Karena itu §5.1 tetap berlaku: agen membaca dokumen itu secara manual lewat tool baca file di awal sesi.

**Alur disarankan:** gunakan agent **plan** (baca-saja) untuk merancang → tinjau → baru beralih ke agent **build** untuk menulis. Untuk Fase 0, tetap di mode plan/dokumen saja.

---

## 8. KEPUTUSAN TEKNIS YANG HARUS DIVALIDASI

### 8.1 Cloudflare
PRD mewajibkan validasi kompatibilitas Next.js ↔ Cloudflare. Di **Fase 1**, sebelum membangun fitur:

1. Pilih versi Next.js dan jalur deploy Cloudflare (adapter OpenNext untuk Workers **atau** ekspor statis) berdasarkan dokumentasi **terkini** — cek ulang, jangan dari ingatan.
2. Catat pertimbangan khusus ekspor statis: rute dinamis `[orderId]`, `[transactionId]` memerlukan strategi (mis. `generateStaticParams` tidak bisa mengenal ID runtime dari localStorage → pertimbangkan satu halaman klien dengan parameter query atau fallback SPA).
3. Lakukan build + smoke test kecil (halaman dummy + routing dinamis + `window.print`).
4. Tulis hasilnya di `changelog.md`. Sebelum lulus, UI/dokumen tidak boleh menyatakan "teruji di Cloudflare".

### 8.2 Alat uji & library validasi
Vitest, Playwright, dan library validasi skema (mis. Zod) adalah **usulan**; konfirmasi di Fase 1.

---

## 9. ATURAN CHANGELOG

Setiap perubahan (dokumen/kode/keputusan) harus tercatat di `changelog.md` mengikuti format di dalamnya. Entri minimal: tanggal, fase, ringkasan, file terdampak, ID keputusan/pertanyaan terkait. Perubahan pada `Schema.md` atau `Design.md` **wajib** disertai entri.

---

## 10. KONFLIK SUMBER & KEPUTUSAN DEFAULT

Hasil audit PRD vs gambar Stitch. Default di bawah dipakai sampai pemilik proyek menyatakan lain.

| ID | Konflik | Keputusan default |
|---|---|---|
| K-01 | Nama usaha: PRD "Kopi & Rasa"; Stitch "Kopi Artisan" | Seed `businessName = "Kopi & Rasa"`; nama dapat diubah di Pengaturan. "Kopi Artisan" dianggap placeholder desain |
| K-02 | Aksen warna: PRD "aksen hijau"; Stitch memakai **amber/cokelat** | Primer = amber (Stitch). Hijau dipakai untuk status positif (Lunas, Tersedia, Berhasil) |
| K-03 | Stitch memuat fitur di luar MVP (loyalty, member, WhatsApp, shift, laci kasir, target harian, Apple Wallet, ulasan, QR validasi) | Tidak dibangun. Lihat `Design.md` §9 |
| K-04 | Stitch: "Kartu EDC"; PRD: "Debit" | Label UI: **"Debit (Simulasi)"** |
| K-05 | Stitch: lencana produk (Popular, Single Origin, Fresh Batch) tak ada di model `Product` | Tidak dibangun. Hanya lencana status (Habis/Nonaktif) |
| K-06 | Stitch: halaman struk publik pelanggan; PRD hanya `/cashier/receipt/[id]` dan localStorage tidak lintas-perangkat | Tidak dibangun. Dipakai hanya sebagai referensi gaya struk |
| K-07 | Stitch: chip "Struk Berhasil Dicetak"; `window.print()` tidak dapat memastikan struk benar-benar tercetak | Tampilkan "Pembayaran Berhasil" + tombol **Cetak Struk** |
| K-08 | Data di Stitch tidak konsisten (harga Caramel Macchiato 38.000 vs 42.000; tanggal 24 Mei vs 14 Okt 2024; "Meja #04" vs "Meja 04"; subtotal tidak cocok dengan item di struk publik) | Gunakan seed `Schema.md` §9 (kasus emas §8.3: 38.000 + 32.000 + 15.000 = 85.000; PPN 9.350; total 94.350). Format meja: **"Meja 04"** |

---

## 11. ASUMSI PERILAKU (perlu konfirmasi pemilik proyek)

PRD tidak menetapkan hal-hal berikut secara eksplisit. Default dipakai agar pengembangan tidak terblokir; **konfirmasi sebelum Fase terkait dimulai**.

| ID | Asumsi default | Fase |
|---|---|---|
| A-01 | Pesanan yang dibuat **kasir** (walk-in) langsung berstatus `CONFIRMED` (ketersediaan divalidasi saat dibuat). Pesanan customer mulai dari `PENDING_REVIEW` | 2 |
| A-02 | Customer dapat membatalkan hanya dari `PENDING_REVIEW` dan `AWAITING_CUSTOMER_APPROVAL`. Setelah `CONFIRMED`, pembatalan lewat kasir di luar MVP | 2 |
| A-03 | Customer menyetujui usulan → item dihapus, total dihitung ulang, status kembali ke `PENDING_REVIEW` | 2 |
| A-04 | Usulan perubahan tidak boleh menghapus **semua** item (kasir harus Menolak pesanan) | 2 |
| A-05 | Kasir melihat riwayat transaksi **hari ini** dan struk; menu "Laporan" kasir = ringkasan operasional hari ini, bukan laporan Back Office | 4 |
| A-06 | Super Admin tidak mendapat dashboard penjualan di MVP ("Opsional" pada PRD) | 5 |
| A-07 | Format nomor pesanan/struk: `TRX-0001` dst. (counter berurutan di `meta`), satu nomor untuk pesanan dan struk | 2 |
| A-08 | Pembayaran tunai: tombol cepat "Uang Pas" + pecahan dinamis (pembulatan ke atas) + **input manual** | 4 |
| A-09 | Nama customer pada pesanan bersifat opsional | 3 |
| A-10 | Minggu dimulai Senin; batas hari/minggu/bulan memakai zona Asia/Jakarta | 5 |
| A-11 | Sesi login disimpan di localStorage dengan masa berlaku 8 jam | 4 |
| A-12 | "Hapus kategori" = nonaktifkan (soft). Tidak ada hapus permanen | 5 |
| A-13 | Tarif PPN disalin ke pesanan saat dibuat (snapshot); perubahan setelan PPN tidak mengubah pesanan yang sudah ada | 2 |
| A-14 | Menu "Setelan" pada navigasi kasir hanya berisi tema dan keluar | 4 |
| A-15 | Field tambahan di luar model konseptual PRD §8, diturunkan dari kebutuhan PRD: `User.displayName`, `Order.source`, `Order.cashierId`, `Order.paidAt`/`completedAt`, `AppSettings.updatedAt`, `meta.*` | 2 |
| A-16 | Kasir hanya dapat melepas meja dari status `OCCUPIED` → `AVAILABLE` | 4 |

---

## 12. CHECKLIST DEFINITION OF DONE (per tugas)

- [ ] Sesuai PRD §3.1/P0 dan lolos Scope Guard
- [ ] Teks UI Indonesia dari `ui-strings`
- [ ] Aturan bisnis di domain layer + test
- [ ] State loading/empty/success/error ada
- [ ] Responsif (smartphone, tablet, desktop) pada layar terkait
- [ ] Aksesibilitas dasar (label, fokus, keyboard)
- [ ] `typecheck`, `lint`, `test` dijalankan dan hasilnya dilaporkan jujur
- [ ] `changelog.md` diperbarui
- [ ] Tidak ada secret, tidak ada data nyata, tidak ada dependensi tanpa persetujuan

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
