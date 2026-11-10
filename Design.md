# DESIGN.md — Sistem Desain & Panduan UI (Kopi & Rasa POS)

> Sumber visual: 6 gambar Stitch + PRD §10, §13. Dokumen ini mengatur **tampilan**, bukan scope.
> Elemen yang ada di gambar tetapi di luar PRD **tidak dibangun** (lihat §9).
> Nilai warna di bawah adalah **estimasi dari tangkapan layar**; finalisasi sebagai token di Fase 1 dan catat di `changelog.md`.

---

## 1. Karakter Visual

- Hangat, modern-minimalis, bernuansa kedai kopi: latar krem, kartu putih, aksen **amber/oranye-cokelat**.
- Kartu membulat besar dengan bayangan halus, border krem tipis.
- Judul memakai **serif tebal**; isi memakai **sans-serif bersih**; struk memakai **monospace**.
- Foto produk besar di katalog; sisanya tipografis dan tenang.
- Mobile-first (gambar Stitch ±390 px), **wajib** diadaptasi ke tablet & desktop (§7).

---

## 2. Pemetaan Gambar Stitch → Rute

| Gambar | Dipakai untuk | Rute PRD | Status |
|---|---|---|---|
| `kasir_katalog_order.png` | Katalog + keranjang melayang + navigasi bawah | `/cashier/pos` (basis visual `/order`) | ✔ Dibangun |
| `pembayaran_struk_kasir_light_mode.png` | Layar pembayaran | `/cashier/payment/[orderId]` | ✔ Dibangun (disesuaikan, §5.4) |
| `modal_struk_pembayaran_berhasil.png` | Modal sukses + pratinjau struk | modal setelah bayar + `/cashier/receipt/[transactionId]` | ✔ Dibangun (disesuaikan, §5.5) |
| `dashboard_laporan_penjualan.png` | Dashboard ringkasan | `/backoffice/dashboard` (dan ringkasan operasional kasir, A-05) | ◐ Sebagian — banyak elemen dibuang (§9) |
| `kirim_struk_digital_whatsapp.png` | — | — | ✘ Di luar scope |
| `receipt_publik_pelanggan.png` | Hanya gaya header/rincian struk | — | ✘ Halaman tidak dibangun (K-06) |

Layar Customer (`/order`, `/order/review`, `/order/status/[orderId]`), login, Back Office (produk, kategori, transaksi, laporan, pengguna, pengaturan), dan Super Admin **tidak ada di Stitch**; rancang dengan token & komponen yang sama.

---

## 3. Token Desain

Definisikan sebagai CSS variables di `styles/tokens.css`, dipetakan ke Tailwind. **Dilarang hardcode hex di komponen.**

### 3.1 Warna

| Token | Light | Dark (turunan) | Penggunaan |
|---|---|---|---|
| `--bg` | `#F9F7F3` | `#16110D` | Latar halaman (krem) |
| `--surface` | `#FFFFFF` | `#211A14` | Kartu, modal |
| `--surface-muted` | `#F3EEE6` | `#2A2119` | Kotak sekunder, tab non-aktif |
| `--border` | `#EAE2D6` | `#3A2E24` | Border kartu, pemisah |
| `--text` | `#1F1712` | `#F5EFE6` | Teks utama |
| `--text-muted` | `#6B5B4E` | `#B8A998` | Teks sekunder |
| `--primary` | `#B45309` | `#F59E0B` | Tombol utama terisi (lihat catatan kontras) |
| `--primary-strong` | `#92400E` | `#FBBF24` | Hover/pressed, header struk digital |
| `--primary-accent` | `#D97706` | `#F59E0B` | Ikon, harga, teks besar, indikator aktif |
| `--primary-soft` | `#FEF3C7` | `#3B2A10` | Latar chip aktif, ikon kotak |
| `--on-primary` | `#FFFFFF` | `#1F1712` | Teks di atas primary |
| `--success` | `#047857` | `#34D399` | Lunas, Tersedia, Berhasil, Kembalian |
| `--success-soft` | `#E6F6EF` | `#0F2A21` | Latar status sukses |
| `--warning` | `#B45309` | `#FBBF24` | Dipesan/menunggu |
| `--danger` | `#B91C1C` | `#F87171` | Habis, ditolak, hapus, error |
| `--danger-soft` | `#FDECEC` | `#331616` | Latar status gagal |
| `--focus` | `#D97706` | `#FBBF24` | Ring fokus 2px + offset 2px |

