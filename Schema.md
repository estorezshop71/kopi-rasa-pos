# SCHEMA.md — Model Data & Aturan Domain (MVP, localStorage)

> Sumber: PRD §6–§9, §11–§12. Dokumen ini **bukan skema database**. MVP **tidak memakai Supabase atau backend apa pun**.
> Semua tipe di bawah adalah kontrak untuk lapisan `domain/` dan `storage/`.
> Perubahan pada dokumen ini wajib dicatat di `changelog.md`.

Legenda: **[PRD]** = ada di PRD §8 · **[+]** = penambahan turunan dari kebutuhan PRD (Agents.md A-15).

---

## 1. Prinsip

1. **Uang = integer Rupiah.** Tidak ada desimal, tidak ada float.
2. **Waktu** disimpan sebagai string ISO-8601 UTC (`2026-11-09T03:15:00.000Z`); ditampilkan dalam WIB (Asia/Jakarta, UTC+7, tanpa DST).
3. **Snapshot**: pesanan menyimpan nama produk, harga satuan, nama meja, dan tarif pajak saat dibuat. Perubahan master tidak mengubah histori.
4. **Satu sumber aturan**: perhitungan, transisi status, dan siklus meja hanya di `domain/`.
5. **Hanya `storage/` yang menyentuh localStorage.**
6. Tidak ada entitas inventory, bahan baku, supplier, jurnal, shift, kas, diskon, loyalty, atau pelanggan (PRD §3.2, §8).

---

## 2. Enum

```ts
type Role = 'CASHIER' | 'BACK_OFFICE' | 'SUPER_ADMIN';

type OrderType = 'DINE_IN' | 'TAKE_AWAY';
type OrderSource = 'CUSTOMER' | 'CASHIER';                 // [+] PRD §6.3

type OrderStatus =
  | 'PENDING_REVIEW'
  | 'AWAITING_CUSTOMER_APPROVAL'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED';

type TableStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED';
type Availability = 'AVAILABLE' | 'SOLD_OUT';              // label UI: Tersedia / Habis
type PaymentMethod = 'CASH' | 'QRIS_SIM' | 'DEBIT_SIM';    // label UI: Tunai / QRIS (Simulasi) / Debit (Simulasi)
type ThemePref = 'light' | 'dark';
```

---

## 3. Entitas

### 3.1 Category [PRD]
```ts
interface Category {
  id: string;            // seed: 'cat-coffee' | 'cat-non-coffee' | 'cat-pastry' | 'cat-meals'; baru: UUID
  name: string;          // 1–40 karakter, unik (case-insensitive) di antara kategori aktif
  isActive: boolean;     // "hapus" = nonaktifkan (A-12)
  createdAt: string;
  updatedAt: string;
}
```

### 3.2 Product [PRD]
```ts
interface Product {
  id: string;
  name: string;              // 1–80 karakter
  price: number;             // integer >= 0 (Rupiah)
  categoryId: string;        // harus mengacu Category (aktif saat dibuat/diubah)
  image: string;             // '/images/products/<file>' ATAU URL https:// ; lihat Security.md §6
  availability: Availability;// kasir & Back Office dapat mengubah
  isActive: boolean;         // hanya Back Office
  createdAt: string;
  updatedAt: string;
}
```
Dilarang menambah: HPP, harga modal, bahan baku, stok numerik, lencana pemasaran (K-05).

### 3.3 DiningTable [PRD]
```ts
interface DiningTable {
  id: string;                     // 'tbl-01' … 
  number: number;                 // integer > 0, unik; tampil "Meja 04"
  capacity?: number;              // opsional
  status: TableStatus;
  currentOrderId: string | null;  // non-null jika RESERVED/OCCUPIED
}
```
Tidak ada CRUD meja di Back Office; meja berasal dari seed (PRD §6.4).

