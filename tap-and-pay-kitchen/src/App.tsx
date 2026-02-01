import { useEffect, useMemo, useState } from 'react';
import './App.css';
import {
  staffLogin,
  listOrders,
  updateOrderStatus,
  getOrder,
  type OrderRow,
  type GetOrderResponse,
} from './api/tap';

const LS_TOKEN = 'kitchen_token';
const LS_STAFF = 'kitchen_staff';

function minsSince(iso?: string) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 60000));
}

function timeClass(m: number | null) {
  if (m === null) return 'kTime';
  if (m >= 25) return 'kTime kTimeBad';
  if (m >= 15) return 'kTime kTimeWarn';
  return 'kTime kTimeOk';
}



function toNum(x: string) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem(LS_TOKEN));

  // login form
  const [restaurantId, setRestaurantId] = useState('1');
  const [pin, setPin] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function logout() {
    localStorage.removeItem(LS_TOKEN);
    localStorage.removeItem(LS_STAFF);
    setToken(null);
  }

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await staffLogin(String(restaurantId), pin);
      localStorage.setItem(LS_TOKEN, data.accessToken);
      localStorage.setItem(LS_STAFF, JSON.stringify(data.staff));
      setToken(data.accessToken);
    } catch (err: any) {
      setError(err?.message ?? 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="kPage">
        <div className="kLoginCard">
          <div className="kTitleRow">
            <div className="kLogo">K</div>
            <div>
              <h1 className="kH1">Kitchen</h1>
              <div className="kSub">Manage orders by status</div>
            </div>
          </div>

          <form onSubmit={onLogin} className="kForm">
            <label className="kLabel">Restaurant ID</label>
            <input
              className="kInput"
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              inputMode="numeric"
            />

            <label className="kLabel">PIN</label>
            <input
              className="kInput"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              type="password"
            />

            <button className="kBtn" type="submit" disabled={loading}>
              {loading ? 'Logging in…' : 'Login'}
            </button>

            {error && <div className="kError">{error}</div>}
          </form>

          <div className="kHint">
            ⚠️ Логин не по staffId. Бэк ждёт <b>restaurantId + pin</b>.
          </div>
        </div>
      </div>
    );
  }

  return <KitchenBoard token={token} onLogout={logout} />;
}

