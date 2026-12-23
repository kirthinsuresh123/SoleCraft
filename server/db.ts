import fs from 'node:fs';
import path from 'node:path';
import type { CartItem, OrderRecord } from '../src/types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoreSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  wishlists: Record<string, string[]>;
  carts: Record<string, CartItem[]>;
  orders: OrderRecord[];
  orderSeq: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

function createEmptyStore(): StoreSchema {
  return {
    users: [],
    sessions: [],
    wishlists: {},
    carts: {},
    orders: [],
    orderSeq: 1041,
  };
}

let cachedStore: StoreSchema | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): StoreSchema {
  if (cachedStore) {
    return cachedStore;
  }
  ensureDir();
  if (!fs.existsSync(STORE_PATH)) {
    const empty = createEmptyStore();
    saveStore(empty);
    cachedStore = empty;
    return empty;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    const now = Date.now();
    const store: StoreSchema = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions)
        ? parsed.sessions.filter((s) => Date.parse(s.expiresAt) > now)
        : [],
      wishlists:
        parsed.wishlists && typeof parsed.wishlists === 'object'
          ? parsed.wishlists
          : {},
      carts:
        parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      orderSeq: typeof parsed.orderSeq === 'number' ? parsed.orderSeq : 1041,
    };
    cachedStore = store;
    return store;
  } catch {
    const fallback = createEmptyStore();
    saveStore(fallback);
    cachedStore = fallback;
    return fallback;
  }
}

export function saveStore(store: StoreSchema): void {
  ensureDir();
  cachedStore = store;
  const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tmpPath, STORE_PATH);
}
