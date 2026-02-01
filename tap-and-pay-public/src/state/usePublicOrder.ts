import { useEffect, useMemo, useState } from 'react';
import {
  addOrderItem,
  createOrder,
  getOrder,
  removeOneItem,
  submitOrder,
} from '../api/tap';
import type { GetOrderResponse, OrderItemRow } from '../api/tap';

type CartLine = {
  menuItemId: string;
  title: string;
  unitPrice: number;
  qty: number;
};

function toNum(x: string) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

function isLockedStatus(status: string | null) {
  const s = (status ?? '').toUpperCase();
  return s === 'IN_PROGRESS' || s === 'DONE' || s === 'CLOSED' || s === 'CANCELED';
}

function buildLines(items: OrderItemRow[]): CartLine[] {
  const acc = new Map<string, CartLine>();

  for (const it of items) {
    const key = it.menuItemId;
    const title = it.title ?? `Item #${it.menuItemId}`;
    const unitPrice = toNum(it.unitPrice);

    const prev = acc.get(key);
    if (!prev) acc.set(key, { menuItemId: key, title, unitPrice, qty: it.quantity });
    else prev.qty += it.quantity;
  }

  return Array.from(acc.values());
}

export function usePublicOrder(tableId: number) {
  const LS_ORDER_ID = `public_order_id_v1_${tableId}`;

  const [orderId, setOrderId] = useState<string | null>(localStorage.getItem(LS_ORDER_ID));
  const [orderData, setOrderData] = useState<GetOrderResponse | null>(null);

  const [busyAdd, setBusyAdd] = useState<string | null>(null);
  const [busyRemove, setBusyRemove] = useState<string | null>(null);
  const [busySubmit, setBusySubmit] = useState(false);
  const [busyNew, setBusyNew] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const status = orderData?.order?.status ?? null;
  const locked = isLockedStatus(status);

  // подтягиваем заказ если orderId уже лежит в LS
  useEffect(() => {
    if (!orderId) {
      setOrderData(null);
      return;
    }

    getOrder(orderId)
      .then(setOrderData)
      .catch(() => {
        localStorage.removeItem(LS_ORDER_ID);
        setOrderId(null);
        setOrderData(null);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, tableId]);

  const lines = useMemo(() => (orderData ? buildLines(orderData.items) : []), [orderData]);

  const count = useMemo(() => lines.reduce((s, x) => s + x.qty, 0), [lines]);

  const total = useMemo(() => {
    if (orderData?.order?.totalAmount != null) return toNum(orderData.order.totalAmount);
    return lines.reduce((s, x) => s + x.qty * x.unitPrice, 0);
  }, [orderData, lines]);

  async function refreshCurrent(oid: string) {
    const fresh = await getOrder(oid);
    setOrderData(fresh);
  }

  function saveActiveOrderId(newId: string) {
    localStorage.setItem(LS_ORDER_ID, newId);
    setOrderId(newId);
  }

  async function ensureOrder(): Promise<string> {
    if (orderId) return orderId;

    const created = await createOrder(tableId);
    saveActiveOrderId(created.orderId);
    await refreshCurrent(created.orderId);
    return created.orderId;
  }

  async function add(menuItemId: string) {
    setError(null);
    setBusyAdd(menuItemId);

    try {
      const oid = await ensureOrder();
      const res = await addOrderItem(oid, menuItemId, 1);

      // бэк может вернуть новый orderId (если старый уже SUBMITTED/и т.д.)
      if (res.orderId !== oid) saveActiveOrderId(res.orderId);

      await refreshCurrent(res.orderId);
    } catch (e: any) {
      setError(e.message || 'Add failed');
    } finally {
      setBusyAdd(null);
    }
  }

  async function removeOne(menuItemId: string) {
    setError(null);
    if (!orderId) return;

    setBusyRemove(menuItemId);
    try {
      const res = await removeOneItem(orderId, menuItemId);

      if (res.orderId !== orderId) saveActiveOrderId(res.orderId);
      await refreshCurrent(res.orderId);
    } catch (e: any) {
      setError(e.message || 'Remove failed');
    } finally {
      setBusyRemove(null);
    }
  }

  async function submit() {
    if (!orderId) {
      setError('Order not created yet');
      return;
    }
    if (count === 0) {
      setError('Cart is empty');
      return;
    }
    if (locked) {
      setError('Order is already submitted/locked.');
      return;
    }

    setError(null);
    setBusySubmit(true);
    try {
      await submitOrder(orderId);
      await refreshCurrent(orderId);
    } catch (e: any) {
      setError(e.message || 'Submit failed');
    } finally {
      setBusySubmit(false);
    }
  }

  function resetLocal() {
    localStorage.removeItem(LS_ORDER_ID);
    setOrderId(null);
    setOrderData(null);
  }

  async function startNew() {
    setError(null);
    setBusyNew(true);
    try {
      resetLocal();
      const created = await createOrder(tableId);
      saveActiveOrderId(created.orderId);
      await refreshCurrent(created.orderId);
    } catch (e: any) {
      setError(e.message || 'Failed to start new order');
    } finally {
      setBusyNew(false);
    }
  }

  return {
    orderId,
    orderData,
    status,
    locked,

    lines,
    count,
    total,

    busyAdd,
    busyRemove,
    busySubmit,
    busyNew,

    error,
    setError,

    add,
    removeOne,
    submit,
    startNew,
    resetLocal,
  };
}
