import { useEffect, useMemo, useState } from 'react';
import './App.css';
import {
  staffLogin,
  listWaiterCalls,
  takeCall,
  doneCall,
  cancelCall,
  type WaiterCallRow,
} from './api/tap';

const LS_TOKEN = 'waiter_token';
const LS_STAFF = 'waiter_staff';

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
            <div className="kLogo">W</div>
            <div>
              <h1 className="kH1">Waiter</h1>
              <div className="kSub">Calls • Take • Done</div>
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
            Логин как в Kitchen/Admin: <b>restaurantId + pin</b>
          </div>
        </div>
      </div>
    );
  }

  return <WaiterBoard token={token} onLogout={logout} />;
}

function WaiterBoard({ token, onLogout }: { token: string; onLogout: () => void }) {
  const staffRaw = localStorage.getItem(LS_STAFF);
  const staff = staffRaw ? JSON.parse(staffRaw) : null;

  const [newCalls, setNewCalls] = useState<WaiterCallRow[]>([]);
  const [inProgressCalls, setInProgressCalls] = useState<WaiterCallRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    try {
      const [n, p] = await Promise.all([
        listWaiterCalls(token, 'NEW'),
        listWaiterCalls(token, 'IN_PROGRESS'),
      ]);
      setNewCalls(n);
      setInProgressCalls(p);
    } catch (e: any) {
      setError(e.message || 'Failed to load calls');
    }
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const newCount = newCalls.length;
  const progCount = inProgressCalls.length;

  const oldestNew = useMemo(() => {
    if (newCalls.length === 0) return null;
    return newCalls[0];
  }, [newCalls]);

  async function take(id: string) {
    setBusy(id);
    setError(null);
    try {
      await takeCall(token, id);
      await refresh();
    } catch (e: any) {
      setError(e.message || 'Failed to take');
    } finally {
      setBusy(null);
    }
  }

  async function done(id: string) {
    setBusy(id);
    setError(null);
    try {
      await doneCall(token, id);
      await refresh();
    } catch (e: any) {
      setError(e.message || 'Failed to done');
    } finally {
      setBusy(null);
    }
  }

  async function cancel(id: string) {
    setBusy(id);
    setError(null);
    try {
      await cancelCall(token, id);
      await refresh();
    } catch (e: any) {
      setError(e.message || 'Failed to cancel');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="kBoardPage">
      <div className="kTopbar">
        <div className="kBrand">
          <div className="kLogo">W</div>
          <div>
            <div className="kBrandTitle">Tap & Pay — Waiter</div>
            <div className="kBrandSub">
              Staff: <b>{staff?.role ?? '—'}</b> • restaurantId: <b>{staff?.restaurantId ?? '—'}</b>
              {oldestNew ? (
                <>
                  {' '}• oldest NEW: <b>#{oldestNew.id}</b>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div className="kTopActions">
          <button className="kPill" onClick={refresh}>Refresh</button>
          <button className="kPill" onClick={onLogout}>Logout</button>
        </div>
      </div>

      {error && <div className="kToast">{error}</div>}

      <div className="kCols">
        {/* NEW */}
        <div className="kCol">
          <div className="kColHead">
            <div>
              <div className="kColTitle">NEW</div>
              <div className="kColMeta">{newCount} call(s)</div>
            </div>
            <div className="kBadge">{newCount}</div>
          </div>

          <div className="kList">
            {newCalls.length === 0 ? (
              <div className="kEmpty">No new calls.</div>
            ) : (
              newCalls.map((c) => (
                <CallCard
                  key={c.id}
                  call={c}
                  busy={busy === c.id}
                  primaryLabel="Take"
                  onPrimary={() => take(c.id)}
                  onCancel={() => cancel(c.id)}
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
              <div className="kColMeta">{progCount} call(s)</div>
            </div>
            <div className="kBadge">{progCount}</div>
          </div>

          <div className="kList">
            {inProgressCalls.length === 0 ? (
              <div className="kEmpty">No calls in progress.</div>
            ) : (
              inProgressCalls.map((c) => (
                <CallCard
                  key={c.id}
                  call={c}
                  busy={busy === c.id}
                  primaryLabel="Done"
                  onPrimary={() => done(c.id)}
                  onCancel={() => cancel(c.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CallCard({
  call,
  busy,
  primaryLabel,
  onPrimary,
  onCancel,
}: {
  call: WaiterCallRow;
  busy: boolean;
  primaryLabel: string;
  onPrimary: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="kCard">
      <div className="kCardTop">
        <div>
          <div className="kCardTitle">Call #{call.id}</div>
          <div className="kCardMeta">
            Table #{call.tableId} • {call.reason ? `Reason: ${call.reason}` : 'Reason: —'}
          </div>
        </div>
        <div className="kStatus">{call.status}</div>
      </div>

      <div className="kCardActions">
        <button className="kBtnSmall" onClick={onCancel} disabled={busy}>
          {busy ? '…' : 'Cancel'}
        </button>
        <button className="kBtnSmall kBtnPrimary" onClick={onPrimary} disabled={busy}>
          {busy ? 'Working…' : primaryLabel}
        </button>
      </div>
    </div>
  );
}
