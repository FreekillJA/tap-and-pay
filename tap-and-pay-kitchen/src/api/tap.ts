const API_BASE = import.meta.env.VITE_API_BASE as string;

/* ===== helpers ===== */
function parseErr(text: string) {
  try {
    const j = JSON.parse(text);
    if (j?.message) return Array.isArray(j.message) ? j.message.join(', ') : String(j.message);
  } catch {}
  return text;
}

/* ===== types ===== */

export type StaffLoginResponse = {
  accessToken: string;
  staff: {
    id: string;
    role: string; // WAITER / KITCHEN / ADMIN etc
    restaurantId: string;
  };
};

export type OrderRow = {
  id: string;
  restaurantId: string;
  tableId: string;
  status: 'NEW' | 'OPEN' | 'SUBMITTED' | 'IN_PROGRESS' | 'DONE' | 'CANCELED' | 'CLOSED';
  totalAmount: string;
  createdAt?: string;
};

export type OrderItemRow = {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: number;
  unitPrice: string;

  // приходит из join menu_items (может быть null если что-то сломалось)
  title?: string | null;
  description?: string | null;
};

export type GetOrderResponse = { order: OrderRow; items: OrderItemRow[] };

/* ===== auth ===== */
/**
 * ВАЖНО: твой бэк ждёт restaurantId (string) + pin
 * НЕ staffId.
 */
export async function staffLogin(
  restaurantId: string | number,
  pin: string,
): Promise<StaffLoginResponse> {
  const res = await fetch(`${API_BASE}/auth/staff/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      restaurantId: String(restaurantId),
      pin,
    }),
  });

  const text = await res.text();

  if (!res.ok) {
    throw new Error(parseErr(text) || `Login failed (${res.status})`);
  }

  return JSON.parse(text) as StaffLoginResponse;
}

/* ===== kitchen orders ===== */

export async function listOrders(token: string, status?: string): Promise<OrderRow[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await fetch(`${API_BASE}/restaurant/orders${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const text = await res.text();
  if (!res.ok) throw new Error(parseErr(text) || `List orders failed (${res.status})`);
  return JSON.parse(text) as OrderRow[];
}

export async function getOrder(token: string, orderId: string): Promise<GetOrderResponse> {
  const res = await fetch(`${API_BASE}/restaurant/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const text = await res.text();
  if (!res.ok) throw new Error(parseErr(text) || `Get order failed (${res.status})`);
  return JSON.parse(text) as GetOrderResponse;
}

export async function updateOrderStatus(
  token: string,
  orderId: string,
  status: 'IN_PROGRESS' | 'DONE' | 'CLOSED' | 'CANCELED' | 'SUBMITTED' | 'OPEN' | 'NEW',
) {
  const res = await fetch(`${API_BASE}/restaurant/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });

  const text = await res.text();
  if (!res.ok) throw new Error(parseErr(text) || `Update status failed (${res.status})`);
  return JSON.parse(text);
}
