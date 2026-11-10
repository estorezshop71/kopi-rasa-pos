-- ==============================================================================
-- KOPI & RASA WEB POS — SUPABASE DATABASE INITIALIZATION SCRIPT
-- Jalankan skrip ini sekali di menu SQL Editor pada Dashboard Supabase Anda.
-- ==============================================================================

-- 1. Tabel Kategori (Categories)
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel Produk (Products)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  image TEXT NOT NULL,
  availability TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability IN ('AVAILABLE', 'SOLD_OUT')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Meja (Dining Tables)
CREATE TABLE IF NOT EXISTS public.dining_tables (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE CHECK (number > 0),
  capacity INTEGER DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'OCCUPIED')),
  current_order_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabel Pesanan (Orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL,
  order_type TEXT NOT NULL CHECK (order_type IN ('DINE_IN', 'TAKE_AWAY')),
  source TEXT NOT NULL CHECK (source IN ('CUSTOMER', 'CASHIER')),
  table_id TEXT,
  table_number INTEGER,
  customer_name TEXT,
  items JSONB NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  tax_rate NUMERIC NOT NULL DEFAULT 0.11,
  tax_amount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING_REVIEW', 'AWAITING_CUSTOMER_APPROVAL', 'CONFIRMED', 'COMPLETED', 'REJECTED')),
  rejection_reason TEXT,
  proposed_changes JSONB,
  cashier_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- 5. Tabel Transaksi (Transactions)
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  order_number TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH', 'QRIS_SIM', 'DEBIT_SIM')),
  amount_due INTEGER NOT NULL CHECK (amount_due >= 0),
  amount_received INTEGER NOT NULL CHECK (amount_received >= 0),
  change INTEGER NOT NULL DEFAULT 0 CHECK (change >= 0),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cashier_id TEXT NOT NULL
);