**Kontras (wajib):** putih di atas `#D97706` hanya ≈ 3,2:1 → **gagal AA** untuk teks kecil. Karena itu tombol terisi memakai `--primary` (`#B45309`, ≈ 5:1 dengan putih). `--primary-accent` hanya untuk ikon dan teks **besar/tebal** (≥ 18,66 px bold atau ≥ 24 px) atau di atas latar gelap. Semua pasangan teks harus lolos WCAG AA (4,5:1; 3:1 untuk teks besar) pada **kedua tema**.

**Warna bukan satu-satunya penanda:** status meja/pesanan/ketersediaan selalu disertai ikon atau teks (PRD §13).

### 3.2 Tipografi

| Peran | Gaya (pengamatan) | Rekomendasi (via `next/font`, self-host) | Fallback |
|---|---|---|---|
| Judul/Brand/Nominal besar | Serif tebal kontras tinggi | Playfair Display / Fraunces (pilih satu) | `Georgia, serif` |
| Isi/UI | Sans geometris netral | Inter | `system-ui, sans-serif` |
| Struk/angka tabular | Monospace | JetBrains Mono / Courier-like | `ui-monospace, monospace` |

Skala (px): 12 · 14 · 16 · 18 · 20 · 24 · 32 · 40. Teks isi ≥ 14 px; nominal total **≥ 32 px**. Angka uang memakai `font-variant-numeric: tabular-nums`. Muat font lewat `next/font` (tanpa `<link>` ke CDN eksternal — lihat Security.md §9).

### 3.3 Bentuk, jarak, bayangan

| Token | Nilai |
|---|---|
| `--radius-sm / md / lg / xl / pill` | 8 / 12 / 16 / 24 / 9999 px |
| Spasi dasar | kelipatan 4 px; padding kartu 16–20 px; gap grid 12–16 px |
| `--shadow-card` | `0 1px 2px rgb(60 40 20 / .06), 0 4px 16px rgb(60 40 20 / .06)` |
| Border | 1 px `--border` |
| Target sentuh area kasir | **≥ 44×44 px** |

### 3.4 Ikon
Lucide Icons saja. Ukuran 16/20/24. Ikon tombol tanpa teks wajib punya `aria-label` Indonesia. Gunakan ikon sesuai gambar: `Coffee`, `UtensilsCrossed`, `ShoppingBag`, `Search`, `Plus`, `Minus`, `Trash2`, `Printer`, `Banknote`, `QrCode`, `CreditCard`, `CheckCircle2`, `X`, `ArrowLeft`, `Sun`/`Moon`, `ChartColumn`, `Settings`, `ScrollText`, `Armchair`/`Table`.

---

## 4. Komponen Dasar (`components/ui/`)

| Komponen | Spesifikasi (dari gambar) |
|---|---|
| **Button** (primary) | Latar `--primary`, teks putih serif tebal, radius 16, tinggi ≥ 48, lebar penuh pada aksi utama (mis. "Proses Pembayaran", "Transaksi Baru"), ikon di kiri |
| **Button** (secondary/outline) | Putih, border `--border`, teks `--text` serif tebal (mis. "Cetak Ulang") |
| **IconButton** | Persegi membulat 44×44, latar `--surface-muted`, dipakai untuk tema/aksi header |
| **Segmented control** | Pill dalam wadah `--surface-muted`; item aktif terisi `--primary` + ikon + label (Dine In / Takeaway; Tunai / QRIS / Debit). Wajib `role="tablist"`/radio group + panah keyboard |
| **Chip kategori** | Pill; aktif = terisi `--primary` + hitungan dalam lingkaran ("Semua 24"); non-aktif putih bergaris; bisa scroll horizontal |
| **Search field** | Putih, radius 16, ikon kaca pembesar, placeholder "Cari kopi, pastry, snack..." |
| **ProductCard** | Foto 4:3 atas (radius 16), nama serif tebal, deskripsi singkat muted*, harga `--primary-accent` tebal, tombol `+` oranye persegi membulat 44 px di kanan bawah. Produk Habis/nonaktif: gambar diredam (grayscale + opacity), **label jelas** ("Habis"/"Nonaktif"), tombol `+` nonaktif |
| **Badge status** | Pill kecil: Lunas (`--success`), Dine In • Meja 04 (`--primary-soft`), Tersedia/Habis |
| **Kartu ringkasan** | Putih, radius 24, label kecil muted, nilai besar serif, bayangan halus |
| **FloatingCartBar** | Bar di atas navigasi bawah: ikon keranjang + lencana jumlah, "N Item Pesanan • Dine In", "Sentuh untuk rincian", total di kanan, chevron; membuka rincian keranjang (sheet/panel) |
| **BottomNav** (kasir, mobile) | 4 tab: **Kasir · Order Aktif · Laporan · Setelan**; aktif = ikon+label `--primary-accent` |
| **Modal** | Overlay gelap + blur; kartu putih radius 24; tombol tutup (X) kanan atas; fokus terkunci di dalam; `Esc` menutup (kecuali saat memproses) |
| **Toast** | Notifikasi sukses/gagal singkat, `aria-live="polite"` |
| **EmptyState / ErrorState / Skeleton** | Wajib di setiap layar data (§8) |
| **Logo** | Gambar logo **dengan fallback** ikon cangkir + nama usaha bila gambar gagal dimuat (Stitch menampilkan alt-text rusak — jangan ditiru) |

