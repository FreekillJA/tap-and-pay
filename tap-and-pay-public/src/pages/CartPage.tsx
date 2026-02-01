import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePublicOrder } from '../state/usePublicOrder';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export default function CartPage() {
  const { tableId: tableIdRaw } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);

  const nav = useNavigate();
  const order = usePublicOrder(tableId);

  const serviceFee = useMemo(() => order.total * 0.1, [order.total]);
  const grandTotal = useMemo(() => order.total + serviceFee, [order.total, serviceFee]);

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="topbar" style={{ justifyContent: 'space-between' }}>
          <button className="pill" onClick={() => nav(`/t/${tableId}/menu`)}>← Menu</button>
          <button className="pill" onClick={() => nav(`/t/${tableId}`)}>Home</button>
        </div>

        <div className="h1">Səbət</div>
        <div className="sub">
          Table #{tableId} • Order: {order.orderId ?? '—'} • Status: {order.status ?? '—'}
          {order.locked && <span> • (locked)</span>}
        </div>

        {order.error && (
          <div className="toast" style={{ marginTop: 12 }}>
            {order.error}
          </div>
        )}

        <div className="card" style={{ padding: 14, marginTop: 12 }}>
          {order.lines.length === 0 ? (
            <div className="sub">Cart is empty.</div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {order.lines.map((l) => (
                <div
                  key={l.menuItemId}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: 10,
                    padding: 12,
                    borderRadius: 14,
                    border: '1px solid var(--border)',
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'grid', gap: 4 }}>
                    <div style={{ fontWeight: 1000 }}>{l.title}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                      {l.qty} × {l.unitPrice.toFixed(2)} AZN
                    </div>
                  </div>

                  <div style={{ display: 'grid', justifyItems: 'end', gap: 8 }}>
                    <div style={{ fontWeight: 1000 }}>
                      {(l.qty * l.unitPrice).toFixed(2)} AZN
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        className="btn"
                        onClick={() => order.removeOne(l.menuItemId)}
                        disabled={!order.orderId || order.locked || order.busyRemove === l.menuItemId}
                        style={{ padding: '10px 12px', borderRadius: 12, width: 54 }}
                      >
                        {order.busyRemove === l.menuItemId ? '…' : '−'}
                      </button>

                      <button
                        className="btn btnPrimary"
                        onClick={() => order.add(l.menuItemId)}
                        disabled={order.locked || order.busyAdd === l.menuItemId}
                        style={{ padding: '10px 12px', borderRadius: 12, width: 54 }}
                      >
                        {order.busyAdd === l.menuItemId ? '…' : '+'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SUMMARY */}
        <div className="card" style={{ padding: 14, marginTop: 12 }}>
          <Row label="Ara cəm" value={`${order.total.toFixed(2)} AZN`} />
          <div style={{ height: 8 }} />
          <Row label="Xidmət haqqı (10%)" value={`${serviceFee.toFixed(2)} AZN`} />
          <div style={{ height: 12, borderTop: '1px solid var(--border)', marginTop: 12 }} />
          <div style={{ height: 12 }} />
          <Row label="Yekun məbləğ" value={`${grandTotal.toFixed(2)} AZN`} strong />
        </div>

        {/* BOTTOM ACTIONS */}
        <div className="bottomBar">
          <button
            className="btn btnPrimary"
            onClick={() => order.submit()}
            disabled={!order.orderId || order.count === 0 || order.locked || order.busySubmit}
          >
            {order.locked ? 'Locked' : order.busySubmit ? 'Göndərilir…' : 'Sifarişi mətbəxə göndər'}
          </button>

          <div style={{ height: 10 }} />

          <button
            className="btn"
            onClick={() => order.startNew()}
            disabled={order.busyNew}
          >
            {order.busyNew ? 'Starting…' : 'Start new order'}
          </button>

          <div style={{ marginTop: 10, color: 'var(--muted)', fontSize: 12 }}>
            Submit sonrası status <b>SUBMITTED</b> olur. Mətbəx götürənə qədər edit mümkündür.
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: strong ? 'var(--text)' : 'var(--muted)', fontWeight: strong ? 1000 : 700 }}>
        {label}
      </span>
      <span style={{ fontWeight: strong ? 1000 : 800 }}>
        {value}
      </span>
    </div>
  );
}
