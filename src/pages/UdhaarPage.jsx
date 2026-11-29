import { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  BookOpen,
  ArrowDownLeft,
  Plus,
  Phone,
  MapPin,
  Clock,
  History,
  MessageCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useShop } from '../context/useShop';
import Modal from '../components/common/Modal';

export default function UdhaarPage() {
  const { customers, metrics, recordUdhaarPayment, addUdhaarDebit, addCustomer } = useShop();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('pending'); // 'all' | 'pending' | 'cleared'

  // Modals state
  const [activeModal, setActiveModal] = useState(null); // 'payment' | 'debit' | 'newCustomer' | 'reminder' | 'statement'
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [modalError, setModalError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [paymentNote, setPaymentNote] = useState('Cash Payment');

  const [debitAmount, setDebitAmount] = useState('');
  const [debitNote, setDebitNote] = useState('Grocery Items');

  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [newCustDue, setNewCustDue] = useState('');

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery) ||
        c.address.toLowerCase().includes(searchQuery.toLowerCase());

      if (filterType === 'pending') {
        return matchesSearch && c.totalDue > 0;
      }
      if (filterType === 'cleared') {
        return matchesSearch && c.totalDue === 0;
      }
      return matchesSearch;
    });
  }, [customers, searchQuery, filterType]);

  // Handlers
  const handleOpenPayment = (customer) => {
    setSelectedCustomer(customer);
    setPaymentAmount(customer.totalDue > 0 ? String(customer.totalDue) : '');
    setPaymentMode('Cash');
    setPaymentNote('Cash Payment');
    setModalError(null);
    setActiveModal('payment');
  };

  const handleOpenDebit = (customer) => {
    setSelectedCustomer(customer);
    setDebitAmount('');
    setDebitNote('Grocery Items');
    setModalError(null);
    setActiveModal('debit');
  };

  const handleOpenReminder = (customer) => {
    setSelectedCustomer(customer);
    setModalError(null);
    setActiveModal('reminder');
  };

  const handleOpenStatement = (customer) => {
    setSelectedCustomer(customer);
    setModalError(null);
    setActiveModal('statement');
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!paymentAmount || Number(paymentAmount) <= 0) {
      setModalError('Please enter a valid payment amount greater than zero.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      await recordUdhaarPayment({
        customerId: selectedCustomer.id,
        amount: Number(paymentAmount),
        paymentMode,
        note: paymentNote,
      });
      // Close modal only after successful repayment
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to record repayment:', err);
      // Keep modal open and display user-friendly error
      setModalError(err?.message || 'Failed to record repayment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitDebit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!debitAmount || Number(debitAmount) <= 0) {
      setModalError('Please enter a valid credit amount greater than zero.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      await addUdhaarDebit({
        customerId: selectedCustomer.id,
        amount: Number(debitAmount),
        note: debitNote,
      });
      // Close modal only after successful debit
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to record credit entry:', err);
      // Keep modal open and display user-friendly error
      setModalError(err?.message || 'Failed to record credit entry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitNewCustomer = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!newCustName.trim()) {
      setModalError('Customer name is required.');
      return;
    }

    setIsSubmitting(true);
    setModalError(null);

    try {
      await addCustomer({
        name: newCustName.trim(),
        phone: newCustPhone.trim() || 'Not Provided',
        address: newCustAddress.trim() || 'Main Market',
        totalDue: Number(newCustDue) || 0,
      });
      setNewCustName('');
      setNewCustPhone('');
      setNewCustAddress('');
      setNewCustDue('');
      setActiveModal(null);
    } catch (err) {
      console.error('Failed to add customer:', err);
      setModalError(err?.message || 'Failed to add customer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Banner: Total Udhaar Outstanding */}
      <section className="bg-gradient-to-r from-amber-800 to-amber-900 text-white rounded-3xl p-5 md:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider text-amber-200 font-bold block mb-1">
            Credit Ledger
          </span>
          <div className="flex items-baseline gap-2">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              ₹{metrics.pendingUdhaarTotal.toLocaleString('en-IN')}
            </h2>
            <span className="text-xs text-amber-200">Total Outstanding</span>
          </div>
          <p className="text-xs text-amber-100/90 mt-1">
            {metrics.pendingUdhaarCount} customers with pending balance
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('newCustomer')}
          className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-white text-amber-900 font-bold text-sm shadow-md hover:bg-amber-50 active:scale-95 flex items-center gap-2 cursor-pointer transition-all self-stretch sm:self-auto justify-center"
        >
          <UserPlus className="w-5 h-5 text-amber-700" />
          <span>+ Add Customer</span>
        </button>
      </section>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]" />
          <input
            type="text"
            placeholder="Search customer by name, phone or address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm text-[var(--color-ink)] shadow-2xs font-medium"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto bg-white p-1 rounded-2xl border border-[var(--color-border-subtle)]">
          <button
            type="button"
            onClick={() => setFilterType('pending')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] ${
              filterType === 'pending'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Pending ({customers.filter((c) => c.totalDue > 0).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] ${
              filterType === 'all'
                ? 'bg-[var(--color-forest)] text-white shadow-2xs'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            All ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterType('cleared')}
            className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-colors cursor-pointer min-h-[36px] ${
              filterType === 'cleared'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            Settled ({customers.filter((c) => c.totalDue === 0).length})
          </button>
        </div>
      </div>

      {/* Customers List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-[var(--color-border-subtle)] p-6">
            <BookOpen className="w-12 h-12 mx-auto text-stone-300 mb-2" />
            <p className="font-bold text-sm text-[var(--color-ink)]">
              No customer accounts found
            </p>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Try adjusting your search or add a new customer
            </p>
          </div>
        ) : (
          filteredCustomers.map((customer) => {
            const hasDue = customer.totalDue > 0;

            return (
              <div
                key={customer.id}
                className="bg-white rounded-2xl p-5 border border-[var(--color-border-subtle)] hover:border-amber-200 shadow-2xs flex flex-col justify-between gap-4 transition-all"
              >
                {/* Top Info */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-[var(--color-ink)]">
                        {customer.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] mt-0.5">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-stone-400" />
                          {customer.phone}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--color-ink-subtle)] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-stone-400" />
                        {customer.address}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`text-xl font-extrabold block ${
                          hasDue ? 'text-amber-800' : 'text-emerald-700'
                        }`}
                      >
                        ₹{customer.totalDue.toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                          hasDue
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {hasDue ? 'Pending Due' : 'Settled'}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--color-ink-subtle)] mt-2 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-stone-400" />
                    <span>Last Activity: {customer.lastDate}</span>
                  </p>
                </div>

                {/* Touch Actions */}
                <div className="pt-3 border-t border-stone-100 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenPayment(customer)}
                    className="min-h-[44px] py-2 px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <ArrowDownLeft className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Payment</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDebit(customer)}
                    className="min-h-[44px] py-2 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs border border-amber-200 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Plus className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Add Due</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenStatement(customer)}
                    className="min-h-[44px] py-2 px-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 text-[var(--color-ink)] font-bold text-xs border border-[var(--color-border-subtle)] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <History className="w-4 h-4 text-stone-600 shrink-0" />
                    <span>Statement</span>
                  </button>
                </div>

                {/* WhatsApp Reminder Quick Link if Due */}
                {hasDue && (
                  <button
                    type="button"
                    onClick={() => handleOpenReminder(customer)}
                    className="text-xs text-amber-900 hover:text-amber-950 font-bold flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-50/70 border border-amber-100 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Send WhatsApp Reminder</span>
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal 1: Record Payment */}
      <Modal
        isOpen={activeModal === 'payment'}
        onClose={() => {
          if (!isSubmitting) {
            setModalError(null);
            setActiveModal(null);
          }
        }}
        title="Record Payment"
        subtitle={`Receive payment from ${selectedCustomer?.name || ''}`}
      >
        <form onSubmit={submitPayment} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold">Error: </span>
                <span>{modalError}</span>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex justify-between items-center">
            <span>Current Balance:</span>
            <span className="font-bold text-base">₹{selectedCustomer?.totalDue?.toLocaleString('en-IN')}</span>
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Amount (in ₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              value={paymentAmount}
              onChange={(e) => {
                setPaymentAmount(e.target.value);
                if (modalError) setModalError(null);
              }}
              className="w-full p-3 rounded-xl border border-[var(--color-border-subtle)] text-lg font-bold text-emerald-800 focus:outline-hidden focus:border-emerald-500"
              placeholder="500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Payment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMode('Cash')}
                className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  paymentMode === 'Cash'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-stone-200 text-stone-600'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode('UPI')}
                className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                  paymentMode === 'UPI'
                    ? 'bg-purple-50 border-purple-500 text-purple-800'
                    : 'bg-white border-stone-200 text-stone-600'
                }`}
              >
                UPI
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Note / Description
            </label>
            <input
              type="text"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-xs text-[var(--color-ink)]"
              placeholder="e.g. Account partial payment"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Payment...</span>
              </>
            ) : (
              <span>Confirm Payment</span>
            )}
          </button>
        </form>
      </Modal>

      {/* Modal 2: Add Debit */}
      <Modal
        isOpen={activeModal === 'debit'}
        onClose={() => {
          if (!isSubmitting) {
            setModalError(null);
            setActiveModal(null);
          }
        }}
        title="Add Credit Entry"
        subtitle={`Record new credit purchase for ${selectedCustomer?.name || ''}`}
      >
        <form onSubmit={submitDebit} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold">Error: </span>
                <span>{modalError}</span>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Credit Amount (in ₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              value={debitAmount}
              onChange={(e) => {
                setDebitAmount(e.target.value);
                if (modalError) setModalError(null);
              }}
              className="w-full p-3 rounded-xl border border-[var(--color-border-subtle)] text-lg font-bold text-amber-900 focus:outline-hidden focus:border-amber-500"
              placeholder="350"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Item Details / Note
            </label>
            <input
              type="text"
              value={debitNote}
              onChange={(e) => setDebitNote(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-xs text-[var(--color-ink)]"
              placeholder="e.g. 2 Oil bottles, 1kg Dal"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-3 rounded-xl bg-[var(--color-saffron)] hover:bg-[var(--color-saffron-dark)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Credit Entry...</span>
              </>
            ) : (
              <span>Save Credit Entry</span>
            )}
          </button>
        </form>
      </Modal>

      {/* Modal 3: Add New Customer */}
      <Modal
        isOpen={activeModal === 'newCustomer'}
        onClose={() => {
          if (!isSubmitting) {
            setModalError(null);
            setActiveModal(null);
          }
        }}
        title="Add New Customer"
        subtitle="Create a new customer credit ledger account"
      >
        <form onSubmit={submitNewCustomer} className="space-y-3.5">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold">Error: </span>
                <span>{modalError}</span>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={newCustName}
              onChange={(e) => {
                setNewCustName(e.target.value);
                if (modalError) setModalError(null);
              }}
              placeholder="e.g. Ramesh Tailor / Manoj Sharma"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-semibold text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={newCustPhone}
              onChange={(e) => setNewCustPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Address / Landmark
            </label>
            <input
              type="text"
              value={newCustAddress}
              onChange={(e) => setNewCustAddress(e.target.value)}
              placeholder="e.g. Near Temple, Ward 4"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--color-ink-muted)] block mb-1">
              Opening Balance (₹, if any)
            </label>
            <input
              type="number"
              value={newCustDue}
              onChange={(e) => setNewCustDue(e.target.value)}
              placeholder="0"
              className="w-full p-2.5 rounded-xl border border-[var(--color-border-subtle)] text-sm font-bold text-amber-800"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] py-3 rounded-xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm cursor-pointer mt-2 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>
        </form>
      </Modal>

      {/* Modal 4: Statement Ledger */}
      <Modal
        isOpen={activeModal === 'statement'}
        onClose={() => setActiveModal(null)}
        title={`${selectedCustomer?.name || ''} - Account Statement`}
        subtitle={`Phone: ${selectedCustomer?.phone || ''} • Total Due: ₹${selectedCustomer?.totalDue?.toLocaleString('en-IN') || 0}`}
      >
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex justify-between items-center text-xs">
            <span className="font-semibold text-stone-600">Address: {selectedCustomer?.address}</span>
            <span className="font-bold text-amber-900">Total Due: ₹{selectedCustomer?.totalDue?.toLocaleString('en-IN')}</span>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {selectedCustomer?.history?.length === 0 ? (
              <p className="text-xs text-center py-6 text-stone-400">
                No transaction history recorded yet
              </p>
            ) : (
              selectedCustomer?.history?.map((h) => (
                <div
                  key={h.id}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    h.type === 'debit'
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className={h.type === 'debit' ? 'text-amber-800' : 'text-emerald-800'}>
                        {h.type === 'debit' ? 'Credit Given (Debit)' : 'Payment Received (Credit)'}
                      </span>
                      <span className="text-[10px] text-stone-400 font-normal">
                        • {h.date}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 mt-0.5">{h.note}</p>
                  </div>
                  <span
                    className={`font-bold text-sm ${
                      h.type === 'debit' ? 'text-amber-900' : 'text-emerald-900'
                    }`}
                  >
                    {h.type === 'debit' ? '+' : '-'}₹{h.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveModal(null)}
            className="w-full py-2.5 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs cursor-pointer hover:bg-stone-200"
          >
            Close
          </button>
        </div>
      </Modal>

      {/* Modal 5: WhatsApp Reminder Message Preview */}
      <Modal
        isOpen={activeModal === 'reminder'}
        onClose={() => setActiveModal(null)}
        title="Payment Reminder"
        subtitle={`${selectedCustomer?.name || ''} (${selectedCustomer?.phone || ''})`}
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-stone-800 leading-relaxed font-medium">
            <p className="font-bold text-emerald-900 mb-1">
              Message Preview:
            </p>
            "Hello {selectedCustomer?.name}, this is a gentle reminder that your pending balance at Ramesh Kirana Store is <strong>₹{selectedCustomer?.totalDue?.toLocaleString('en-IN')}</strong>. Please settle at your convenience via Cash or UPI. Thank you! — Ramesh Kirana"
          </div>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Hello ${selectedCustomer?.name}, this is a gentle reminder that your pending balance at Ramesh Kirana Store is ₹${selectedCustomer?.totalDue}. Please settle at your convenience via Cash or UPI. Thank you! - Ramesh Kirana`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Send via WhatsApp</span>
          </a>
        </div>
      </Modal>
    </div>
  );
}
