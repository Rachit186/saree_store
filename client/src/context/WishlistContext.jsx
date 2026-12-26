import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import http from '../api/http';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);
export const useWishlist = () => useContext(WishlistContext);

/** "My Wardrobe": a Set of saved product ids, so every heart button knows if its product is saved. */
export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState(new Set());

  useEffect(() => {
    if (!user) return setIds(new Set());
    http.get('/wishlist').then((r) => setIds(new Set(r.data.map((p) => p._id)))).catch(() => {});
  }, [user]);

  /** Returns true/false for saved/unsaved, or null if the shopper must log in first. */
  const toggle = useCallback(async (productId) => {
    if (!user) return null;
    // Optimistic update: flip the heart instantly, undo if the server fails (feels fast on slow networks).
    const next = new Set(ids);
    next.has(productId) ? next.delete(productId) : next.add(productId);
    setIds(next);
    try { return (await http.post(`/wishlist/${productId}`)).data.saved; }
    catch { setIds(ids); return ids.has(productId); }
  }, [user, ids]);

  return <WishlistContext.Provider value={{ ids, toggle }}>{children}</WishlistContext.Provider>;
}
