import { useEffect, useMemo, useState } from 'react';
import type { MenuCategory, MenuItem } from '../../api/tap';
import { getMenuByTable } from '../../api/tap';
import { MenuCategoryBlock } from './MenuCategory';
import './menu.css';

const TABLE_ID = 1;

// ✅ сюда позже подставишь реальные id
const IMG_BY_ITEM_ID: Record<string, string> = {
  // '1': '/img/menu/burger.jpg',
  // '2': '/img/menu/salad.jpg',
};

export function getItemImageUrl(item: { id: string; title: string }) {
  return IMG_BY_ITEM_ID[String(item.id)] || '/img/menu/default.jpg';
}

function normalize(s: string) {
  return s.trim().toLowerCase();
}

function collectItems(categories: MenuCategory[]): MenuItem[] {
  const out: MenuItem[] = [];
  const walk = (c: MenuCategory) => {
    (c.items ?? []).forEach((x) => out.push(x));
    (c.children ?? []).forEach(walk);
  };
  categories.forEach(walk);
  return out;
}

export function MenuPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // search
  const [q, setQ] = useState('');

  const totalItems = useMemo(() => collectItems(categories).length, [categories]);

  useEffect(() => {
    setLoading(true);
    setError(null);

    getMenuByTable(TABLE_ID)
      .then((data) => setCategories(data.categories ?? []))
      .catch((e) => setError(e?.message ?? 'Failed to load menu'))
      .finally(() => setLoading(false));
  }, []);

  // ✅ фильтрация: если q пустая — показываем всё дерево.
  // если q есть — показываем только категории, в которых есть совпадения (и детей тоже фильтруем)
  const filtered = useMemo(() => {
    const query = normalize(q);
    if (!query) return categories;

    const filterCat = (c: MenuCategory): MenuCategory | null => {
      const items = (c.items ?? []).filter((it) => {
        const t = normalize(it.title ?? '');
        const d = normalize(it.description ?? '');
        return t.includes(query) || d.includes(query);
      });

      const children = (c.children ?? [])
        .map(filterCat)
        .filter(Boolean) as MenuCategory[];

      if (items.length === 0 && children.length === 0) return null;

      return { ...c, items, children };
    };

    return categories.map(filterCat).filter(Boolean) as MenuCategory[];
  }, [categories, q]);

  return (
    <div className="menu">
      <div className="menu__top">
        <div>
          <div className="menu__h1">Menyu</div>
          <div className="menu__meta">Table #{TABLE_ID} · {totalItems} items</div>
        </div>

        <div className="menu__search">
          <input
            className="input"
            placeholder="Yemək axtarın"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {loading && <Skeleton />}
      {error && <ErrorCard message={error} />}

      {!loading && !error && (
        <div className="menu__list">
          {filtered.length === 0 ? (
            <div className="card" style={{ padding: 14 }}>
              <div className="card__title">Heç nə tapılmadı</div>
              <div className="card__text">Axtarış sözünü dəyiş</div>
            </div>
          ) : (
            filtered.map((c) => (
              <MenuCategoryBlock key={c.id} category={c} level={0} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="card card--error">
      <div className="card__title">Couldn’t load menu</div>
      <div className="card__text">{message}</div>
      <div className="card__hint">Проверь: backend запущен, CORS включён, tableId существует.</div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="skel">
      <div className="skel__row" />
      <div className="skel__row" />
      <div className="skel__row" />
      <div className="skel__grid">
        <div className="skel__card" />
        <div className="skel__card" />
        <div className="skel__card" />
        <div className="skel__card" />
      </div>
    </div>
  );
}