### 3.4 Order [PRD + +]
```ts
interface OrderItem {
  productId: string;
  productName: string;   // snapshot
  unitPrice: number;     // snapshot, integer
  quantity: number;      // integer >= 1
  subtotal: number;      // unitPrice * quantity
}

interface ProposedChanges {
  removedProductIds: string[];   // minimal 1; tidak boleh mencakup semua item (A-04)
  note?: string;                 // alasan singkat, <= 200 karakter
  proposedAt: string;
  proposedByUserId: string;
}

interface Order {
  id: string;                      // crypto.randomUUID()  (tidak berurutan — Security.md §5)
  orderNumber: string;             // 'TRX-0001' (A-07)
  orderType: OrderType;
  source: OrderSource;             // [+]
  tableId: string | null;          // wajib jika DINE_IN, null jika TAKE_AWAY
  tableNumber: number | null;      // snapshot
  customerName?: string;           // opsional, <= 40 karakter (A-09)
  items: OrderItem[];              // >= 1
  subtotal: number;
  taxRate: number;                 // 0.11 atau 0 (snapshot, A-13)
  taxAmount: number;
  total: number;
  status: OrderStatus;
  rejectionReason?: string;        // wajib (non-kosong) jika REJECTED
  proposedChanges?: ProposedChanges; // ada hanya saat AWAITING_CUSTOMER_APPROVAL
  cashierId?: string;              // [+] user yang mengonfirmasi/membuat
  createdAt: string;
  updatedAt: string;
  completedAt?: string;            // [+] diisi saat COMPLETED
}
```

### 3.5 Transaction [PRD]
```ts
interface Transaction {
  id: string;                   // UUID
  orderId: string;              // unik: maksimal 1 transaksi per order
  orderNumber: string;          // = Order.orderNumber (nomor struk)
  paymentMethod: PaymentMethod;
  amountDue: number;            // = Order.total saat bayar
  amountReceived: number;       // CASH: >= amountDue; QRIS_SIM/DEBIT_SIM: = amountDue
  change: number;               // CASH: received - due; lainnya 0
  paidAt: string;
  cashierId: string;
}
```
Transaksi tidak pernah diedit/dihapus setelah dibuat (append-only).

### 3.6 User [PRD + +]
```ts
interface User {
  id: string;
  username: string;          // 3–30, [a-z0-9._-], unik (case-insensitive)
  displayName: string;       // [+] tampil di header/struk (mis. "Sarah W.")
  demoPassword: string;      // DEMO ONLY, fiktif. Lihat Security.md §3
  role: Role;
  isActive: boolean;         // nonaktif = tidak bisa login
  createdAt: string;
  updatedAt: string;
}
```

### 3.7 AppSettings [PRD]
```ts
interface AppSettings {
  businessName: string;      // 1–60 karakter
  businessLogo?: string;     // referensi gambar opsional ('/images/...' atau https://)
  taxEnabled: boolean;       // default true
  taxRate: 0.11;             // literal tetap, tidak dapat diedit (PRD §6.12)
  updatedAt: string;
}
```
Alamat usaha pada struk (Stitch memuat "Jl. Senopati …") **tidak ada** di PRD → struk hanya memuat nama usaha. Jika alamat dibutuhkan, minta persetujuan dan tambahkan `businessAddress?: string` lewat perubahan dokumen ini.

### 3.8 Session & Preferensi (non-domain)
```ts
interface Session { userId: string; role: Role; loginAt: string; expiresAt: string; } // 8 jam (A-11)
type ThemePrefs = Record<string /* userId | 'guest' */, ThemePref>;
```

---

## 4. Storage localStorage

Namespace: `kopirasa:v1:` . **Satu key per koleksi**, nilai = JSON dengan pembungkus versi.

| Key | Isi |
|---|---|
| `kopirasa:v1:meta` | `{ schemaVersion: number, seededAt: string, orderCounter: number }` |
| `kopirasa:v1:users` | `User[]` |
| `kopirasa:v1:categories` | `Category[]` |
| `kopirasa:v1:products` | `Product[]` |
| `kopirasa:v1:tables` | `DiningTable[]` |
| `kopirasa:v1:orders` | `Order[]` |
| `kopirasa:v1:transactions` | `Transaction[]` |
| `kopirasa:v1:settings` | `AppSettings` |
| `kopirasa:v1:session` | `Session` |
| `kopirasa:v1:theme` | `ThemePrefs` |
| `kopirasa:v1:cart` | keranjang customer yang belum dikirim (lihat §4.3) |

