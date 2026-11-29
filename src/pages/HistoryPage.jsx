import { useState, useMemo } from 'react';
import {
  History,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  Receipt,
  Clock,
} from 'lucide-react';
import { useShop } from '../context/useShop';
import Modal from '../components/common/Modal';

import {
  getReceiptAmountLabel,
  getReceiptBadgeInfo,
} from '../services/businessLogic.js';


export default function HistoryPage() {
  const { transactions, shopInfo } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'sale' | 'udhaar_payment' | 'expense'
  const [selectedTx, setSelectedTx] = useState(null);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesSearch =
        tx.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.itemsSummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.paymentMode.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType =
        typeFilter === 'all' || tx.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [transactions, searchQuery, typeFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalSales = transactions
      .filter((t) => t.type === 'sale')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const totalUdhaarCollected = transactions
      .filter((t) => t.type === 'udhaar_payment')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const totalExpenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return {
      totalSales,
      totalUdhaarCollected,
      totalExpenses,
      netInflow: totalSales + totalUdhaarCollected - totalExpenses,
    };
  }, [transactions]);

  return (
    <div className="space-y-5">
      {/* Page Header & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-ink)] flex items-center gap-2">
            <span>Store Ledger & Transactions</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--color-forest-surface)] text-[var(--color-forest)] font-bold">
              Ledger
            </span>
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Sales, collections, credit entries, and daily expenses
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-[var(--color-border-subtle)] shadow-2xs">
          <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider block">
            Total Sales Recorded
          </span>
          <span className="text-xl md:text-2xl font-bold text-[var(--color-forest)] mt-1 block">
            ₹{stats.totalSales.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-[var(--color-ink-subtle)]">
            Cash, UPI & Credit sales
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[var(--color-border-subtle)] shadow-2xs">
          <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider block">
            Credit Collected
          </span>
          <span className="text-xl md:text-2xl font-bold text-blue-700 mt-1 block">
            ₹{stats.totalUdhaarCollected.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-[var(--color-ink-subtle)]">
            Customer repayments
          </span>
        </div>

        <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-white border border-[var(--color-border-subtle)] shadow-2xs">
          <span className="text-[11px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider block">
            Total Expenses
          </span>
          <span className="text-xl md:text-2xl font-bold text-stone-700 mt-1 block">
            ₹{stats.totalExpenses.toLocaleString('en-IN')}
          </span>
          <span className="text-[11px] text-[var(--color-ink-subtle)]">
            Transport, tea & utilities
          </span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
          <input
            type="text"
            placeholder="Search transactions by customer, items or payment mode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm text-[var(--color-ink)] shadow-2xs font-medium"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
              typeFilter === 'all'
                ? 'bg-[var(--color-forest)] text-white shadow-2xs'
                : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)]'
            }`}
          >
            All Transactions ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('sale')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
              typeFilter === 'sale'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)]'
            }`}
          >
            Sales ({transactions.filter((t) => t.type === 'sale').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('udhaar_payment')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
              typeFilter === 'udhaar_payment'
                ? 'bg-blue-700 text-white shadow-2xs'
                : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)]'
            }`}
          >
            Collections ({transactions.filter((t) => t.type === 'udhaar_payment').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('expense')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] whitespace-nowrap ${
              typeFilter === 'expense'
                ? 'bg-stone-700 text-white shadow-2xs'
                : 'bg-white border border-[var(--color-border-subtle)] text-[var(--color-ink-muted)]'
            }`}
          >
            Expenses ({transactions.filter((t) => t.type === 'expense').length})
          </button>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-3xl border border-[var(--color-border-subtle)] shadow-xs divide-y divide-[var(--color-border-subtle)] overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-[var(--color-ink-muted)]">
            <History className="w-10 h-10 mx-auto text-stone-300 mb-2" />
            <p className="font-bold text-sm">No transactions found</p>
            <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5">Try adjusting your search or filters</p>
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const isSale = tx.type === 'sale';
            const isUdhaarPayment = tx.type === 'udhaar_payment';
            const isExpense = tx.type === 'expense';

            return (
              <div
                key={tx.id}
                onClick={() => setSelectedTx(tx)}
                className="p-4 hover:bg-[var(--color-ivory)]/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isSale
                        ? 'bg-[var(--color-forest-surface)] text-[var(--color-forest)]'
                        : isUdhaarPayment
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {isSale ? (
                      <ArrowUpRight className="w-5 h-5 stroke-[2.2]" />
                    ) : isUdhaarPayment ? (
                      <ArrowDownLeft className="w-5 h-5 stroke-[2.2]" />
                    ) : (
                      <Receipt className="w-5 h-5 stroke-[2.2]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--color-ink)] truncate">
                        {tx.customer}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          tx.paymentMode === 'UPI'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200'
                            : tx.paymentMode === 'Cash'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {tx.paymentMode === 'UPI'
                          ? 'UPI'
                          : tx.paymentMode === 'Cash'
                          ? 'Cash'
                          : 'Credit'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)] truncate max-w-xs sm:max-w-md mt-0.5">
                      {tx.itemsSummary}
                    </p>
                    <p className="text-[10px] text-[var(--color-ink-subtle)] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{tx.time}</span>
                      <span>•</span>
                      <span>{tx.date}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-base font-extrabold ${
                      isExpense
                        ? 'text-stone-600'
                        : isSale
                        ? 'text-[var(--color-forest)]'
                        : 'text-blue-700'
                    }`}
                  >
                    {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                  </div>
                  {isSale && tx.profit > 0 && (
                    <span className="text-[10px] text-emerald-700 font-bold block">
                      Profit: ₹{tx.profit}
                    </span>
                  )}
                  <span className="text-[10px] text-stone-400 font-medium hover:underline">
                    View Receipt
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Transaction Receipt Detail */}
      <Modal
        isOpen={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title="Transaction Receipt"
        subtitle={`${shopInfo.shopName} • ${shopInfo.address}`}
      >
        {selectedTx && (
          <div className="space-y-4 text-xs">
            <div className="text-center py-3 bg-[var(--color-ivory)] rounded-2xl border border-[var(--color-border-subtle)]">
              <span className="text-[11px] text-[var(--color-ink-muted)] block">
                {getReceiptAmountLabel(selectedTx)}
              </span>
              <span className="text-3xl font-extrabold text-[var(--color-forest)] block mt-0.5">
                ₹{selectedTx.amount.toLocaleString('en-IN')}
              </span>
              {(() => {
                const badge = getReceiptBadgeInfo(selectedTx);
                return (
                  <span className={`inline-block mt-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badge.bg}`}>
                    {badge.text}
                  </span>
                );
              })()}
            </div>

            <div className="space-y-2 border-y border-stone-100 py-3">
              <div className="flex justify-between">
                <span className="text-stone-500">Customer / Party:</span>
                <span className="font-bold text-stone-900">{selectedTx.customer}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Date & Time:</span>
                <span className="font-semibold text-stone-800">{selectedTx.date}, {selectedTx.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Receipt ID:</span>
                <span className="font-mono text-stone-600">{selectedTx.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Items Summary:</span>
                <span className="font-semibold text-stone-800 text-right max-w-xs">{selectedTx.itemsSummary}</span>
              </div>
              {selectedTx.profit > 0 && (
                <div className="flex justify-between text-emerald-800 font-bold pt-1">
                  <span>Estimated Margin:</span>
                  <span>+₹{selectedTx.profit}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="w-full py-3 rounded-xl bg-[var(--color-forest)] text-white font-bold text-xs cursor-pointer hover:bg-[var(--color-forest-dark)]"
            >
              Close Receipt
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
