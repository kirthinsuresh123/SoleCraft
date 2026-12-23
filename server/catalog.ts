import type { ShoeProduct } from '../src/types.ts';

export const FREE_SHIPPING_THRESHOLD_CENTS = 800000; // ₹8,000
export const FLAT_SHIPPING_CENTS = 29900; // ₹299
export const TAX_RATE = 0.12; // 12% GST
export const ALLOWED_SIZES = [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 13];

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_footwear_campaign_1798033926706.jpg';

export const CATALOG: ShoeProduct[] = [
  {
    id: 'apex-carbon-01',
    sku: 'SC-RUN-01',
    name: 'Apex Carbon 01',
    category: 'Running',
    priceCents: 1499900,
    summary: 'Dual-density road trainer with sculpted cobalt heel clip.',
    description:
      'Engineered for fast daily mileage and race-day tempo blocks. A breathable mono-knit upper pairs with a full-length rebound midsole and molded heel stabilizer for locked-in transitions on wet or dry pavement.',
    imageUrl: HERO_IMAGE_URL,
    badge: 'New Release',
    rating: 4.9,
    reviewCount: 142,
    weightGrams: 248,
    dropMm: 8,
    materials: ['Recycled open-weave knit', 'Suede mudguard', 'Dual-density EVA foam', 'Carbon heel clip'],
    fitNote: 'True to size with a medium forefoot.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [13],
    colorways: [
      { name: 'Chalk / Cobalt', hex: '#EBEBE7', accentHex: '#1E40AF' },
      { name: 'Slate / Chalk', hex: '#64748B', accentHex: '#111315' },
    ],
    inStockCount: 19,
  },
  {
    id: 'velocity-knit-pro',
    sku: 'SC-RUN-02',
    name: 'Velocity Knit Pro',
    category: 'Running',
    priceCents: 1249900,
    summary: 'Featherweight distance shoe built for high-cadence miles.',
    description:
      'A seamless circular-knit upper eliminates hot spots across long runs while a responsive nitrogen-infused midsole softens impact from mile one through recovery jogs.',
    imageUrl: '/src/assets/images/shoe_velocity_runner_1798033926774.jpg',
    badge: 'Best Seller',
    rating: 4.8,
    reviewCount: 218,
    weightGrams: 224,
    dropMm: 6,
    materials: ['Seamless circular knit', 'TPU heel counter', 'Nitrogen-infused midsole', 'High-abrasion rubber'],
    fitNote: 'Snug athletic fit; half-size up for wide feet.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [],
    colorways: [
      { name: 'Ice / Cobalt', hex: '#E5E7EB', accentHex: '#1D4ED8' },
      { name: 'Chalk / Graphite', hex: '#F3F4F6', accentHex: '#334155' },
    ],
    inStockCount: 31,
  },
  {
    id: 'alder-court-low',
    sku: 'SC-CRT-01',
    name: 'Alder Court Low',
    category: 'Court',
    priceCents: 999900,
    summary: 'Full-grain leather low-top on a stitched gum cupsole.',
    description:
      'A clean everyday court silhouette crafted from supple Italian full-grain leather with brushed gray suede reinforcements and a flexible natural rubber gum outsole that breaks in effortlessly.',
    imageUrl: '/src/assets/images/shoe_metro_court_1798033926931.jpg',
    badge: 'Best Seller',
    rating: 4.9,
    reviewCount: 304,
    weightGrams: 340,
    dropMm: 4,
    materials: ['Full-grain calfskin', 'Cool gray suede toe cap', 'Leather collar lining', 'Natural gum rubber'],
    fitNote: 'True to size. Relaxed standard width.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [7.5],
    colorways: [
      { name: 'Chalk / Gum', hex: '#F2F1EC', accentHex: '#9E7852' },
      { name: 'Chalk / Slate', hex: '#ECECE8', accentHex: '#6B7280' },
    ],
    inStockCount: 24,
  },
  {
    id: 'cairn-ridge-gtx',
    sku: 'SC-TRL-01',
    name: 'Cairn Ridge GTX',
    category: 'Trail',
    priceCents: 1599900,
    summary: 'Weather-sealed ripstop trail runner with 4.5mm lugs.',
    description:
      'Built for technical ridge lines and damp forest switchbacks. Abrasion-resistant ripstop mesh, a welded matte protective rand, and multi-directional rubber lugs keep footing predictable off-road.',
    imageUrl: '/src/assets/images/shoe_ridge_trail_1798033928847.jpg',
    badge: 'Limited Run',
    rating: 4.9,
    reviewCount: 89,
    weightGrams: 312,
    dropMm: 6,
    materials: ['Water-repellent ripstop', 'Welded TPU rand', 'Rock-plate shield', '4.5mm lugged outsole'],
    fitNote: 'True to size with protective toe room.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [11.5],
    colorways: [
      { name: 'Charcoal Olive', hex: '#414742', accentHex: '#1E3A8A' },
      { name: 'Obsidian', hex: '#1F2326', accentHex: '#475569' },
    ],
    inStockCount: 11,
  },
  {
    id: 'kino-knit-slip',
    sku: 'SC-LFS-01',
    name: 'Kino Knit Slip',
    category: 'Lifestyle',
    priceCents: 799900,
    summary: 'Minimalist laceless heather knit with contoured cushion.',
    description:
      'Designed for travel days, studio hours, and unhurried commutes. A single-piece breathable heather knit upper glides on effortlessly over an airy sculpted off-white sole unit.',
    imageUrl: '/src/assets/images/shoe_atelier_loft_1798033929497.jpg',
    rating: 4.7,
    reviewCount: 176,
    weightGrams: 215,
    dropMm: 5,
    materials: ['Heather stretch knit', 'Pull-tab webbing', 'Molded memory footbed', 'Lightweight EVA sole'],
    fitNote: 'True to size; adapts smoothly without socks.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [],
    colorways: [
      { name: 'Heather Stone', hex: '#8F9296', accentHex: '#E5E5E0' },
      { name: 'Ash / Charcoal', hex: '#52565C', accentHex: '#D6D6D2' },
    ],
    inStockCount: 42,
  },
  {
    id: 'verve-high-og',
    sku: 'SC-CRT-02',
    name: 'Verve High OG',
    category: 'Court',
    priceCents: 1349900,
    summary: 'Architectural leather high-top with cobalt suede heel.',
    description:
      'Inspired by 1980s hardwood proportions and stripped back to crisp panels. Soft tumbled bone leather pairs with a padded dark slate collar and a bold cobalt suede heel wrap.',
    imageUrl: '/src/assets/images/shoe_verve_high_1798033928409.jpg',
    badge: 'Low Stock',
    rating: 4.8,
    reviewCount: 95,
    weightGrams: 418,
    dropMm: 4,
    materials: ['Tumbled bone leather', 'Padded slate collar', 'Cobalt suede heel wrap', 'Stitched cupsole'],
    fitNote: 'True to size with structured ankle support.',
    sizes: ALLOWED_SIZES,
    outOfStockSizes: [8, 13],
    colorways: [
      { name: 'Bone / Cobalt', hex: '#ECE9E1', accentHex: '#1E3A8A' },
      { name: 'Bone / Slate', hex: '#E6E4DD', accentHex: '#334155' },
    ],
    inStockCount: 7,
  },
];

export function findProductById(productId: string): ShoeProduct | undefined {
  return CATALOG.find((item) => item.id === productId);
}
