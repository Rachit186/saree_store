import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

/** Holds the server cart in React state so the header badge and cart page stay in sync. */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  // `loaded` becomes true once the first cart fetch has finished, so pages can tell "still loading" apart from "really empty".
  const [loaded, setLoaded] = useState(false);

  // useCallback gives `refresh` a stable identity so it is safe in dependency arrays.
  const refresh = useCallback(async () => {
    if (!user) { setItems([]); setLoaded(true); return; }
    try { setItems((await http.get('/cart')).data); } catch { setItems([]); }
    setLoaded(true);
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]); // reload on login/logout

  const count = items.reduce((n, l) => n + l.quantity, 0);
  const total = items.reduce((s, l) => s + l.quantity * l.product.price, 0);

  async function setQuantity(line, quantity) {
    await http.put('/cart', { productId: line.product._id, color: line.color, quantity });
    await refresh();
  }

  return <CartContext.Provider value={{ items, count, total, loaded, refresh, setQuantity }}>{children}</CartContext.Provider>;
}
