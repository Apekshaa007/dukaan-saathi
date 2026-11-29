/**
 * Dukaan Saathi - Business Logic Service
 * Pure JavaScript calculations and business validation rules.
 * Independent of React components and UI state.
 *
 * BUSINESS RULES:
 * 1. Total sales = sum of completed sales.
 * 2. Total expenses = sum of recorded expenses.
 * 3. Outstanding udhaar = total credit given minus total repayments, customer-wise.
 * 4. Net operating result = sales revenue minus expenses, clearly labelled as an estimate rather than accounting profit.
 * 5. Cash and UPI collections must be distinguishable from udhaar sales.
 * 6. Udhaar repayment must not be recorded as a new sale.
 * 7. Damaged inventory must not be recorded as a sale.
 * 8. Inventory quantity must never become negative.
 * 9. Reject zero, negative, invalid, or missing financial amounts.
 * 10. Reject repayments exceeding the customer's outstanding balance.
 * 11. Do not silently create duplicate customers or products.
 */

/**
 * Calculates total sales revenue from completed sales
 * @param {Array} sales - List of sales records
 * @returns {number} Sum of completed sales
 */
export function calculateTotalSales(sales = []) {
  if (!Array.isArray(sales)) return 0;
  return sales.reduce((sum, s) => {
    const amount = Number(s?.amount);
    return !Number.isNaN(amount) && amount > 0 ? sum + amount : sum;
  }, 0);
}

/**
 * Calculates total shop expenses from recorded expenses
 * @param {Array} expenses - List of expense records
 * @returns {number} Sum of recorded expenses
 */
export function calculateTotalExpenses(expenses = []) {
  if (!Array.isArray(expenses)) return 0;
  return expenses.reduce((sum, e) => {
    const amount = Number(e?.amount);
    return !Number.isNaN(amount) && amount > 0 ? sum + amount : sum;
  }, 0);
}

/**
 * Calculates outstanding udhaar for a specific customer
 * @param {Array} udhaarTransactions - List of udhaar transaction records
 * @param {string|number} customerId - Target customer ID
 * @returns {number} Outstanding balance (credit_given - repayment)
 */
export function calculateCustomerUdhaar(udhaarTransactions = [], customerId) {
  if (!Array.isArray(udhaarTransactions) || !customerId) return 0;

  const targetIdStr = String(customerId);
  let balance = 0;

  for (const tx of udhaarTransactions) {
    if (String(tx.customerId) === targetIdStr) {
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'credit_given' || tx.type === 'debit') {
        balance += amount;
      } else if (tx.type === 'repayment' || tx.type === 'credit') {
        balance -= amount;
      }
    }
  }

  return Math.max(0, balance);
}

/**
 * Calculates total shop-wide outstanding udhaar across all customers
 * @param {Array} udhaarTransactions - All udhaar transaction records
 * @returns {number} Total outstanding credit due to the shop
 */
export function calculateTotalOutstandingUdhaar(udhaarTransactions = []) {
  if (!Array.isArray(udhaarTransactions)) return 0;

  const customerBalances = new Map();

  for (const tx of udhaarTransactions) {
    if (!tx || !tx.customerId) continue;
    const cid = String(tx.customerId);
    const prev = customerBalances.get(cid) || 0;
    const amount = Number(tx.amount) || 0;

    if (tx.type === 'credit_given' || tx.type === 'debit') {
      customerBalances.set(cid, prev + amount);
    } else if (tx.type === 'repayment' || tx.type === 'credit') {
      customerBalances.set(cid, prev - amount);
    }
  }

  let totalOutstanding = 0;
  for (const balance of customerBalances.values()) {
    if (balance > 0) {
      totalOutstanding += balance;
    }
  }

  return totalOutstanding;
}

/**
 * Calculates net operating result (sales revenue minus expenses).
 * Clearly labelled as an operational estimate rather than accounting profit.
 * @param {Array|number} sales - List of sales records OR total sales amount
 * @param {Array|number} expenses - List of expense records OR total expenses amount
 * @returns {Object} { netOperatingResult, isEstimate, label }
 */
export function calculateNetOperatingResult(sales = 0, expenses = 0) {
  const totalSales = typeof sales === 'number' ? sales : calculateTotalSales(sales);
  const totalExpenses = typeof expenses === 'number' ? expenses : calculateTotalExpenses(expenses);
  const net = totalSales - totalExpenses;

  return {
    netOperatingResult: net,
    isEstimate: true,
    label: 'Estimated Operating Result (Sales Revenue minus Expenses)',
  };
}

