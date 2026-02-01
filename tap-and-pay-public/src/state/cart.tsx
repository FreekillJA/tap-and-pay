import React, { createContext, useContext, useMemo, useReducer } from 'react';

export type CartItem = {
  menuItemId: string;
  title: string;
  unitPrice: number;
  qty: number;
};

type State = { items: Record<string, CartItem> };

type Action =
  | { type: 'ADD'; item: Omit<CartItem, 'qty'>; qty?: number }
  | { type: 'INC'; id: string }
  | { type: 'DEC'; id: string }
  | { type: 'REMOVE'; id: string }
  | { type: 'CLEAR' };

const CartCtx = createContext<any>(null);

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ADD': {
      const qty = action.qty ?? 1;
      const id = action.item.menuItemId;
      const existing = state.items[id];
      const nextQty = (existing?.qty ?? 0) + qty;
      return { items: { ...state.items, [id]: { ...action.item, qty: nextQty } } };
    }
    case 'INC': {
      const it = state.items[action.id];
      if (!it) return state;
      return { items: { ...state.items, [action.id]: { ...it, qty: it.qty + 1 } } };
    }
    case 'DEC': {
      const it = state.items[action.id];
      if (!it) return state;
      const nextQty = it.qty - 1;
      if (nextQty <= 0) {
        const copy = { ...state.items };
        delete copy[action.id];
        return { items: copy };
      }
      return { items: { ...state.items, [action.id]: { ...it, qty: nextQty } } };
    }
    case 'REMOVE': {
      const copy = { ...state.items };
      delete copy[action.id];
      return { items: copy };
    }
    case 'CLEAR':
      return { items: {} };
    default:
      return state;
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: {} });

  const list = useMemo(() => Object.values(state.items), [state.items]);
  const subtotal = useMemo(() => list.reduce((s, x) => s + x.unitPrice * x.qty, 0), [list]);
  const serviceFee = useMemo(() => +(subtotal * 0.1).toFixed(2), [subtotal]);
  const total = useMemo(() => +(subtotal + serviceFee).toFixed(2), [subtotal, serviceFee]);

  const value = useMemo(() => ({
    state,
    list,
    subtotal,
    serviceFee,
    total,
    add: (item: Omit<CartItem, 'qty'>, qty?: number) => dispatch({ type: 'ADD', item, qty }),
    inc: (id: string) => dispatch({ type: 'INC', id }),
    dec: (id: string) => dispatch({ type: 'DEC', id }),
    remove: (id: string) => dispatch({ type: 'REMOVE', id }),
    clear: () => dispatch({ type: 'CLEAR' }),
  }), [state, list, subtotal, serviceFee, total]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const v = useContext(CartCtx);
  if (!v) throw new Error('useCart must be used inside CartProvider');
  return v;
}