\* Deskripsi singkat produk ("Signature Espresso", "16hr Extraction") **tidak ada di model `Product`**. Jangan menambah field; tampilkan nama kategori sebagai teks sekunder.

---

## 5. Layar

### 5.1 Header aplikasi (kasir & Back Office)
Kiri: logo + nama usaha + badge "POS"; di bawahnya `● Sarah • Kasir` (titik hijau). Kanan: tombol tema (☀/☾) dan avatar/inisial pengguna.
- **Buang**: lonceng notifikasi bertitik oranye (tidak ada modul notifikasi), label "Shift Pagi" (shift di luar MVP).
- Nama dari `User.displayName`; avatar = inisial bila tidak ada foto (tidak ada upload foto).

### 5.2 Katalog & POS — `/cashier/pos` (acuan: `kasir_katalog_order.png`)
Urutan atas→bawah: header → segmented **Dine In / Takeaway** + tombol **Meja 04** (titik status hijau; membuka peta meja) → search → chip kategori → grid produk 2 kolom (mobile) → FloatingCartBar → BottomNav.
- Dine In wajib memilih meja `AVAILABLE`; Takeaway menyembunyikan tombol meja.
- Peta meja: grid kartu meja dengan status (Tersedia/Dipesan/Terisi) berupa warna **+ ikon + teks**; meja `OCCUPIED` memiliki aksi "Lepas Meja" (hanya kasir).
- Panel keranjang/checkout (PRD §6.3): daftar item dengan − / jumlah / +, hapus, subtotal, PPN (jika aktif), total, tombol "Kirim/Buat Pesanan". Pesanan dari customer dan pesanan kasir diberi **penanda sumber** ("Self-Service" vs "Kasir") di daftar antrean.
- **Order Aktif** (`/cashier/orders`): antrean berdasarkan status (Menunggu Review, Menunggu Persetujuan Pelanggan, Terkonfirmasi) dengan aksi sesuai state machine (Konfirmasi / Tolak + alasan / Usulkan Hapus Item).

### 5.3 Customer — `/order`, `/order/review`, `/order/status/[orderId]`
- Pakai ProductCard/chip/search/keranjang yang sama, **tanpa** identitas kasir dan navigasi bawah kasir.
- Review: ringkasan item, jenis pesanan, meja, subtotal/PPN/total sebelum kirim (PRD §6.1).
- Status: nomor pesanan (`TRX-0001`), lencana status berbahasa Indonesia, dan aksi sesuai status (Setujui Perubahan / Batalkan Pesanan). Perubahan yang diusulkan ditampilkan jelas (item mana yang dihapus + total baru).
- Teks petunjuk: "Pembayaran dilakukan langsung kepada kasir."

