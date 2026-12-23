import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import type {
  CartSummary,
  OrderRecord,
  PaymentMethod,
  ShippingDetails,
  UserProfile,
} from '../types';
import { formatPrice } from '../lib/format';
import { api, ApiError } from '../lib/api';
import { ShoeImage } from './ShoeImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartSummary;
  user: UserProfile | null;
  onClose: () => void;
  onUpdateQty: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onRequireAuth: (reason: string) => void;
  onOrderPlaced: (order: OrderRecord, updatedCart: CartSummary) => void;
  onBrowse: () => void;
}

export function CartDrawer({
  open,
  cart,
  user,
  onClose,
  onUpdateQty,
  onRemove,
  onRequireAuth,
  onOrderPlaced,
  onBrowse,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [shipping, setShipping] = useState<ShippingDetails>({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card_demo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (open && step === 'confirmed' && cart.itemCount > 0) {
      setStep('bag');
    }
    if (user && !shipping.fullName) {
      setShipping((prev) => ({ ...prev, fullName: user.name }));
    }
  }, [open, user, cart.itemCount, step, shipping.fullName]);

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

  const remainingForFreeShipping = Math.max(
    0,
    cart.freeShippingThresholdCents - cart.subtotalCents
  );
  const shippingProgress = Math.min(
    100,
    cart.freeShippingThresholdCents > 0
      ? (cart.subtotalCents / cart.freeShippingThresholdCents) * 100
      : 100
  );

  const handleProceedCheckout = () => {
    if (!user) {
      onRequireAuth('Sign in or create an account to complete your order.');
      return;
    }
    setError('');
    setStep('checkout');
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.placeOrder({ shipping, paymentMethod });
      setConfirmedOrder(res.order);
      onOrderPlaced(res.order, res.cart);
      setStep('confirmed');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not place your order. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('bag');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-[2px]"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <aside
        className="w-full max-w-md h-full bg-[#141416] border-l border-[#26262B] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#26262B] flex items-center justify-between">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-xl font-semibold tracking-tight text-[#F5F5F4]"
            >
              {step === 'bag'
                ? 'Shopping bag'
                : step === 'checkout'
                  ? 'Checkout'
                  : 'Order confirmed'}
            </h2>
            <p className="text-xs text-[#A1A1AA] tabular-nums">
              {step === 'confirmed' && confirmedOrder
                ? `${confirmedOrder.orderNumber} · Preparing shipment`
                : `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center text-[#A1A1AA] hover:text-[#F5F5F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Bag */}
        {step === 'bag' ? (
          <>
            {cart.items.length > 0 ? (
              <div className="px-6 py-3 bg-[#0A0A0B] border-b border-[#26262B]">
                <div className="text-xs text-[#D4D4D8] mb-1.5 tabular-nums">
                  {remainingForFreeShipping === 0
                    ? 'You qualify for complimentary standard shipping.'
                    : `Add ${formatPrice(remainingForFreeShipping)} more for free shipping.`}
                </div>
                <div className="w-full h-1 bg-[#26262B] overflow-hidden">
                  <div
                    className="h-full bg-[#DC2626] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.items.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-display text-lg font-semibold text-[#F5F5F4] mb-1">
                    Your bag is empty
                  </p>
                  <p className="text-sm text-[#A1A1AA] mb-6">
                    Browse our latest silhouettes and choose your size to add a pair.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetAndClose();
                      onBrowse();
                    }}
                    className="px-5 py-2.5 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
                  >
                    Shop collection
                  </button>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-4 pb-5 border-b border-[#26262B]"
                  >
                    <div className="w-24 h-20 bg-[#1C1C1F] shrink-0 overflow-hidden">
                      <ShoeImage
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        fallbackTitle={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-[#F5F5F4] truncate">
                          {item.product.name}
                        </h3>
                        <span className="font-mono text-sm font-medium text-[#F5F5F4] tabular-nums shrink-0">
                          {formatPrice(item.lineTotalCents)}
                        </span>
                      </div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5 mb-3">
                        {item.colorway} · US {item.size}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#323238]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                            aria-label={`Decrease quantity of ${item.product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#F5F5F4] hover:bg-[#1C1C1F] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs tabular-nums text-[#F5F5F4]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= 10}
                            onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                            aria-label={`Increase quantity of ${item.product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#F5F5F4] hover:bg-[#1C1C1F] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label={`Remove ${item.product.name} from bag`}
                          className="p-1.5 text-[#A1A1AA] hover:text-[#EF4444] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.items.length > 0 ? (
              <div className="px-6 py-5 border-t border-[#26262B] bg-[#0A0A0B] space-y-2.5">
                <div className="flex justify-between text-xs text-[#A1A1AA]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#F5F5F4]">
                    {formatPrice(cart.subtotalCents)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#A1A1AA]">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums text-[#F5F5F4]">
                    {cart.shippingCents === 0 ? 'Free' : formatPrice(cart.shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#A1A1AA]">
                  <span>Estimated GST (12%)</span>
                  <span className="font-mono tabular-nums text-[#F5F5F4]">
                    {formatPrice(cart.taxCents)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#F5F5F4] pt-2 border-t border-[#26262B]">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {formatPrice(cart.totalCents)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleProceedCheckout}
                  className="w-full mt-2 py-3 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
                >
                  {user ? 'Proceed to checkout' : 'Sign in to checkout'}
                </button>
              </div>
            ) : null}
          </>
        ) : null}

        {/* Step 2: Checkout */}
        {step === 'checkout' ? (
          <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="text-xs font-medium text-[#EF4444] hover:underline cursor-pointer"
              >
                ← Back to bag
              </button>

              <div>
                <label htmlFor="ship-name" className="block text-xs font-medium text-[#F5F5F4] mb-1">
                  Full name
                </label>
                <input
                  id="ship-name"
                  required
                  value={shipping.fullName}
                  onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] focus:outline-none focus:border-[#EF4444]"
                />
              </div>

              <div>
                <label htmlFor="ship-phone" className="block text-xs font-medium text-[#F5F5F4] mb-1">
                  Phone number
                </label>
                <input
                  id="ship-phone"
                  type="tel"
                  required
                  value={shipping.phone}
                  onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
                />
              </div>

              <div>
                <label htmlFor="ship-address" className="block text-xs font-medium text-[#F5F5F4] mb-1">
                  Street address
                </label>
                <input
                  id="ship-address"
                  required
                  value={shipping.address}
                  onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                  placeholder="42 Indiranagar 100 Feet Road"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ship-city" className="block text-xs font-medium text-[#F5F5F4] mb-1">
                    City
                  </label>
                  <input
                    id="ship-city"
                    required
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    placeholder="Bengaluru"
                    className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
                  />
                </div>
                <div>
                  <label htmlFor="ship-postal" className="block text-xs font-medium text-[#F5F5F4] mb-1">
                    PIN code
                  </label>
                  <input
                    id="ship-postal"
                    required
                    value={shipping.postalCode}
                    onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                    placeholder="560038"
                    className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#323238] text-[#F5F5F4] placeholder:text-[#71717A] focus:outline-none focus:border-[#EF4444]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <div className="text-xs font-medium text-[#F5F5F4] mb-2">
                  Payment method
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border border-[#323238] cursor-pointer hover:border-[#F5F5F4]">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'card_demo'}
                      onChange={() => setPaymentMethod('card_demo')}
                      className="accent-[#DC2626]"
                    />
                    <span className="text-xs text-[#F5F5F4]">
                      Pay with UPI / Card (Demo order · no charge)
                    </span>
                  </label>
                  <label className="flex items-center gap-3 p-3 border border-[#323238] cursor-pointer hover:border-[#F5F5F4]">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-[#DC2626]"
                    />
                    <span className="text-xs text-[#F5F5F4]">
                      Cash on delivery
                    </span>
                  </label>
                </div>
              </div>

              {error ? (
                <p className="text-xs text-[#FCA5A5] bg-[#450A0A]/60 border border-[#991B1B] px-3 py-2" role="alert">
                  {error}
                </p>
              ) : null}
            </div>

            <div className="px-6 py-5 border-t border-[#26262B] bg-[#0A0A0B] space-y-2">
              <div className="flex justify-between text-sm font-semibold text-[#F5F5F4]">
                <span>Order total</span>
                <span className="font-mono tabular-nums">
                  {formatPrice(cart.totalCents)}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Placing order...' : 'Place order'}
              </button>
            </div>
          </form>
        ) : null}

        {/* Step 3: Confirmation */}
        {step === 'confirmed' && confirmedOrder ? (
          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="flex items-start gap-3 mb-6">
              <CheckCircle2 className="w-6 h-6 text-[#EF4444] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#F5F5F4]">
                  Order {confirmedOrder.orderNumber} Confirmed
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Preparing shipment for {confirmedOrder.shipping.fullName} ·{' '}
                  {confirmedOrder.shipping.city}
                </p>
              </div>
            </div>

            <div className="border-t border-[#26262B] pt-4 space-y-3 mb-6">
              {confirmedOrder.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.size}-${idx}`}
                  className="flex items-center justify-between text-xs gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#F5F5F4] truncate">
                      {item.name} × {item.quantity}
                    </div>
                    <div className="text-[#A1A1AA]">
                      {item.colorway} · US {item.size}
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-[#F5F5F4] shrink-0">
                    {formatPrice(item.lineTotalCents)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#26262B] pt-4 space-y-1.5 text-xs text-[#A1A1AA] mb-8">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#F5F5F4]">
                  {formatPrice(confirmedOrder.subtotalCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#F5F5F4]">
                  {confirmedOrder.shippingCents === 0
                    ? 'Free'
                    : formatPrice(confirmedOrder.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST (12%)</span>
                <span className="font-mono tabular-nums text-[#F5F5F4]">
                  {formatPrice(confirmedOrder.taxCents)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#F5F5F4] pt-2">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatPrice(confirmedOrder.totalCents)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-3 bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors cursor-pointer"
            >
              Continue shopping
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
