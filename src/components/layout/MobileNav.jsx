import { NavLink } from 'react-router-dom';
import { Store, ShoppingBag, BookOpen, Package, History } from 'lucide-react';
import { useShop } from '../../context/useShop';

export default function MobileNav() {
  const { metrics } = useShop();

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
      badge: metrics.lowStockCount > 0 ? metrics.lowStockCount : null,
      badgeColor: 'bg-amber-600',
    },
    { to: '/history', label: 'History', icon: History },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-xs border-t border-[var(--color-border-subtle)] pb-[env(safe-area-inset-bottom)] shadow-lg">
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center relative min-h-[48px] py-1 transition-colors select-none ${
                  isActive
                    ? 'text-[var(--color-forest)] font-bold'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 transition-transform ${
                        isActive ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]'
                      }`}
                    />
                    {item.badge && (
                      <span
                        className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] leading-4 text-white font-bold text-center ${
                          item.badgeColor || 'bg-[var(--color-saffron)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] mt-1 ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-[var(--color-forest)]" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