### 5.4 Pembayaran — `/cashier/payment/[orderId]` (acuan: `pembayaran_struk_kasir_light_mode.png`)
1. Header dengan tombol kembali + judul **"Pembayaran"** (perbaiki: judul pada Stitch terpotong/menumpuk dengan logo).
2. **Kartu tagihan**: chip nomor `#TRX-xxxx`, badge `Dine In • Meja 04`, "Kasir: Sarah W.", label "Total Tagihan Final (PPN 11%)" — label PPN hanya bila PPN aktif —, nominal serif besar oranye + "IDR".
3. **Metode Pembayaran** (segmented): **Tunai · QRIS (Simulasi) · Debit (Simulasi)**. Ganti "Kartu EDC" dari Stitch (K-04).
4. **Tunai**: "Nominal Uang Diterima" — tombol *Uang Pas* + pecahan cepat dinamis (mis. 100.000/150.000/200.000, dihitung dari total, A-08) **+ input manual**. Kartu hitung: Uang Diterima, Total Tagihan, **Kembalian** (oranye besar). Jika uang kurang: tampilkan "Uang diterima kurang Rp X", tombol proses nonaktif.
5. **QRIS/Debit**: kartu konfirmasi bertanda **"SIMULASI"** + tombol "Konfirmasi Pembayaran (Simulasi)". Jangan menampilkan QR yang tampak seperti QRIS nyata (Security.md §10).
6. Tombol utama: **"Proses Pembayaran"** (nonaktif + spinner saat proses; cegah klik ganda).
- Hanya order `CONFIRMED` dapat dibuka di sini; selain itu tampilkan ErrorState + tautan kembali.

### 5.5 Modal sukses & Struk — (acuan: `modal_struk_pembayaran_berhasil.png`)
- Ikon centang hijau dalam lingkaran, judul serif **"Pembayaran Berhasil!"**, subjudul "Transaksi telah dicatat ke sistem kasir".
- **Ganti** chip "Struk Berhasil Dicetak" (K-07): tombol utama **Cetak Struk** memicu `window.print()`; jangan mengklaim struk sudah tercetak.
- Pratinjau struk (kartu krem, monospace, garis putus-putus).
- Aksi: **Transaksi Baru (+)** (primary, penuh) · **Cetak Ulang**. **Hapus** tombol "Kirim Nota" (WhatsApp/berbagi di luar scope, K-03). Boleh diganti "Lihat Struk" menuju `/cashier/receipt/[transactionId]`.
- Tutup (X) membawa ke antrean/POS tanpa kehilangan transaksi.

### 5.6 Struk cetak — `/cashier/receipt/[transactionId]`

Layout thermal-style **80 mm** (PRD §6.6):
```
        KOPI & RASA                 ← nama usaha (AppSettings), tengah, tebal
  TRX-8821        09 Nov 2026, 14:45 WIB
  Kasir: Sarah W.        Meja 04 (Dine In)
  --------------------------------------
  1x Caramel Macchiato        Rp 38.000
  1x Almond Croissant         Rp 32.000
  1x Espresso Shot            Rp 15.000
  --------------------------------------
  Subtotal                    Rp 85.000
  PPN (11%)                    Rp 9.350      ← hanya bila PPN aktif
  TOTAL AKHIR                 Rp 94.350
  --------------------------------------
  Metode Pembayaran             Tunai
  Uang Diterima              Rp 100.000
  Kembalian                    Rp 5.650      ← hanya bila relevan (tunai)
  Terima kasih
```
- Wajib memuat (PRD §6.6): nama usaha, nomor struk/pesanan, tanggal/waktu, item, jumlah, **harga satuan**, subtotal, PPN bila aktif, total, metode, uang diterima & kembalian bila relevan. Mock Stitch hanya menampilkan harga per baris → tambahkan harga satuan bila jumlah > 1 (mis. `2x @ 38.000`).
- Metode QRIS/Debit tercetak sebagai "QRIS (Simulasi)" / "Debit (Simulasi)".
- **Tidak ada** alamat/QR validasi/poin loyalty/SHA256 (di luar PRD; alamat lihat Schema.md §3.7).
- CSS cetak: `@page { size: 80mm auto; margin: 4mm }`; sembunyikan header, navigasi, tombol (`@media print`); latar putih, teks hitam; abaikan tema gelap saat cetak.

