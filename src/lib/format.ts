import type { CartItem, CartSummary, HydratedCartItem, ShoeProduct } from '../types';

export const FREE_SHIPPING_THRESHOLD_CENTS = 800000; // ₹8,000
export const FLAT_SHIPPING_CENTS = 29900; // ₹299
export const TAX_RATE = 0.12; // 12% GST

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatPrice(paise: number): string {
  return inrFormatter.format(paise / 100);
}

export function formatShortPrice(paise: number): string {
  if (paise % 100 === 0) {
    return inrWholeFormatter.format(paise / 100);
  }
  return inrFormatter.format(paise / 100);
}

export function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function buildGuestCartSummary(
  items: CartItem[],
  products: ShoeProduct[]
): CartSummary {
  const byId = new Map(products.map((p) => [p.id, p]));
  const hydrated: HydratedCartItem[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) {
      continue;
    }
    hydrated.push({
      ...item,
      product,
      lineTotalCents: product.priceCents * item.quantity,
    });
  }
  const itemCount = hydrated.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = hydrated.reduce((sum, i) => sum + i.lineTotalCents, 0);
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  return {
    items: hydrated,
    itemCount,
    subtotalCents,
    shippingCents,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    taxCents,
    totalCents: subtotalCents + shippingCents + taxCents,
  };
}
