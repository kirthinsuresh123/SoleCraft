import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import {
  ALLOWED_SIZES,
  CATALOG,
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  TAX_RATE,
  findProductById,
} from './server/catalog.ts';
import { loadStore, saveStore } from './server/db.ts';
import {
  SESSION_TTL_MS,
  attachAuth,
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  requireAuth,
  requireCsrfForMutations,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import type {
  CartItem,
  CartSummary,
  HydratedCartItem,
  OrderItem,
  OrderRecord,
  PaymentMethod,
  ShippingDetails,
  ShoeCategory,
} from './src/types.ts';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(requireCsrfForMutations);
app.use(attachAuth);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CATEGORIES = new Set<string>(['Running', 'Court', 'Trail', 'Lifestyle']);

function buildCartKey(productId: string, size: number, colorway: string): string {
  return `${productId}__${size}__${colorway.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function hydrateCart(items: CartItem[]): CartSummary {
  const hydrated: HydratedCartItem[] = [];
  for (const item of items) {
    const product = findProductById(item.productId);
    if (!product) {
      continue;
    }
    const lineTotalCents = product.priceCents * item.quantity;
    hydrated.push({
      ...item,
      product,
      lineTotalCents,
    });
  }
  const itemCount = hydrated.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalCents = hydrated.reduce((sum, i) => sum + i.lineTotalCents, 0);
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  return {
    items: hydrated,
    itemCount,
    subtotalCents,
    shippingCents,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    taxCents,
    totalCents,
  };
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().toLowerCase().slice(0, 120);
}

function normalizeString(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().slice(0, maxLen);
}

function issueSession(userId: string): string {
  const store = loadStore();
  const rawToken = createSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  store.sessions = store.sessions.filter((s) => Date.parse(s.expiresAt) > now.getTime());
  store.sessions.push({
    tokenHash,
    userId,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });
  saveStore(store);
  return rawToken;
}

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Product Catalog API
app.get('/api/products', (req, res) => {
  const categoryParam = typeof req.query.category === 'string' ? req.query.category : '';
  const searchParam = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0, 80) : '';
  const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

  let list = [...CATALOG];

  if (categoryParam && categoryParam !== 'All' && VALID_CATEGORIES.has(categoryParam)) {
    const cat = categoryParam as ShoeCategory;
    list = list.filter((p) => p.category === cat);
  }

  if (searchParam) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(searchParam) ||
        p.category.toLowerCase().includes(searchParam) ||
        p.summary.toLowerCase().includes(searchParam) ||
        p.colorways.some((c) => c.name.toLowerCase().includes(searchParam))
    );
  }

  switch (sortParam) {
    case 'price_asc':
      list.sort((a, b) => a.priceCents - b.priceCents);
      break;
    case 'price_desc':
      list.sort((a, b) => b.priceCents - a.priceCents);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    default:
      break;
  }

  res.json({ products: list });
});

app.get('/api/products/:id', (req, res) => {
  const product = findProductById(String(req.params.id || '').slice(0, 64));
  if (!product) {
    res.status(404).json({ error: 'Shoe not found.' });
    return;
  }
  res.json({ product });
});

// Auth API
app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
  if (!req.authUser) {
    res.json({ user: null });
    return;
  }
  res.json({ user: req.authUser });
});

app.post('/api/auth/register', async (req: AuthenticatedRequest, res) => {
  try {
    const name = normalizeString(req.body?.name, 80);
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const store = loadStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const userId = `usr_${crypto.randomBytes(8).toString('hex')}`;
    const createdAt = new Date().toISOString();

    store.users.push({
      id: userId,
      name,
      email,
      passwordHash,
      createdAt,
    });
    store.wishlists[userId] = [];
    store.carts[userId] = [];
    saveStore(store);

    const token = issueSession(userId);
    res.append('Set-Cookie', buildSessionCookie(token));
    res.status(201).json({
      user: { id: userId, name, email, createdAt },
      token,
    });
  } catch {
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

app.post('/api/auth/login', async (req: AuthenticatedRequest, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || password.length === 0) {
      res.status(400).json({ error: 'Please enter your email and password.' });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.email === email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = issueSession(user.id);
    res.append('Set-Cookie', buildSessionCookie(token));
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch {
    res.status(500).json({ error: 'Sign-in failed. Please try again.' });
  }
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
  if (req.authTokenHash) {
    const store = loadStore();
    store.sessions = store.sessions.filter((s) => s.tokenHash !== req.authTokenHash);
    saveStore(store);
  }
  res.append('Set-Cookie', buildClearSessionCookie());
  res.json({ ok: true });
});

// Wishlist API (Auth required)
app.get('/api/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const store = loadStore();
  const ids = (store.wishlists[userId] || []).filter((id) => Boolean(findProductById(id)));
  const items = ids.map((id) => findProductById(id)!);
  res.json({ productIds: ids, items });
});

app.post('/api/wishlist/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const productId = normalizeString(req.body?.productId, 64);
  if (!findProductById(productId)) {
    res.status(404).json({ error: 'Shoe not found.' });
    return;
  }
  const store = loadStore();
  const current = new Set(store.wishlists[userId] || []);
  let saved = false;
  if (current.has(productId)) {
    current.delete(productId);
  } else {
    current.add(productId);
    saved = true;
  }
  const updatedIds = Array.from(current);
  store.wishlists[userId] = updatedIds;
  saveStore(store);

  res.json({
    saved,
    productIds: updatedIds,
    items: updatedIds.map((id) => findProductById(id)!).filter(Boolean),
  });
});

app.post('/api/wishlist/sync', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const incoming = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
  const store = loadStore();
  const merged = new Set(store.wishlists[userId] || []);
  for (const rawId of incoming.slice(0, 30)) {
    if (typeof rawId === 'string' && findProductById(rawId)) {
      merged.add(rawId);
    }
  }
  const updatedIds = Array.from(merged);
  store.wishlists[userId] = updatedIds;
  saveStore(store);
  res.json({
    productIds: updatedIds,
    items: updatedIds.map((id) => findProductById(id)!).filter(Boolean),
  });
});

// Cart API (Auth required)
app.get('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const store = loadStore();
  const items = store.carts[userId] || [];
  res.json({ cart: hydrateCart(items) });
});

app.post('/api/cart/items', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const productId = normalizeString(req.body?.productId, 64);
  const size = Number(req.body?.size);
  const colorwayInput = normalizeString(req.body?.colorway, 64);
  const qtyInput = Number(req.body?.quantity ?? 1);

  const product = findProductById(productId);
  if (!product) {
    res.status(404).json({ error: 'Shoe not found.' });
    return;
  }
  if (!ALLOWED_SIZES.includes(size) || product.outOfStockSizes.includes(size)) {
    res.status(400).json({ error: 'Selected size is unavailable.' });
    return;
  }
  const colorwayObj =
    product.colorways.find((c) => c.name === colorwayInput) || product.colorways[0];
  const quantity = Number.isInteger(qtyInput) && qtyInput >= 1 && qtyInput <= 10 ? qtyInput : 1;

  const key = buildCartKey(product.id, size, colorwayObj.name);
  const store = loadStore();
  const list = [...(store.carts[userId] || [])];
  const existing = list.find((i) => i.key === key);
  if (existing) {
    existing.quantity = Math.min(10, existing.quantity + quantity);
  } else {
    list.push({
      key,
      productId: product.id,
      size,
      colorway: colorwayObj.name,
      quantity,
      addedAt: new Date().toISOString(),
    });
  }
  store.carts[userId] = list;
  saveStore(store);

  res.status(201).json({ cart: hydrateCart(list) });
});

app.patch('/api/cart/items/:key', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const key = normalizeString(req.params.key, 160);
  const quantity = Number(req.body?.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 10) {
    res.status(400).json({ error: 'Quantity must be between 0 and 10.' });
    return;
  }

  const store = loadStore();
  const list = [...(store.carts[userId] || [])];
  const idx = list.findIndex((i) => i.key === key);
  if (idx === -1) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  if (quantity === 0) {
    list.splice(idx, 1);
  } else {
    list[idx] = { ...list[idx], quantity };
  }
  store.carts[userId] = list;
  saveStore(store);

  res.json({ cart: hydrateCart(list) });
});

app.delete('/api/cart/items/:key', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const key = normalizeString(req.params.key, 160);
  const store = loadStore();
  const list = (store.carts[userId] || []).filter((i) => i.key !== key);
  store.carts[userId] = list;
  saveStore(store);
  res.json({ cart: hydrateCart(list) });
});

app.post('/api/cart/sync', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const incoming = Array.isArray(req.body?.items) ? req.body.items : [];
  const store = loadStore();
  const list = [...(store.carts[userId] || [])];

  for (const raw of incoming.slice(0, 20)) {
    if (!raw || typeof raw !== 'object') {
      continue;
    }
    const productId = normalizeString(raw.productId, 64);
    const size = Number(raw.size);
    const qty = Number(raw.quantity);
    const product = findProductById(productId);
    if (!product || !ALLOWED_SIZES.includes(size) || product.outOfStockSizes.includes(size)) {
      continue;
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      continue;
    }
    const colorwayName = normalizeString(raw.colorway, 64);
    const colorwayObj =
      product.colorways.find((c) => c.name === colorwayName) || product.colorways[0];
    const key = buildCartKey(product.id, size, colorwayObj.name);
    const existing = list.find((i) => i.key === key);
    if (existing) {
      existing.quantity = Math.min(10, Math.max(existing.quantity, qty));
    } else {
      list.push({
        key,
        productId: product.id,
        size,
        colorway: colorwayObj.name,
        quantity: qty,
        addedAt: new Date().toISOString(),
      });
    }
  }

  store.carts[userId] = list;
  saveStore(store);
  res.json({ cart: hydrateCart(list) });
});

// Orders API (Auth required)
app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const store = loadStore();
  const orders = store.orders
    .filter((o) => o.userId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  res.json({ orders });
});

app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.id;
  const shippingRaw = req.body?.shipping;
  const paymentRaw = req.body?.paymentMethod;

  const shipping: ShippingDetails = {
    fullName: normalizeString(shippingRaw?.fullName, 100),
    phone: normalizeString(shippingRaw?.phone, 30),
    address: normalizeString(shippingRaw?.address, 180),
    city: normalizeString(shippingRaw?.city, 80),
    postalCode: normalizeString(shippingRaw?.postalCode, 20),
  };

  if (
    shipping.fullName.length < 2 ||
    shipping.phone.length < 6 ||
    shipping.address.length < 5 ||
    shipping.city.length < 2 ||
    shipping.postalCode.length < 3
  ) {
    res.status(400).json({ error: 'Please complete all shipping fields.' });
    return;
  }

  const paymentMethod: PaymentMethod = paymentRaw === 'cod' ? 'cod' : 'card_demo';

  const store = loadStore();
  const cartItems = store.carts[userId] || [];
  const summary = hydrateCart(cartItems);
  if (summary.items.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  const orderItems: OrderItem[] = summary.items.map((item) => ({
    productId: item.product.id,
    sku: item.product.sku,
    name: item.product.name,
    imageUrl: item.product.imageUrl,
    size: item.size,
    colorway: item.colorway,
    quantity: item.quantity,
    unitPriceCents: item.product.priceCents,
    lineTotalCents: item.lineTotalCents,
  }));

  store.orderSeq += 1;
  const order: OrderRecord = {
    id: `ord_${crypto.randomBytes(6).toString('hex')}`,
    orderNumber: `SC-${store.orderSeq}`,
    userId,
    createdAt: new Date().toISOString(),
    status: 'Confirmed',
    paymentMethod,
    shipping,
    items: orderItems,
    subtotalCents: summary.subtotalCents,
    shippingCents: summary.shippingCents,
    taxCents: summary.taxCents,
    totalCents: summary.totalCents,
  };

  store.orders.push(order);
  store.carts[userId] = [];
  saveStore(store);

  res.status(201).json({ order, cart: hydrateCart([]) });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SoleCraft server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
