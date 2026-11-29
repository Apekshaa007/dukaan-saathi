import { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ShoppingBag,
  IndianRupee,
  QrCode,
  BookOpen,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useShop } from '../context/useShop';

export default function SalesPage() {
  const { products, customers, addSale } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [paymentMode, setPaymentMode] = useState('Cash'); // 'Cash' | 'UPI' | 'Udhaar'
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [saleSuccessMessage, setSaleSuccessMessage] = useState(null);
  const [saleErrorMessage, setSaleErrorMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Categories
  const categories = ['All', 'Grains & Flour', 'Oils & Ghee', 'Spices & Salt', 'Beverages & Snacks', 'Pulses & Dal'];

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.engName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === 'All' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Cart operations
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
      );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => setCart([]);

  // Totals
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const totalItemCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Submit sale
  const handleCompleteSale = async () => {
    if (cart.length === 0 || isSubmitting) return;

    if (paymentMode === 'Udhaar' && !selectedCustomerId) {
      setSaleErrorMessage('Please select a customer for the credit sale');
      return;
    }

    setIsSubmitting(true);
    setSaleErrorMessage(null);

    const customerObj = customers.find((c) => c.id === selectedCustomerId);

    try {
      const newTx = await addSale({
        items: cart,
        paymentMode,
        customerName: customerObj ? customerObj.name : null,
        customerId: selectedCustomerId || null,
      });

      setSaleSuccessMessage({
        amount: newTx?.amount ?? cartTotal,
        mode: paymentMode,
        customer: newTx?.customer || (customerObj ? customerObj.name : (paymentMode === 'Udhaar' ? 'Credit Customer' : 'Cash Customer')),
        itemCount: totalItemCount,
      });

      // Clear the cart and selected customer only after successful completion
      clearCart();
      setSelectedCustomerId('');

      setTimeout(() => {
        setSaleSuccessMessage(null);
      }, 4500);
    } catch (err) {
      console.error('Failed to complete sale:', err);
      setSaleErrorMessage(err?.message || 'Failed to complete sale. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-ink)] flex items-center gap-2">
            <span>Kirana Billing Counter</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--color-forest-surface)] text-[var(--color-forest)] font-bold">
              Sales Desk
            </span>
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Select items, choose Cash / UPI / Credit, and complete the bill instantly
          </p>
        </div>

        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs text-rose-600 hover:text-rose-700 font-bold self-start sm:self-auto cursor-pointer"
          >
            Clear Cart
          </button>
        )}
      </div>

      {/* Success Banner */}
      {saleSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">
                Sale recorded successfully! (₹{saleSuccessMessage.amount.toLocaleString('en-IN')})
              </p>
              <p className="text-xs text-emerald-800">
                Payment: {saleSuccessMessage.mode === 'UPI' ? 'UPI' : saleSuccessMessage.mode === 'Cash' ? 'Cash' : 'Credit'} • {saleSuccessMessage.itemCount} items • {saleSuccessMessage.customer}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSaleSuccessMessage(null)}
            className="text-xs text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Banner */}
      {saleErrorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">
                Unable to complete sale
              </p>
              <p className="text-xs text-rose-800">
                {saleErrorMessage}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSaleErrorMessage(null)}
            className="text-xs text-rose-700 hover:text-rose-900 font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Products List (Left) + Cart & Billing Summary (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Products Section */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
            <input
              type="text"
              placeholder="Search items (e.g. Atta, Sugar, Oil, Maggi)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm text-[var(--color-ink)] shadow-2xs font-medium"
            />
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`text-xs px-3.5 py-2 rounded-xl whitespace-nowrap font-bold transition-colors min-h-[36px] cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[var(--color-forest)] text-white shadow-xs'
                    : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)] hover:bg-stone-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Product Items List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProducts.map((product) => {
              const inCart = cart.find((i) => i.id === product.id);
              const isLowStock = product.stock <= product.minStock;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl p-4 border border-[var(--color-border-subtle)] hover:border-emerald-200 shadow-2xs flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-sm text-[var(--color-ink)] leading-snug">
                        {product.name}
                      </h4>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--color-ivory-muted)] text-[var(--color-ink-muted)] font-bold shrink-0">
                        {product.unit}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--color-ink-subtle)] mt-0.5">
                      {product.engName}
                    </p>
                  </div>

                  <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="text-lg font-bold text-[var(--color-forest)]">
                        ₹{product.price}
                      </span>
                      <div className="text-[10px] flex items-center gap-1 font-semibold">
                        <span className={isLowStock ? 'text-amber-700 font-bold' : 'text-stone-500'}>
                          Stock: {product.stock} {isLowStock ? '(Low Stock)' : ''}
                        </span>
                      </div>
                    </div>

                    {inCart ? (
                      <div className="flex items-center gap-1.5 bg-[var(--color-forest-surface)] rounded-xl p-1 border border-emerald-200">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, -1)}
                          className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-[var(--color-forest)] shadow-2xs hover:bg-emerald-50 active:scale-95 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-bold text-sm text-[var(--color-forest)]">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          className="w-7 h-7 rounded-lg bg-[var(--color-forest)] flex items-center justify-center text-white shadow-2xs hover:bg-[var(--color-forest-dark)] active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] active:scale-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer transition-transform"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Current Cart & Checkout (Right Column) */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-[var(--color-border-subtle)] p-5 shadow-xs sticky top-22 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border-subtle)]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[var(--color-forest)]" />
                <h3 className="font-bold text-base text-[var(--color-ink)]">
                  Bill Summary
                </h3>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--color-ivory-muted)] font-bold text-[var(--color-ink)]">
                {totalItemCount} items
              </span>
            </div>

            {/* Cart Items List */}
            {cart.length === 0 ? (
              <div className="py-8 text-center text-[var(--color-ink-muted)]">
                <div className="w-12 h-12 rounded-full bg-[var(--color-ivory-muted)] mx-auto flex items-center justify-center mb-2 text-stone-400">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold">Your cart is empty</p>
                <p className="text-xs mt-0.5 text-[var(--color-ink-subtle)]">
                  Click "+ Add" on items to build your bill
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs text-[var(--color-ink)] truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[var(--color-ink-muted)]">
                        ₹{item.price} × {item.quantity} = ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded-md bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded-md bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="w-6 h-6 rounded-md hover:bg-rose-50 flex items-center justify-center text-rose-600 ml-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="pt-2 border-t border-[var(--color-border-subtle)] space-y-2">
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block">
                Payment Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMode('Cash')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 font-bold text-xs transition-colors cursor-pointer min-h-[50px] ${
                    paymentMode === 'Cash'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 ring-2 ring-emerald-500/20'
                      : 'bg-white border-[var(--color-border-subtle)] text-[var(--color-ink-muted)] hover:bg-stone-50'
                  }`}
                >
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                  <span>Cash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('UPI')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 font-bold text-xs transition-colors cursor-pointer min-h-[50px] ${
                    paymentMode === 'UPI'
                      ? 'bg-purple-50 border-purple-500 text-purple-800 ring-2 ring-purple-500/20'
                      : 'bg-white border-[var(--color-border-subtle)] text-[var(--color-ink-muted)] hover:bg-stone-50'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-purple-600" />
                  <span>UPI QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('Udhaar')}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 font-bold text-xs transition-colors cursor-pointer min-h-[50px] ${
                    paymentMode === 'Udhaar'
                      ? 'bg-amber-50 border-amber-500 text-amber-900 ring-2 ring-amber-500/20'
                      : 'bg-white border-[var(--color-border-subtle)] text-[var(--color-ink-muted)] hover:bg-stone-50'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  <span>Credit</span>
                </button>
              </div>

              {/* If Udhaar is selected, show Customer Picker */}
              {paymentMode === 'Udhaar' && (
                <div className="pt-2 animate-in fade-in duration-150 space-y-1.5">
                  <label className="text-xs font-bold text-amber-900 flex items-center justify-between">
                    <span>Select Customer</span>
                    <span className="text-[11px] text-amber-700">Required</span>
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border border-amber-300 text-xs font-semibold text-[var(--color-ink)] focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Due: ₹{c.totalDue.toLocaleString('en-IN')})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Total and Complete Sale Button */}
            <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[var(--color-ink-muted)]">
                  Total Amount
                </span>
                <span className="text-2xl font-extrabold text-[var(--color-forest)]">
                  ₹{cartTotal.toLocaleString('en-IN')}
                </span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={handleCompleteSale}
                className={`w-full min-h-[52px] py-3.5 rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                  cart.length > 0 && !isSubmitting
                    ? 'bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white active:scale-[0.98]'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed shadow-none'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing Sale...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Sale</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
