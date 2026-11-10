import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { AppState } from './state';
import type { Category, DiningTable, Order, Product, Transaction, User, AppSettings } from '../domain/types';

// Ambil potret state lengkap dari Supabase
export async function fetchSupabaseState(): Promise<AppState | null> {
  if (!supabase || !isSupabaseConfigured) return null;

  try {
    const [catRes, prodRes, tblRes, ordRes, txRes, setRes, usrRes] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('products').select('*').order('name'),
      supabase.from('dining_tables').select('*').order('number'),
      supabase.from('orders').select('*').order('created_at'),
      supabase.from('transactions').select('*').order('paid_at'),
      supabase.from('settings').select('*').limit(1).maybeSingle(),
      supabase.from('users').select('*').order('username'),
    ]);

    if (catRes.error || prodRes.error || tblRes.error) {
      console.warn('Gagal memuat data Supabase:', catRes.error ?? prodRes.error ?? tblRes.error);
      return null;
    }

    const categories: Category[] = (catRes.data ?? []).map((c: Record<string, unknown>) => ({
      id: String(c.id),
      name: String(c.name),
      isActive: Boolean(c.is_active),
      createdAt: String(c.created_at),
      updatedAt: String(c.updated_at),
    }));

    const products: Product[] = (prodRes.data ?? []).map((p: Record<string, unknown>) => ({
      id: String(p.id),
      name: String(p.name),
      price: Number(p.price),
      categoryId: String(p.category_id),
      image: String(p.image),
      availability: p.availability as Product['availability'],
      isActive: Boolean(p.is_active),
      createdAt: String(p.created_at),
      updatedAt: String(p.updated_at),
    }));

    const tables: DiningTable[] = (tblRes.data ?? []).map((t: Record<string, unknown>) => ({
      id: String(t.id),
      number: Number(t.number),
      capacity: t.capacity ? Number(t.capacity) : 4,
      status: t.status as DiningTable['status'],
      currentOrderId: t.current_order_id ? String(t.current_order_id) : null,
    }));

    const orders: Order[] = (ordRes.data ?? []).map((o: Record<string, unknown>) => ({
      id: String(o.id),
      orderNumber: String(o.order_number),
      orderType: o.order_type as Order['orderType'],
      source: o.source as Order['source'],
      tableId: o.table_id ? String(o.table_id) : null,
      tableNumber: o.table_number !== null && o.table_number !== undefined ? Number(o.table_number) : null,
      customerName: o.customer_name ? String(o.customer_name) : undefined,
      items: (o.items as Order['items']) ?? [],
      subtotal: Number(o.subtotal),
      taxRate: Number(o.tax_rate ?? 0.11),
      taxAmount: Number(o.tax_amount ?? 0),
      total: Number(o.total),
      status: o.status as Order['status'],
      rejectionReason: o.rejection_reason ? String(o.rejection_reason) : undefined,
      proposedChanges: (o.proposed_changes as Order['proposedChanges']) ?? undefined,
      cashierId: o.cashier_id ? String(o.cashier_id) : undefined,
      createdAt: String(o.created_at),
      updatedAt: String(o.updated_at),
      completedAt: o.completed_at ? String(o.completed_at) : undefined,
    }));

    const transactions: Transaction[] = (txRes.data ?? []).map((tx: Record<string, unknown>) => ({
      id: String(tx.id),
      orderId: String(tx.order_id),
      orderNumber: String(tx.order_number),
      paymentMethod: tx.payment_method as Transaction['paymentMethod'],
      amountDue: Number(tx.amount_due),
      amountReceived: Number(tx.amount_received),
      change: Number(tx.change ?? 0),
      paidAt: String(tx.paid_at),
      cashierId: String(tx.cashier_id),
    }));

    const rawSet = (setRes.data ?? {}) as Record<string, unknown>;
    const settings: AppSettings = {
      businessName: rawSet.business_name ? String(rawSet.business_name) : 'Kopi & Rasa',
      taxEnabled: rawSet.tax_enabled !== undefined ? Boolean(rawSet.tax_enabled) : true,
      taxRate: 0.11,
      updatedAt: rawSet.updated_at ? String(rawSet.updated_at) : new Date().toISOString(),
    };

    const users: User[] = (usrRes.data ?? []).map((u: Record<string, unknown>) => ({
      id: String(u.id),
      username: String(u.username),
      displayName: String(u.display_name),
      demoPassword: String(u.demo_password),
      role: u.role as User['role'],
      isActive: Boolean(u.is_active),
      createdAt: String(u.created_at),
      updatedAt: String(u.updated_at),
    }));

    const orderCounter = Math.max(orders.length, transactions.length, 0);

    return {
      categories,
      products,
      tables,
      orders,
      transactions,
      settings,
      users,
      orderCounter,
      seededAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error saat membaca data Supabase:', err);
    return null;
  }
}

