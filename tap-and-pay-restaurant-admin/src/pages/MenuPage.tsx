import { useEffect, useMemo, useState } from 'react';
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuCategory,
  deleteMenuItem,
  listMenuCategories,
  listMenuItems,
  updateMenuCategory,
  updateMenuItem,
  uploadMenuItemImage,
  type MenuCategoryRow,
  type MenuItemAdminRow,
} from '../api/tap';

/* ===================== helpers ===================== */

function byPos(a: MenuCategoryRow, b: MenuCategoryRow) {
  const ap = Number(a.position ?? 0);
  const bp = Number(b.position ?? 0);
  if (ap !== bp) return ap - bp;
  return Number(a.id) - Number(b.id);
}

function parsePrice(input: string) {
  const v = Number(String(input).replace(',', '.').trim());
  return Number.isFinite(v) ? v : NaN;
}

const API_BASE = import.meta.env.VITE_API_BASE as string;

function absUrl(maybePath: string) {
  if (!maybePath) return maybePath;
  if (/^https?:\/\//i.test(maybePath)) return maybePath;
  return `${API_BASE}${maybePath.startsWith('/') ? '' : '/'}${maybePath}`;
}

function itemPreviewSrc(it: { id: string; image_url?: string | null }) {
  if (it.image_url) return absUrl(it.image_url);
  return `/menu/${it.id}.jpg`;
}

function clampStr(x: any, max = 160) {
  const s = String(x ?? '');
  return s.length > max ? s.slice(0, max) + '…' : s;
}

/* ===================== types ===================== */

type CatForm = { title: string; position: number; parentId: string | null };

type ItemForm = {
  title: string;
  description: string | null;
  price: string; // input string
  imageUrl: string | null; // "/uploads/menu/xxx.jpg" or full url
  isAvailable: boolean;
};

/* ===================== page ===================== */

export default function MenuPage({ token }: { token: string }) {
  const [cats, setCats] = useState<MenuCategoryRow[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [items, setItems] = useState<MenuItemAdminRow[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // modals
  const [catModal, setCatModal] = useState<null | { mode: 'create' } | { mode: 'edit'; cat: MenuCategoryRow }>(null);
  const [itemModal, setItemModal] =
    useState<null | { mode: 'create' } | { mode: 'edit'; it: MenuItemAdminRow }>(null);

  const selectedCat = useMemo(
    () => cats.find((c) => c.id === selectedCatId) ?? null,
    [cats, selectedCatId],
  );

  async function loadCats() {
    const data = await listMenuCategories(token);
    const sorted = [...data].sort(byPos);
    setCats(sorted);
    if (!selectedCatId && sorted.length > 0) setSelectedCatId(sorted[0].id);
  }

  async function loadItems(catId: string | null) {
    if (!catId) {
      setItems([]);
      return;
    }
    const data = await listMenuItems(token, catId);
    setItems(data);
  }

  useEffect(() => {
    setError(null);
    loadCats().catch((e) => setError(e.message || 'Failed to load categories'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setError(null);
    loadItems(selectedCatId).catch((e) => setError(e.message || 'Failed to load items'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCatId]);

  // ===== Category actions =====

  function openCreateCat() {
    setCatModal({ mode: 'create' });
  }
  function openEditCat(cat: MenuCategoryRow) {
    setCatModal({ mode: 'edit', cat });
  }

  async function submitCat(form: CatForm) {
    setError(null);
    setBusy('cat_submit');
    try {
      if (catModal?.mode === 'edit') {
        await updateMenuCategory(token, catModal.cat.id, {
          title: form.title,
          position: Number(form.position),
          parentId: form.parentId,
        });
      } else {
        await createMenuCategory(token, {
          title: form.title,
          position: Number(form.position),
          parentId: form.parentId,
        });
      }
      setCatModal(null);
      await loadCats();
    } catch (e: any) {
      setError(e.message || 'Failed to save category');
    } finally {
      setBusy(null);
    }
  }

  async function removeCategory(cat: MenuCategoryRow) {
    const ok = window.confirm(`Delete category "${cat.title}"?\n\nBackend won't delete if items exist.`);
    if (!ok) return;

    setError(null);
    setBusy(`cat_del_${cat.id}`);
    try {
      await deleteMenuCategory(token, cat.id);
      if (selectedCatId === cat.id) setSelectedCatId(null);
      await loadCats();
      await loadItems(selectedCatId);
    } catch (e: any) {
      setError(e.message || 'Failed to delete category');
    } finally {
      setBusy(null);
    }
  }

  // ===== Item actions =====

  function openCreateItem() {
    if (!selectedCatId) {
      setError('Select category first');
      return;
    }
    setItemModal({ mode: 'create' });
  }

  function openEditItem(it: MenuItemAdminRow) {
    setItemModal({ mode: 'edit', it });
  }

  async function submitItem(form: ItemForm) {
    if (!selectedCatId && itemModal?.mode === 'create') {
      setError('Select category first');
      return;
    }

    const priceNum = parsePrice(form.price);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setError('Price must be a number >= 0 (example: 12.90)');
      return;
    }

    setError(null);
    setBusy('item_submit');
    try {
      if (itemModal?.mode === 'edit') {
        await updateMenuItem(token, itemModal.it.id, {
          title: form.title,
          description: form.description,
          price: priceNum,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
        });
      } else {
        await createMenuItem(token, {
          categoryId: Number(selectedCatId),
          title: form.title,
          description: form.description,
          price: priceNum,
          imageUrl: form.imageUrl,
          isAvailable: form.isAvailable,
        });
      }

      setItemModal(null);
      await loadItems(selectedCatId);
      await loadCats();
    } catch (e: any) {
      setError(e.message || 'Failed to save item');
    } finally {
      setBusy(null);
    }
  }

  async function toggleAvailable(it: MenuItemAdminRow) {
    setBusy(`item_toggle_${it.id}`);
    setError(null);
    try {
      await updateMenuItem(token, it.id, { isAvailable: !it.is_available });
      await loadItems(selectedCatId);
    } catch (e: any) {
      setError(e.message || 'Failed to toggle availability');
    } finally {
      setBusy(null);
    }
  }

  async function removeItem(it: MenuItemAdminRow) {
    const ok = window.confirm(`Delete item "${it.title}"?`);
    if (!ok) return;

    setBusy(`item_del_${it.id}`);
    setError(null);
    try {
      await deleteMenuItem(token, it.id);
      await loadItems(selectedCatId);
      await loadCats();
    } catch (e: any) {
      setError(e.message || 'Failed to delete item');
    } finally {
      setBusy(null);
    }
  }

  // ===== UI =====

  return (
    <div className="aWrap">
      {error && <div className="aToast">{error}</div>}

      <div className="aGrid">
        {/* LEFT: categories */}
        <div className="aCard">
          <div className="aHead">
            <div>
              <div className="aTitle">Categories</div>
              <div className="aMuted">Click category to see items</div>
            </div>

            <button className="aBtn aBtnPrimary" onClick={openCreateCat} disabled={busy === 'cat_submit'}>
              + Add
            </button>
          </div>

          <div className="aList">
            {cats.length === 0 ? (
              <div className="aEmpty">No categories.</div>
            ) : (
              cats.map((c) => {
                const active = c.id === selectedCatId;
                return (
                  <button
                    key={c.id}
                    className={`aCatRow ${active ? 'aCatRowActive' : ''}`}
                    onClick={() => setSelectedCatId(c.id)}
                  >
                    <div className="aCatMain">
                      <div className="aCatName">{c.title}</div>
                      <div className="aCatMeta">
                        id: {c.id} • pos: {c.position} • parent: {c.parent_id ?? '—'}
                      </div>
                    </div>

                    <div className="aRowActions" onClick={(e) => e.stopPropagation()}>
                      <button className="aBtn aBtnGhost" onClick={() => openEditCat(c)}>
                        Edit
                      </button>
                      <button
                        className="aBtn aBtnDanger"
                        onClick={() => removeCategory(c)}
                        disabled={busy === `cat_del_${c.id}`}
                      >
                        {busy === `cat_del_${c.id}` ? '…' : 'Del'}
                      </button>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: items */}
        <div className="aCard">
          <div className="aHead">
            <div>
              <div className="aTitle">Items</div>
              <div className="aMuted">
                Category: <b>{selectedCat?.title ?? '—'}</b>
              </div>
            </div>

            <button className="aBtn aBtnPrimary" onClick={openCreateItem} disabled={!selectedCatId || busy === 'item_submit'}>
              + Add item
            </button>
          </div>

          {!selectedCatId ? (
            <div className="aEmpty" style={{ padding: 14 }}>
              Select category
            </div>
          ) : items.length === 0 ? (
            <div className="aEmpty" style={{ padding: 14 }}>
              No items in this category.
            </div>
          ) : (
            <div className="aItemsGrid">
              {items.map((it) => (
                <div key={it.id} className="aItemCard">
                  <div className="aItemImgWrap">
                    <img
                      className="aItemImg"
                      src={itemPreviewSrc({ id: it.id, image_url: it.image_url })}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/menu/default.jpg';
                      }}
                      alt={it.title}
                    />
                  </div>

                  <div className="aItemBody">
                    <div className="aItemTop">
                      <div className="aItemName">{it.title}</div>
                      <div className="aItemPrice">{Number(it.price).toFixed(2)} ₼</div>
                    </div>

                    {it.description ? (
                      <div className="aItemDesc">{clampStr(it.description, 90)}</div>
                    ) : (
                      <div className="aItemDesc aMuted">—</div>
                    )}

                    <div className="aItemMeta">
                      id: {it.id} • category: {it.category_id}
                    </div>

                    <div className="aItemActions">
                      <button
                        className={`aBtn ${it.is_available ? 'aBtnGhost' : 'aBtnWarn'}`}
                        onClick={() => toggleAvailable(it)}
                        disabled={busy === `item_toggle_${it.id}`}
                        title="Toggle availability"
                      >
                        {busy === `item_toggle_${it.id}` ? '…' : it.is_available ? 'Available' : 'Hidden'}
                      </button>

                      <button className="aBtn aBtnGhost" onClick={() => openEditItem(it)}>
                        Edit
                      </button>

                      <button className="aBtn aBtnDanger" onClick={() => removeItem(it)} disabled={busy === `item_del_${it.id}`}>
                        {busy === `item_del_${it.id}` ? '…' : 'Del'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="aFoot">
            MVP: можно задать картинку как <b>/menu/ID.jpg</b> (frontend public), или загрузить в <b>/uploads/menu</b>.
          </div>
        </div>
      </div>

      {/* CATEGORY MODAL */}
      {catModal && (
        <Modal onClose={() => setCatModal(null)} title={catModal.mode === 'edit' ? 'Edit category' : 'New category'}>
          <CatFormView
            initial={
              catModal.mode === 'edit'
                ? {
                    title: catModal.cat.title,
                    position: Number(catModal.cat.position ?? 1),
                    parentId: catModal.cat.parent_id ?? null,
                  }
                : { title: '', position: 1, parentId: null }
            }
            onCancel={() => setCatModal(null)}
            onSubmit={submitCat}
            busy={busy === 'cat_submit'}
          />
        </Modal>
      )}

      {/* ITEM MODAL */}
      {itemModal && (
        <Modal onClose={() => setItemModal(null)} title={itemModal.mode === 'edit' ? 'Edit item' : 'New item'}>
          <ItemFormView
            token={token}
            initial={
              itemModal.mode === 'edit'
                ? {
                    title: itemModal.it.title,
                    description: itemModal.it.description ?? null,
                    price: String(itemModal.it.price ?? ''),
                    imageUrl: itemModal.it.image_url ?? null,
                    isAvailable: !!itemModal.it.is_available,
                  }
                : {
                    title: '',
                    description: null,
                    price: '1.00',
                    imageUrl: null,
                    isAvailable: true,
                  }
            }
            onCancel={() => setItemModal(null)}
            onSubmit={submitItem}
            busy={busy === 'item_submit'}
          />
        </Modal>
      )}

      <style>{adminCss}</style>
    </div>
  );
}

/* ===================== Modal + Forms ===================== */

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: any }) {
  return (
    <div className="aModalOverlay" onClick={onClose}>
      <div className="aModal" onClick={(e) => e.stopPropagation()}>
        <div className="aModalHead">
          <div className="aModalTitle">{title}</div>
          <button className="aBtn aBtnGhost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="aModalBody">{children}</div>
      </div>
    </div>
  );
}

function CatFormView({
  initial,
  onSubmit,
  onCancel,
  busy,
}: {
  initial: CatForm;
  onSubmit: (f: CatForm) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(initial.title);
  const [position, setPosition] = useState(String(initial.position));
  const [parentId, setParentId] = useState(initial.parentId ?? '');

  return (
    <div className="aForm">
      <label className="aLabel">Title</label>
      <input className="aInput" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Burgers" />

      <label className="aLabel">Position</label>
      <input className="aInput" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="1" />

      <label className="aLabel">Parent ID (optional)</label>
      <input className="aInput" value={parentId} onChange={(e) => setParentId(e.target.value)} placeholder="empty = no parent" />

      <div className="aFormActions">
        <button className="aBtn aBtnGhost" onClick={onCancel}>
          Cancel
        </button>
        <button
          className="aBtn aBtnPrimary"
          disabled={busy || !title.trim()}
          onClick={() =>
            onSubmit({
              title: title.trim(),
              position: Number(position || 1),
              parentId: parentId.trim() === '' ? null : parentId.trim(),
            })
          }
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

function ItemFormView({
  token,
  initial,
  onSubmit,
  onCancel,
  busy,
}: {
  token: string;
  initial: ItemForm;
  onSubmit: (f: ItemForm) => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? '');
  const [price, setPrice] = useState(initial.price);
  const [imageUrl, setImageUrl] = useState(initial.imageUrl ?? '');
  const [isAvailable, setIsAvailable] = useState(initial.isAvailable);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const preview = imageUrl?.trim() ? absUrl(imageUrl.trim()) : null;

  async function doUpload() {
    setUploadErr(null);
    if (!selectedFile) {
      setUploadErr('Выбери файл');
      return;
    }

    const okTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!okTypes.includes(selectedFile.type)) {
      setUploadErr('Только JPG/PNG/WEBP');
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadErr('Макс 5MB');
      return;
    }

    setUploadBusy(true);
    try {
      const r = await uploadMenuItemImage(token, selectedFile);
      setImageUrl(r.imageUrl);
      setSelectedFile(null);
    } catch (e: any) {
      setUploadErr(e?.message || 'Upload failed');
    } finally {
      setUploadBusy(false);
    }
  }

  return (
    <div className="aForm">
      {uploadErr && <div className="aToast">{uploadErr}</div>}

      <label className="aLabel">Title</label>
      <input className="aInput" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Cheeseburger" />

      <label className="aLabel">Description</label>
      <textarea className="aTextarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="optional" />

      <label className="aLabel">Price (AZN)</label>
      <input className="aInput" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="12.90" />

      <label className="aLabel">Upload image</label>
      <div className="aUploadRow">
        <input
          className="aFile"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
        />
        <button className="aBtn aBtnPrimary" type="button" onClick={doUpload} disabled={uploadBusy || !selectedFile}>
          {uploadBusy ? 'Uploading…' : 'Upload'}
        </button>
      </div>

      <label className="aLabel">Image URL</label>
      <input
        className="aInput"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
        placeholder="e.g. /uploads/menu/xxx.jpg or https://..."
      />

      <div className="aPreviewRow">
        <div className="aMuted" style={{ fontWeight: 900 }}>
          Preview
        </div>
        <img
          className="aPreviewImg"
          src={preview || '/menu/default.jpg'}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/menu/default.jpg';
          }}
          alt="preview"
        />
      </div>

      <label className="aCheck">
        <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
        Available
      </label>

      <div className="aFormActions">
        <button className="aBtn aBtnGhost" onClick={onCancel}>
          Cancel
        </button>
        <button
          className="aBtn aBtnPrimary"
          disabled={busy || !title.trim()}
          onClick={() =>
            onSubmit({
              title: title.trim(),
              description: description.trim() === '' ? null : description.trim(),
              price,
              imageUrl: imageUrl.trim() === '' ? null : imageUrl.trim(),
              isAvailable,
            })
          }
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

/* ===================== CSS ===================== */

const adminCss = `
:root{
  --a-bg:#0b1220;
  --a-surface:#0f172a;
  --a-card:#0b1220;
  --a-border:rgba(255,255,255,0.08);
  --a-text:#e5e7eb;
  --a-muted:rgba(229,231,235,0.65);
  --a-accent:#ff6a3d;
  --a-accent2:#ff7a49;
  --a-danger:#ef4444;
  --a-warn:#f59e0b;
  --a-r:14px;
  --a-shadow:0 24px 60px rgba(0,0,0,0.45);
}

.aWrap{ padding: 14px 0; color: var(--a-text); }
.aGrid{
  display:grid;
  grid-template-columns: 360px 1fr;
  gap: 14px;
}
.aCard{
  background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.015));
  border:1px solid var(--a-border);
  border-radius: var(--a-r);
  box-shadow: 0 18px 50px rgba(0,0,0,0.35);
  overflow:hidden;
}
.aHead{
  padding:14px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  border-bottom:1px solid var(--a-border);
}
.aTitle{ font-size:16px; font-weight:1000; letter-spacing:-0.02em; }
.aMuted{ font-size:12px; color: var(--a-muted); margin-top:4px; }

.aToast{
  margin-bottom: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(239,68,68,0.25);
  background: rgba(239,68,68,0.10);
  color: #fecaca;
  font-weight: 800;
}

.aBtn{
  border:1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  color: var(--a-text);
  padding: 10px 12px;
  border-radius: 12px;
  font-weight: 900;
  cursor: pointer;
}
.aBtn:hover{ box-shadow: 0 12px 28px rgba(0,0,0,0.35); }
.aBtnPrimary{
  border:none;
  background: var(--a-accent);
  color:#fff;
  box-shadow: 0 18px 34px rgba(255,106,61,0.22);
}
.aBtnPrimary:hover{ background: var(--a-accent2); }
.aBtnDanger{ border-color: rgba(239,68,68,0.35); color: #fecaca; }
.aBtnWarn{ border-color: rgba(245,158,11,0.35); color: #fde68a; }
.aBtnGhost{ background: rgba(255,255,255,0.01); }

.aList{ padding: 10px; display:grid; gap:10px; }
.aEmpty{ padding: 14px; color: var(--a-muted); font-weight: 800; }

.aCatRow{
  width:100%;
  text-align:left;
  display:flex;
  justify-content:space-between;
  gap:12px;
  padding: 12px;
  border-radius: 14px;
  border:1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  cursor:pointer;
}
.aCatRowActive{
  border-color: rgba(255,106,61,0.35);
  background: rgba(255,106,61,0.08);
}
.aCatMain{ display:grid; gap:4px; }
.aCatName{ font-weight:1000; }
.aCatMeta{ font-size:12px; color: var(--a-muted); }
.aRowActions{ display:flex; gap:8px; align-items:center; }

.aItemsGrid{
  padding: 14px;
  display:grid;
  grid-template-columns: repeat(2, minmax(0,1fr));
  gap: 12px;
}
@media (max-width: 980px){
  .aGrid{ grid-template-columns: 1fr; }
  .aItemsGrid{ grid-template-columns: 1fr; }
}

.aItemCard{
  border:1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  border-radius: 16px;
  overflow:hidden;
  display:grid;
  grid-template-columns: 110px 1fr;
  gap: 0;
}
.aItemImgWrap{ width:110px; height:110px; background: rgba(255,255,255,0.03); }
.aItemImg{ width:100%; height:100%; object-fit:cover; display:block; }
.aItemBody{ padding: 12px; display:grid; gap:8px; }
.aItemTop{ display:flex; justify-content:space-between; gap:10px; align-items:flex-start; }
.aItemName{ font-weight:1000; line-height:1.1; }
.aItemPrice{ font-weight:1000; color: var(--a-accent); }
.aItemDesc{ font-size:12px; color: var(--a-muted); line-height:1.25; min-height: 32px; }
.aItemMeta{ font-size:11px; color: rgba(229,231,235,0.45); }
.aItemActions{ display:flex; gap:8px; flex-wrap:wrap; }

.aFoot{
  padding: 12px 14px;
  border-top: 1px solid var(--a-border);
  color: var(--a-muted);
  font-size: 12px;
}

/* upload */
.aUploadRow{
  display:flex;
  gap:10px;
  align-items:center;
}
.aFile{
  flex:1;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  color: var(--a-text);
}

/* modal */
.aModalOverlay{
  position:fixed;
  inset:0;
  background: rgba(0,0,0,0.55);
  display:flex;
  align-items:center;
  justify-content:center;
  padding: 18px;
  z-index: 9999;
}
.aModal{
  width: 100%;
  max-width: 620px;
  background: #0b1220;
  border: 1px solid var(--a-border);
  border-radius: 18px;
  box-shadow: var(--a-shadow);
  overflow:hidden;
}
.aModalHead{
  padding: 14px;
  display:flex;
  justify-content:space-between;
  align-items:center;
  border-bottom:1px solid var(--a-border);
}
.aModalTitle{ font-weight:1000; font-size:16px; }
.aModalBody{ padding: 14px; }

.aForm{ display:grid; gap:10px; }
.aLabel{ font-size:12px; color: var(--a-muted); font-weight: 900; }
.aInput{
  padding: 12px 12px;
  border-radius: 12px;
  border: 1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  color: var(--a-text);
  outline: none;
}
.aTextarea{
  min-height: 84px;
  padding: 12px 12px;
  border-radius: 12px;
  border: 1px solid var(--a-border);
  background: rgba(255,255,255,0.02);
  color: var(--a-text);
  outline: none;
  resize: vertical;
}
.aFormActions{
  display:flex;
  justify-content:flex-end;
  gap:10px;
  margin-top: 6px;
}
.aCheck{ display:flex; gap:10px; align-items:center; font-weight: 900; color: var(--a-muted); }
.aPreviewRow{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--a-border);
  background: rgba(255,255,255,0.01);
}
.aPreviewImg{
  width: 78px;
  height: 78px;
  border-radius: 12px;
  object-fit: cover;
  border: 1px solid var(--a-border);
}
`;
