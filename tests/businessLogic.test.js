import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateTotalSales,
  calculateTotalExpenses,
  calculateCustomerUdhaar,
  calculateTotalOutstandingUdhaar,
  calculateNetOperatingResult,
  calculateCollectionsBreakdown,
  validateAmount,
  validateRepayment,
  validateStockDeduction,
  validateCustomerUnique,
  validateProductUnique,
} from '../src/services/businessLogic.js';

describe('Dukaan Saathi - Milestone 5: Business Logic Engine Tests', () => {
  // Test 1: Total Sales Calculation
  test('1. Total sales calculation: sums completed sales correctly and ignores invalid entries', () => {
    const sales = [
      { id: 1, amount: 500, paymentMode: 'cash' },
      { id: 2, amount: 250.5, paymentMode: 'upi' },
      { id: 3, amount: 300, paymentMode: 'udhaar' },
      { id: 4, amount: -50, paymentMode: 'cash' }, // Invalid, ignored
      { id: 5, amount: 'invalid', paymentMode: 'cash' }, // Invalid, ignored
    ];

    const total = calculateTotalSales(sales);
    assert.equal(total, 1050.5);
    assert.equal(calculateTotalSales([]), 0);
    assert.equal(calculateTotalSales(null), 0);
  });

  // Test 2: Total Expenses Calculation
  test('2. Total expenses calculation: sums recorded expenses accurately', () => {
    const expenses = [
      { id: 1, amount: 180, category: 'Store Expense', description: 'Tea & snacks' },
      { id: 2, amount: 1200, category: 'Utilities', description: 'Electricity bill' },
      { id: 3, amount: 720, category: 'Logistics', description: 'Tempo freight' },
    ];

    const total = calculateTotalExpenses(expenses);
    assert.equal(total, 2100);
    assert.equal(calculateTotalExpenses([]), 0);
  });

  // Test 3: Outstanding Udhaar Calculation Customer-wise
  test('3. Customer-wise outstanding udhaar: credit given minus repayments', () => {
    const transactions = [
      { customerId: 'cust-1', type: 'credit_given', amount: 1000 },
      { customerId: 'cust-1', type: 'repayment', amount: 400 },
      { customerId: 'cust-1', type: 'credit_given', amount: 200 },
      { customerId: 'cust-2', type: 'credit_given', amount: 800 }, // Different customer
    ];

    const cust1Due = calculateCustomerUdhaar(transactions, 'cust-1');
    assert.equal(cust1Due, 800); // 1000 - 400 + 200

    const cust2Due = calculateCustomerUdhaar(transactions, 'cust-2');
    assert.equal(cust2Due, 800);

    const nonExistent = calculateCustomerUdhaar(transactions, 'cust-99');
    assert.equal(nonExistent, 0);
  });

  // Test 4: Total Shop-wide Outstanding Udhaar
  test('4. Total shop outstanding udhaar: aggregates positive balances across all customers', () => {
    const transactions = [
      { customerId: 'cust-1', type: 'credit_given', amount: 1000 },
      { customerId: 'cust-1', type: 'repayment', amount: 400 }, // cust-1 due = 600
      { customerId: 'cust-2', type: 'credit_given', amount: 1500 },
      { customerId: 'cust-2', type: 'repayment', amount: 500 }, // cust-2 due = 1000
      { customerId: 'cust-3', type: 'credit_given', amount: 300 },
      { customerId: 'cust-3', type: 'repayment', amount: 300 }, // cust-3 due = 0
    ];

    const total = calculateTotalOutstandingUdhaar(transactions);
    assert.equal(total, 1600); // 600 + 1000 + 0
  });

  // Test 5: Net Operating Result (Estimate)
  test('5. Net operating result: sales revenue minus expenses, clearly labelled as an estimate', () => {
    const sales = 15000;
    const expenses = 2500;

    const result = calculateNetOperatingResult(sales, expenses);
    assert.equal(result.netOperatingResult, 12500);
    assert.equal(result.isEstimate, true);
    assert.match(result.label, /estimate/i);

    // Also supports array inputs
    const salesArr = [{ amount: 400 }, { amount: 600 }];
    const expArr = [{ amount: 150 }];
    const arrResult = calculateNetOperatingResult(salesArr, expArr);
    assert.equal(arrResult.netOperatingResult, 850);
    assert.equal(arrResult.isEstimate, true);
  });

  // Test 6: Collections Breakdown (Cash vs UPI vs Udhaar)
  test('6. Collections breakdown: separates Cash, UPI collections and uncollected Udhaar sales', () => {
    const sales = [
      { amount: 500, paymentMode: 'cash' },
      { amount: 300, paymentMode: 'cash' },
      { amount: 1200, paymentMode: 'upi' },
      { amount: 400, paymentMode: 'udhaar' }, // Goods sold on credit
    ];

    const udhaarTxs = [
      { type: 'repayment', amount: 200, paymentMode: 'cash' },
      { type: 'repayment', amount: 500, paymentMode: 'upi' },
    ];

    const breakdown = calculateCollectionsBreakdown(sales, udhaarTxs);

    assert.equal(breakdown.cashSales, 800);
    assert.equal(breakdown.upiSales, 1200);
    assert.equal(breakdown.udhaarSales, 400); // Uncollected revenue
    assert.equal(breakdown.cashRepayments, 200);
    assert.equal(breakdown.upiRepayments, 500);
    assert.equal(breakdown.totalCashCollected, 1000); // 800 + 200
    assert.equal(breakdown.totalUpiCollected, 1700);  // 1200 + 500
    assert.equal(breakdown.totalCollections, 2700);   // 1000 + 1700
  });

  // Test 7: Udhaar Repayment Is Not A Sale
  test('7. Udhaar repayment accounting rule: repayment is a debt reduction, not new sales revenue', () => {
    const initialSales = [{ id: 1, amount: 1000, paymentMode: 'cash' }];
    const repayments = [{ customerId: 'cust-1', type: 'repayment', amount: 500, paymentMode: 'cash' }];

    // Sales total remains 1000
    const salesTotal = calculateTotalSales(initialSales);
    assert.equal(salesTotal, 1000);

    // Collections include the cash from repayment
    const breakdown = calculateCollectionsBreakdown(initialSales, repayments);
    assert.equal(breakdown.cashSales, 1000);
    assert.equal(breakdown.cashRepayments, 500);
    assert.equal(breakdown.totalCashCollected, 1500);
  });

  // Test 8: Amount Validation (Reject Zero, Negative, Missing)
  test('8. Amount validation: rejects zero, negative, invalid, or missing financial amounts', () => {
    assert.equal(validateAmount(null).isValid, false);
    assert.equal(validateAmount('').isValid, false);
    assert.equal(validateAmount(0).isValid, false);
    assert.equal(validateAmount(-100).isValid, false);
    assert.equal(validateAmount('abc').isValid, false);
    assert.equal(validateAmount(Infinity).isValid, false);

    const validNum = validateAmount(450);
    assert.equal(validNum.isValid, true);
    assert.equal(validNum.value, 450);

    const validStr = validateAmount('1250.50');
    assert.equal(validStr.isValid, true);
    assert.equal(validStr.value, 1250.5);
  });

  // Test 9: Udhaar Repayment Exceeding Outstanding Balance Rejection
  test('9. Repayment validation: rejects repayments exceeding customer outstanding balance', () => {
    const currentDue = 500;

    // Valid partial repayment
    const partial = validateRepayment(200, currentDue);
    assert.equal(partial.isValid, true);
    assert.equal(partial.value, 200);

    // Valid full settlement
    const full = validateRepayment(500, currentDue);
    assert.equal(full.isValid, true);
    assert.equal(full.value, 500);

    // Overpayment rejected
    const over = validateRepayment(600, currentDue);
    assert.equal(over.isValid, false);
    assert.match(over.error, /cannot exceed/i);

    // Repayment when balance is zero rejected
    const zeroDue = validateRepayment(100, 0);
    assert.equal(zeroDue.isValid, false);
    assert.match(zeroDue.error, /no outstanding udhaar/i);
  });

  // Test 10: Stock Deduction Prevents Negative Inventory
  test('10. Inventory rule: stock deduction prevents inventory quantity from becoming negative', () => {
    const currentStock = 10;

    // Valid deduction
    const validDeduction = validateStockDeduction(currentStock, 4);
    assert.equal(validDeduction.isValid, true);
    assert.equal(validDeduction.remaining, 6);

    // Valid exact clearing
    const exactClear = validateStockDeduction(currentStock, 10);
    assert.equal(exactClear.isValid, true);
    assert.equal(exactClear.remaining, 0);

    // Excessive deduction rejected
    const excessive = validateStockDeduction(currentStock, 15);
    assert.equal(excessive.isValid, false);
    assert.match(excessive.error, /insufficient stock/i);

    // Invalid negative deduction quantity rejected
    assert.equal(validateStockDeduction(currentStock, -2).isValid, false);
    assert.equal(validateStockDeduction(currentStock, 0).isValid, false);
  });

  // Test 11: Duplicate Customer Prevention
  test('11. Customer uniqueness: prevents duplicate customer creation case-insensitively', () => {
    const existing = [
      { id: '1', name: 'Ramesh Kumar' },
      { id: '2', name: 'Suresh Sweet' },
    ];

    assert.equal(validateCustomerUnique('Ramesh Kumar', existing).isValid, false);
    assert.equal(validateCustomerUnique('ramesh kumar', existing).isValid, false);
    assert.equal(validateCustomerUnique('  RAMESH KUMAR  ', existing).isValid, false);

    assert.equal(validateCustomerUnique('Ganesh Rao', existing).isValid, true);
    assert.equal(validateCustomerUnique('', existing).isValid, false);

    // Exclude self during update
    assert.equal(validateCustomerUnique('Ramesh Kumar', existing, '1').isValid, true);
  });

  // Test 12: Duplicate Product Prevention
  test('12. Product uniqueness: prevents duplicate product creation case-insensitively', () => {
    const existing = [
      { id: '1', productName: 'Aashirvaad Chakki Atta' },
      { id: '2', productName: 'Fortune Mustard Oil' },
    ];

    assert.equal(validateProductUnique('Aashirvaad Chakki Atta', existing).isValid, false);
    assert.equal(validateProductUnique('aashirvaad chakki atta', existing).isValid, false);

    assert.equal(validateProductUnique('Tata Salt Iodized', existing).isValid, true);
    assert.equal(validateProductUnique('', existing).isValid, false);

    // Exclude self during update
    assert.equal(validateProductUnique('Aashirvaad Chakki Atta', existing, '1').isValid, true);
  });
});
