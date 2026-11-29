import { useState, useMemo } from 'react';
import {
  Search,
  PackagePlus,
  AlertTriangle,
  Plus,
  Minus,
  CheckCircle2,
  Boxes,
} from 'lucide-react';
import { useShop } from '../context/useShop';
import Modal from '../components/common/Modal';

export default function InventoryPage() {
  const { products, metrics, updateStock, addProduct } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New product form
  const [name, setName] = useState('');
  const [engName, setEngName] = useState('');
  const [category, setCategory] = useState('Grains & Flour');
  const [unit, setUnit] = useState('1 kg');
  const [buyPrice, setBuyPrice] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [minStock, setMinStock] = useState('5');

  const categories = [
    'All',
    'Grains & Flour',
    'Oils & Ghee',
    'Spices & Salt',
    'Beverages & Snacks',
    'Pulses & Dal',
    'Cleaning & Detergents',
    'Personal Care',
  ];

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.engName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === 'All' || p.category === selectedCategory;

      const matchesLowStock = filterLowStockOnly
        ? p.stock <= p.minStock
        : true;

      return matchesSearch && matchesCategory && matchesLowStock;
    });
  }, [products, searchQuery, selectedCategory, filterLowStockOnly]);

  const handleAddProduct = (e) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    addProduct({
      name: name.trim(),
      engName: engName.trim() || name.trim(),
      category,
      unit,
      buyPrice: Number(buyPrice) || Math.round(Number(price) * 0.8),
      price: Number(price),
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 5,
    });

    // Reset
    setName('');
    setEngName('');
    setBuyPrice('');
    setPrice('');
    setStock('10');
    setMinStock('5');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Banner: Inventory Stats */}
      <section className="bg-white rounded-3xl p-5 md:p-6 border border-[var(--color-border-subtle)] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--color-forest-surface)] text-[var(--color-forest)] flex items-center justify-center shrink-0">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-[var(--color-ink)]">
              Store Stock & Inventory
            </h2>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-[var(--color-ink-muted)]">
              <span>Total {products.length} products</span>
              <span>•</span>
              {metrics.lowStockCount > 0 ? (
                <span className="text-amber-800 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  {metrics.lowStockCount} items low on stock
                </span>
              ) : (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  All items in stock
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white font-bold text-sm shadow-md active:scale-95 flex items-center gap-2 cursor-pointer transition-all self-stretch sm:self-auto justify-center"
        >
          <PackagePlus className="w-5 h-5" />
          <span>+ Add Product</span>
        </button>
      </section>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
            <input
              type="text"
              placeholder="Search inventory (e.g. Rice, Dal, Oil, Salt)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm text-[var(--color-ink)] shadow-2xs font-medium"
            />
          </div>

          {/* Quick Toggle for Low Stock */}
          <button
            type="button"
            onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-xs font-bold border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              filterLowStockOnly
                ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                : 'bg-white border-[var(--color-border-subtle)] text-stone-700 hover:bg-stone-50'
            }`}
          >
            <AlertTriangle className={`w-4 h-4 ${filterLowStockOnly ? 'text-white' : 'text-amber-600'}`} />
            <span>Low Stock Only ({metrics.lowStockCount})</span>
          </button>
        </div>

        {/* Categories */}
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
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredProducts.map((product) => {
          const isLowStock = product.stock <= product.minStock;
          const margin = product.price - product.buyPrice;
          const marginPercent = Math.round((margin / product.price) * 100);

          return (
            <div
              key={product.id}
              className={`bg-white rounded-2xl p-4 border shadow-2xs flex flex-col justify-between transition-all ${
                isLowStock
                  ? 'border-amber-300 ring-2 ring-amber-500/10'
                  : 'border-[var(--color-border-subtle)] hover:border-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-[var(--color-ink)] truncate">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-[var(--color-ink-subtle)] truncate">
                      {product.engName}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--color-ivory-muted)] text-[var(--color-ink-muted)] shrink-0">
                    {product.unit}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs p-2.5 rounded-xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)]">
                  <div>
                    <span className="text-[10px] text-[var(--color-ink-muted)] block">Selling Price (MRP)</span>
                    <span className="font-bold text-sm text-[var(--color-forest)]">₹{product.price}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--color-ink-muted)] block">Cost (Wholesale)</span>
                    <span className="font-bold text-xs text-stone-600">₹{product.buyPrice}</span>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-700 font-semibold">
                    Profit: ₹{margin} ({marginPercent}%)
                  </span>
                  <span className="text-stone-400 truncate max-w-[140px]">
                    {product.category}
                  </span>
                </div>
              </div>

              {/* Stock Stepper Controls */}
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-ink-subtle)] block">
                    Current Stock
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-lg font-extrabold ${
                        isLowStock ? 'text-amber-800' : 'text-[var(--color-ink)]'
                      }`}
                    >
                      {product.stock}
                    </span>
                    {isLowStock && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                        Low Stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Big +/- stepper buttons for touch ergonomics */}
                <div className="flex items-center gap-1 bg-[var(--color-ivory-muted)] rounded-xl p-1 border border-[var(--color-border-subtle)]">
                  <button
                    type="button"
                    onClick={() => updateStock(product.id, -1)}
                    className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-stone-700 shadow-2xs hover:bg-stone-50 active:scale-95 cursor-pointer font-bold"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-bold text-xs text-stone-700">
                    ±1
                  </span>
                  <button
                    type="button"
                    onClick={() => updateStock(product.id, 1)}
                    className="w-8 h-8 rounded-lg bg-[var(--color-forest)] flex items-center justify-center text-white shadow-2xs hover:bg-[var(--color-forest-dark)] active:scale-95 cursor-pointer font-bold"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Add New Product */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Product"
        subtitle="Record a new item in your inventory catalogue"
      >
        <form onSubmit={handleAddProduct} className="space-y-3.5">
          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fortune Refined Mustard Oil"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-semibold text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Secondary / Brand Name (Optional)
            </label>
            <input
              type="text"
              value={engName}
              onChange={(e) => setEngName(e.target.value)}
              placeholder="e.g. Fortune Kachi Ghani"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm text-[var(--color-ink)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-xs font-semibold cursor-pointer"
              >
                {categories.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Unit (Pack Size)
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="1 kg / 500 ml"
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-xs text-[var(--color-ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150"
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-bold text-[var(--color-forest)]"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Cost Price (₹)
              </label>
              <input
                type="number"
                min="0"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                placeholder="125"
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm text-stone-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Initial Stock
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
                Low Stock Alert Limit
              </label>
              <input
                type="number"
                min="1"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] py-3 rounded-xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white font-bold text-sm cursor-pointer mt-2"
          >
            Save Product
          </button>
        </form>
      </Modal>
    </div>
  );
}
