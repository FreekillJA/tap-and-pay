// src/api/tap.ts

const API_BASE = ((import.meta.env.VITE_API_BASE as string) || 'http://localhost:3001').replace(/\/$/, '');
console.log('API_BASE=', API_BASE);

/* ===== TYPES ===== */

export type MenuItem = {
  id: string;
  title: string;
  description: string | null;
  price: string;

  // ✅ как реально приходит с бэка
  image_url?: string | null;

  // если нужно где-то сохранить совместимость — можно оставить
  imageUrl?: string | null;
};

function absUrl(maybePath?: string | null) {
  if (!maybePath) return null;
  if (/^https?:\/\//i.test(maybePath)) return maybePath; // уже абсолютный
  // путь типа /uploads/menu/xxx.jpg -> должен идти на API_BASE
  return `${API_BASE}${maybePath.startsWith('/') ? '' : '/'}${maybePath}`;
}

export function menuItemImageSrc(it: { id: string; image_url?: string | null; imageUrl?: string | null }) {
  // 1) если бэк отдает snake_case
  const u1 = absUrl(it.image_url);
  if (u1) return u1;

  // 2) если где-то еще остался camelCase
  const u2 = absUrl(it.imageUrl);
  if (u2) return u2;

  // 3) fallback: локальная картинка из public/menu
  return `/menu/${it.id}.jpg`;
}

export type MenuCategory = {
  id: string;
  title: string;
  position?: number;
  parentId?: string | null;
  items: MenuItem[];
  children: MenuCategory[];
};

export type MenuResponse = {
  restaurant: { id: string; name: string; address?: string | null };
  table: { id: string; number?: string | null };
  categories: MenuCategory[];
};

export type CreateOrderResponse = { orderId: string; status: string };
export type AddItemResponse = { orderId: string; status: string; totalAmount: string };

export type OrderRow = {
  id: string;
  restaurantId: string;
  tableId: string;
  status: 'NEW' | 'OPEN' | 'SUBMITTED' | 'IN_PROGRESS' | 'DONE' | 'CANCELED' | 'CLOSED';
  totalAmount: string;
};

export type OrderItemRow = {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: string;
  title: string;
  description: string | null;
};

export type GetOrderResponse = { order: OrderRow; items: OrderItemRow[] };

export type WaiterCall = {
  id: string;
  tableId: string;
  status: 'NEW' | 'IN_PROGRESS' | 'DONE' | 'CANCELED';
  createdAt: string;
};

/* ===== HELPERS ===== */

function parseErr(text: string) {
  try {
    const j = JSON.parse(text);
    if (j?.message) return Array.isArray(j.message) ? j.message.join(', ') : String(j.message);
  } catch {}
  return text;
}

async function readText(res: Response) {
  const text = await res.text();
  if (!res.ok) throw new Error(parseErr(text) || `Request failed (${res.status})`);
  return text;
}

function toIntId(id: string | number) {
  const n = typeof id === 'number' ? id : Number(String(id));
  if (!Number.isFinite(n)) throw new Error(`Invalid id: ${id}`);
  return n;
}

async function apiFetch(path: string, init?: RequestInit) {
  const p = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE}${p}`;
  console.log('FETCH ->', url);
  return fetch(url, init);
}

/* ===== MENU ===== */

export async function getMenuByTable(tableId: number): Promise<MenuResponse> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);

  try {
    const res = await apiFetch(`/public/menu?tableId=${tableId}`, { signal: ctrl.signal });
    const text = await readText(res);
    const data = JSON.parse(text) as MenuResponse;

    // ✅ страховка: если где-то UI ждёт imageUrl, мапнем его из image_url
    const mapCat = (c: any): any => ({
      ...c,
      items: (c.items || []).map((it: any) => ({
        ...it,
        imageUrl: it.imageUrl ?? it.image_url ?? null,
      })),
      children: (c.children || []).map(mapCat),
    });

    return {
      ...data,
      categories: (data.categories || []).map(mapCat),
    } as MenuResponse;
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new Error('Menu request timeout (8s). API not reachable / binding issue.');
    }
    throw e;
  } finally {
    clearTimeout(t);
  }
}

/* ===== ORDERS (PUBLIC) ===== */

export async function createOrder(tableId: number): Promise<CreateOrderResponse> {
  const res = await apiFetch(`/public/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tableId }),
  });
  const text = await readText(res);
  return JSON.parse(text) as CreateOrderResponse;
}

export async function getOrder(orderId: string): Promise<GetOrderResponse> {
  const res = await apiFetch(`/public/orders/${orderId}`);
  const text = await readText(res);
  return JSON.parse(text) as GetOrderResponse;
}

export async function addOrderItem(orderId: string, menuItemId: string, quantity = 1): Promise<AddItemResponse> {
  const res = await apiFetch(`/public/orders/${orderId}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ menuItemId: toIntId(menuItemId), quantity }),
  });
  const text = await readText(res);
  return JSON.parse(text) as AddItemResponse;
}

export async function submitOrder(orderId: string): Promise<{ orderId: string; status: string }> {
  const res = await apiFetch(`/public/orders/${orderId}/submit`, { method: 'PATCH' });
  const text = await readText(res);
  return JSON.parse(text) as { orderId: string; status: string };
}

export async function removeOneItem(orderId: string, menuItemId: string): Promise<AddItemResponse> {
  const mid = toIntId(menuItemId);

  const res1 = await apiFetch(`/public/orders/${orderId}/items/${mid}`, { method: 'DELETE' });
  if (res1.ok) return JSON.parse(await res1.text()) as AddItemResponse;
  const msg1 = parseErr(await res1.text());

  const res2 = await apiFetch(`/public/orders/${orderId}/items`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ menuItemId: mid }),
  });

  if (res2.ok) return JSON.parse(await res2.text()) as AddItemResponse;
  const msg2 = parseErr(await res2.text());

  throw new Error(msg2 || msg1 || 'Remove failed');
}

/* ===== WAITER CALLS (PUBLIC) ===== */

export async function getActiveWaiterCall(tableId: number): Promise<WaiterCall | null> {
  const res = await apiFetch(`/public/waiter-calls/active?tableId=${tableId}`);
  const text = await readText(res);
  return JSON.parse(text) as WaiterCall | null;
}

export async function createWaiterCall(tableId: number, payload?: { reason?: string | null }): Promise<WaiterCall> {
  const res = await apiFetch(`/public/waiter-calls`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tableId, reason: payload?.reason ?? null }),
  });
  const text = await readText(res);
  return JSON.parse(text) as WaiterCall;
}