### 4.1 Pembungkus
```ts
interface Envelope<T> { v: 1; rev: number; updatedAt: string; data: T; }
```
`rev` naik tiap tulis; dipakai mendeteksi tulis-bentrok antar tab.

### 4.2 Aturan baca/tulis (wajib di `storage-adapter.ts`)

1. **Baca**: `try { JSON.parse } catch` → validasi bentuk (type guard/skema) → gagal = anggap **rusak**.
2. **Rusak**: jangan crash dan jangan tampilkan error mentah. Tampilkan pesan Indonesia ramah + opsi **"Setel Ulang Data Demo"** (dengan konfirmasi). Koleksi rusak yang tidak kritis boleh di-reseed; **jangan menimpa diam-diam** koleksi `orders`/`transactions` yang rusak tanpa konfirmasi pengguna.
3. **Seed hanya jika belum ada data valid** (PRD §11). Idempoten.
4. **Tulis**: `try/catch`; tangani `QuotaExceededError` dengan pesan ramah.
5. **Operasi multi-koleksi** (mis. bayar = `orders` + `transactions` + `tables`): jalankan sebagai *unit of work*:
   - ambil kunci tulis `navigator.locks.request('kopirasa:write', …)` bila tersedia (fallback: baca-ulang + cek `rev`);
   - baca ulang state terbaru **di dalam kunci**, validasi guard (mis. status masih `CONFIRMED`, belum ada transaksi);
   - hitung semua koleksi baru di memori; tulis berurutan; bila ada yang gagal → pulihkan snapshot sebelumnya dan kembalikan error ramah.
6. Setelah menulis, perbarui state tab saat ini langsung; dengarkan event `storage` untuk tab lain pada origin sama.
7. Tidak ada sinkronisasi lintas perangkat/browser/profil (PRD §1).

### 4.3 Keranjang customer
Disimpan agar bertahan saat refresh: `{ items: {productId, quantity}[], orderType?, tableId?, customerName? }`. Saat render, **validasi ulang** terhadap produk terkini (harga, ketersediaan, aktif); item tak valid dibuang dengan notifikasi. Keranjang **bukan** pesanan dan tidak punya snapshot harga.

### 4.4 Versi & migrasi
- `meta.schemaVersion` dimulai dari `1`.
- `migrations.ts` berisi fungsi `vN → vN+1` murni + test. Jalankan berurutan saat start sebelum membaca koleksi lain.
- Migrasi gagal → perlakukan seperti data rusak (§4.2.2).

### 4.5 Perkiraan kapasitas
localStorage ±5 MB per origin. Order+transaksi seed dan demo jauh di bawah batas. **Jangan** menyimpan gambar sebagai data-URL (tidak ada upload gambar pada MVP).

---

## 5. Invarian (harus selalu benar)

| # | Invarian |
|---|---|
| I-01 | Semua field uang adalah integer ≥ 0 |
| I-02 | `order.items.length >= 1` |
| I-03 | `quantity` integer ≥ 1 |
| I-04 | `DINE_IN ⇒ tableId ≠ null`; `TAKE_AWAY ⇒ tableId = null` |
| I-05 | `subtotal = Σ(unitPrice × quantity)` dan `total = subtotal + taxAmount` |
| I-06 | `order.status = COMPLETED ⇔` ada tepat 1 `Transaction` dengan `orderId` tersebut |
| I-07 | Transaksi hanya untuk order berstatus `CONFIRMED` pada saat pembuatan |
| I-08 | `REJECTED ⇒ rejectionReason` non-kosong |
| I-09 | `table.status ∈ {RESERVED, OCCUPIED} ⇔ table.currentOrderId ≠ null` |
| I-10 | Satu order aktif maksimal per meja; satu meja maksimal merujuk satu order |
| I-11 | Produk `SOLD_OUT` atau `isActive=false` tidak bisa ditambahkan ke keranjang dan tidak bisa dikonfirmasi |
| I-12 | Kategori dengan produk **aktif** tidak dapat dinonaktifkan/dihapus (PRD §6.9) |
| I-13 | `username` unik; minimal ada 1 Super Admin aktif; pengguna tidak dapat menonaktifkan dirinya sendiri |
| I-14 | `taxRate` order ∈ {0, 0.11}; `taxEnabled=false ⇒ taxAmount=0` |
| I-15 | Transaksi tidak pernah berubah atau dihapus |