-- 6. Tabel Pengaturan (Settings)
CREATE TABLE IF NOT EXISTS public.settings (
  id TEXT PRIMARY KEY DEFAULT 'app_settings',
  business_name TEXT NOT NULL DEFAULT 'Kopi & Rasa',
  tax_rate NUMERIC NOT NULL DEFAULT 0.11,
  tax_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Tabel Pengguna (Users)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  demo_password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('CASHIER', 'BACK_OFFICE', 'SUPER_ADMIN')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- KEAMANAN: Row Level Security (RLS) & Hak Akses Publik (Anon)
-- ==============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Buat Kebijakan Akses (RLS Policies)
DO $$ BEGIN
  DROP POLICY IF EXISTS "Akses publik categories" ON public.categories;
  CREATE POLICY "Akses publik categories" ON public.categories FOR ALL USING (true) WITH CHECK (true);
  
  DROP POLICY IF EXISTS "Akses publik products" ON public.products;
  CREATE POLICY "Akses publik products" ON public.products FOR ALL USING (true) WITH CHECK (true);

  DROP POLICY IF EXISTS "Akses publik dining_tables" ON public.dining_tables;
  CREATE POLICY "Akses publik dining_tables" ON public.dining_tables FOR ALL USING (true) WITH CHECK (true);

  DROP POLICY IF EXISTS "Akses publik orders" ON public.orders;
  CREATE POLICY "Akses publik orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

  DROP POLICY IF EXISTS "Akses publik transactions" ON public.transactions;
  CREATE POLICY "Akses publik transactions" ON public.transactions FOR ALL USING (true) WITH CHECK (true);

  DROP POLICY IF EXISTS "Akses publik settings" ON public.settings;
  CREATE POLICY "Akses publik settings" ON public.settings FOR ALL USING (true) WITH CHECK (true);

  DROP POLICY IF EXISTS "Akses publik users" ON public.users;
  CREATE POLICY "Akses publik users" ON public.users FOR ALL USING (true) WITH CHECK (true);
END $$;

-- ==============================================================================
-- SINKRONISASI REALTIME (Supabase Realtime)
-- ==============================================================================
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.dining_tables;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

-- ==============================================================================
-- SEED DATA AWAL (Kategori, 18 Produk, 10 Meja, Pengaturan, Akun Pengguna)
-- ==============================================================================

-- Kategori
INSERT INTO public.categories (id, name, is_active) VALUES
  ('cat-coffee', 'Coffee', true),
  ('cat-non-coffee', 'Non-Coffee', true),
  ('cat-pastry', 'Pastry', true),
  ('cat-meals', 'Meals', true)
ON CONFLICT (id) DO NOTHING;

-- 18 Produk Foto Asli
INSERT INTO public.products (id, category_id, name, price, image, availability, is_active) VALUES
  ('prod-caramel-macchiato', 'cat-coffee', 'Caramel Macchiato', 38000, '/images/products/caramel-macchiato.jpg', 'AVAILABLE', true),
  ('prod-cold-brew-reserve', 'cat-coffee', 'Cold Brew Reserve', 35000, '/images/products/cold-brew-reserve.jpg', 'SOLD_OUT', true),
  ('prod-espresso-shot', 'cat-coffee', 'Espresso Shot', 15000, '/images/products/espresso-shot.jpg', 'AVAILABLE', true),
  ('prod-americano', 'cat-coffee', 'Americano', 25000, '/images/products/americano.jpg', 'AVAILABLE', true),
  ('prod-oat-latte', 'cat-coffee', 'Oat Latte', 34000, '/images/products/oat-latte.jpg', 'AVAILABLE', true),
  ('prod-filter-v60', 'cat-coffee', 'Filter V60', 32000, '/images/products/filter-v60.jpg', 'AVAILABLE', true),
  ('prod-matcha-latte', 'cat-non-coffee', 'Matcha Latte', 36000, '/images/products/matcha-latte.jpg', 'AVAILABLE', true),
  ('prod-iced-chocolate', 'cat-non-coffee', 'Iced Chocolate', 30000, '/images/products/iced-chocolate.jpg', 'AVAILABLE', true),
  ('prod-lemon-tea', 'cat-non-coffee', 'Lemon Tea', 22000, '/images/products/lemon-tea.jpg', 'AVAILABLE', true),
  ('prod-fresh-orange', 'cat-non-coffee', 'Fresh Orange', 26000, '/images/products/fresh-orange.jpg', 'AVAILABLE', true),
  ('prod-almond-croissant', 'cat-pastry', 'Almond Croissant', 32000, '/images/products/almond-croissant.jpg', 'AVAILABLE', true),
  ('prod-pain-au-chocolat', 'cat-pastry', 'Pain au Chocolat', 30000, '/images/products/pain-au-chocolat.jpg', 'AVAILABLE', true),
  ('prod-banana-bread', 'cat-pastry', 'Banana Bread', 24000, '/images/products/banana-bread.jpg', 'SOLD_OUT', true),
  ('prod-cheese-danish', 'cat-pastry', 'Cheese Danish', 28000, '/images/products/cheese-danish.jpg', 'AVAILABLE', false),
  ('prod-beef-panini', 'cat-meals', 'Beef Panini', 45000, '/images/products/beef-panini.jpg', 'AVAILABLE', true),
  ('prod-truffle-fries', 'cat-meals', 'Truffle Fries', 28000, '/images/products/truffle-fries.jpg', 'AVAILABLE', true),
  ('prod-chicken-rice-bowl', 'cat-meals', 'Chicken Rice Bowl', 42000, '/images/products/chicken-rice-bowl.jpg', 'AVAILABLE', true),
  ('prod-spaghetti-aglio-olio', 'cat-meals', 'Spaghetti Aglio Olio', 40000, '/images/products/spaghetti-aglio-olio.jpg', 'AVAILABLE', true)
ON CONFLICT (id) DO UPDATE SET
  price = EXCLUDED.price,
  image = EXCLUDED.image,
  availability = EXCLUDED.availability,
  is_active = EXCLUDED.is_active;

-- 10 Meja Cafe
INSERT INTO public.dining_tables (id, number, capacity, status, current_order_id) VALUES
  ('tbl-01', 1, 2, 'AVAILABLE', null),
  ('tbl-02', 2, 2, 'AVAILABLE', null),
  ('tbl-03', 3, 2, 'AVAILABLE', null),
  ('tbl-04', 4, 2, 'AVAILABLE', null),
  ('tbl-05', 5, 4, 'AVAILABLE', null),
  ('tbl-06', 6, 4, 'AVAILABLE', null),
  ('tbl-07', 7, 4, 'AVAILABLE', null),
  ('tbl-08', 8, 4, 'AVAILABLE', null),
  ('tbl-09', 9, 6, 'AVAILABLE', null),
  ('tbl-10', 10, 6, 'AVAILABLE', null)
ON CONFLICT (id) DO NOTHING;

-- Pengaturan
INSERT INTO public.settings (id, business_name, tax_rate, tax_enabled) VALUES
  ('app_settings', 'Kopi & Rasa', 0.11, true)
ON CONFLICT (id) DO NOTHING;

-- Pengguna Demo
INSERT INTO public.users (id, username, display_name, demo_password, role, is_active) VALUES
  ('user-kasir', 'kasir', 'Sarah W.', 'kasir123', 'CASHIER', true),
  ('user-backoffice', 'backoffice', 'Rian Pratama', 'backoffice123', 'BACK_OFFICE', true),
  ('user-superadmin', 'superadmin', 'Admin Utama', 'superadmin123', 'SUPER_ADMIN', true)
ON CONFLICT (id) DO NOTHING;
