import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Receipt,
  Wallet,
  BookOpen,
  ArrowRight,
  PlusCircle,
  UserPlus,
  PackageCheck,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { useShop } from '../context/useShop';
import { formatCurrentDate } from '../services/businessLogic.js';
import MetricCard from '../components/common/MetricCard';
import MicButton from '../components/common/MicButton';


export default function HomePage() {
  const { shopInfo, metrics, transactions } = useShop();

  const recentTransactions = transactions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Friendly English Greeting Header */}
      <section className="bg-gradient-to-r from-emerald-900 to-[var(--color-forest)] text-white rounded-3xl p-5 md:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-medium mb-2 backdrop-blur-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{shopInfo.status || 'Store Open'}</span>
              <span className="opacity-60">•</span>
              <span>{formatCurrentDate()}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              Welcome! Ready to manage your shop today?
            </h2>
            <p className="mt-1 text-sm text-emerald-100/90 font-medium">
              Keep your sales, credit accounts, and inventory organized effortlessly.
            </p>
          </div>

          <Link
            to="/sales"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--color-saffron)] hover:bg-[var(--color-saffron-dark)] text-white font-bold text-sm shadow-md active:scale-95 transition-all self-start sm:self-auto min-h-[48px]"
          >
            <PlusCircle className="w-5 h-5" />
            <span>New Bill</span>
          </Link>
        </div>
      </section>

      {/* Prominent Microphone Voice Action */}
      <section>
        <MicButton />
      </section>

      {/* Today's Key Metrics Dashboard */}
      <section>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-base font-bold text-[var(--color-ink)] flex items-center gap-2">
            <span>Today's Overview</span>
          </h3>
          <span className="text-xs text-[var(--color-forest)] font-semibold">
            Live Updates
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <MetricCard
            title="Today's Sales"
            subtitle="Total Gross Sales"
            value={`₹${metrics.todaySales.toLocaleString('en-IN')}`}
            icon={TrendingUp}
            variant="forest"
            caption={
              metrics.todaySales > 0
                ? `Cash: ₹${(metrics.collections?.cashSales || 0).toLocaleString('en-IN')} • UPI: ₹${(metrics.collections?.upiSales || 0).toLocaleString('en-IN')} • Udhaar: ₹${(metrics.collections?.udhaarSales || 0).toLocaleString('en-IN')}`
                : 'No sales recorded today'
            }
          />
          <MetricCard
            title="Today's Expenses"
            subtitle="Store Expenses"
            value={`₹${metrics.todayExpenses.toLocaleString('en-IN')}`}
            icon={Receipt}
            variant="neutral"
            caption={
              metrics.todayExpenses > 0
                ? 'Store maintenance & utilities'
                : 'No expenses recorded today'
            }
          />
          <MetricCard
            title="Estimated Profit"
            subtitle="Operating Margin"
            value={`₹${metrics.estimatedProfit.toLocaleString('en-IN')}`}
            icon={Wallet}
            variant="forest"
            caption={
              metrics.todaySales > 0 || metrics.todayExpenses > 0
                ? 'Sales revenue minus store expenses'
                : 'Sales minus expenses'
            }
          />
          <MetricCard
            title="Pending Credit"
            subtitle="Total Udhaar"
            value={`₹${metrics.pendingUdhaarTotal.toLocaleString('en-IN')}`}
            icon={BookOpen}
            variant="saffron"
            caption={
              metrics.pendingUdhaarCount > 0
                ? `${metrics.pendingUdhaarCount} customer account${metrics.pendingUdhaarCount > 1 ? 's' : ''}`
                : 'All customer accounts settled'
            }
          />
        </div>
      </section>

      {/* Quick Action Shortcuts */}
      <section className="bg-white rounded-2xl p-4 md:p-5 border border-[var(--color-border-subtle)] shadow-xs">
        <h3 className="text-xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-3">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Link
            to="/sales"
            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-forest-surface)] hover:bg-emerald-100/70 border border-emerald-100 text-[var(--color-forest)] font-bold text-sm transition-colors min-h-[48px]"
          >
            <PlusCircle className="w-5 h-5 shrink-0" />
            <span>Record Sale</span>
          </Link>
          <Link
            to="/udhaar"
            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-saffron-surface)] hover:bg-amber-100/70 border border-amber-200 text-amber-900 font-bold text-sm transition-colors min-h-[48px]"
          >
            <UserPlus className="w-5 h-5 shrink-0 text-[var(--color-saffron)]" />
            <span>Add Credit</span>
          </Link>
          <Link
            to="/inventory"
            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-ivory)] hover:bg-stone-200/60 border border-[var(--color-border-subtle)] text-[var(--color-ink)] font-bold text-sm transition-colors min-h-[48px]"
          >
            <PackageCheck className="w-5 h-5 shrink-0 text-stone-600" />
            <span>Check Stock</span>
          </Link>
          <Link
            to="/history"
            className="flex items-center gap-3 p-3 rounded-xl bg-[var(--color-ivory)] hover:bg-stone-200/60 border border-[var(--color-border-subtle)] text-[var(--color-ink)] font-bold text-sm transition-colors min-h-[48px]"
          >
            <Clock className="w-5 h-5 shrink-0 text-stone-600" />
            <span>View Ledger</span>
          </Link>
        </div>
      </section>

      {/* Recent Transactions Feed */}
      <section className="bg-white rounded-2xl border border-[var(--color-border-subtle)] shadow-xs overflow-hidden">
        <div className="p-4 md:p-5 border-b border-[var(--color-border-subtle)] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-[var(--color-ink)]">
              Recent Transactions
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Latest sales, credit entries, and payments
            </p>
          </div>
          <Link
            to="/history"
            className="text-xs font-bold text-[var(--color-forest)] hover:underline inline-flex items-center gap-1 min-h-[36px]"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[var(--color-border-subtle)]">
          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-[var(--color-forest)] mx-auto flex items-center justify-center">
                <Receipt className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-[var(--color-ink)]">
                No transactions recorded today
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Use the microphone button above or tap "New Bill" to record your first transaction.
              </p>
            </div>
          ) : (
            recentTransactions.map((tx) => {
              const isSale = tx.type === 'sale';
              const isUdhaarPayment = tx.type === 'udhaar_payment';
              const isExpense = tx.type === 'expense';

              return (
                <div
                  key={tx.id}
                  className="p-4 hover:bg-[var(--color-ivory)]/50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSale
                          ? 'bg-[var(--color-forest-surface)] text-[var(--color-forest)]'
                          : isUdhaarPayment
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {isSale ? (
                        <ArrowUpRight className="w-5 h-5" />
                      ) : isUdhaarPayment ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <Receipt className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[var(--color-ink)] truncate">
                          {tx.customer}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            tx.paymentMode === 'UPI'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : tx.paymentMode === 'Cash'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {tx.paymentMode === 'UPI'
                            ? 'UPI'
                            : tx.paymentMode === 'Cash'
                            ? 'Cash'
                            : 'Credit'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-ink-muted)] truncate max-w-xs sm:max-w-md">
                        {tx.itemsSummary}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-base font-bold ${
                        isExpense
                          ? 'text-stone-600'
                          : isSale
                          ? 'text-[var(--color-forest)]'
                          : 'text-blue-700'
                      }`}
                    >
                      {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] text-[var(--color-ink-subtle)] flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{tx.time}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
