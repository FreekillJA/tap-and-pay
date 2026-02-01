import type { MenuItem } from '../../api/tap';

export function MenuItemCard({ item }: { item: MenuItem }) {
  return (
    <div className="item">
      <div className="item__top">
        <div className="item__name">{item.title}</div>
        <div className="item__price">{item.price} ₼</div>
      </div>

      {item.description && <div className="item__desc">{item.description}</div>}

      <div className="item__actions">
        <button className="btn btn--ghost" type="button">
          Details
        </button>
        <button className="btn btn--primary" type="button">
          Add
        </button>
      </div>
    </div>
  );
}
