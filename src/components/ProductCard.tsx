import { useState } from 'react';
import { Heart, Plus } from 'lucide-react';
import type { ShoeProduct } from '../types';
import { formatShortPrice } from '../lib/format';
import { ShoeImage } from './ShoeImage';

interface ProductCardProps {
  product: ShoeProduct;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenDetail: (product: ShoeProduct, preferredColorway?: string) => void;
  onQuickAdd: (product: ShoeProduct, size: number, colorway: string) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenDetail,
  onQuickAdd,
}: ProductCardProps) {
  const [selectedColorway, setSelectedColorway] = useState(
    product.colorways[0]?.name || ''
  );
  const defaultAvailableSize =
    product.sizes.find((s) => s >= 9 && !product.outOfStockSizes.includes(s)) ||
    product.sizes.find((s) => !product.outOfStockSizes.includes(s)) ||
    9;

  return (
    <article className="group flex flex-col bg-[#141416] border border-[#26262B] transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#DC2626]">
      {/* Studio Image Frame */}
      <div className="relative aspect-[4/3] w-full bg-[#1C1C1F] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetail(product, selectedColorway)}
          aria-label={`View details for ${product.name}`}
          className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#EF4444]"
        >
          <ShoeImage
            src={product.imageUrl}
            alt={`${product.name} in ${selectedColorway}`}
            fallbackTitle={product.name}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute top-3 right-3 w-10 h-10 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EF4444] ${
            isWishlisted
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#0A0A0B]/85 text-[#F5F5F4] hover:bg-[#DC2626] hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-5">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center gap-2 text-xs text-[#A1A1AA] mb-1.5">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{product.weightGrams}g</span>
          {product.badge ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#EF4444] font-medium">{product.badge}</span>
            </>
          ) : null}
        </div>

        {/* Title & Price baseline */}
        <div className="flex items-baseline justify-between gap-4 mb-1.5">
          <h3 className="font-display text-lg font-semibold tracking-tight text-[#F5F5F4]">
            <button
              type="button"
              onClick={() => onOpenDetail(product, selectedColorway)}
              className="text-left hover:text-[#EF4444] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>
          <span className="font-mono text-sm font-medium text-[#F5F5F4] tabular-nums shrink-0">
            {formatShortPrice(product.priceCents)}
          </span>
        </div>

        <p className="text-sm text-[#A1A1AA] leading-relaxed mb-4">
          {product.summary}
        </p>

        {/* Colorway Selector */}
        <div className="flex items-center gap-2.5 mb-5">
          {product.colorways.map((cw) => {
            const active = cw.name === selectedColorway;
            return (
              <button
                key={cw.name}
                type="button"
                onClick={() => setSelectedColorway(cw.name)}
                aria-label={`Select colorway ${cw.name}`}
                aria-pressed={active}
                title={cw.name}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                  active
                    ? 'border-[#F5F5F4] ring-2 ring-[#DC2626] ring-offset-1 ring-offset-[#141416]'
                    : 'border-[#52525B] hover:scale-110'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${cw.hex} 55%, ${cw.accentHex} 55%)`,
                }}
              />
            );
          })}
          <span className="text-xs text-[#A1A1AA] truncate">
            {selectedColorway}
          </span>
        </div>

        {/* Aligned bottom action bar */}
        <div className="mt-auto pt-3 border-t border-[#26262B] flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedColorway)}
            className="flex-1 py-2.5 px-3 text-xs font-medium text-[#F5F5F4] border border-[#323238] hover:border-[#F5F5F4] transition-colors whitespace-nowrap cursor-pointer"
          >
            Select size
          </button>
          <button
            type="button"
            onClick={() =>
              onQuickAdd(product, defaultAvailableSize, selectedColorway)
            }
            aria-label={`Quick add ${product.name} size US ${defaultAvailableSize} to bag`}
            className="py-2.5 px-3.5 text-xs font-medium bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add US {defaultAvailableSize}
          </button>
        </div>
      </div>
    </article>
  );
}
