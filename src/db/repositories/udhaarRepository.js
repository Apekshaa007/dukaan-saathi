/**
 * Dukaan Saathi - Udhaar Repository
 * Handles credit management, ledger updates, repayments, and balance checks.
 *
 * SAFETY RULES:
 * - Udhaar repayment MUST NOT be recorded as a sale.
 * - Repayments exceeding outstanding balance are rejected.
 */

import { db } from '../database.js';
import { UDHAAR_TYPES } from '../schema.js';
import {
  validateAmount,
  validateRepayment,
  calculateCustomerUdhaar,
} from '../../services/businessLogic.js';

export async function getAllUdhaarTransactions(database = db) {
  return database.udhaarTransactions.orderBy('timestamp').reverse().toArray();
}

export async function getTransactionsByCustomer(customerId, database = db) {
  if (!customerId) return [];
  const cid = String(customerId);
  const all = await database.udhaarTransactions.toArray();
  return all.filter((t) => String(t.customerId) === cid);
}

/**
 * Executes an udhaar repayment atomically.
 * Verifies outstanding balance and rejects overpayment.
 * IMPORTANT: This operation does NOT touch the sales table.
 *
 * @param {Object} repaymentData
 * @param {string|number} repaymentData.customerId
 * @param {number} repaymentData.amount
 * @param {string} [repaymentData.paymentMode='Cash'] - Cash or UPI
 * @param {string} [repaymentData.notes='']
 * @param {Dexie} [database=db]
 */
export async function executeUdhaarRepayment(repaymentData, database = db) {
  const {
    customerId,
    amount,
    paymentMode = 'Cash',
    notes = 'Credit account repayment',
  } = repaymentData;

  if (!customerId) {
    throw new Error('Customer ID is required for recording an udhaar repayment.');
  }

  let transactionId = null;
  let remainingBalance = 0;

  await database.transaction(
    'rw',
    [database.customers, database.udhaarTransactions],
    async () => {
      // 1. Verify customer exists
      const customer = await database.customers.get(customerId);
      if (!customer) {
        throw new Error(`Customer with ID ${customerId} not found.`);
      }

      // 2. Calculate current outstanding balance
      const customerTxs = await database.udhaarTransactions
        .filter((t) => String(t.customerId) === String(customerId))
        .toArray();

      const currentDue = calculateCustomerUdhaar(customerTxs, customerId);

      // 3. Validate repayment amount against current balance
      const repaymentVal = validateRepayment(amount, currentDue);
      if (!repaymentVal.isValid) {
        throw new Error(repaymentVal.error);
      }

      // 4. Record repayment transaction
      const nowIso = new Date().toISOString();
      transactionId = await database.udhaarTransactions.add({
        customerId,
        type: UDHAAR_TYPES.REPAYMENT,
        amount: repaymentVal.value,
        paymentMode: paymentMode || 'Cash',
        timestamp: nowIso,
        notes: notes || `Credit repayment received from ${customer.name}`,
      });

      remainingBalance = Math.max(0, currentDue - repaymentVal.value);
    }
  );

  return {
    id: transactionId,
    customerId,
    amount,
    type: UDHAAR_TYPES.REPAYMENT,
    remainingBalance,
  };
}

/**
 * Records an udhaar credit debit (credit given) for a customer
 *
 * @param {Object} creditData
 * @param {string|number} creditData.customerId
 * @param {number} creditData.amount
 * @param {string} [creditData.notes='']
 * @param {Dexie} [database=db]
 */
export async function executeUdhaarCredit(creditData, database = db) {
  const { customerId, amount, notes = 'Credit purchase' } = creditData;

  if (!customerId) {
    throw new Error('Customer ID is required for recording credit.');
  }

  const amountVal = validateAmount(amount);
  if (!amountVal.isValid) {
    throw new Error(amountVal.error);
  }

  let transactionId = null;
  let newBalance = 0;

  await database.transaction(
    'rw',
    [database.customers, database.udhaarTransactions],
    async () => {
      const customer = await database.customers.get(customerId);
      if (!customer) {
        throw new Error(`Customer with ID ${customerId} not found.`);
      }

      const customerTxs = await database.udhaarTransactions
        .filter((t) => String(t.customerId) === String(customerId))
        .toArray();

      const currentDue = calculateCustomerUdhaar(customerTxs, customerId);

      const nowIso = new Date().toISOString();
      transactionId = await database.udhaarTransactions.add({
        customerId,
        type: UDHAAR_TYPES.CREDIT_GIVEN,
        amount: amountVal.value,
        paymentMode: 'Udhaar',
        timestamp: nowIso,
        notes: notes || `Credit given to ${customer.name}`,
      });

      newBalance = currentDue + amountVal.value;
    }
  );

  return {
    id: transactionId,
    customerId,
    amount: amountVal.value,
    type: UDHAAR_TYPES.CREDIT_GIVEN,
    newBalance,
  };
}
