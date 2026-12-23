import type {
  CartItem,
  CartSummary,
  OrderRecord,
  PaymentMethod,
  ShippingDetails,
  ShoeProduct,
  UserProfile,
} from '../types';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'SoleCraft-Web');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : 'Something went wrong. Please try again.';
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const api = {
  async getProducts(params?: { category?: string; q?: string; sort?: string }) {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'All') {
      qs.set('category', params.category);
    }
    if (params?.q) {
      qs.set('q', params.q);
    }
    if (params?.sort) {
      qs.set('sort', params.sort);
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ products: ShoeProduct[] }>(`/api/products${suffix}`);
  },

  async getMe() {
    return request<{ user: UserProfile | null }>('/api/auth/me');
  },

  async register(payload: { name: string; email: string; password: string }) {
    const res = await request<{ user: UserProfile; token: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    setAuthToken(res.token);
    return res;
  },

  async login(payload: { email: string; password: string }) {
    const res = await request<{ user: UserProfile; token: string }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    setAuthToken(res.token);
    return res;
  },

  async logout() {
    try {
      await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async getWishlist() {
    return request<{ productIds: string[]; items: ShoeProduct[] }>('/api/wishlist');
  },

  async toggleWishlist(productId: string) {
    return request<{ saved: boolean; productIds: string[]; items: ShoeProduct[] }>(
      '/api/wishlist/toggle',
      {
        method: 'POST',
        body: JSON.stringify({ productId }),
      }
    );
  },

  async syncWishlist(productIds: string[]) {
    return request<{ productIds: string[]; items: ShoeProduct[] }>(
      '/api/wishlist/sync',
      {
        method: 'POST',
        body: JSON.stringify({ productIds }),
      }
    );
  },

  async getCart() {
    return request<{ cart: CartSummary }>('/api/cart');
  },

  async addCartItem(payload: {
    productId: string;
    size: number;
    colorway: string;
    quantity?: number;
  }) {
    return request<{ cart: CartSummary }>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCartItem(key: string, quantity: number) {
    return request<{ cart: CartSummary }>(
      `/api/cart/items/${encodeURIComponent(key)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }
    );
  },

  async removeCartItem(key: string) {
    return request<{ cart: CartSummary }>(
      `/api/cart/items/${encodeURIComponent(key)}`,
      {
        method: 'DELETE',
      }
    );
  },

  async syncCart(items: CartItem[]) {
    return request<{ cart: CartSummary }>('/api/cart/sync', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  async getOrders() {
    return request<{ orders: OrderRecord[] }>('/api/orders');
  },

  async placeOrder(payload: {
    shipping: ShippingDetails;
    paymentMethod: PaymentMethod;
  }) {
    return request<{ order: OrderRecord; cart: CartSummary }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
