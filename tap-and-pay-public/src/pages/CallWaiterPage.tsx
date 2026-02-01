import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createWaiterCall, getActiveWaiterCall, type WaiterCall } from '../api/tap';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function labelStatus(s?: string | null) {
  const x = (s ?? '').toUpperCase();
  if (x === 'NEW') return 'Çağırış göndərildi';
  if (x === 'IN_PROGRESS') return 'Ofisiant gəlir';
  if (x === 'DONE') return 'Bağlandı';
  if (x === 'CANCELED') return 'Ləğv edildi';
  return '—';
}

export default function CallWaiterPage() {
  const { tableId: tableIdRaw } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);
  const nav = useNavigate();

  const [active, setActive] = useState<WaiterCall | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // polling active call
  useEffect(() => {
    let alive = true;

    async function tick() {
      try {
        const a = await getActiveWaiterCall(tableId);
        if (alive) setActive(a);
      } catch (e: any) {
        if (alive) setErr(e.message || 'Failed to load');
      }
    }

    tick();
    const t = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [tableId]);

  async function onCall() {
    setErr(null);
    setBusy(true);
    try {
      const res = await createWaiterCall(tableId, { reason: null });
      setActive(res);
    } catch (e: any) {
      setErr(e.message || 'Failed to call waiter');
    } finally {
      setBusy(false);
    }
  }

  const disabled =
    busy || (active != null && (active.status === 'NEW' || active.status === 'IN_PROGRESS'));

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 520 }}>
        <button className="pill" onClick={() => nav(`/t/${tableId}`)}>
          ← Back
        </button>

        <div className="h1" style={{ marginTop: 12 }}>
          Ofisiant çağır
        </div>
        <div className="sub">
          Table #{tableId} • Status: <b>{labelStatus(active?.status)}</b>
        </div>

        {err && (
          <div className="toast" style={{ marginTop: 12 }}>
            {err}
          </div>
        )}

        <div className="card" style={{ padding: 14, marginTop: 12 }}>
          <button
            className="btn btnPrimary"
            style={{ width: '100%' }}
            onClick={onCall}
            disabled={disabled}
          >
            {busy ? 'Göndərilir…' : disabled ? 'Artıq çağırılıb' : 'Ofisiant çağır'}
          </button>

          <div style={{ marginTop: 10, opacity: 0.7, fontSize: 12 }}>
            MVP: eyni masadan NEW/IN_PROGRESS varsa, sistem yenisini yaratmır.
          </div>
        </div>
      </div>
    </div>
  );
}
