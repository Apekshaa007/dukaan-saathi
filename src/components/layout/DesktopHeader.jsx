import { NavLink } from 'react-router-dom';
import { Store, ShoppingBag, BookOpen, Package, History, Sparkles, RotateCcw } from 'lucide-react';
import { useShop } from '../../context/useShop';
import { formatCurrentDate } from '../../services/businessLogic.js';


export default function DesktopHeader() {
  const { shopInfo, metrics, isDemoMode, enableDemoMode, switchToLiveMode, resetToCleanShop } = useShop();

  const navItems = [
    { to: '/', label: 'Home', icon: Store },
    { to: '/sales', label: 'Sales', icon: ShoppingBag },
    {
      to: '/udhaar',
      label: 'Credit',
      icon: BookOpen,
      badge: metrics.pendingUdhaarCount > 0 ? metrics.pendingUdhaarCount : null,
    },
    {
      to: '/inventory',
      label: 'Inventory',
      icon: Package,
      badge: metrics.lowStockCount > 0 ? 'Low' : null,
      badgeColor: 'bg-amber-500',
    },
    { to: '/history', label: 'History', icon: History },
  ];

  return (
    <header className="sticky top-0 z-40 hidden md:block bg-white border-b border-[var(--color-border-subtle)] shadow-xs">
      <div className="max-w-6xl mx-auto px-6 h-18 flex items-center justify-between">
        {/* Shop Branding */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-forest)] flex items-center justify-center text-white shadow-xs">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-[var(--color-ink)] tracking-tight">
                Dukaan Saathi
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                {shopInfo.status || 'Store Open'}
              </span>
            </div>
            <p className="text-xs text-[var(--color-ink-muted)] font-medium">
              {shopInfo.shopName}
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                    isActive
                      ? 'bg-[var(--color-forest-surface)] text-[var(--color-forest)] font-semibold'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-ivory-muted)]'
                  }`
                }
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`ml-1 text-[11px] px-1.5 py-0.2 rounded-full text-white font-bold ${
                      item.badgeColor || 'bg-[var(--color-saffron)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Date, Demo Mode & Profile Info */}
        <div className="flex items-center gap-3 pl-4 border-l border-[var(--color-border-subtle)]">
          {isDemoMode ? (
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 font-bold border border-purple-200">
                Demo (Isolated)
              </span>
              <button
                type="button"
                onClick={switchToLiveMode}
                title="Switch back to your real shop records (real data is preserved)"
                className="text-xs px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold border border-emerald-300 transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Real Shop</span>
              </button>
              <button
                type="button"
                onClick={resetToCleanShop}
                title="Wipe sample presentation data and return to real shop"
                className="text-xs px-2 py-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 font-medium border border-stone-300 transition-colors cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3 text-stone-500" />
                <span>Reset Demo</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={enableDemoMode}
              title="Load sample presentation data without affecting real records"
              className="text-xs px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold border border-emerald-300 transition-colors cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Load Demo Data</span>
            </button>
          )}

          <div className="text-right">
            <p className="text-xs font-semibold text-[var(--color-ink)]">
              {formatCurrentDate()}
            </p>
            <p className="text-[11px] text-[var(--color-ink-muted)]">
              Ward 12, Main Market
            </p>
          </div>
          <div className="w-9 h-9 rounded-full bg-[var(--color-ivory-muted)] border border-[var(--color-border-subtle)] flex items-center justify-center font-bold text-sm text-[var(--color-forest)]">
            R
          </div>
        </div>
      </div>
    </header>
  );
}
