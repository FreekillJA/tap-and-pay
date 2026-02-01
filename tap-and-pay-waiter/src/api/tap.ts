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
  if (!res.ok) throw new Error(parseErr(text) || `Request failed (${res.status})`);
  return text;
}

/* ===== types ===== */
export type StaffLoginResponse = {
  accessToken: string;
  staff: {
    id: string;
    role: string;
    restaurantId: string;
  };
};

export type WaiterCallRow = {
  id: string;
  tableId: string;
  status: 'NEW' | 'IN_PROGRESS' | 'DONE' | 'CANCELED';
  reason: string | null;
  createdAt: string;
  handledAt: string | null;
  handledByStaffId: string | null;
};

/* ===== auth ===== */
export async function staffLogin(restaurantId: string | number, pin: string): Promise<StaffLoginResponse> {
  const res = await fetch(`${API_BASE}/auth/staff/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restaurantId: String(restaurantId), pin }),
  });
  const text = await readText(res);
  return JSON.parse(text) as StaffLoginResponse;
}

/* ===== waiter calls ===== */
export async function listWaiterCalls(token: string, status: 'NEW' | 'IN_PROGRESS' = 'NEW'): Promise<WaiterCallRow[]> {
  const qs = `?status=${encodeURIComponent(status)}`;
  const res = await fetch(`${API_BASE}/restaurant/waiter-calls/active${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text) as WaiterCallRow[];
}

export async function takeCall(token: string, id: string) {
  const res = await fetch(`${API_BASE}/restaurant/waiter-calls/${id}/in-progress`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text);
}

export async function doneCall(token: string, id: string) {
  const res = await fetch(`${API_BASE}/restaurant/waiter-calls/${id}/done`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text);
}

export async function cancelCall(token: string, id: string) {
  const res = await fetch(`${API_BASE}/restaurant/waiter-calls/${id}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await readText(res);
  return JSON.parse(text);
}
