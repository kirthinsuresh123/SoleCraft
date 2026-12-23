import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { UserProfile } from '../types';

interface HeaderProps {
  user: UserProfile | null;
  wishlistCount: number;
  cartCount: number;
  onOpenCollection: () => void;
  onOpenCraft: () => void;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
  onOpenAuth: () => void;
  onOpenCart: () => void;
  onSignOut: () => void;
}

export function Header({
  user,
  wishlistCount,
  cartCount,
  onOpenCollection,
  onOpenCraft,
  onOpenWishlist,
  onOpenOrders,
  onOpenAuth,
  onOpenCart,
  onSignOut,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const firstName = user ? user.name.trim().split(/\s+/)[0] : '';

  const handleNav = (fn: () => void) => {
    setMobileOpen(false);
    fn();
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#0A0A0B]/95 backdrop-blur-md border-b border-[#26262B]">
      <div className="max-w-[1280px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl font-bold tracking-tight text-[#F5F5F4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EF4444]"
        >
          Sole<span className="text-[#EF4444]">Craft</span>
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
        >
          <button
            type="button"
            onClick={onOpenCollection}
            className="whitespace-nowrap shrink-0 hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={onOpenCraft}
            className="whitespace-nowrap shrink-0 hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer"
          >
            Craft
          </button>
          <button
            type="button"
            onClick={onOpenWishlist}
            className="whitespace-nowrap shrink-0 hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer tabular-nums"
          >
            {wishlistCount > 0 ? `Wishlist (${wishlistCount})` : 'Wishlist'}
          </button>
          <button
            type="button"
            onClick={onOpenOrders}
            className="whitespace-nowrap shrink-0 hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer"
          >
            Orders
          </button>
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email}`}
              className="whitespace-nowrap shrink-0 max-w-[140px] truncate hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer"
            >
              {firstName} · Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="whitespace-nowrap shrink-0 hover:text-[#F5F5F4] hover:underline underline-offset-4 decoration-[#EF4444] transition-colors cursor-pointer"
            >
              Sign in
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="px-4 py-2 text-sm font-medium bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444]"
          >
            Bag ({cartCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-[#F5F5F4] hover:bg-[#1C1C1F] transition-colors cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down nav */}
      {mobileOpen ? (
        <div className="md:hidden bg-[#141416] border-b border-[#26262B] px-5 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleNav(onOpenCollection)}
            className="w-full text-left py-3 text-sm font-medium text-[#F5F5F4] border-b border-[#26262B]"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => handleNav(onOpenCraft)}
            className="w-full text-left py-3 text-sm font-medium text-[#F5F5F4] border-b border-[#26262B]"
          >
            Craft
          </button>
          <button
            type="button"
            onClick={() => handleNav(onOpenWishlist)}
            className="w-full text-left py-3 text-sm font-medium text-[#F5F5F4] border-b border-[#26262B] tabular-nums"
          >
            {wishlistCount > 0 ? `Wishlist (${wishlistCount})` : 'Wishlist'}
          </button>
          <button
            type="button"
            onClick={() => handleNav(onOpenOrders)}
            className="w-full text-left py-3 text-sm font-medium text-[#F5F5F4] border-b border-[#26262B]"
          >
            Orders
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => handleNav(onSignOut)}
              className="w-full text-left py-3 text-sm font-medium text-[#EF4444]"
            >
              Sign out ({user.name})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav(onOpenAuth)}
              className="w-full text-left py-3 text-sm font-medium text-[#EF4444]"
            >
              Sign in or create account
            </button>
          )}
        </div>
      ) : null}
    </header>
  );
}