---

## 6. State Machine Pesanan

### 6.1 Diagram
```
                       ┌──────────────── cancel (customer) ─────────────┐
                       ▼                                                │
 (customer submit) → PENDING_REVIEW ──reject (kasir, alasan wajib)──→ REJECTED
        ▲               │  │
        │               │  └─propose (kasir)→ AWAITING_CUSTOMER_APPROVAL ─cancel (customer)→ CANCELLED
        │               │                              │
        └── approve ────┼──────────────────────────────┘   (customer menyetujui: hitung ulang → kembali ke PENDING_REVIEW)
                        │
                        └─confirm (kasir, semua item tersedia)→ CONFIRMED ──pay──→ COMPLETED
 (kasir walk-in) ───────────────────────────────────────────────┘  (A-01: langsung CONFIRMED)
```

### 6.2 Tabel transisi (satu-satunya yang valid)

| Dari | Aksi | Aktor | Ke | Guard | Efek samping |
|---|---|---|---|---|---|
| — | `submitCustomer` | Customer | `PENDING_REVIEW` | keranjang tidak kosong; semua item tersedia & aktif; DINE_IN ⇒ meja `AVAILABLE` | buat order; meja → `RESERVED` |
| — | `createWalkIn` | Kasir | `CONFIRMED` | sama seperti di atas | buat order `source=CASHIER`; meja → `RESERVED` |
| `PENDING_REVIEW` | `confirm` | Kasir | `CONFIRMED` | validasi ulang ketersediaan **semua** item | `cashierId` diisi |
| `PENDING_REVIEW` | `reject` | Kasir | `REJECTED` | `reason` non-kosong | meja → `AVAILABLE` |
| `PENDING_REVIEW` | `proposeRemoval` | Kasir | `AWAITING_CUSTOMER_APPROVAL` | ≥1 item diusulkan; tidak semua item (A-04) | simpan `proposedChanges` |
| `PENDING_REVIEW` | `cancel` | Customer | `CANCELLED` | — | meja → `AVAILABLE` |
| `AWAITING_CUSTOMER_APPROVAL` | `approveChanges` | Customer | `PENDING_REVIEW` | — | hapus item usulan; hitung ulang subtotal/pajak/total; hapus `proposedChanges` |
| `AWAITING_CUSTOMER_APPROVAL` | `cancel` | Customer | `CANCELLED` | — | meja → `AVAILABLE` |
| `CONFIRMED` | `pay` | Kasir | `COMPLETED` | belum ada transaksi; validasi pembayaran (§7) | buat `Transaction`; `completedAt`; DINE_IN: meja → `OCCUPIED` |

Transisi lain **ditolak** dengan error domain (`InvalidTransitionError`). `REJECTED`, `CANCELLED`, `COMPLETED` adalah status akhir.

> Pembatalan customer dari `CONFIRMED` tidak diizinkan pada MVP (A-02). Bila pemilik proyek menghendaki, tambahkan baris di tabel ini dan catat di changelog.

---

## 7. Siklus Meja

```
AVAILABLE ──(pesanan DINE_IN terkirim/dibuat)──▶ RESERVED ──(pembayaran berhasil)──▶ OCCUPIED ──(kasir lepas manual)──▶ AVAILABLE
                                                     │
                                                     └──(ditolak/dibatalkan sebelum bayar)──▶ AVAILABLE
```
- Hanya meja `AVAILABLE` yang dapat dipilih (customer & kasir).
- Pelepasan manual hanya dari `OCCUPIED` (A-16 turunan PRD §6.4) dan hanya oleh Kasir.
- Dua pesanan tidak boleh mengambil meja yang sama (guard dibaca ulang di dalam kunci tulis).

---

## 8. Perhitungan & Pembayaran

### 8.1 Rumus (PRD §9)
```ts
subtotal  = Σ unitPrice * quantity
taxAmount = taxEnabled ? Math.floor((subtotal * 11 + 50) / 100) : 0   // round half up, integer-only
total     = subtotal + taxAmount
```
Hitung ulang wajib setelah item dihapus (persetujuan perubahan).