/**
 * Calculates collection breakdown distinguishing Cash, UPI collections and Udhaar sales
 * Note: Udhaar repayments are collections, not sales.
 * @param {Array} sales - List of sales records
 * @param {Array} udhaarTransactions - List of udhaar transactions
 * @returns {Object} Collections breakdown
 */
export function calculateCollectionsBreakdown(sales = [], udhaarTransactions = []) {
  let cashSales = 0;
  let upiSales = 0;
  let udhaarSales = 0; // Uncollected revenue at point of sale

  if (Array.isArray(sales)) {
    for (const s of sales) {
      const amt = Number(s?.amount) || 0;
      const mode = (s?.paymentMode || 'cash').toLowerCase();

      if (mode === 'cash') {
        cashSales += amt;
      } else if (mode === 'upi') {
        upiSales += amt;
      } else if (mode === 'udhaar' || mode === 'credit') {
        udhaarSales += amt;
      } else {
        cashSales += amt;
      }
    }
  }

  let cashRepayments = 0;
  let upiRepayments = 0;

  if (Array.isArray(udhaarTransactions)) {
    for (const tx of udhaarTransactions) {
      if (tx?.type === 'repayment' || tx?.type === 'credit') {
        const amt = Number(tx?.amount) || 0;
        const mode = (tx?.paymentMode || 'cash').toLowerCase();
        if (mode === 'upi') {
          upiRepayments += amt;
        } else {
          cashRepayments += amt;
        }
      }
    }
  }

  const totalCashCollected = cashSales + cashRepayments;
  const totalUpiCollected = upiSales + upiRepayments;
  const totalCollections = totalCashCollected + totalUpiCollected;

  return {
    cashSales,
    upiSales,
    udhaarSales, // Revenue delivered on credit, NOT yet collected
    cashRepayments,
    upiRepayments,
    totalCashCollected,
    totalUpiCollected,
    totalCollections, // Total money collected into the till today
  };
}

// -------------------------------------------------------------
// Validation Functions
// -------------------------------------------------------------

/**
 * Validates a financial amount
 * Must be a positive, finite number > 0
 * @param {any} amount
 * @returns {Object} { isValid, error, value }
 */
export function validateAmount(amount) {
  if (amount === null || amount === undefined || amount === '') {
    return { isValid: false, error: 'Amount is required and cannot be empty.' };
  }

  const num = Number(amount);
  if (Number.isNaN(num) || !Number.isFinite(num)) {
    return { isValid: false, error: 'Amount must be a valid numeric value.' };
  }

  if (num <= 0) {
    return { isValid: false, error: 'Amount must be greater than zero.' };
  }

  return { isValid: true, value: num };
}

/**
 * Validates an udhaar repayment against a customer's outstanding balance
 * Rejects repayments exceeding the customer's outstanding balance
 * @param {number} amount - Repayment amount
 * @param {number} outstandingBalance - Customer current balance
 * @returns {Object} { isValid, error, value }
 */
export function validateRepayment(amount, outstandingBalance) {
  const amountVal = validateAmount(amount);
  if (!amountVal.isValid) {
    return amountVal;
  }

  const due = Number(outstandingBalance) || 0;
  if (due <= 0) {
    return {
      isValid: false,
      error: 'This customer has no outstanding udhaar balance to repay.',
    };
  }

  if (amountVal.value > due) {
    return {
      isValid: false,
      error: `Repayment amount (₹${amountVal.value}) cannot exceed the customer's outstanding balance of ₹${due}.`,
    };
  }

  return { isValid: true, value: amountVal.value };
}

export const validateUdhaarRepayment = validateRepayment;

/**
 * Validates stock deduction to prevent inventory from becoming negative
 * @param {number} currentQuantity - Current quantity in stock
 * @param {number} quantityToRemove - Quantity to deduct
 * @returns {Object} { isValid, error, remaining }
 */
