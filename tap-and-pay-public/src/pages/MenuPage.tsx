import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getMenuByTable, menuItemImageSrc, type MenuCategory, type MenuItem } from '../api/tap';
import { usePublicOrder } from '../state/usePublicOrder';

function toTableId(x: string | undefined) {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function flattenCategories(categories: MenuCategory[]) {
  const out: { id: string; title: string; items: MenuItem[] }[] = [];
  const walk = (c: MenuCategory) => {
    out.push({ id: c.id, title: c.title, items: c.items });
    (c.children ?? []).forEach(walk);
  };
  categories.forEach(walk);
  return out;
}

export default function MenuPage() {
  const { tableId: tableIdRaw } = useParams();
  const tableId = useMemo(() => toTableId(tableIdRaw), [tableIdRaw]);

  const nav = useNavigate();
  const order = usePublicOrder(tableId);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const flatCats = useMemo(() => flattenCategories(categories), [categories]);
  const [activeCatId, setActiveCatId] = useState<string | null>(null);

  const activeCat = useMemo(
    () => flatCats.find((c) => c.id === activeCatId) ?? null,
    [flatCats, activeCatId],
  );

  useEffect(() => {
    setLoading(true);
    setMenuError(null);

    getMenuByTable(tableId)
      .then((data) => {
        setCategories(data.categories ?? []);
        const flat = flattenCategories(data.categories ?? []);
        if (flat.length > 0) setActiveCatId(flat[0].id);
      })
      .catch((e) => setMenuError(e?.message || 'Failed to load menu'))
      .finally(() => setLoading(false));
  }, [tableId]);

  const items = useMemo(() => {
    const list = activeCat?.items ?? [];
    const s = q.trim().toLowerCase();
    if (!s) return list;
    return list.filter((it) => {
      const t = (it.title ?? '').toLowerCase();
      const d = (it.description ?? '').toLowerCase();
      return t.includes(s) || d.includes(s);
    });
  }, [activeCat, q]);

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 980 }}>
        <div className="topbar" style={{ justifyContent: 'space-between' }}>
          <button className="pill" onClick={() => nav(`/t/${tableId}`)}>← Back</button>

          <button className="pill" onClick={() => nav(`/t/${tableId}/cart`)}>
            Səbət <span className="badge">{order.count}</span>
          </button>
        </div>

        <div className="h1">Menyu</div>
        <div className="sub" style={{ marginBottom: 12 }}>
          Table #{tableId} • Order: {order.orderId ?? '—'} • Status: {order.status ?? '—'}
          {order.locked && <span> • (locked)</span>}
        </div>

        {(menuError || order.error) && (
          <div className="toast" style={{ marginBottom: 12 }}>
            {menuError ?? order.error}
          </div>
        )}

        <input
          className="input"
          placeholder="Yemək axtarın"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ marginBottom: 12 }}
        />

        {loading ? (
          <div className="sub">Loading…</div>
        ) : flatCats.length === 0 ? (
          <div className="sub">No categories.</div>
        ) : (
          <>
            <div className="tabs" style={{ marginBottom: 12 }}>
              {flatCats.map((c) => {
                const active = c.id === activeCatId;
                return (
                  <button
                    key={c.id}
                    className={active ? 'tab tabActive' : 'tab'}
                    onClick={() => setActiveCatId(c.id)}
                  >
                    {c.title}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              {items.length === 0 ? (
                <div className="sub">No items.</div>
              ) : (
                items.map((it) => (
                  <MenuItemRow
                    key={it.id}
                    item={it}
                    disabled={order.locked}
                    busy={order.busyAdd === it.id}
                    onOpen={() => nav(`/t/${tableId}/menu/${it.id}`)}
                    onAdd={() => order.add(it.id)}
                  />
                ))
              )}
            </div>

            <div className="bottomBar">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'grid' }}>
                  <div style={{ fontWeight: 1000 }}>Səbət</div>
                  <div className="sub" style={{ marginTop: 2 }}>
                    {order.count} məhsul • {order.total.toFixed(2)} AZN
                  </div>
                </div>

                <button className="btn btnPrimary" style={{ width: 160 }} onClick={() => nav(`/t/${tableId}/cart`)}>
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

function MenuItemRow({
  item,
  onOpen,
  onAdd,
  disabled,
  busy,
}: {
  item: MenuItem;
  onOpen: () => void;
  onAdd: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  const [imgOk, setImgOk] = useState(true);
  const src = menuItemImageSrc({ id: item.id, imageUrl: item.imageUrl });

  return (
    <div className="itemRow" onClick={onOpen}>
      <div className="itemImg">
        {imgOk ? (
          <img
            src={src}
            alt={item.title}
            loading="lazy"
            onError={() => setImgOk(false)}
          />
        ) : (
          <img src="/menu/default.jpg" alt="default" />
        )}
      </div>

      <div style={{ display: 'grid' }}>
        <div className="itemTitle">{item.title}</div>
        {item.description ? <div className="itemDesc">{item.description}</div> : null}

        <div className="itemMeta">
          <div className="price">{Number(item.price).toFixed(2)} AZN</div>

          <button
            className="addCircle"
            onClick={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            disabled={disabled || busy}
            title="Add"
          >
            {busy ? '…' : '+'}
          </button>
        </div>
      </div>
    </div>
  );
}