// Sinkronkan perubahan lokal ke Supabase secara asinkron
export async function syncChangesToSupabase(changes: Partial<AppState>) {
  if (!supabase || !isSupabaseConfigured) return;

  try {
    const promises: Promise<unknown>[] = [];

    if (changes.orders) {
      const payload = changes.orders.map((o) => ({
        id: o.id,
        order_number: o.orderNumber,
        order_type: o.orderType,
        source: o.source,
        table_id: o.tableId,
        table_number: o.tableNumber,
        customer_name: o.customerName ?? null,
        items: o.items,
        subtotal: o.subtotal,
        tax_rate: o.taxRate,
        tax_amount: o.taxAmount,
        total: o.total,
        status: o.status,
        rejection_reason: o.rejectionReason ?? null,
        proposed_changes: o.proposedChanges ?? null,
        cashier_id: o.cashierId ?? null,
        created_at: o.createdAt,
        updated_at: o.updatedAt,
        completed_at: o.completedAt ?? null,
      }));
      promises.push(supabase.from('orders').upsert(payload) as unknown as Promise<unknown>);
    }

    if (changes.tables) {
      const payload = changes.tables.map((t) => ({
        id: t.id,
        number: t.number,
        capacity: t.capacity ?? 4,
        status: t.status,
        current_order_id: t.currentOrderId ?? null,
        updated_at: new Date().toISOString(),
      }));
      promises.push(supabase.from('dining_tables').upsert(payload) as unknown as Promise<unknown>);
    }

    if (changes.transactions) {
      const payload = changes.transactions.map((tx) => ({
        id: tx.id,
        order_id: tx.orderId,
        order_number: tx.orderNumber,
        payment_method: tx.paymentMethod,
        amount_due: tx.amountDue,
        amount_received: tx.amountReceived,
        change: tx.change,
        paid_at: tx.paidAt,
        cashier_id: tx.cashierId,
      }));
      promises.push(supabase.from('transactions').upsert(payload) as unknown as Promise<unknown>);
    }

    if (changes.products) {
      const payload = changes.products.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        category_id: p.categoryId,
        image: p.image,
        availability: p.availability,
        is_active: p.isActive,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      }));
      promises.push(supabase.from('products').upsert(payload) as unknown as Promise<unknown>);
    }

    if (changes.categories) {
      const payload = changes.categories.map((c) => ({
        id: c.id,
        name: c.name,
        is_active: c.isActive,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
      }));
      promises.push(supabase.from('categories').upsert(payload) as unknown as Promise<unknown>);
    }

    if (changes.settings) {
      promises.push(
        supabase.from('settings').upsert({
          id: 'app_settings',
          business_name: changes.settings.businessName,
          tax_rate: changes.settings.taxRate,
          tax_enabled: changes.settings.taxEnabled,
          updated_at: new Date().toISOString(),
        }) as unknown as Promise<unknown>
      );
    }

    if (changes.users) {
      const payload = changes.users.map((u) => ({
        id: u.id,
        username: u.username,
        display_name: u.displayName,
        demo_password: u.demoPassword,
        role: u.role,
        is_active: u.isActive,
        created_at: u.createdAt,
        updated_at: u.updatedAt,
      }));
      promises.push(supabase.from('users').upsert(payload) as unknown as Promise<unknown>);
    }

    await Promise.all(promises);
  } catch (err) {
    console.error('Error saat menyinkronkan data ke Supabase:', err);
  }
}

// Langganan pembaruan realtime
export function subscribeToSupabaseRealtime(onSync: () => void) {
  if (!supabase || !isSupabaseConfigured) return () => {};

  const channel = supabase
    .channel('pos-realtime-channel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => onSync())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'dining_tables' }, () => onSync())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => onSync())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => onSync())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => onSync())
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}
