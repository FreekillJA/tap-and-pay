import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getMenuByTable, menuItemImageSrc, type MenuItem } from '../api/tap';
import { usePublicOrder } from '../state/usePublicOrder';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function findItem(categories: any[], itemId: string): MenuItem | null {
  for (const c of categories ?? []) {
    for (const it of c.items ?? []) if (String(it.id) === String(itemId)) return it;
    const child = findItem(c.children ?? [], itemId);
    if (child) return child;
  }
  return null;
}

export default function FoodDetailPage() {
  const { tableId: tableIdRaw, itemId } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);

  const nav = useNavigate();
  const order = usePublicOrder(tableId);

  const [item, setItem] = useState<MenuItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [imgOk, setImgOk] = useState(true);

  useEffect(() => {
    if (!itemId) return;

    setLoading(true);
    setErr(null);

    getMenuByTable(tableId)
      .then((data) => {
        const it = findItem(data.categories as any, itemId);
        setItem(it);
        if (!it) setErr('Item not found');
      })
      .catch((e) => setErr(e?.message || 'Failed to load item'))
      .finally(() => setLoading(false));
  }, [tableId, itemId]);

  const imgSrc = item ? menuItemImageSrc({ id: item.id, imageUrl: item.imageUrl }) : '/menu/default.jpg';
  const price = item ? Number(item.price || 0) : 0;

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="topbar" style={{ justifyContent: 'space-between' }}>
          <button className="pill" onClick={() => nav(`/t/${tableId}/menu`)}>← Back</button>
          <button className="pill" onClick={() => nav(`/t/${tableId}/cart`)}>
            Səbət <span className="badge">{order.count}</span>
          </button>
        </div>

        {(err || order.error) && (
          <div className="toast" style={{ marginBottom: 12 }}>
            {err ?? order.error}
          </div>
        )}

        {loading ? (
          <div className="sub">Loading…</div>
        ) : !item ? (
          <div className="sub">No item.</div>
        ) : (
          <>
            {/* HERO */}
            <div className="card" style={{ overflow: 'hidden' }}>
              <div style={{ height: 240, background: 'rgba(15,23,42,0.04)' }}>
                {imgOk ? (
                  <img
                    src={imgSrc}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    onError={() => setImgOk(false)}
                  />
                ) : (
                  <img
                    src="/menu/default.jpg"
                    alt="default"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                )}
              </div>

              <div style={{ padding: 16 }}>
                <div style={{ fontSize: 22, fontWeight: 1000, letterSpacing: '-0.02em' }}>
                  {item.title}
                </div>

                {item.description ? (
                  <div style={{ marginTop: 8, color: 'var(--muted)', lineHeight: 1.35 }}>
                    {item.description}
                  </div>
                ) : null}

                <div style={{ marginTop: 12, fontSize: 18, fontWeight: 1000, color: 'var(--accent)' }}>
                  {price.toFixed(2)} AZN
                </div>

                <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
                  <button
                    className="btn btnPrimary"
                    onClick={() => order.add(item.id)}
                    disabled={order.locked || order.busyAdd === item.id}
                    style={{ flex: 1 }}
                  >
                    {order.busyAdd === item.id ? 'Adding…' : 'Sifarişə əlavə et'}
                  </button>

                  <button className="btn" onClick={() => nav(`/t/${tableId}/cart`)} style={{ width: 140 }}>
                    Səbət
                  </button>
                </div>

                <div style={{ marginTop: 12, color: 'var(--muted)', fontSize: 12 }}>
                  Tips: şəkil yoxdursa avtomatik “default.jpg” çıxacaq. Heç nə qırılmır.
                </div>
              </div>
            </div>

            {/* BOTTOM BAR */}
            <div className="bottomBar">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'grid' }}>
                  <div style={{ fontWeight: 1000 }}>Səbət</div>
                  <div className="sub" style={{ marginTop: 2 }}>
                    {order.count} məhsul • {order.total.toFixed(2)} AZN
                  </div>
                </div>

                <button
                  className="btn btnPrimary"
                  style={{ width: 170 }}
                  onClick={() => nav(`/t/${tableId}/cart`)}
                >
                  Checkout
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