function KitchenBoard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const staffRaw = localStorage.getItem(LS_STAFF);
  const staff = staffRaw ? JSON.parse(staffRaw) : null;

  const [submitted, setSubmitted] = useState<OrderRow[]>([]);
  const [inProgress, setInProgress] = useState<OrderRow[]>([]);
  const [doneOrders, setDoneOrders] = useState<OrderRow[]>([]);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<GetOrderResponse | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  async function refresh() {
    setError(null);
    try {
      const [s, p, d] = await Promise.all([
        listOrders(token, 'SUBMITTED'),
        listOrders(token, 'IN_PROGRESS'),
        listOrders(token, 'DONE'),
      ]);

      setSubmitted(s);
      setInProgress(p);
      setDoneOrders(d);
    } catch (e: any) {
      setError(e.message || 'Failed to load orders');
    }
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submittedCount = submitted.length;
  const inProgressCount = inProgress.length;
  const doneCount = doneOrders.length;

  const totalSubmitted = useMemo(
    () => submitted.reduce((s, o) => s + toNum(o.totalAmount), 0),
    [submitted],
  );

  const totalInProgress = useMemo(
    () => inProgress.reduce((s, o) => s + toNum(o.totalAmount), 0),
    [inProgress],
  );

  const totalDone = useMemo(
    () => doneOrders.reduce((s, o) => s + toNum(o.totalAmount), 0),
    [doneOrders],
  );

  async function openDetails(orderId: string) {
    setError(null);
    try {
      const data = await getOrder(token, orderId);
      setSelected(data);
      setDetailsOpen(true);
    } catch (e: any) {
      setError(e.message || 'Failed to load order');
    }
  }

  async function take(orderId: string) {
    setBusy(orderId);
    setError(null);
    try {
      await updateOrderStatus(token, orderId, 'IN_PROGRESS');
      await refresh();
      if (selected?.order?.id === orderId) {
        const fresh = await getOrder(token, orderId);
        setSelected(fresh);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to update status');
    } finally {
      setBusy(null);
    }
  }

  async function done(orderId: string) {
    setBusy(orderId);
    setError(null);
    try {
      await updateOrderStatus(token, orderId, 'DONE');
      await refresh();
      if (selected?.order?.id === orderId) {
        const fresh = await getOrder(token, orderId);
        setSelected(fresh);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to update status');
    } finally {
      setBusy(null);
    }
  }

  async function close(orderId: string) {
    setBusy(orderId);
    setError(null);
    try {
      await updateOrderStatus(token, orderId, 'CLOSED');
      await refresh();
      if (selected?.order?.id === orderId) {
        setDetailsOpen(false);
        setSelected(null);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to close order');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="kBoardPage">
      <div className="kTopbar">
        <div className="kBrand">
          <div className="kLogo">K</div>
          <div>
            <div className="kBrandTitle">Tap & Pay — Kitchen</div>
            <div className="kBrandSub">
              Staff: <b>{staff?.role ?? '—'}</b> • restaurantId: <b>{staff?.restaurantId ?? '—'}</b>
            </div>
          </div>
        </div>

        <div className="kTopActions">
          <button className="kPill" onClick={refresh} title="Refresh now">
            Refresh
          </button>
          <button className="kPill" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      {error && <div className="kToast">{error}</div>}

      <div className="kCols">
        {/* SUBMITTED */}
        <div className="kCol">
          <div className="kColHead">
            <div>
              <div className="kColTitle">SUBMITTED</div>
              <div className="kColMeta">
                {submittedCount} order(s) • {totalSubmitted.toFixed(2)} ₼
              </div>
            </div>
            <div className="kBadge">{submittedCount}</div>
          </div>

          <div className="kList">
            {submitted.length === 0 ? (
              <div className="kEmpty">No submitted orders.</div>
            ) : (
              submitted.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  busy={busy === o.id}
                  primaryLabel="Take"
                  onPrimary={() => take(o.id)}
                  onOpen={() => openDetails(o.id)}
                />
              ))
            )}
          </div>
        </div>

        {/* IN_PROGRESS */}
        <div className="kCol">
          <div className="kColHead">
            <div>
              <div className="kColTitle">IN_PROGRESS</div>
              <div className="kColMeta">
                {inProgressCount} order(s) • {totalInProgress.toFixed(2)} ₼
              </div>
            </div>
            <div className="kBadge">{inProgressCount}</div>
          </div>

          <div className="kList">
            {inProgress.length === 0 ? (
              <div className="kEmpty">No orders in progress.</div>
            ) : (
              inProgress.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  busy={busy === o.id}
                  primaryLabel="Done"
                  onPrimary={() => done(o.id)}
                  onOpen={() => openDetails(o.id)}
                />
              ))
            )}
          </div>
        </div>

        {/* DONE */}
        <div className="kCol">
          <div className="kColHead">
            <div>
              <div className="kColTitle">DONE</div>
              <div className="kColMeta">
                {doneCount} order(s) • {totalDone.toFixed(2)} ₼
              </div>
            </div>
            <div className="kBadge">{doneCount}</div>
          </div>

          <div className="kList">
            {doneOrders.length === 0 ? (
              <div className="kEmpty">No done orders.</div>
            ) : (
              doneOrders.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  busy={busy === o.id}
                  primaryLabel="Close"
                  onPrimary={() => close(o.id)}
                  onOpen={() => openDetails(o.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {detailsOpen && selected && (
        <div className="kModalOverlay" onClick={() => setDetailsOpen(false)}>
          <div className="kModal" onClick={(e) => e.stopPropagation()}>
            <div className="kModalHead">
              <div>
                <div className="kModalTitle">Order #{selected.order.id}</div>
                <div className="kModalMeta">
                  Table #{selected.order.tableId} • Status: <b>{selected.order.status}</b> • Total:{' '}
                  <b>{toNum(selected.order.totalAmount).toFixed(2)} ₼</b>
                </div>
              </div>

              <button className="kPill" onClick={() => setDetailsOpen(false)}>
                Close
              </button>
            </div>

            <div className="kModalBody">
              {selected.items.length === 0 ? (
                <div className="kEmpty">No items.</div>
              ) : (
                selected.items.map((it) => (
                  <div className="kLine" key={it.id}>
                    <div className="kLineLeft">
                      <div className="kLineName">{it.title ?? `Item #${it.menuItemId}`}</div>

                      {it.description ? (
                        <div className="kLineSub" style={{ opacity: 0.7 }}>
                          {it.description}
                        </div>
                      ) : null}

                      <div className="kLineSub">
                        {it.quantity} × {toNum(it.unitPrice).toFixed(2)} ₼
                      </div>
                    </div>

                    <div className="kLineRight">
                      {(it.quantity * toNum(it.unitPrice)).toFixed(2)} ₼
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="kModalFooter">
              {/* специально пусто или можно вставить подсказку по статусам */}
              <div className="kNote">
                Flow: <b>SUBMITTED</b> → <b>IN_PROGRESS</b> → <b>DONE</b> → <b>CLOSED</b>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderCard({
  order,
  busy,
  primaryLabel,
  onPrimary,
  onOpen,
}: {
  order: OrderRow;
  busy: boolean;
  primaryLabel: string;
  onPrimary: () => void;
  onOpen: () => void;
}) {
  const m = minsSince(order.createdAt);

  return (
    <div className="kCard">
      <div className="kCardTop">
        <div>
          <div className="kCardTitle">Order #{order.id}</div>
          <div className="kCardMeta">
            Table #{order.tableId} • {toNum(order.totalAmount).toFixed(2)} ₼
          </div>

          <div className={timeClass(m)}>
            {m === null ? 'time: —' : `time: ${m}m`}
          </div>
        </div>

        <div className="kStatus">{order.status}</div>
      </div>

      <div className="kCardActions">
        <button className="kBtnSmall" onClick={onOpen}>
          Details
        </button>

        <button className="kBtnSmall kBtnPrimary" onClick={onPrimary} disabled={busy}>
          {busy ? 'Working…' : primaryLabel}
        </button>
      </div>
    </div>
  );
}

  