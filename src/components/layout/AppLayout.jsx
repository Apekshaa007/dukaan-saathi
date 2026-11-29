import { Outlet } from 'react-router-dom';
import DesktopHeader from './DesktopHeader';
import MobileNav from './MobileNav';
import { Store } from 'lucide-react';
import { useShop } from '../../context/useShop';

export default function AppLayout() {
  const { shopInfo, metrics, isDemoMode, enableDemoMode, switchToLiveMode, resetToCleanShop } = useShop();

  return (
    <div className="min-h-screen bg-[var(--color-ivory)] flex flex-col text-[var(--color-ink)]">
      {/* Desktop Header */}
      <DesktopHeader />

      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-30 md:hidden bg-white/95 backdrop-blur-xs border-b border-[var(--color-border-subtle)] px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--color-forest)] flex items-center justify-center text-white shadow-xs">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight text-[var(--color-ink)]">
              Dukaan Saathi
            </h1>
            <p className="text-[11px] text-[var(--color-ink-muted)] font-medium truncate max-w-[200px]">
              {shopInfo.shopName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isDemoMode ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={switchToLiveMode}
                title="Switch back to real shop"
                className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-300 cursor-pointer"
              >
                Real Shop
              </button>
              <button
                type="button"
                onClick={resetToCleanShop}
                title="Reset sample demo data"
                className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold border border-purple-200 cursor-pointer"
              >
                Reset Demo
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={enableDemoMode}
              title="Load demo data"
              className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-300 cursor-pointer"
            >
              + Demo Data
            </button>
          )}
          {metrics.lowStockCount > 0 && (
            <span className="flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              {metrics.lowStockCount} Low
            </span>
          )}
          <div className="w-8 h-8 rounded-full bg-[var(--color-ivory-muted)] border border-[var(--color-border-subtle)] flex items-center justify-center font-bold text-xs text-[var(--color-forest)]">
            R
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 md:py-6 pb-24 md:pb-12">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileNav />
    </div>
  );
}