### 5.7 Dashboard — `/backoffice/dashboard` (acuan: `dashboard_laporan_penjualan.png`)
**Dipertahankan** (selaras PRD §6.7):
| Elemen Stitch | Adaptasi |
|---|---|
| Tab *Hari Ini / Minggu Ini / Bulan Ini* | Pertahankan sebagai filter rentang (A-10) |
| Kartu "Total Pendapatan" (nominal serif besar) | **Omzet** pada rentang; hanya transaksi `COMPLETED` |
| Kartu "Penjualan 142 Cup" | **Produk Terjual** (satuan "item", bukan "cup") |
| Kartu "Struk Sukses 68 Bill" | **Transaksi Selesai** |
| *(tambahan PRD)* | **Pesanan Customer Hari Ini** |
| Grafik batang "Tren Jam Sibuk" | Diganti **Grafik Penjualan Harian** sederhana (PRD §6.7); gaya batang krem + batang tertinggi berwarna oranye |
| Donut "Kategori Terlaris" | Gaya donut dipakai ulang untuk **Ringkasan Metode Pembayaran** (PRD §6.7) |
| "Riwayat Struk Terkini" (5 transaksi) | **Transaksi Terbaru** + tautan "Lihat Semua" → `/backoffice/transactions`; badge metode, "Lunas" |
| *(tambahan PRD)* | **Akses Cepat**: Produk · Transaksi · Laporan |

**Dibuang** (lihat §9): sinkronisasi otomatis, persentase kenaikan, target harian, "Tamu Unik/Member/Rata-rata per orang", "Puncak/Peak jam", "Kapasitas Bar/Barista", seluruh kartu **Laci Kasir**, label "Shift".

### 5.8 Layar tanpa acuan Stitch
Login, Pengguna (Back Office & Super Admin), Produk, Kategori, Transaksi, Laporan, Pengaturan: gunakan **tabel/daftar + form** dengan token & komponen §3–4. Form: label di atas input, pesan validasi Indonesia di bawah input (`aria-describedby`), tombol simpan primary, konfirmasi untuk aksi destruktif. Tabel di mobile menjadi daftar kartu.

---

## 6. Tema Terang/Gelap
- Stitch hanya menyajikan tema terang; tema gelap diturunkan dari token §3.1.
- Toggle ☀/☾ di header; preferensi disimpan **per pengguna** (`ThemePrefs`), tamu per browser. Hormati `prefers-color-scheme` sebagai default pertama.
- Hindari kilatan tema salah saat hidrasi (terapkan kelas tema sedini mungkin tanpa membaca localStorage di server).
- Foto produk tidak diinversi; pastikan kontras badge pada foto di kedua tema.

---

## 7. Responsif

| Lebar | Layout |
|---|---|
| < 640 px (smartphone) | 1 kolom; grid produk 2 kolom; FloatingCartBar + BottomNav; tabel → kartu |
| 640–1023 px (tablet) | Grid produk 3–4 kolom; keranjang sebagai panel samping geser; navigasi bawah tetap |
| ≥ 1024 px (desktop) | **Dua panel**: katalog (kiri, grid 3–4 kolom) + panel keranjang/checkout tetap (kanan, ±360–420 px); navigasi samping/atas; tabel penuh |

- Konten lebar (tabel/laporan) scroll di dalam wadahnya, halaman tidak bergeser horizontal.
- Mode kasir: kontrol besar, jarak antar tombol cukup, tidak ada hover-only.

---

## 8. State, Teks, dan Aksesibilitas

### 8.1 State wajib per layar data
**Loading** (skeleton, saat hidrasi localStorage) · **Empty** ("Belum ada pesanan", "Keranjang masih kosong", "Produk tidak ditemukan") · **Success** (toast) · **Error** (pesan ramah + aksi; tanpa stack trace/pesan storage mentah).

### 8.2 Glosarium teks (sumber tunggal di `lib/i18n/id.ts`)

| Konsep | Teks UI |
|---|---|
| Dine In / Take Away | Makan di Tempat (tampilkan juga "Dine In") / Bawa Pulang (tampilkan "Take Away") — pilih satu gaya konsisten; default ikuti Stitch: **Dine In** / **Takeaway** |
| `PENDING_REVIEW` | Menunggu Review |
| `AWAITING_CUSTOMER_APPROVAL` | Menunggu Persetujuan Pelanggan |
| `CONFIRMED` | Terkonfirmasi (Siap Dibayar) |
| `REJECTED` | Ditolak |
| `CANCELLED` | Dibatalkan |
| `COMPLETED` | Selesai / Lunas |
| `AVAILABLE`/`SOLD_OUT` (produk) | Tersedia / Habis |
| `AVAILABLE`/`RESERVED`/`OCCUPIED` (meja) | Tersedia / Dipesan / Terisi |
| Metode | Tunai · QRIS (Simulasi) · Debit (Simulasi) |
| PPN | PPN (11%) |
| Tombol utama | Kirim Pesanan · Konfirmasi · Tolak Pesanan · Usulkan Perubahan · Setujui Perubahan · Batalkan Pesanan · Proses Pembayaran · Cetak Struk · Cetak Ulang · Transaksi Baru · Lepas Meja |
| Validasi | "Uang diterima kurang dari total tagihan", "Alasan penolakan wajib diisi", "Pilih meja terlebih dahulu", "Keranjang masih kosong", "Harga tidak boleh negatif" |

