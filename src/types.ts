export type ShoeCategory = 'Running' | 'Court' | 'Trail' | 'Lifestyle';

export interface ShoeColorway {
  name: string;
  hex: string;
  accentHex: string;
}

export interface ShoeProduct {
  id: string;
  sku: string;
  name: string;
  category: ShoeCategory;
  priceCents: number;
  summary: string;
  description: string;
  imageUrl: string;
  badge?: 'New Release' | 'Limited Run' | 'Low Stock' | 'Best Seller';
  rating: number;
  reviewCount: number;
  weightGrams: number;
  dropMm: number;
  materials: string[];
  fitNote: string;
  sizes: number[];
  outOfStockSizes: number[];
  colorways: ShoeColorway[];
  inStockCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: string;
  size: number;
  colorway: string;
  quantity: number;
  addedAt: string;
}

export interface HydratedCartItem extends CartItem {
  product: ShoeProduct;
  lineTotalCents: number;
}

export interface CartSummary {
  items: HydratedCartItem[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  freeShippingThresholdCents: number;
  taxCents: number;
  totalCents: number;
}

export interface ShippingDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export type PaymentMethod = 'card_demo' | 'cod';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  size: number;
  colorway: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  createdAt: string;
  status: 'Confirmed' | 'Preparing Shipment' | 'Shipped';
  paymentMethod: PaymentMethod;
  shipping: ShippingDetails;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}