### 8.2 Validasi pembayaran
| Metode | Aturan |
|---|---|
| `CASH` | `amountReceived` integer, `>= amountDue`; `change = amountReceived − amountDue`. Kurang → ditolak, tombol proses nonaktif + pesan Indonesia |
| `QRIS_SIM` | Konfirmasi simulasi oleh kasir; `amountReceived = amountDue`; `change = 0`. UI berlabel **simulasi** |
| `DEBIT_SIM` | Sama dengan QRIS_SIM |

Pencegahan pembayaran ganda: (a) tombol dinonaktifkan saat proses; (b) guard di dalam kunci tulis: status harus `CONFIRMED` **dan** tidak ada transaksi untuk `orderId` itu.

### 8.3 Kasus emas (wajib jadi unit test)

| Kasus | Masukan | Hasil |
|---|---|---|
| G-1 | 38.000 + 32.000 + 15.000, PPN aktif | subtotal 85.000 · pajak 9.350 · total **94.350** |
| G-2 | G-1 tunai 100.000 | kembalian **5.650** |
| G-3 | G-1 tunai 94.350 (uang pas) | kembalian 0 |
| G-4 | G-1 tunai 90.000 | **ditolak** (kurang) |
| G-5 | G-1, PPN nonaktif | pajak 0 · total 85.000 |
| G-6 | subtotal 4.550 | pajak **501** (500,5 → naik) |
| G-7 | subtotal 33.333 | pajak 3.667 |
| G-8 | G-1 lalu hapus Espresso Shot (15.000) | subtotal 70.000 · pajak 7.700 · total 77.700 |
| G-9 | bayar order yang sama dua kali | pembayaran kedua **ditolak** |
| G-10 | bayar order berstatus `PENDING_REVIEW` | **ditolak** |

---

## 9. Seed Data (PRD §12) — seluruhnya fiktif

Seed dijalankan sekali saat tidak ada data valid. Gunakan generator **deterministik** (tanpa `Math.random`), tanggal historis dihitung **relatif terhadap waktu seed**.

### 9.1 Kategori (4)
`Coffee`, `Non-Coffee`, `Pastry`, `Meals`.

### 9.2 Produk (18; PRD mensyaratkan 12–20)

| Kategori | Produk (harga Rp) |
|---|---|
| Coffee (6) | Caramel Macchiato 38.000 · Cold Brew Reserve 35.000 · Espresso Shot 15.000 · Americano 25.000 · Oat Latte 34.000 · Filter V60 32.000 |
| Non-Coffee (4) | Matcha Latte 36.000 · Iced Chocolate 30.000 · Lemon Tea 22.000 · Fresh Orange 26.000 |
| Pastry (4) | Almond Croissant 32.000 · Pain au Chocolat 30.000 · Banana Bread 24.000 · Cheese Danish 28.000 |
| Meals (4) | Beef Panini 45.000 · Truffle Fries 28.000 · Chicken Rice Bowl 42.000 · Spaghetti Aglio Olio 40.000 |

- Seed 2 produk berstatus `SOLD_OUT` (mis. Cold Brew Reserve, Banana Bread) dan 1 produk `isActive=false` agar label & aturan dapat didemonstrasikan.
- `image`: aset **lokal** `/images/products/<slug>.svg|webp` (placeholder netral). Tidak ada hotlink ke situs luar pada seed.

### 9.3 Meja (10)
`Meja 01–10`; kapasitas 2 (01–04), 4 (05–08), 6 (09–10); semua `AVAILABLE` kecuali yang terhubung ke pesanan demo.

### 9.4 Akun demo (fiktif; DEMO ONLY)

| Role | username | demoPassword | displayName |
|---|---|---|---|
| Kasir | `kasir` | `kasir123` | Sarah W. |
| Back Office | `backoffice` | `backoffice123` | Rian Pratama |
| Super Admin | `superadmin` | `superadmin123` | Admin Utama |

Kredensial ini boleh ditampilkan di halaman login sebagai panel **"Akun Demo"** karena fiktif. Jangan pernah memakai kredensial nyata (Security.md §3).