### 8.3 Aksesibilitas
Kontrol ikon punya `aria-label`; fokus terlihat (`--focus`); semua alur dapat dioperasikan keyboard; modal mengunci fokus & mengembalikannya; status disampaikan lewat teks (bukan hanya warna); `aria-live` untuk toast & perubahan total; hormati `prefers-reduced-motion`; bahasa dokumen `lang="id"`.

---

## 9. Elemen Stitch yang TIDAK Dibangun (di luar PRD §3.2)

| Gambar | Elemen | Alasan |
|---|---|---|
| Dashboard | Kartu **Laci Kasir** (Modal Kas Awal, Tunai Masuk, Non-Tunai, Fisik Kas, "Kas Seimbang"), "Rekonsiliasi Shift" | Shift/kas/rekonsiliasi di luar MVP |
| Dashboard | "Shift 1 • Sarah", "Shift Pagi" (juga di header POS) | Shift di luar MVP |
| Dashboard | "Target harian Rp 5.000.000 tercapai 97%" | Tidak ada entitas target |
| Dashboard | "Tamu Unik Terlayani", "26 Member", "Rata-rata Rp 89k/org" | Tidak ada akun pelanggan; PRD §6.7 melarang label pelanggan unik/aktif |
| Dashboard | "Kapasitas Bar (8 Barista/Shift)", "Latte & Americano dominan", "Puncak 14:00" | Bukan metrik MVP |
| Dashboard | "Sinkronisasi otomatis", badge `+14.2%`, `+18 porsi` | Tidak ada sinkronisasi; perbandingan periode bukan P0 |
| Dashboard | Lonceng notifikasi | Tidak ada modul notifikasi |
| Dashboard | Donut "Kategori Terlaris" (proporsi omzet per kategori) | Bukan laporan MVP (PRD §6.10 meminta produk terlaris & metode). Gaya donut dipakai untuk metode bayar. *Pertanyaan terbuka jika ingin ditambahkan* |
| Katalog | Lencana "Popular", "Single Origin", "Fresh Batch" + deskripsi singkat produk | Tidak ada di model `Product` (K-05) |
| Pembayaran | "Kartu EDC" | Diganti "Debit (Simulasi)" (K-04) |
| Modal sukses | "Struk Berhasil Dicetak", tombol **Kirim Nota** | K-07, K-03 |
| Kirim WhatsApp | **Seluruh layar** (nomor WA, member sering berkunjung, simpan ke database loyalty, +15 poin, bubble WhatsApp, kirim gambar struk) | Integrasi eksternal, loyalty, data pelanggan |
| Struk publik | **Seluruh halaman** (Artisan Perks Club/poin, validasi QR, SHA256 "Enkripsi POS Cloud", ulasan bintang & Google Review, Apple/Google Wallet, bagikan, unduh PDF, alamat/IG/WA) | Loyalty, integrasi eksternal, klaim keamanan; localStorage tak dapat dibuka lintas perangkat |

## 10. Cacat pada Mockup yang Tidak Boleh Ditiru
- Gambar logo rusak (alt-text tampil) → gunakan fallback (§4).
- Judul "Pembayaran" terpotong/bertumpuk dengan logo → atur layout header.
- Input nomor WA terpotong → (layar dibuang).
- Penulisan meja tidak konsisten ("Meja #04" vs "Meja 04") → standar **"Meja 04"**.
- Data tidak konsisten (harga, tanggal) → pakai seed `Schema.md` §9.
- Tombol berlabel serif kecil dengan kontras rendah di atas oranye → ikuti aturan kontras §3.1.

## 11. Pertanyaan Desain Terbuka
Lihat `Agents.md` §10–§11 dan `changelog.md`. Khusus desain: (1) gaya istilah Dine In/Takeaway vs Makan di Tempat/Bawa Pulang; (2) apakah donut omzet-per-kategori ingin ditambahkan ke Laporan; (3) apakah struk perlu alamat usaha; (4) pilihan font serif final.
