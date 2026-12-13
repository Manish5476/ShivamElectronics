import { useLocation } from 'react-router-dom';
import type { Database } from '../types/database.generated';
import { cartLineKey, capCartQuantity } from '../lib/retailValidation';
import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from 'react';
import type { Product } from '../types/electronics';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface CartItem {
  productId: string;
  variantId?: string | null;
  sku?: string;
  availableQuantity?: number;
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
  addToCart: (product: Product, quantity?: number, variant?: Database['public']['Tables']['product_variants']['Row']) => void;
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
  const {pathname}=useLocation();
  const storefront=!pathname.toLowerCase().startsWith('/admin');
  const { user, loading: authLoading } = useAuth();
  const currentUserId = user?.id || null;
  const activeUserIdRef = useRef<string | null>(null);
  const [items, setItems] = useState<CartItem[]>(() => loadCartItemsForIdentity(null));
  const [readyIdentity, setReadyIdentity] = useState<string | null | undefined>(undefined);
  const [syncError, setSyncError] = useState('');
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  useEffect(() => {
    if (!storefront) {setReadyIdentity(undefined);setIsCartDrawerOpen(false);return;}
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
      const map = new Map(base.map(item => [cartLineKey(item), item]));
      for (const item of guest) {
        const previous = map.get(cartLineKey(item));
        map.set(cartLineKey(item), { ...item, quantity: capCartQuantity(item.quantity + (previous?.quantity || 0), item.availableQuantity) });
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
  }, [currentUserId, authLoading, storefront]);

  useEffect(() => {
    if (!storefront || authLoading || readyIdentity !== currentUserId) return;
    saveCartItemsForIdentity(currentUserId, items);
    if (!currentUserId) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('user_carts').upsert({ user_id: currentUserId, items, updated_at: new Date().toISOString() });
      if (error) setSyncError('Your cart changes could not be saved online.');
      else setSyncError('');
    }, 300);
    return () => clearTimeout(timer);
  }, [items, currentUserId, readyIdentity, authLoading,storefront]);

  const addToCart = (product: Product, quantity: number = 1, variant?: Database['public']['Tables']['product_variants']['Row']) => {
    if (readyIdentity !== currentUserId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return;
    if (variant && (variant.product_id !== product.id || !variant.active)) return;
    const availableQuantity = variant ? variant.stock_quantity : product.stockQuantity;
    if (availableQuantity !== undefined && availableQuantity !== null && availableQuantity < quantity) { setSyncError('Requested quantity exceeds available stock.');setIsCartDrawerOpen(true);return; }
    const primaryImg =
      variant?.image_url ||
      product.images?.find(i => i.isPrimary)?.imageUrl ||
      product.images?.[0]?.imageUrl ||
      'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=700&q=80';

    const price = variant?.price ?? product.sellingPrice ?? product.mrp ?? 0;
    const mrp = variant ? price : product.mrp || price;

    setItems(prev => {
      const existingIdx = prev.findIndex(item => cartLineKey(item) === cartLineKey({productId:product.id,variantId:variant?.id}));
      if (existingIdx > -1) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: capCartQuantity(next[existingIdx].quantity + quantity, availableQuantity ?? undefined),
          availableQuantity: availableQuantity ?? undefined,
        };
        return next;
      }

      return [
        ...prev,
        {
          productId: product.id,
          variantId: variant?.id,
          sku: variant?.sku || product.sku,
          availableQuantity: availableQuantity ?? undefined,
          name: variant ? product.name+' – '+variant.sku : product.name,
          translations: variant ? undefined : product.translations,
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
    setItems(prev => prev.filter(i => cartLineKey(i) !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity > 99 || readyIdentity !== currentUserId) return;
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems(prev =>
      prev.map(item =>
        cartLineKey(item) === productId ? { ...item, quantity: capCartQuantity(quantity,item.availableQuantity) } : item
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
