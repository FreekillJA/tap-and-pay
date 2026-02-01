
const API_BASE = import.meta.env.VITE_API_BASE as string;

/* ===== helpers ===== */
function parseErr(text: string) {
  try {
    const j = JSON.parse(text);
    if (j?.message) return Array.isArray(j.message) ? j.message.join(', ') : String(j.message);
  } catch {}
  return text;
}

async function readText(res: Response) {
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseErr(text) || `Request failed (${res.status})`);
  }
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

export type TableRow = {
  id: string;
  restaurantId: string;
  label?: string | null;
};

export type OrderRow = {
  id: string;
  restaurantId: string;
  tableId: string;
  status: 'NEW' | 'OPEN' | 'SUBMITTED' | 'IN_PROGRESS' | 'DONE' | 'CANCELED' | 'CLOSED';
  totalAmount: string;
  createdAt?: string;
  closedAt?: string | null;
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

export type TableWithActiveOrder = TableRow & {
  activeOrder?: Pick<OrderRow, 'id' | 'status' | 'totalAmount'> | null;
};

/* ===== MENU (ADMIN) ===== */

export type MenuCategoryRow = {
  id: string;
  restaurant_id: string;
  title: string;
  position: number;
  parent_id: string | null;
  created_at?: string;
};

export type MenuItemAdminRow = {
  id: string;
  restaurant_id: string;
  category_id: string;
  title: string;
  description: string | null;
  price: string; // в ответе с бэка приходит text
  image_url: string | null;
  is_available: boolean;
  created_at?: string;
};

export async function uploadMenuItemImage(
  token: string,
  file: File,
): Promise<{ imageUrl: string; fileName: string }> {
  const fd = new FormData();
  fd.append('file', file);

  const res = await fetch(`${API_BASE}/restaurant/menu/items/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      // ВАЖНО: Content-Type НЕ ставим вручную для FormData
    },
    body: fd,
  });

  const text = await readText(res);
  return JSON.parse(text) as { imageUrl: string; fileName: string };
}


/* ===== auth ===== */
export async function staffLogin(
  restaurantId: string | number,
  pin: string,
): Promise<StaffLoginResponse> {
  const res = await fetch(`${API_BASE}/auth/staff/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restaurantId: String(restaurantId), pin }),
  });

  const text = await readText(res);
  return JSON.parse(text) as StaffLoginResponse;
}

/* ===== restaurant tables ===== */

export async function listTables(token: string): Promise<TableWithActiveOrder[]> {
  const res = await fetch(`${API_BASE}/restaurant/tables`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as TableWithActiveOrder[];
}

export async function createTable(token: string, payload: { restaurantId: string; label?: string }) {
  const res = await fetch(`${API_BASE}/restaurant/tables`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await readText(res);
  return JSON.parse(text);
}

/* ===== restaurant orders ===== */

export async function getOrder(token: string, orderId: string): Promise<GetOrderResponse> {
  const res = await fetch(`${API_BASE}/restaurant/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as GetOrderResponse;
}

export async function updateOrderStatus(token: string, orderId: string, status: string) {
  const res = await fetch(`${API_BASE}/restaurant/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });
  const text = await readText(res);
  return JSON.parse(text);
}

/* ===== restaurant menu (ADMIN) ===== */

export async function listMenuCategories(token: string): Promise<MenuCategoryRow[]> {
  const res = await fetch(`${API_BASE}/restaurant/menu/categories`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as MenuCategoryRow[];
}

export async function createMenuCategory(
  token: string,
  payload: { title: string; position?: number; parentId?: string | null },
): Promise<MenuCategoryRow> {
  const res = await fetch(`${API_BASE}/restaurant/menu/categories`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await readText(res);
  return JSON.parse(text) as MenuCategoryRow;
}

export async function updateMenuCategory(
  token: string,
  id: string,
  payload: { title?: string; position?: number; parentId?: string | null },
): Promise<MenuCategoryRow> {
  const res = await fetch(`${API_BASE}/restaurant/menu/categories/${id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const text = await readText(res);
  return JSON.parse(text) as MenuCategoryRow;
}

export async function deleteMenuCategory(token: string, id: string): Promise<{ deletedId: string }> {
  const res = await fetch(`${API_BASE}/restaurant/menu/categories/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as { deletedId: string };
}

export async function listMenuItems(token: string, categoryId?: string): Promise<MenuItemAdminRow[]> {
  const qs = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
  const res = await fetch(`${API_BASE}/restaurant/menu/items${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as MenuItemAdminRow[];
}

/**
 * ✅ ВАЖНО:
 * - categoryId: number (DTO требует int)
 * - price: number (DTO требует number >= 0)
 */
export async function createMenuItem(
  token: string,
  payload: {
    categoryId: number;
    title: string;
    description?: string | null;
    price: number;
    imageUrl?: string | null;
    isAvailable?: boolean;
  },
): Promise<MenuItemAdminRow> {
  const res = await fetch(`${API_BASE}/restaurant/menu/items`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const text = await readText(res);
  return JSON.parse(text) as MenuItemAdminRow;
}

export async function updateMenuItem(
  token: string,
  id: string,
  payload: Partial<{
    categoryId: number;
    title: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    isAvailable: boolean;
  }>,
): Promise<MenuItemAdminRow> {
  const res = await fetch(`${API_BASE}/restaurant/menu/items/${id}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const text = await readText(res);
  return JSON.parse(text) as MenuItemAdminRow;
}

export async function deleteMenuItem(token: string, id: string): Promise<{ deletedId: string }> {
  const res = await fetch(`${API_BASE}/restaurant/menu/items/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as { deletedId: string };
}
