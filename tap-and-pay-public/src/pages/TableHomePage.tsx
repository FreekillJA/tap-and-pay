import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { usePublicOrder } from '../state/usePublicOrder';
import { getActiveWaiterCall, type WaiterCall } from '../api/tap';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export default function TableHomePage() {
  const { tableId: tableIdRaw } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);

  const nav = useNavigate();
  const order = usePublicOrder(tableId);

  const [call, setCall] = useState<WaiterCall | null>(null);

  // polling active waiter call
  useEffect(() => {
    let alive = true;

    async function tick() {
      try {
        const a = await getActiveWaiterCall(tableId);
        if (alive) setCall(a);
      } catch {
        // молча
      }
    }

    tick();
    const t = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [tableId]);

  const callBadge =
    call?.status === 'NEW' || call?.status === 'IN_PROGRESS' ? '●' : null;

  return (
  <div className="page">
    <div className="container">

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 28, fontWeight: 1000, letterSpacing: '-0.02em' }}>
            Masa {tableId}
          </div>
          <div style={{ marginTop: 6, color: 'var(--green)', fontWeight: 900 }}>
            ● Aktiv
          </div>
        </div>

        <button className="pill" onClick={() => nav(`/t/${tableId}/cart`)}>
          Səbət <span className="badge">{order.count}</span>
        </button>
      </div>

      {order.error && <div className="toast" style={{ marginTop: 12 }}>{order.error}</div>}

      <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
        <div className="card" style={{ padding: 12 }}>
          <button className="btn btnPrimary" onClick={() => nav(`/t/${tableId}/menu`)}>
            Menyu
          </button>
        </div>

        <div className="card" style={{ padding: 12 }}>
          <button className="btn" onClick={() => nav(`/t/${tableId}/call`)}>
            Ofisiant çağır
          </button>
        </div>

        <div className="card" style={{ padding: 12 }}>
          <button className="btn" onClick={() => nav(`/t/${tableId}/pay`)}>
            Hesabı ödə
          </button>
        </div>

        <div className="card" style={{ padding: 12 }}>
          <button className="btn" onClick={() => nav(`/t/${tableId}/history`)}>
            Sifariş tarixiçəsi
          </button>
        </div>
      </div>

      <div style={{ marginTop: 16, color: 'var(--muted)', fontSize: 12 }}>
        Order: <b>{order.orderId ?? '—'}</b> • Status: <b>{order.status ?? '—'}</b>
        {order.locked && <span> • (locked)</span>}
      </div>

    </div>
  </div>
);

}