### 9.5 Pengaturan awal
`businessName: "Kopi & Rasa"` (K-01), `taxEnabled: true`, `taxRate: 0.11`.

### 9.6 Transaksi historis
Sekitar 30 hari ke belakang, 5–25 transaksi `COMPLETED` per hari dengan campuran metode (CASH ≈ 45%, QRIS_SIM ≈ 35%, DEBIT_SIM ≈ 20%) dan campuran DINE_IN/TAKE_AWAY. Setiap transaksi punya order `COMPLETED` konsisten dengan invarian I-01…I-15. `cashierId` = kasir demo.

### 9.7 Pesanan demo workflow
Seed satu pesanan per status berikut agar alur dapat dicoba langsung: `PENDING_REVIEW` (DINE_IN, meja `RESERVED`), `AWAITING_CUSTOMER_APPROVAL`, `CONFIRMED` (siap bayar). Meja terkait harus konsisten dengan I-09/I-10. Satu meja `OCCUPIED` dengan order `COMPLETED` hari ini.

---

## 10. Definisi Laporan (turunan, tidak disimpan)

| Metrik | Definisi |
|---|---|
| Omzet | `Σ Transaction.amountDue` untuk order `COMPLETED` pada rentang waktu (WIB) |
| Transaksi selesai | jumlah `Transaction` pada rentang |
| Pesanan customer hari ini | jumlah `Order` dengan `source=CUSTOMER` dan `createdAt` hari ini (semua status) |
| Produk terjual | `Σ quantity` dari item order `COMPLETED` |
| Produk terlaris | grup per `productId` (nama dari snapshot), urut `quantity` ↓, ambil 5 |
| Omzet per metode | grup per `paymentMethod` |
| Rentang | Harian = hari ini WIB; Mingguan = Senin–Minggu berjalan; Bulanan = tanggal 1 sampai akhir bulan (A-10) |

Order `REJECTED`, `CANCELLED`, atau belum `COMPLETED` **tidak** dihitung sebagai omzet. Tidak ada metrik laba, biaya, HPP, persediaan, "pelanggan unik/aktif", target harian, atau jam sibuk berbasis kapasitas.

---

## 11. Matriks Hak Akses (penegakan di `domain/permissions.ts`)

| Aksi / Rute | Customer | Kasir | Back Office | Super Admin |
|---|:-:|:-:|:-:|:-:|
| `/order`, `/order/review`, `/order/status/[id]` | ✔ | – | – | – |
| `/login` | ✔ | ✔ | ✔ | ✔ |
| `/cashier/*` | – | ✔ | – | – |
| Ubah ketersediaan produk | – | ✔ | ✔ | – |
| `/backoffice/products`, `/categories` | – | – | ✔ | – |
| `/backoffice/dashboard`, `/transactions`, `/reports` | – | terbatas (A-05) | ✔ | opsional (A-06: tidak) |
| `/backoffice/users` (akun Kasir) | – | – | ✔ | – |
| `/backoffice/settings` | – | – | ✔ | – |
| `/super-admin/users` (akun Back Office) | – | – | – | ✔ |

Penegakan di sisi klien hanyalah **demo** — lihat `Security.md`.

---

## 12. Lampiran — Peta Migrasi Masa Depan (JANGAN DIBANGUN)

Hanya untuk menjaga agar model tidak menutup jalan ke backend di roadmap. **Dilarang** membuat proyek/skema Supabase, migrasi SQL, atau klien backend pada MVP.

- Setiap koleksi di §4 dapat dipetakan 1:1 ke tabel (`categories`, `products`, `dining_tables`, `orders`, `order_items`, `transactions`, `users`/profil, `app_settings`).
- `Order.items` akan dinormalisasi menjadi `order_items`; `ProposedChanges` menjadi tabel/kolom JSON.
- `demoPassword` **dihapus** sepenuhnya dan diganti autentikasi aman saat backend ditambahkan.
- Aturan akses §11 akan menjadi policy sisi server — bukan hanya guard klien.
- Repository abstraction (`storage/repositories/*`) adalah titik ganti implementasi; jaga antarmukanya bebas dari detail localStorage.
