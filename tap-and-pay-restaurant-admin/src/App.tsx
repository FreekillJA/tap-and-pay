import { useEffect, useMemo, useState } from 'react';
import './App.css';

import {
  staffLogin,
  listTables,
  getOrder,
  updateOrderStatus,
  type TableWithActiveOrder,
  type GetOrderResponse,
} from './api/tap';

import MenuPage from './pages/MenuPage';

const LS_TOKEN = 'admin_token';
const LS_STAFF = 'admin_staff';

function toNum(x: string) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

function canClose(status: string) {
  return status === 'DONE';
}

function canCancel(status: string) {
  return status !== 'CLOSED' && status !== 'CANCELED';
}

type TabKey = 'tables' | 'menu';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem(LS_TOKEN));

  const [restaurantId, setRestaurantId] = useState('1');
  const [pin, setPin] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabKey>('tables');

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
      <div className="aPage">
        <div className="aLoginCard">
          <div className="aTitleRow">
            <div className="aLogo">R</div>
            <div>
              <h1 className="aH1">Restaurant Admin</h1>
              <div className="aSub">Tables • Orders • Menu</div>
            </div>
          </div>

          <form onSubmit={onLogin} className="aForm">
            <label className="aLabel">Restaurant ID</label>
            <input
              className="aInput"
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              inputMode="numeric"
            />

            <label className="aLabel">PIN</label>
            <input
              className="aInput"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              type="password"
            />

            <button className="aBtn" type="submit" disabled={loading}>
              {loading ? 'Logging in…' : 'Login'}
            </button>

            {error && <div className="aError">{error}</div>}
          </form>

          <div className="aHint">
            Логин: <b>restaurantId + pin</b>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Shell
      token={token}
      onLogout={logout}
      tab={tab}
      setTab={setTab}
    />
  );
}

function Shell({
  token,
  onLogout,
  tab,
  setTab,
}: {
  token: string;
  onLogout: () => void;
  tab: TabKey;
  setTab: (t: TabKey) => void;
}) {
  const staffRaw = localStorage.getItem(LS_STAFF);
  const staff = staffRaw ? JSON.parse(staffRaw) : null;

  return (
    <div className="aBoardPage">
      <div className="aTopbar">
        <div className="aBrand">
          <div className="aLogo">R</div>
          <div>
            <div className="aBrandTitle">Tap & Pay — Restaurant Admin</div>
            <div className="aBrandSub">
              Staff: <b>{staff?.role ?? '—'}</b> • restaurantId: <b>{staff?.restaurantId ?? '—'}</b>
            </div>
          </div>
        </div>

        <div className="aTopActions" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="aPill"
              onClick={() => setTab('tables')}
              style={{ opacity: tab === 'tables' ? 1 : 0.6 }}
            >
              Tables
            </button>
            <button
              className="aPill"
              onClick={() => setTab('menu')}
              style={{ opacity: tab === 'menu' ? 1 : 0.6 }}
            >
              Menu
            </button>
          </div>

          <button className="aPill" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>

      {tab === 'tables' ? (
        <TablesPage token={token} />
      ) : (
        <MenuPage token={token} />
      )}
    </div>
  );
}

