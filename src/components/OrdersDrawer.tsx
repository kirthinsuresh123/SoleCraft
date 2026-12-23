import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { OrderRecord } from '../types';
import { formatOrderDate, formatPrice } from '../lib/format';
import { ShoeImage } from './ShoeImage';

interface OrdersDrawerProps {
  open: boolean;
  orders: OrderRecord[];
  loading: boolean;
  signedIn: boolean;
  onClose: () => void;
  onOpenAuth: () => void;
  onBrowse: () => void;
}

export function OrdersDrawer({
  open,
  orders,
  loading,
  signedIn,
  onClose,
  onOpenAuth,
  onBrowse,
}: OrdersDrawerProps) {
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
      aria-labelledby="orders-drawer-title"
    >
      <aside
        className="w-full max-w-md h-full bg-[#141416] border-l border-[#26262B] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#26262B] flex items-center justify-between">
          <div>
            <h2
              id="orders-drawer-title"
              className="font-display text-xl font-semibold tracking-tight text-[#F5F5F4]"
            >
              Order history
            </h2>
            <p className="text-xs text-[#A1A1AA] tabular-nums">
              {signedIn ? `${orders.length} past orders` : 'Account required'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order history"
            className="w-10 h-10 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!signedIn ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg font-semibold text-[#F5F5F4] mb-1">
                Sign in to view orders
              </p>
              <p className="text-sm text-[#A1A1AA] mb-6">
                Access receipts, shipment status, and past shoe sizes anytime.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-5 py-2.5 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Sign in
              </button>
            </div>
          ) : loading ? (
            <div className="py-12 text-center text-sm text-[#A1A1AA]">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg font-semibold text-[#F5F5F4] mb-1">
                No orders yet
              </p>
              <p className="text-sm text-[#A1A1AA] mb-6">
                Completed orders will appear here with itemized receipts.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
                className="px-5 py-2.5 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Browse collection
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="pb-6 border-b border-[#26262B] space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="font-mono text-sm font-medium text-[#F5F5F4]">
                      {order.orderNumber}
                    </div>
                    <div className="text-xs text-[#A1A1AA]">
                      {formatOrderDate(order.createdAt)} · {order.status}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#F5F5F4] tabular-nums">
                    {formatPrice(order.totalCents)}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.id}-${item.productId}-${idx}`}
                      className="flex items-center gap-3"
                    >
                      <div className="w-14 h-12 bg-[#1C1C1F] shrink-0 overflow-hidden">
                        <ShoeImage
                          src={item.imageUrl}
                          alt={item.name}
                          fallbackTitle={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="font-medium text-[#F5F5F4] truncate">
                          {item.name}
                        </div>
                        <div className="text-[#A1A1AA]">
                          {item.colorway} · US {item.size} · Qty {item.quantity}
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#F5F5F4] tabular-nums shrink-0">
                        {formatPrice(item.lineTotalCents)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-[#A1A1AA]">
                  Ships to {order.shipping.address}, {order.shipping.city}{' '}
                  {order.shipping.postalCode} ·{' '}
                  {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'UPI / Card (Demo)'}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
