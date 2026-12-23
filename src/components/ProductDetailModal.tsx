import { useEffect, useState } from 'react';
import { Heart, Star, X } from 'lucide-react';
import type { ShoeProduct } from '../types';
import { formatPrice } from '../lib/format';
import { ShoeImage } from './ShoeImage';

interface ProductDetailModalProps {
  product: ShoeProduct | null;
  initialColorway?: string;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (product: ShoeProduct, size: number, colorway: string) => Promise<void>;
}

export function ProductDetailModal({
  product,
  initialColorway,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToBag,
}: ProductDetailModalProps) {
  const [selectedColorway, setSelectedColorway] = useState('');
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [sizeError, setSizeError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!product) {
      return;
    }
    setSelectedColorway(
      initialColorway && product.colorways.some((c) => c.name === initialColorway)
        ? initialColorway
        : product.colorways[0]?.name || ''
    );
    setSelectedSize(null);
    setSizeError('');
  }, [product, initialColorway]);

  useEffect(() => {
    if (!product) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) {
    return null;
  }

  const handleSubmit = async () => {
    if (selectedSize === null) {
      setSizeError('Please select a US size before adding to your bag.');
      return;
    }
    setSizeError('');
    setSubmitting(true);
    try {
      await onAddToBag(product, selectedSize, selectedColorway);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#141416] border border-[#26262B] grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-3 right-3 z-10 w-10 h-10 bg-[#0A0A0B]/90 text-[#F5F5F4] hover:bg-[#DC2626] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Studio gallery */}
        <div className="bg-[#1C1C1F] flex flex-col justify-between">
          <div className="aspect-[4/3] md:aspect-auto md:flex-1 w-full overflow-hidden">
            <ShoeImage
              src={product.imageUrl}
              alt={`${product.name} in ${selectedColorway}`}
              fallbackTitle={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="grid grid-cols-3 border-t border-[#26262B] bg-[#0F0F11] text-xs">
            <div className="p-3.5 border-r border-[#26262B]">
              <div className="text-[#A1A1AA] mb-0.5">Weight</div>
              <div className="font-mono font-medium text-[#F5F5F4] tabular-nums">
                {product.weightGrams}g
              </div>
            </div>
            <div className="p-3.5 border-r border-[#26262B]">
              <div className="text-[#A1A1AA] mb-0.5">Heel drop</div>
              <div className="font-mono font-medium text-[#F5F5F4] tabular-nums">
                {product.dropMm}mm
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[#A1A1AA] mb-0.5">SKU</div>
              <div className="font-mono font-medium text-[#F5F5F4]">
                {product.sku}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-[#A1A1AA] mb-2">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-[#F5F5F4]">
              <Star className="w-3.5 h-3.5 fill-[#EF4444] text-[#EF4444]" />
              {product.rating.toFixed(1)}
            </span>
            <span className="text-[#A1A1AA] tabular-nums">
              ({product.reviewCount} reviews)
            </span>
          </div>

          <h2
            id="pdp-title"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F4] mb-1"
          >
            {product.name}
          </h2>

          <div className="flex items-baseline gap-3 mb-4">
            <span className="font-mono text-xl font-medium text-[#F5F5F4] tabular-nums">
              {formatPrice(product.priceCents)}
            </span>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              {product.inStockCount} pairs available
            </span>
          </div>

          <p className="text-sm text-[#D4D4D8] leading-relaxed mb-5">
            {product.description}
          </p>

          {/* Colorway */}
          <div className="mb-5">
            <div className="text-xs font-medium text-[#F5F5F4] mb-2">
              Finish: <span className="font-normal text-[#A1A1AA]">{selectedColorway}</span>
            </div>
            <div className="flex items-center gap-2">
              {product.colorways.map((cw) => {
                const active = cw.name === selectedColorway;
                return (
                  <button
                    key={cw.name}
                    type="button"
                    onClick={() => setSelectedColorway(cw.name)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs border transition-colors flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'border-[#DC2626] bg-[#DC2626] text-white'
                        : 'border-[#323238] text-[#F5F5F4] hover:border-[#F5F5F4]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${cw.hex} 50%, ${cw.accentHex} 50%)`,
                      }}
                    />
                    {cw.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="mb-5">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-medium text-[#F5F5F4]">Select US size</span>
              <span className="text-xs text-[#A1A1AA]">{product.fitNote}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {product.sizes.map((size) => {
                const out = product.outOfStockSizes.includes(size);
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError('');
                    }}
                    className={`py-2.5 text-xs font-mono tabular-nums border transition-colors ${
                      out
                        ? 'border-[#26262B] bg-[#0F0F11] text-[#52525B] line-through cursor-not-allowed'
                        : active
                          ? 'border-[#DC2626] bg-[#DC2626] text-white font-medium cursor-pointer'
                          : 'border-[#323238] text-[#F5F5F4] hover:border-[#F5F5F4] cursor-pointer'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            {sizeError ? (
              <p className="mt-2 text-xs text-[#F87171]" role="alert">
                {sizeError}
              </p>
            ) : null}
          </div>

          {/* Materials list */}
          <div className="mb-6 pt-4 border-t border-[#26262B]">
            <div className="text-xs font-medium text-[#F5F5F4] mb-1.5">Construction</div>
            <div className="text-xs text-[#A1A1AA] leading-relaxed">
              {product.materials.join(' · ')}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-auto flex items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 py-3 px-5 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Adding...' : 'Add to bag'}
            </button>
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={isWishlisted}
              className={`h-[46px] px-4 border flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
                isWishlisted
                  ? 'border-[#DC2626] bg-[#DC2626] text-white'
                  : 'border-[#323238] text-[#F5F5F4] hover:border-[#F5F5F4]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">
                {isWishlisted ? 'Saved' : 'Save'}
              </span>
            </button>
          </div>
          <p className="mt-3 text-xs text-[#A1A1AA]">
            Free shipping over ₹8,000 · 30-day wear trial included.
          </p>
        </div>
      </div>
    </div>
  );
}