export function validateStockDeduction(currentQuantity, quantityToRemove) {
  const current = Number(currentQuantity) || 0;
  const toRemove = Number(quantityToRemove);

  if (Number.isNaN(toRemove) || toRemove <= 0) {
    return { isValid: false, error: 'Quantity to remove must be greater than zero.' };
  }

  if (toRemove > current) {
    return {
      isValid: false,
      error: `Insufficient stock. Current stock is ${current}, cannot remove ${toRemove}.`,
    };
  }

  return { isValid: true, remaining: current - toRemove };
}

/**
 * Validates that a customer name is unique (case-insensitive, trimmed)
 * @param {string} name - New customer name
 * @param {Array} existingCustomers - Existing customers list
 * @param {string|number} excludeId - Optional ID to ignore during updates
 * @returns {Object} { isValid, error }
 */
export function validateCustomerUnique(name, existingCustomers = [], excludeId = null) {
  const cleanName = (name || '').trim().toLowerCase();
  if (!cleanName) {
    return { isValid: false, error: 'Customer name is required.' };
  }

  const duplicate = existingCustomers.some((c) => {
    if (excludeId && String(c.id) === String(excludeId)) {
      return false;
    }
    return (c.name || '').trim().toLowerCase() === cleanName;
  });

  if (duplicate) {
    return {
      isValid: false,
      error: `A customer named "${name.trim()}" already exists. Please choose a distinct name.`,
    };
  }

  return { isValid: true };
}

/**
 * Validates that a product name is unique (case-insensitive, trimmed)
 * @param {string} productName - New product name
 * @param {Array} existingProducts - Existing products list
 * @param {string|number} excludeId - Optional ID to ignore during updates
 * @returns {Object} { isValid, error }
 */
export function validateProductUnique(productName, existingProducts = [], excludeId = null) {
  const cleanName = (productName || '').trim().toLowerCase();
  if (!cleanName) {
    return { isValid: false, error: 'Product name is required.' };
  }

  const duplicate = existingProducts.some((p) => {
    if (excludeId && String(p.id) === String(excludeId)) {
      return false;
    }
    const existingName = (p.productName || p.name || '').trim().toLowerCase();
    return existingName === cleanName;
  });

  if (duplicate) {
    return {
      isValid: false,
      error: `A product named "${productName.trim()}" already exists.`,
    };
  }

  return { isValid: true };
}

/**
 * Returns transaction-specific receipt amount label based on transaction type and payment mode.
 * @param {Object} tx - Transaction record
 * @returns {string} Accurate descriptive receipt amount label
 */
export function getReceiptAmountLabel(tx) {
  if (!tx) return 'Total Amount';
  if (tx.type === 'expense') {
    return 'Expense Amount';
  }
  if (tx.type === 'udhaar_payment') {
    return 'Repayment Amount';
  }
  if (tx.type === 'sale') {
    const mode = (tx.paymentMode || '').toLowerCase();
    if (mode === 'udhaar' || mode === 'credit') {
      return 'Credit Purchase Amount';
    }
    return 'Total Paid Amount';
  }
  return 'Total Paid Amount';
}

/**
 * Returns transaction badge label and Tailwind styling for receipts.
 * @param {Object} tx - Transaction record
 * @returns {{ text: string, bg: string }}
 */
export function getReceiptBadgeInfo(tx) {
  if (!tx) return { text: 'Transaction', bg: 'bg-stone-100 text-stone-800' };
  if (tx.type === 'expense') {
    return { text: 'Store Expense', bg: 'bg-stone-100 text-stone-800' };
  }
  if (tx.type === 'udhaar_payment') {
    const isUpi = (tx.paymentMode || '').toLowerCase() === 'upi';
    return {
      text: isUpi ? 'UPI Repayment' : 'Cash Repayment',
      bg: 'bg-blue-100 text-blue-800',
    };
  }
  const mode = (tx.paymentMode || '').toLowerCase();
  if (mode === 'udhaar' || mode === 'credit') {
    return { text: 'Credit Ledger Entry', bg: 'bg-amber-100 text-amber-900' };
  }
  if (mode === 'upi') {
    return { text: 'Online UPI Payment', bg: 'bg-purple-100 text-purple-800' };
  }
  return { text: 'Cash Payment', bg: 'bg-emerald-100 text-emerald-800' };
}

/**
 * Formats a date using Indian locale into standard display format (e.g., '29 November 2026').
 * @param {Date|string|number} [date=new Date()] - Date to format
 * @returns {string} Formatted date string
 */
export function formatCurrentDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}


