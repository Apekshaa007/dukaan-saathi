import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  User,
  ShoppingBag,
  Layers,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { INTENTS } from '../../services/commandParser.js';

/**
 * Visual styling and metadata for each intent
 */
const INTENT_META = {
  [INTENTS.SALE_RECORD]: {
    label: 'Record Sale',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: Sparkles,
    fields: ['amount', 'paymentMode', 'productName', 'quantity'],
  },
  [INTENTS.EXPENSE_RECORD]: {
    label: 'Record Expense',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    icon: TrendingUp,
    fields: ['amount'],
  },
  [INTENTS.UDHAAR_ADD]: {
    label: 'Credit Given (Udhaar)',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    icon: User,
    fields: ['customerName', 'amount'],
  },
  [INTENTS.UDHAAR_REPAYMENT]: {
    label: 'Credit Repayment Received',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-300',
    icon: CheckCircle2,
    fields: ['customerName', 'amount', 'paymentMode'],
  },
  [INTENTS.INVENTORY_ADD]: {
    label: 'Add Stock Arrived',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: ShoppingBag,
    fields: ['productName', 'quantity', 'unit'],
  },
  [INTENTS.INVENTORY_REMOVE]: {
    label: 'Remove Damaged Stock',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    icon: ShoppingBag,
    fields: ['productName', 'quantity', 'unit'],
  },
  [INTENTS.SALES_QUERY]: {
    label: "Sales Inquiry (Today's Total)",
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    icon: Sparkles,
    fields: [],
  },
  [INTENTS.PROFIT_QUERY]: {
    label: "Profit Inquiry (Today's Net)",
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    icon: TrendingUp,
    fields: [],
  },
  [INTENTS.EXPENSE_QUERY]: {
    label: "Expense Inquiry (Today's Total)",
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    icon: TrendingUp,
    fields: [],
  },
  [INTENTS.UDHAAR_QUERY]: {
    label: 'Udhaar / Credit Balance Inquiry',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    icon: User,
    fields: [],
  },
  [INTENTS.INVENTORY_QUERY]: {
    label: 'Stock Availability Inquiry',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    icon: Layers,
    fields: [],
  },
  [INTENTS.UNKNOWN]: {
    label: 'Unrecognized Command',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-300',
    icon: HelpCircle,
    fields: [],
  },
};

