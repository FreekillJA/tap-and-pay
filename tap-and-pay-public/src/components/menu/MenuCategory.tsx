import type { MenuCategory, MenuItem } from '../../api/tap';
import { getItemImageUrl } from './MenuPage';
import './menu.css';

function money(x: string) {
  const n = Number(x);
  if (!Number.isFinite(n)) return x;
  return n.toFixed(2);
}

// MVP add handler — пока просто alert, потом подключим корзину
function onAdd(it: MenuItem) {
  alert(`Added: ${it.title}`);
}

export function MenuCategoryBlock({
  category,
  level,
}: {
  category: MenuCategory;
  level: number;
}) {
  const hasItems = (category.items ?? []).length > 0;
  const hasChildren = (category.children ?? []).length > 0;

  return (
    <div className="cat">
      <div className="cat__head">
        <div className="cat__title">
          {category.title}
        </div>
        {hasItems && <div className="cat__count">{category.items.length}</div>}
      </div>

      {hasItems && (
        <div className="cat__items">
          {(category.items ?? []).map((it) => (
            <div key={it.id} className="itemRow">
              <img
                className="itemImg"
                src={getItemImageUrl(it)}
                alt={it.title}
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/img/menu/default.jpg';
                }}
              />

              <div>
                <div className="itemTitle">{it.title}</div>
                {it.description ? <div className="itemDesc">{it.description}</div> : null}

                <div className="itemMeta">
                  <div className="price">{money(it.price)} ₼</div>

                  <button
                    className="addCircle"
                    onClick={() => onAdd(it)}
                    aria-label="Add"
                    title="Add"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasChildren && (
        <div className="cat__children">
          {(category.children ?? []).map((child) => (
            <MenuCategoryBlock
              key={child.id}
              category={child}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
