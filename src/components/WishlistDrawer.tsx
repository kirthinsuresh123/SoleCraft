import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { ShoeProduct } from '../types';
import { formatShortPrice } from '../lib/format';
import { ShoeImage } from './ShoeImage';

interface WishlistDrawerProps {
  open: boolean;
  items: ShoeProduct[];
  signedIn: boolean;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToBag: (product: ShoeProduct, size: number, colorway: string) => void;
  onOpenAuth: () => void;
  onBrowse: () => void;
}

export function WishlistDrawer({
  open,
  items,
  signedIn,
  onClose,
  onRemove,
  onMoveToBag,
  onOpenAuth,
  onBrowse,
}: WishlistDrawerProps) {
  const [sizeById, setSizeById] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-drawer-title"
    >
      <aside
        className="w-full max-w-md h-full bg-[#141416] border-l border-[#26262B] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#26262B] flex items-center justify-between">
          <div>
            <h2
              id="wishlist-drawer-title"
              className="font-display text-xl font-semibold tracking-tight text-[#F5F5F4]"
            >
              Saved wishlist
            </h2>
            <p className="text-xs text-[#A1A1AA] tabular-nums">
              {items.length} {items.length === 1 ? 'pair' : 'pairs'} saved
              {signedIn ? ' · Synced to your account' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-10 h-10 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!signedIn ? (
            <div className="p-4 bg-[#0A0A0B] border border-[#26262B] text-xs text-[#D4D4D8] flex items-center justify-between gap-3">
              <span>Sign in to keep your saved shoes synced across sessions.</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="font-medium text-[#EF4444] whitespace-nowrap hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg font-semibold text-[#F5F5F4] mb-1">
                No saved pairs yet
              </p>
              <p className="text-sm text-[#A1A1AA] mb-6">
                Tap the heart icon on any shoe to bookmark sizes and finishes for later.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
                className="px-5 py-2.5 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Explore collection
              </button>
            </div>
          ) : (
            items.map((product) => {
              const availableSizes = product.sizes.filter(
                (s) => !product.outOfStockSizes.includes(s)
              );
              const selectedSize =
                sizeById[product.id] ??
                availableSizes.find((s) => s >= 9) ??
                availableSizes[0] ??
                9;

              return (
                <div
                  key={product.id}
                  className="flex gap-4 pb-5 border-b border-[#26262B]"
                >
                  <div className="w-24 h-20 bg-[#1C1C1F] shrink-0 overflow-hidden">
                    <ShoeImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackTitle={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[#A1A1AA]">
                          {product.category}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#F5F5F4] truncate">
                          {product.name}
                        </h3>
                      </div>
                      <span className="font-mono text-sm font-medium text-[#F5F5F4] tabular-nums shrink-0">
                        {formatShortPrice(product.priceCents)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <select
                        aria-label={`Select size for ${product.name}`}
                        value={selectedSize}
                        onChange={(e) =>
                          setSizeById((prev) => ({
                            ...prev,
                            [product.id]: Number(e.target.value),
                          }))
                        }
                        className="px-2.5 py-2 text-xs font-mono bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] focus:outline-none focus:border-[#EF4444]"
                      >
                        {availableSizes.map((s) => (
                          <option key={s} value={s}>
                            US {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onMoveToBag(
                            product,
                            selectedSize,
                            product.colorways[0]?.name || ''
                          )
                        }
                        className="flex-1 py-2 px-3 bg-[#DC2626] text-white text-xs font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Move to bag
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="p-2 text-[#A1A1AA] hover:text-[#EF4444] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
