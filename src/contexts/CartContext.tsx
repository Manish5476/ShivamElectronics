import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react';
import type { Product } from '../types/electronics';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface CartItem {
  productId: string;
  name: string;
  translations?: Product['translations'];
  slug: string;
  imageUrl: string;
  sellingPrice: number;
  price?: number;
  mrp?: number;
  quantity: number;
  category?: string;
  brand?: string;
}

interface CartContextType {
  items: CartItem[];
  syncError: string;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  totalMrp: number;
  totalSavings: number;
  estimatedMonthlyEmi: number | null;
  isCartDrawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const GUEST_CART_KEY = 'shivam_cart_guest_v1';
const LEGACY_CART_KEY = 'shivam_cart_items_v1';

export const getCustomerCartKey = (customerId: string) => `shivam_cart_user_${customerId}_v1`;

function loadCartItemsForIdentity(userId: string | null): CartItem[] {
  try {
    const key = userId ? getCustomerCartKey(userId) : GUEST_CART_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }

    // Clean up legacy single-cart key if present
    if (!userId) {
      const legacy = localStorage.getItem(LEGACY_CART_KEY);
      if (legacy) {
        localStorage.removeItem(LEGACY_CART_KEY);
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localStorage.setItem(GUEST_CART_KEY, JSON.stringify(parsed));
          return parsed;
        }
      }
    }
  } catch {
    // ignore
  }
  return [];
}

function saveCartItemsForIdentity(userId: string | null, items: CartItem[]) {
  try {
    const key = userId ? getCustomerCartKey(userId) : GUEST_CART_KEY;
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const currentUserId = user?.id || null;
  const activeUserIdRef = useRef<string | null>(null);
  const [items, setItems] = useState<CartItem[]>(() => loadCartItemsForIdentity(null));
  const [readyIdentity, setReadyIdentity] = useState<string | null | undefined>(undefined);
  const [syncError, setSyncError] = useState('');
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    setReadyIdentity(undefined);
    setSyncError('');
    const id = currentUserId;
    const hydrate = async () => {
      if (!id) {
        if (active) { setItems(loadCartItemsForIdentity(null)); activeUserIdRef.current = null; setReadyIdentity(null); }
        return;
      }
      const { data, error } = await supabase.from('user_carts').select('items').eq('user_id', id).maybeSingle();
      if (!active) return;
      if (error) {
        setItems(loadCartItemsForIdentity(id));
        setSyncError('Could not load your saved cart. Please retry by signing in again.');
        return;
      }
      const guest = loadCartItemsForIdentity(null);
      const base = Array.isArray(data?.items) ? data.items as CartItem[] : loadCartItemsForIdentity(id);
      const map = new Map(base.map(item => [item.productId, item]));
      for (const item of guest) {
        const previous = map.get(item.productId);
        map.set(item.productId, { ...item, quantity: Math.min(99, item.quantity + (previous?.quantity || 0)) });
      }
      const merged = Array.from(map.values());
      if (guest.length) {
        const { error: mergeError } = await supabase.from('user_carts').upsert({ user_id: id, items: merged, updated_at: new Date().toISOString() });
        if (!active) return;
        if (mergeError) { setSyncError('Could not merge your guest cart. Your guest cart is preserved.'); return; }
        saveCartItemsForIdentity(null, []);
      }
      activeUserIdRef.current = id;
      setItems(merged);
      setReadyIdentity(id);
    };
    void hydrate().catch(() => { if (active) setSyncError('Cart connection failed.'); });
    return () => { active = false; };
  }, [currentUserId, authLoading]);

  useEffect(() => {
    if (authLoading || readyIdentity !== currentUserId) return;
    saveCartItemsForIdentity(currentUserId, items);
    if (!currentUserId) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('user_carts').upsert({ user_id: currentUserId, items, updated_at: new Date().toISOString() });
      if (error) setSyncError('Your cart changes could not be saved online.');
      else setSyncError('');
    }, 300);
    return () => clearTimeout(timer);
  }, [items, currentUserId, readyIdentity, authLoading]);

  const addToCart = (product: Product, quantity: number = 1) => {
    if (readyIdentity !== currentUserId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    const primaryImg =
      product.images?.find(i => i.isPrimary)?.imageUrl ||
      product.images?.[0]?.imageUrl ||
      'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=700&q=80';

    const price = product.sellingPrice || product.mrp || 0;
    const mrp = product.mrp || price;

    setItems(prev => {
      const existingIdx = prev.findIndex(item => item.productId === product.id);
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: Math.min(99, next[existingIdx].quantity + quantity),
        };
        return next;
      }

      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          translations: product.translations,
          slug: product.slug,
          imageUrl: primaryImg,
          sellingPrice: price,
          mrp,
          quantity,
          category: product.category?.name,
          brand: product.brand?.name,
        },
      ];
    });

    setIsCartDrawerOpen(true);
  };

  const removeFromCart = (productId: string) => {
    if (readyIdentity !== currentUserId) return;
    setItems(prev => prev.filter(i => i.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity > 99 || readyIdentity !== currentUserId) return;
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems(prev =>
      prev.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    if (readyIdentity !== currentUserId) return;
    setItems([]);
    saveCartItemsForIdentity(activeUserIdRef.current, []);
  };

  const visibleItems = readyIdentity === currentUserId && !authLoading ? items : [];
  const totalItems = visibleItems.reduce((acc, i) => acc + i.quantity, 0);

  const totalPrice = visibleItems.reduce((acc, i) => acc + i.sellingPrice * i.quantity, 0);

  const totalMrp = visibleItems.reduce((acc, i) => acc + (i.mrp || i.sellingPrice) * i.quantity, 0);

  const totalSavings = Math.max(0, totalMrp - totalPrice);

  const estimatedMonthlyEmi =
    totalPrice >= 5000 ? Math.round(totalPrice / 12) : null;

  return (
    <CartContext.Provider
      value={{
        items: visibleItems,
        syncError,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        totalMrp,
        totalSavings,
        estimatedMonthlyEmi,
        isCartDrawerOpen,
        openCart: () => setIsCartDrawerOpen(true),
        closeCart: () => setIsCartDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