function TablesPage({ token }: { token: string }) {
  const [tables, setTables] = useState<TableWithActiveOrder[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<GetOrderResponse | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  async function refresh() {
    setError(null);
    try {
      const data = await listTables(token);
      setTables(data);
    } catch (e: any) {
      setError(e.message || 'Failed to load tables');
    }
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeCount = useMemo(
    () =>
      tables.filter(
        (t) =>
          t.activeOrder &&
          t.activeOrder.status !== 'CLOSED' &&
          t.activeOrder.status !== 'CANCELED',
      ).length,
    [tables],
  );

  async function openOrder(orderId: string) {
    setError(null);
    try {
      const data = await getOrder(token, orderId);
      setSelected(data);
      setDetailsOpen(true);
    } catch (e: any) {
      setError(e.message || 'Failed to load order');
    }
  }

  async function cancelOrder(orderId: string) {
    setBusy(orderId);
    setError(null);
    try {
      await updateOrderStatus(token, orderId, 'CANCELED');
      await refresh();
      if (selected?.order?.id === orderId) {
        setDetailsOpen(false);
        setSelected(null);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to cancel');
    } finally {
      setBusy(null);
    }
  }

  async function closeOrder(orderId: string) {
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
      setError(e.message || 'Failed to close');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="aTopActions" style={{ padding: '12px 0' }}>
        <button className="aPill" onClick={refresh} title="Refresh now">
          Refresh
        </button>
        <span style={{ marginLeft: 12, opacity: 0.8 }}>
          active tables: <b>{activeCount}</b>
        </span>
      </div>

      {error && <div className="aToast">{error}</div>}

      <div className="aGrid">
        {tables.length === 0 ? (
          <div className="aEmpty">No tables.</div>
        ) : (
          tables.map((t) => (
            <TableCard
              key={t.id}
              table={t}
              busy={busy === t.activeOrder?.id}
              onOpen={() => (t.activeOrder?.id ? openOrder(t.activeOrder.id) : null)}
              onCancel={() => (t.activeOrder?.id ? cancelOrder(t.activeOrder.id) : null)}
              onClose={() => (t.activeOrder?.id ? closeOrder(t.activeOrder.id) : null)}
            />
          ))
        )}
      </div>

      {detailsOpen && selected && (
        <div className="aModalOverlay" onClick={() => setDetailsOpen(false)}>
          <div className="aModal" onClick={(e) => e.stopPropagation()}>
            <div className="aModalHead">
              <div>
                <div className="aModalTitle">Order #{selected.order.id}</div>
                <div className="aModalMeta">
                  Table #{selected.order.tableId} • Status: <b>{selected.order.status}</b> • Total:{' '}
                  <b>{toNum(selected.order.totalAmount).toFixed(2)} ₼</b>
                </div>
              </div>
              <button className="aPill" onClick={() => setDetailsOpen(false)}>
                Close
              </button>
            </div>

            <div className="aModalBody">
              {selected.items.length === 0 ? (
                <div className="aEmpty">No items.</div>
              ) : (
                selected.items.map((it) => (
                  <div className="aLine" key={it.id}>
                    <div className="aLineLeft">
                      <div className="aLineName">{it.title}</div>
                      {it.description ? <div className="aLineDesc">{it.description}</div> : null}
                      <div className="aLineSub">
                        {it.quantity} × {toNum(it.unitPrice).toFixed(2)} ₼
                      </div>
                    </div>
                    <div className="aLineRight">
                      {(it.quantity * toNum(it.unitPrice)).toFixed(2)} ₼
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="aModalFooter">
              <div className="aActionsRow">
                <button
                  className="aBtnSmall"
                  onClick={() => cancelOrder(selected.order.id)}
                  disabled={!canCancel(selected.order.status) || busy === selected.order.id}
                >
                  {busy === selected.order.id ? 'Working…' : 'Cancel'}
                </button>

                <button
                  className="aBtnSmall aBtnPrimary"
                  onClick={() => closeOrder(selected.order.id)}
                  disabled={!canClose(selected.order.status) || busy === selected.order.id}
                  title="Close after DONE"
                >
                  {busy === selected.order.id ? 'Working…' : 'Close'}
                </button>
              </div>

              <div className="aNote">
                Правило сейчас: <b>Close</b> можно только после <b>DONE</b>.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function TableCard({
  table,
  busy,
  onOpen,
  onCancel,
  onClose,
}: {
  table: TableWithActiveOrder;
  busy: boolean;
  onOpen: () => void;
  onCancel: () => void;
  onClose: () => void;
}) {
  const ao = table.activeOrder ?? null;
  const status = ao?.status ?? '—';

  return (
    <div className="aCard">
      <div className="aCardTop">
        <div>
          <div className="aCardTitle">{table.label ? table.label : `Table #${table.id}`}</div>
          <div className="aCardMeta">
            Active: {ao ? `#${ao.id}` : '—'} • Status: <b>{status}</b>
          </div>
        </div>
        <div className="aChip">{status}</div>
      </div>

      <div className="aCardBottom">
        <div className="aCardSum">{ao ? `${toNum(ao.totalAmount).toFixed(2)} ₼` : '—'}</div>

        <div className="aCardActions">
          <button className="aBtnSmall" onClick={onOpen} disabled={!ao}>
            Details
          </button>

          <button
            className="aBtnSmall"
            onClick={onCancel}
            disabled={!ao || busy || !canCancel(status)}
          >
            {busy ? '…' : 'Cancel'}
          </button>

          <button
            className="aBtnSmall aBtnPrimary"
            onClick={onClose}
            disabled={!ao || busy || !canClose(status)}
            title="Close after DONE"
          >
            {busy ? '…' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
