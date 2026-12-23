/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type {
  CartItem,
  CartSummary,
  OrderRecord,
  ShoeCategory,
  ShoeProduct,
  UserProfile,
} from './types';
import { api } from './lib/api';
import { buildGuestCartSummary, FREE_SHIPPING_THRESHOLD_CENTS } from './lib/format';
import { Header } from './components/Header';
import { ShoeImage } from './components/ShoeImage';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AuthModal } from './components/AuthModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CartDrawer } from './components/CartDrawer';
import { OrdersDrawer } from './components/OrdersDrawer';

const HERO_IMAGE = '/src/assets/images/hero_footwear_campaign_1798033926706.jpg';
const CATEGORIES: Array<'All' | ShoeCategory> = [
  'All',
  'Running',
  'Court',
  'Trail',
  'Lifestyle',
];

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotalCents: 0,
  shippingCents: 0,
  freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
  taxCents: 0,
  totalCents: 0,
};

function makeCartKey(productId: string, size: number, colorway: string): string {
  return `${productId}__${size}__${colorway.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

export default function App() {
  const [allProducts, setAllProducts] = useState<ShoeProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<ShoeProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [category, setCategory] = useState<'All' | ShoeCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [guestCartItems, setGuestCartItems] = useState<CartItem[]>([]);
  const [guestWishlistIds, setGuestWishlistIds] = useState<string[]>([]);

  const [serverCart, setServerCart] = useState<CartSummary>(EMPTY_CART);
  const [serverWishlistIds, setServerWishlistIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<ShoeProduct | null>(null);
  const [selectedColorway, setSelectedColorway] = useState<string | undefined>(undefined);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const collectionRef = useRef<HTMLElement | null>(null);
  const craftRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load initial full catalog and restore active session cookie if present
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ products }, { user: sessionUser }] = await Promise.all([
          api.getProducts(),
          api.getMe(),
        ]);
        if (!active) {
          return;
        }
        setAllProducts(products);
        setFilteredProducts(products);
        if (sessionUser) {
          setUser(sessionUser);
          const [wl, ct] = await Promise.all([api.getWishlist(), api.getCart()]);
          if (!active) {
            return;
          }
          setServerWishlistIds(wl.productIds);
          setServerCart(ct.cart);
        }
      } catch {
        if (active) {
          setCatalogError('Unable to load the footwear catalog right now.');
        }
      } finally {
        if (active) {
          setCatalogLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Server-driven filtering, search & sorting
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const { products } = await api.getProducts({
          category,
          q: searchQuery.trim(),
          sort: sortBy,
        });
        if (!active) {
          return;
        }
        setFilteredProducts(products);
        setCatalogError('');
      } catch {
        if (active) {
          setCatalogError('Could not update catalog results.');
        }
      }
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, searchQuery, sortBy]);

  const activeWishlistIds = user ? serverWishlistIds : guestWishlistIds;
  const activeWishlistSet = useMemo(
    () => new Set(activeWishlistIds),
    [activeWishlistIds]
  );

  const wishlistProducts = useMemo(() => {
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    return activeWishlistIds
      .map((id) => byId.get(id))
      .filter((p): p is ShoeProduct => Boolean(p));
  }, [activeWishlistIds, allProducts]);

  const activeCart: CartSummary = useMemo(() => {
    if (user) {
      return serverCart;
    }
    return buildGuestCartSummary(guestCartItems, allProducts);
  }, [user, serverCart, guestCartItems, allProducts]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const { orders: list } = await api.getOrders();
      setOrders(list);
    } catch {
      showToast('Could not load order history.');
    } finally {
      setOrdersLoading(false);
    }
  }, [showToast]);

  const handleOpenOrders = () => {
    setOrdersOpen(true);
    if (user) {
      void loadOrders();
    }
  };

  const handleAuthSuccess = async (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    try {
      const [wl, ct] = await Promise.all([
        guestWishlistIds.length > 0
          ? api.syncWishlist(guestWishlistIds)
          : api.getWishlist(),
        guestCartItems.length > 0
          ? api.syncCart(guestCartItems)
          : api.getCart(),
      ]);
      setServerWishlistIds(wl.productIds);
      setServerCart(ct.cart);
      setGuestWishlistIds([]);
      setGuestCartItems([]);
      showToast(`Signed in as ${loggedInUser.name.split(/\s+/)[0]}`);
    } catch {
      showToast(`Signed in as ${loggedInUser.name.split(/\s+/)[0]}`);
    }
  };

  const handleSignOut = async () => {
    await api.logout();
    setUser(null);
    setServerCart(EMPTY_CART);
    setServerWishlistIds([]);
    setOrders([]);
    showToast('Signed out');
  };

  const handleToggleWishlist = async (productId: string) => {
    const product = allProducts.find((p) => p.id === productId);
    if (user) {
      try {
        const res = await api.toggleWishlist(productId);
        setServerWishlistIds(res.productIds);
        if (product) {
          showToast(
            res.saved
              ? `Saved ${product.name} to wishlist`
              : `Removed ${product.name} from wishlist`
          );
        }
      } catch {
        showToast('Please try again to update your wishlist.');
      }
      return;
    }

    setGuestWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      if (product) {
        showToast(
          exists
            ? `Removed ${product.name} from wishlist`
            : `Saved ${product.name} to wishlist`
        );
      }
      return next;
    });
  };

  const handleAddToBag = async (
    product: ShoeProduct,
    size: number,
    colorway: string
  ) => {
    const chosenColorway = colorway || product.colorways[0]?.name || '';
    if (user) {
      try {
        const res = await api.addCartItem({
          productId: product.id,
          size,
          colorway: chosenColorway,
          quantity: 1,
        });
        setServerCart(res.cart);
        showToast(`Added ${product.name} (US ${size}) to bag`);
      } catch {
        showToast('Could not add item to bag.');
      }
      return;
    }

    const key = makeCartKey(product.id, size, chosenColorway);
    setGuestCartItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          size,
          colorway: chosenColorway,
          quantity: 1,
          addedAt: new Date().toISOString(),
        },
      ];
    });
    showToast(`Added ${product.name} (US ${size}) to bag`);
  };

  const handleUpdateCartQty = async (key: string, quantity: number) => {
    if (user) {
      try {
        const res = await api.updateCartItem(key, Math.max(0, Math.min(10, quantity)));
        setServerCart(res.cart);
      } catch {
        showToast('Could not update quantity.');
      }
      return;
    }
    setGuestCartItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      return prev.map((i) =>
        i.key === key ? { ...i, quantity: Math.min(10, quantity) } : i
      );
    });
  };

  const handleRemoveCartItem = async (key: string) => {
    if (user) {
      try {
        const res = await api.removeCartItem(key);
        setServerCart(res.cart);
        showToast('Removed from bag');
      } catch {
        showToast('Could not remove item.');
      }
      return;
    }
    setGuestCartItems((prev) => prev.filter((i) => i.key !== key));
    showToast('Removed from bag');
  };

  const handleMoveWishlistToBag = async (
    product: ShoeProduct,
    size: number,
    colorway: string
  ) => {
    await handleAddToBag(product, size, colorway);
    setWishlistOpen(false);
    setCartOpen(true);
  };

  const scrollToCollection = () => {
    collectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToCraft = () => {
    craftRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const openAuthWithReason = (reason?: string) => {
    setAuthReason(reason);
    setAuthModalOpen(true);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#0A0A0B] text-[#F5F5F4]">
      <Header
        user={user}
        wishlistCount={activeWishlistIds.length}
        cartCount={activeCart.itemCount}
        onOpenCollection={scrollToCollection}
        onOpenCraft={scrollToCraft}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenOrders={handleOpenOrders}
        onOpenAuth={() => openAuthWithReason()}
        onOpenCart={() => setCartOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {/* Section 1: Editorial Split Hero */}
        <section className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center py-2">
              <p className="text-xs font-medium text-[#EF4444] mb-3 tracking-wide">
                Autumn 2026 Footwear Release
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-[#F5F5F4] leading-[1.06] text-balance mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                Footwear shaped for pavement and ridge
              </h1>
              <p className="text-base text-[#A1A1AA] leading-relaxed max-w-[44ch] mb-8 tracking-[0.01em]">
                Six purposeful silhouettes spanning daily road running, minimalist
                leather court wear, and weather-sealed trail traction. Built in small
                batches with replaceable soles and balanced cushioning.
              </p>
              <div className="flex flex-wrap items-center gap-5 mb-8">
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="px-6 py-3 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  Shop collection
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={scrollToCraft}
                  className="text-sm font-medium text-[#F5F5F4] hover:text-[#EF4444] underline underline-offset-4 decoration-[#52525B] hover:decoration-[#EF4444] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Materials &amp; craft
                </button>
              </div>
              <p className="text-xs text-[#A1A1AA]">
                Free shipping over ₹8,000 · 30-day wear trial · Pan-India dispatch
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[440px] w-full bg-[#1C1C1F] border border-[#26262B] overflow-hidden">
                <ShoeImage
                  src={HERO_IMAGE}
                  alt="Apex Carbon 01 running shoes in chalk white knit mesh, slate gray suede, and cobalt blue heel clip resting on concrete"
                  fallbackTitle="Apex Carbon 01"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column unboxed spec strip directly beneath hero split */}
          <div className="mt-10 sm:mt-14 pt-6 border-t border-[#26262B] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-lg sm:text-xl font-medium text-[#F5F5F4] tabular-nums">
                6 Silhouettes
              </div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Core seasonal rotation
              </div>
            </div>
            <div>
              <div className="font-mono text-lg sm:text-xl font-medium text-[#F5F5F4] tabular-nums">
                215g – 418g
              </div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Verified single-shoe weight
              </div>
            </div>
            <div>
              <div className="font-mono text-lg sm:text-xl font-medium text-[#F5F5F4] tabular-nums">
                US 7 – 13
              </div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                True-to-size half sizing
              </div>
            </div>
            <div>
              <div className="font-mono text-lg sm:text-xl font-medium text-[#F5F5F4] tabular-nums">
                4.8 / 5.0
              </div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                1,024 verified wear reviews
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Featured Collection Catalog */}
        <section
          ref={collectionRef}
          id="collection"
          className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14 sm:py-20 border-t border-[#26262B]"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F4]">
                The collection
              </h2>
              <p className="text-sm text-[#A1A1AA] mt-1 tabular-nums">
                Showing {filteredProducts.length} of {allProducts.length} styles · Prices in INR (₹)
              </p>
            </div>

            {/* Search & Sort */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#A1A1AA] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search silhouettes or colors"
                  aria-label="Search shoes"
                  className="w-full sm:w-56 pl-6 pr-2 py-2 text-sm bg-transparent border-b border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
                />
              </div>
              <select
                aria-label="Sort shoes"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-[#141416] border border-[#323238] text-[#F5F5F4] focus:outline-none focus:border-[#EF4444] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to high</option>
                <option value="price_desc">Price: High to low</option>
                <option value="rating">Top rated</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter by category"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#141416] border border-[#26262B] mb-10"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#A1A1AA] hover:text-[#F5F5F4]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {catalogError ? (
            <div className="py-12 px-6 bg-[#141416] border border-[#26262B] text-center">
              <p className="text-sm text-[#FCA5A5] mb-3">{catalogError}</p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSearchQuery('');
                  setSortBy('featured');
                }}
                className="px-4 py-2 text-xs font-medium bg-[#DC2626] text-white cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : catalogLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#141416] border border-[#26262B] overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-[#1C1C1F] animate-pulse" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-[#26262B]" />
                    <div className="h-5 w-40 bg-[#26262B]" />
                    <div className="h-4 w-full bg-[#1C1C1F]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 px-6 bg-[#141416] border border-[#26262B] text-center">
              <p className="font-display text-lg font-semibold text-[#F5F5F4] mb-1">
                No matching shoes found
              </p>
              <p className="text-sm text-[#A1A1AA] mb-5">
                Try clearing your search or switching to another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 text-xs font-medium bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Show all styles
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={activeWishlistSet.has(product.id)}
                  onToggleWishlist={(id) => void handleToggleWishlist(id)}
                  onOpenDetail={(prod, cw) => {
                    setSelectedProduct(prod);
                    setSelectedColorway(cw);
                  }}
                  onQuickAdd={(prod, size, cw) => void handleAddToBag(prod, size, cw)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Materials & Craftsmanship (Deep Crimson-Accented Carbon Band) */}
        <section
          ref={craftRef}
          id="craft"
          className="bg-[#141416] text-[#F5F5F4] py-16 sm:py-24 border-t border-[#26262B]"
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-xl mb-12">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white mb-3 text-balance">
                Engineered for years of mileage, not a single season
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed tracking-[0.01em]">
                Every pair starts with durable uppers, calibrated foam geometry, and
                high-wear rubber compounds tested across wet city asphalt and loose
                alpine scree.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#26262B] pt-10">
              <div>
                <h3 className="font-display text-lg font-semibold text-white mb-2">
                  01. Dual-density midsole
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed mb-4">
                  A softer heel crash pad absorbs landing impact while firmer forefoot
                  foam returns energy cleanly at push-off without feeling unstable.
                </p>
                <div className="text-xs font-mono text-[#EF4444] tabular-nums">
                  4mm – 8mm heel-to-toe drop
                </div>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white mb-2">
                  02. Breathable &amp; sealed uppers
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed mb-4">
                  Open-weave recycled knit keeps road runners cool, while Italian
                  full-grain leather and ripstop mesh stand up to daily abrasion and
                  rain.
                </p>
                <div className="text-xs font-mono text-[#EF4444] tabular-nums">
                  68% recycled textile yarn
                </div>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white mb-2">
                  03. Stitched outsole traction
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed mb-4">
                  High-abrasion gum cupsoles and 4.5mm directional trail lugs extend
                  wear life far past glued-only fashion sneakers.
                </p>
                <div className="text-xs font-mono text-[#EF4444] tabular-nums">
                  1-year stitch &amp; sole warranty
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Section 4: Minimal Footer */}
      <footer className="bg-[#0A0A0B] border-t border-[#26262B]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-[#F5F5F4]">
              Sole<span className="text-[#EF4444]">Craft</span>
            </div>
            <p className="text-xs text-[#A1A1AA] mt-1">
              © 2026 SoleCraft Footwear. Thoughtfully built everyday and performance shoes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#A1A1AA]">
            <button
              type="button"
              onClick={scrollToCollection}
              className="hover:text-[#F5F5F4] transition-colors cursor-pointer"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="hover:text-[#F5F5F4] transition-colors cursor-pointer"
            >
              Wishlist
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hover:text-[#F5F5F4] transition-colors cursor-pointer"
            >
              Shopping bag
            </button>
            <button
              type="button"
              onClick={handleOpenOrders}
              className="hover:text-[#F5F5F4] transition-colors cursor-pointer"
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => (user ? void handleSignOut() : openAuthWithReason())}
              className="hover:text-[#EF4444] transition-colors cursor-pointer"
            >
              {user ? 'Sign out' : 'Sign in'}
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Slide-Over Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        initialColorway={selectedColorway}
        isWishlisted={selectedProduct ? activeWishlistSet.has(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={(id) => void handleToggleWishlist(id)}
        onAddToBag={handleAddToBag}
      />

      <AuthModal
        open={authModalOpen}
        reason={authReason}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <WishlistDrawer
        open={wishlistOpen}
        items={wishlistProducts}
        signedIn={Boolean(user)}
        onClose={() => setWishlistOpen(false)}
        onRemove={(id) => void handleToggleWishlist(id)}
        onMoveToBag={(prod, size, cw) => void handleMoveWishlistToBag(prod, size, cw)}
        onOpenAuth={() =>
          openAuthWithReason('Sign in to sync your saved wishlist across visits.')
        }
        onBrowse={scrollToCollection}
      />

      <CartDrawer
        open={cartOpen}
        cart={activeCart}
        user={user}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(key, qty) => void handleUpdateCartQty(key, qty)}
        onRemove={(key) => void handleRemoveCartItem(key)}
        onRequireAuth={(reason) => {
          setCartOpen(false);
          openAuthWithReason(reason);
        }}
        onOrderPlaced={(order, updatedCart) => {
          setServerCart(updatedCart);
          setOrders((prev) => [order, ...prev]);
          showToast(`Order ${order.orderNumber} placed`);
        }}
        onBrowse={scrollToCollection}
      />

      <OrdersDrawer
        open={ordersOpen}
        orders={orders}
        loading={ordersLoading}
        signedIn={Boolean(user)}
        onClose={() => setOrdersOpen(false)}
        onOpenAuth={() =>
          openAuthWithReason('Sign in to view your past orders and receipts.')
        }
        onBrowse={scrollToCollection}
      />

      {/* Quiet bottom confirmation toast */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#DC2626] text-white text-xs font-medium shadow-md whitespace-nowrap"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