export default function CommandConfirmation({
  command,
  onUpdateEntity,
  onUpdateIntent,
  onConfirm,
  onRecordAgain,
  onCancel,
  isSubmitting = false,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!command) return null;

  const {
    intent,
    entities,
    confidence,
    missingFields = [],
    isValid,
    clarificationQuestion,
    rawTranscript,
  } = command;

  const meta = INTENT_META[intent] || INTENT_META[INTENTS.UNKNOWN];
  const IntentIcon = meta.icon;

  const isQuery = intent.endsWith('_QUERY');

  return (
    <div className="space-y-4 text-left">
      {/* Raw Transcript Bubble */}
      <div className="p-3 rounded-2xl bg-[var(--color-ivory)] border border-[var(--color-border-subtle)]">
        <span className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider block mb-1">
          Spoken Command
        </span>
        <p className="text-sm font-semibold text-[var(--color-ink)] italic">
          "{rawTranscript}"
        </p>
      </div>

      {/* Intent & Confidence Card */}
      <div className="p-4 rounded-2xl bg-white border border-[var(--color-border-subtle)] shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--color-ink-muted)]">
              Detected Action:
            </span>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.badgeClass}`}
            >
              <IntentIcon className="w-3.5 h-3.5" />
              <span>{meta.label}</span>
            </div>
          </div>

          <span className="text-[11px] font-bold text-[var(--color-forest)] bg-[var(--color-forest-surface)] px-2 py-0.5 rounded-md border border-emerald-200">
            {Math.round((confidence || 0) * 100)}% Match
          </span>
        </div>

        {/* Change Intent Selector (Optional toggle) */}
        <div className="text-[11px]">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-[var(--color-forest)] font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Change action type</span>
            {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {showAdvanced && (
            <div className="mt-2 pt-2 border-t border-stone-200 grid grid-cols-2 gap-1.5">
              {Object.keys(INTENTS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onUpdateIntent(key);
                    setShowAdvanced(false);
                  }}
                  className={`text-left p-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    intent === key
                      ? 'bg-[var(--color-forest)] text-white border-[var(--color-forest)]'
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {INTENT_META[key]?.label || key}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clarification Alert If Missing Required Fields */}
      {(!isValid || missingFields.length > 0) && clarificationQuestion && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h5 className="text-xs font-bold text-amber-950">
              Information Needed to Complete Action
            </h5>
            <p className="text-xs font-medium text-amber-900 leading-relaxed">
              {clarificationQuestion}
            </p>
          </div>
        </div>
      )}

      {/* Query Answers Preview (If Analytical Query) */}
      {isQuery && (
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 space-y-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-700" />
            <h5 className="text-xs font-bold uppercase tracking-wider text-indigo-800">
              Analytical Query Recognized
            </h5>
          </div>
          <p className="text-xs text-indigo-900 font-medium">
            This is an informational query. Confirming will look up today's live business analytics without creating financial entries.
          </p>
        </div>
      )}

      {/* Editable Parameters / Entities Form */}
      {!isQuery && intent !== INTENTS.UNKNOWN && (
        <div className="p-4 rounded-2xl bg-white border border-[var(--color-border-subtle)] space-y-3.5 shadow-xs">
          <h5 className="text-xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
            Transaction Parameters (Tap to edit):
          </h5>

          {/* Amount Field (if applicable) */}
          {['SALE_RECORD', 'EXPENSE_RECORD', 'UDHAAR_ADD', 'UDHAAR_REPAYMENT'].includes(intent) && (
            <div>
              <label className="block text-xs font-bold text-[var(--color-ink)] mb-1">
                Amount (₹):
                {missingFields.includes('amount') && (
                  <span className="text-rose-600 ml-1 font-semibold">*Required</span>
                )}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={entities.amount !== null && entities.amount !== undefined ? entities.amount : ''}
                  onChange={(e) => onUpdateEntity('amount', e.target.value)}
                  placeholder="0.00"
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-sm font-bold text-[var(--color-ink)] focus:outline-hidden ${
                    missingFields.includes('amount')
                      ? 'border-rose-400 bg-rose-50/50 focus:border-rose-600'
                      : 'border-[var(--color-border-subtle)] focus:border-[var(--color-forest)]'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Customer Name Field (for Udhaar) */}
          {['UDHAAR_ADD', 'UDHAAR_REPAYMENT'].includes(intent) && (
            <div>
              <label className="block text-xs font-bold text-[var(--color-ink)] mb-1">
                Customer Name:
                {missingFields.includes('customerName') && (
                  <span className="text-rose-600 ml-1 font-semibold">*Required</span>
                )}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={entities.customerName || ''}
                  onChange={(e) => onUpdateEntity('customerName', e.target.value)}
                  placeholder="e.g. Ramesh, Suresh, Amit"
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border text-sm font-semibold text-[var(--color-ink)] focus:outline-hidden ${
                    missingFields.includes('customerName')
                      ? 'border-rose-400 bg-rose-50/50 focus:border-rose-600'
                      : 'border-[var(--color-border-subtle)] focus:border-[var(--color-forest)]'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Product & Quantity (for Inventory or itemized sales) */}
          {['INVENTORY_ADD', 'INVENTORY_REMOVE', 'SALE_RECORD'].includes(intent) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--color-ink)] mb-1">
                  Product Item:
                  {missingFields.includes('productName') && (
                    <span className="text-rose-600 ml-1 font-semibold">*Required</span>
                  )}
                </label>
                <div className="relative">
                  <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    value={entities.productName || ''}
                    onChange={(e) => onUpdateEntity('productName', e.target.value)}
                    placeholder="e.g. Chawal, Atta, Sugar"
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border text-sm font-semibold text-[var(--color-ink)] focus:outline-hidden ${
                      missingFields.includes('productName')
                        ? 'border-rose-400 bg-rose-50/50 focus:border-rose-600'
                        : 'border-[var(--color-border-subtle)] focus:border-[var(--color-forest)]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--color-ink)] mb-1">
                  Quantity & Unit:
                  {missingFields.includes('quantity') && (
                    <span className="text-rose-600 ml-1 font-semibold">*Required</span>
                  )}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={entities.quantity !== null && entities.quantity !== undefined ? entities.quantity : ''}
                    onChange={(e) => onUpdateEntity('quantity', e.target.value)}
                    placeholder="Qty"
                    className={`w-1/2 px-3 py-2 rounded-xl border text-sm font-semibold text-[var(--color-ink)] focus:outline-hidden ${
                      missingFields.includes('quantity')
                        ? 'border-rose-400 bg-rose-50/50 focus:border-rose-600'
                        : 'border-[var(--color-border-subtle)] focus:border-[var(--color-forest)]'
                    }`}
                  />
                  <input
                    type="text"
                    value={entities.unit || ''}
                    onChange={(e) => onUpdateEntity('unit', e.target.value)}
                    placeholder="packet, kg"
                    className="w-1/2 px-3 py-2 rounded-xl border border-[var(--color-border-subtle)] focus:border-[var(--color-forest)] focus:outline-hidden text-sm font-semibold text-[var(--color-ink)]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Payment Mode (for Sales & Repayment) */}
          {['SALE_RECORD', 'UDHAAR_REPAYMENT'].includes(intent) && (
            <div>
              <label className="block text-xs font-bold text-[var(--color-ink)] mb-1">
                Payment Mode:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Cash', 'UPI', 'Udhaar'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateEntity('paymentMode', mode)}
                    className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      entities.paymentMode === mode
                        ? 'bg-[var(--color-forest)] text-white border-[var(--color-forest)]'
                        : 'bg-white text-[var(--color-ink-muted)] border-[var(--color-border-subtle)] hover:bg-stone-50'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Financial Safety Notice */}
      <div className="p-2.5 rounded-xl bg-stone-100 border border-stone-200 text-[11px] text-[var(--color-ink-subtle)]">
        <strong>Financial Safety:</strong> Dukaan Saathi requires explicit confirmation. Changes are saved locally to your device only upon clicking Confirm Action.
      </div>

      {/* Confirmation Actions */}
      <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
        <button
          type="button"
          onClick={onConfirm}
          disabled={!isValid || intent === INTENTS.UNKNOWN || isSubmitting}
          className="w-full sm:flex-1 min-h-[48px] py-3 rounded-2xl bg-[var(--color-forest)] hover:bg-[var(--color-forest-dark)] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Saving Transaction...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>Confirm Action</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRecordAgain}
          disabled={isSubmitting}
          className="w-full sm:w-auto min-h-[48px] px-4 py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4 text-amber-700" />
          <span>Record Again</span>
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full sm:w-auto min-h-[48px] px-4 py-3 rounded-2xl text-stone-500 hover:text-stone-700 hover:bg-stone-100 font-bold text-xs flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
