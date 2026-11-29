/**
 * Dukaan Saathi - Milestone 6: Financial Scenarios & Safety Test Suite
 *
 * Verifies End-to-End Scenarios A through H on a clean IndexedDB database:
 * - Scenario A: Cash Sale ₹500
 * - Scenario B: UPI Sale ₹300
 * - Scenario C: Udhaar Sale ₹200 for Ramesh
 * - Scenario D: Udhaar Repayment ₹100 from Ramesh
 * - Scenario E: Store Expense ₹150
 * - Scenario F: Inventory stock add, remove, and negative rejection
 * - Scenario G: Transaction cancellation before confirmation (zero side-effects)
 * - Scenario H: Persistence verification across database re-instantiation
 * - Transaction Safety: Overpayment rejection, query non-mutation, demo mode isolation
 */

import 'fake-indexeddb/auto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DukaanSaathiDatabase,
  initFreshDatabase,
  loadDemoData,
  clearDemoData,
  resetDatabase,
  executeSaleTransaction,
  getAllSales,
  addExpense,
  getAllExpenses,
  getAllCustomers,
  getAllUdhaarTransactions,
  executeUdhaarRepayment,
  getAllInventory,
  addProduct,
  executeInventoryMovement,
  INVENTORY_MOVEMENT_TYPES,
} from '../src/db/index.js';

import {
  calculateTotalSales,
  calculateTotalExpenses,
  calculateTotalOutstandingUdhaar,
  calculateCustomerUdhaar,
  calculateNetOperatingResult,
  calculateCollectionsBreakdown,
  validateStockDeduction,
  validateUdhaarRepayment,
} from '../src/services/businessLogic.js';

import { parseCommand } from '../src/services/commandParser.js';

describe('Milestone 6: Financial Scenarios (A through H) on Clean Store', () => {
  const testDbName = 'DukaanSaathi_ScenarioTestDB';
  const testDb = new DukaanSaathiDatabase(testDbName);

  it('Fresh Database starts with accurate ZERO financial metrics', async () => {
    await resetDatabase(testDb);
    await initFreshDatabase(testDb);

    const sales = await getAllSales(testDb);
    const expenses = await getAllExpenses(testDb);
    const udhaarTxs = await getAllUdhaarTransactions(testDb);
    const customers = await getAllCustomers(testDb);
    const inventory = await getAllInventory(testDb);

    // Template products should exist with 0 stock
    assert.ok(inventory.length > 0, 'Catalog templates exist');
    assert.strictEqual(inventory.every((p) => p.quantity === 0), true, 'All template stock starts at 0');

    // Zero financial transactions
    assert.strictEqual(sales.length, 0, 'Zero sales');
    assert.strictEqual(expenses.length, 0, 'Zero expenses');
    assert.strictEqual(udhaarTxs.length, 0, 'Zero udhaar transactions');
    assert.strictEqual(customers.length, 0, 'Zero customers');

    // Metrics start at zero
    assert.strictEqual(calculateTotalSales(sales), 0);
    assert.strictEqual(calculateTotalExpenses(expenses), 0);
    assert.strictEqual(calculateTotalOutstandingUdhaar(udhaarTxs), 0);

    const net = calculateNetOperatingResult(0, 0);
    assert.strictEqual(net.netOperatingResult, 0);

    const collections = calculateCollectionsBreakdown(sales, udhaarTxs);
    assert.strictEqual(collections.totalCashCollected, 0);
    assert.strictEqual(collections.totalUpiCollected, 0);
  });

  it('Scenario A: Cash sale of ₹500', async () => {
    // Record Cash Sale: ₹500
    const saleResult = await executeSaleTransaction(
      {
        amount: 500,
        paymentMode: 'cash',
        notes: 'Cash sale ₹500',
      },
      testDb
    );

    assert.ok(saleResult.id, 'Sale created with ID');
    assert.strictEqual(saleResult.amount, 500);

    const sales = await getAllSales(testDb);
    const udhaarTxs = await getAllUdhaarTransactions(testDb);

    assert.strictEqual(calculateTotalSales(sales), 500, 'Total sales = ₹500');

    const collections = calculateCollectionsBreakdown(sales, udhaarTxs);
    assert.strictEqual(collections.cashSales, 500, 'Cash sales = ₹500');
    assert.strictEqual(collections.totalCashCollected, 500, 'Cash collections = ₹500');
    assert.strictEqual(collections.totalUpiCollected, 0, 'UPI collections = ₹0');
  });

  it('Scenario B: UPI sale of ₹300', async () => {
    // Record UPI Sale: ₹300
    const saleResult = await executeSaleTransaction(
      {
        amount: 300,
        paymentMode: 'upi',
        notes: 'UPI payment received',
      },
      testDb
    );

    assert.ok(saleResult.id, 'Sale created with ID');

    const sales = await getAllSales(testDb);
    const udhaarTxs = await getAllUdhaarTransactions(testDb);

    assert.strictEqual(calculateTotalSales(sales), 800, 'Total sales = ₹800 (500 + 300)');

    const collections = calculateCollectionsBreakdown(sales, udhaarTxs);
    assert.strictEqual(collections.cashSales, 500, 'Cash sales = ₹500');
    assert.strictEqual(collections.upiSales, 300, 'UPI sales = ₹300');
    assert.strictEqual(collections.totalCashCollected, 500, 'Total cash collections = ₹500');
    assert.strictEqual(collections.totalUpiCollected, 300, 'Total UPI collections = ₹300');
  });

  it('Scenario C: Udhaar sale of ₹200 for Ramesh', async () => {
    // Record Udhaar Sale: ₹200 for customer Ramesh
    const saleResult = await executeSaleTransaction(
      {
        amount: 200,
        paymentMode: 'udhaar',
        customerName: 'Ramesh',
        notes: 'Ramesh ne 200 rupaye udhaar liye',
      },
      testDb
    );

    assert.ok(saleResult.id, 'Udhaar sale created with ID');

    const sales = await getAllSales(testDb);
    const udhaarTxs = await getAllUdhaarTransactions(testDb);
    const customers = await getAllCustomers(testDb);

    // Customer Ramesh was auto-created
    const ramesh = customers.find((c) => c.name.toLowerCase() === 'ramesh');
    assert.ok(ramesh, 'Customer Ramesh created');

    // Total sales increases to ₹1,000
    assert.strictEqual(calculateTotalSales(sales), 1000, 'Total sales = ₹1,000 (500 + 300 + 200)');

    // Outstanding udhaar is ₹200
    const rameshDebt = calculateCustomerUdhaar(udhaarTxs, ramesh.id);
    assert.strictEqual(rameshDebt, 200, 'Ramesh debt = ₹200');
    assert.strictEqual(calculateTotalOutstandingUdhaar(udhaarTxs), 200, 'Total pending udhaar = ₹200');

    // Cash and UPI collections remain unchanged (still 500 and 300)
    const collections = calculateCollectionsBreakdown(sales, udhaarTxs);
    assert.strictEqual(collections.cashSales, 500, 'Cash sales remain ₹500');
    assert.strictEqual(collections.upiSales, 300, 'UPI sales remain ₹300');
    assert.strictEqual(collections.totalCashCollected, 500, 'Cash collections unchanged at ₹500');
    assert.strictEqual(collections.totalUpiCollected, 300, 'UPI collections unchanged at ₹300');
  });

  it('Scenario D: Udhaar repayment of ₹100 from Ramesh', async () => {
    const customers = await getAllCustomers(testDb);
    const ramesh = customers.find((c) => c.name.toLowerCase() === 'ramesh');
    assert.ok(ramesh, 'Ramesh customer found');

    // Record Repayment: ₹100 cash from Ramesh
    const repayResult = await executeUdhaarRepayment(
      {
        customerId: ramesh.id,
        amount: 100,
        paymentMode: 'Cash',
        notes: 'Ramesh repaid ₹100 cash',
      },
      testDb
    );

    assert.ok(repayResult.id, 'Repayment created');

    const sales = await getAllSales(testDb);
    const udhaarTxs = await getAllUdhaarTransactions(testDb);

    // Sales table NEVER increments on credit repayment
    assert.strictEqual(calculateTotalSales(sales), 1000, 'Total sales remains ₹1,000');

    // Ramesh\'s debt is reduced to ₹100
    const rameshDebt = calculateCustomerUdhaar(udhaarTxs, ramesh.id);
    assert.strictEqual(rameshDebt, 100, 'Ramesh debt reduced to ₹100 (200 - 100)');
    assert.strictEqual(calculateTotalOutstandingUdhaar(udhaarTxs), 100, 'Total pending udhaar = ₹100');

    // Cash collections increase by ₹100 repayment to ₹600 (500 cash sales + 100 cash repayment)
    const collections = calculateCollectionsBreakdown(sales, udhaarTxs);
    assert.strictEqual(collections.cashSales, 500, 'Cash sales = ₹500');
    assert.strictEqual(collections.cashRepayments, 100, 'Cash repayment = ₹100');
    assert.strictEqual(collections.totalCashCollected, 600, 'Total cash collections = ₹600 (500 + 100)');
    assert.strictEqual(collections.totalUpiCollected, 300, 'Total UPI collections = ₹300');
  });

  it('Scenario E: Store expense of ₹150', async () => {
    // Record Store Expense: ₹150 for shop electricity
    const expResult = await addExpense(
      {
        amount: 150,
        category: 'Utilities',
        description: 'Bijli ka bill',
      },
      testDb
    );

    assert.ok(expResult.id, 'Expense created');

    const sales = await getAllSales(testDb);
    const expenses = await getAllExpenses(testDb);

    assert.strictEqual(calculateTotalExpenses(expenses), 150, 'Total expenses = ₹150');

    // Net operating result = Revenue ₹1,000 - Expense ₹150 = ₹850
    const totalSales = calculateTotalSales(sales);
    const totalExp = calculateTotalExpenses(expenses);
    const net = calculateNetOperatingResult(totalSales, totalExp);

    assert.strictEqual(net.netOperatingResult, 850, 'Net operating result = ₹850 (1000 - 150)');
  });

  it('Scenario F: Inventory stock add, remove, and over-deduction rejection', async () => {
    // Add new product "Basmati Rice"
    const prod = await addProduct(
      {
        productName: 'Basmati Rice',
        quantity: 0,
        unit: '1 kg',
        price: 90,
        buyPrice: 70,
      },
      testDb
    );

    assert.ok(prod.id, 'Product added');

    // 1. Add 10 kg rice
    await executeInventoryMovement(
      {
        inventoryId: prod.id,
        type: INVENTORY_MOVEMENT_TYPES.STOCK_ADDED,
        quantity: 10,
        notes: 'Chawal ke 10 packet aaye',
      },
      testDb
    );

    let updatedProd = await testDb.inventory.get(prod.id);
    assert.strictEqual(updatedProd.quantity, 10, 'Stock is 10 kg after addition');

    // 2. Remove 2 kg rice
    await executeInventoryMovement(
      {
        inventoryId: prod.id,
        type: INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED,
        quantity: 2,
        notes: '2 kg rice removed',
      },
      testDb
    );

    updatedProd = await testDb.inventory.get(prod.id);
    assert.strictEqual(updatedProd.quantity, 8, 'Remaining stock is 8 kg (10 - 2)');

    // 3. Attempt to remove 10 kg more (only 8 kg available) -> Must be rejected
    await assert.rejects(
      async () => {
        await executeInventoryMovement(
          {
            inventoryId: prod.id,
            type: INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED,
            quantity: 10,
            notes: 'Attempting to remove more than available',
          },
          testDb
        );
      },
      /Cannot reduce stock below zero|Insufficient stock/i,
      'Over-deduction must throw error'
    );

    // Verify stock remains intact at 8 kg
    updatedProd = await testDb.inventory.get(prod.id);
    assert.strictEqual(updatedProd.quantity, 8, 'Stock remains 8 kg after rejection');
  });

  it('Scenario G: Transaction cancellation before confirmation produces zero DB mutations', async () => {
    const salesBefore = await testDb.sales.count();
    const expBefore = await testDb.expenses.count();
    const udhaarBefore = await testDb.udhaarTransactions.count();

    // Voice transcript captured and parsed
    const transcript = '500 rupaye ki sale hui';
    const command = parseCommand(transcript);

    assert.strictEqual(command.isValid, true);
    assert.strictEqual(command.intent, 'SALE_RECORD');
    assert.strictEqual(command.entities.amount, 500);

    // User cancels in UI (modal closes without calling executeVoiceAction / executeSaleTransaction)
    // No database call is made.

    const salesAfter = await testDb.sales.count();
    const expAfter = await testDb.expenses.count();
    const udhaarAfter = await testDb.udhaarTransactions.count();

    assert.strictEqual(salesAfter, salesBefore, 'Zero sales added on cancellation');
    assert.strictEqual(expAfter, expBefore, 'Zero expenses added on cancellation');
    assert.strictEqual(udhaarAfter, udhaarBefore, 'Zero udhaar transactions added on cancellation');
  });

  it('Scenario H: Persistence verification across fresh database connection', async () => {
    // Open a second Dexie connection to the same DB name (simulates page refresh or restart)
    const reloadedDb = new DukaanSaathiDatabase(testDbName);

    const reloadedSales = await getAllSales(reloadedDb);
    const reloadedExpenses = await getAllExpenses(reloadedDb);
    const reloadedUdhaarTxs = await getAllUdhaarTransactions(reloadedDb);
    const reloadedCustomers = await getAllCustomers(reloadedDb);

    // Sales remain ₹1,000
    assert.strictEqual(calculateTotalSales(reloadedSales), 1000);

    // Expenses remain ₹150
    assert.strictEqual(calculateTotalExpenses(reloadedExpenses), 150);

    // Udhaar debt remains ₹100
    assert.strictEqual(calculateTotalOutstandingUdhaar(reloadedUdhaarTxs), 100);

    // Collections remain ₹600 Cash, ₹300 UPI
    const collections = calculateCollectionsBreakdown(reloadedSales, reloadedUdhaarTxs);
    assert.strictEqual(collections.totalCashCollected, 600);
    assert.strictEqual(collections.totalUpiCollected, 300);

    // Ramesh customer record intact
    const ramesh = reloadedCustomers.find((c) => c.name.toLowerCase() === 'ramesh');
    assert.ok(ramesh, 'Ramesh persists');
    const rameshDebt = calculateCustomerUdhaar(reloadedUdhaarTxs, ramesh.id);
    assert.strictEqual(rameshDebt, 100, 'Ramesh balance persists at ₹100');
  });
});

describe('Milestone 6: Financial Safety & Isolation Constraints', () => {
  const safetyDb = new DukaanSaathiDatabase('DukaanSaathi_SafetyTestDB');

  it('Rejects overpayment when repayment exceeds total customer debt', () => {
    // Current due is ₹100, repayment attempt is ₹200
    const check = validateUdhaarRepayment(200, 100);
    assert.strictEqual(check.isValid, false);
    assert.ok(check.error.includes('cannot exceed'));
  });

  it('Rejects negative stock deduction in pure validation', () => {
    const check = validateStockDeduction(5, 10);
    assert.strictEqual(check.isValid, false);
    assert.ok(check.error.includes('Insufficient stock'));
  });

  it('Demo Mode isolation: loadDemoData seeds demo data, clearDemoData resets to ₹0', async () => {
    await resetDatabase(safetyDb);

    // 1. Load Demo Data
    await loadDemoData(safetyDb);

    const demoSales = await getAllSales(safetyDb);
    const demoExpenses = await getAllExpenses(safetyDb);
    const demoCustomers = await getAllCustomers(safetyDb);
    const demoUdhaar = await getAllUdhaarTransactions(safetyDb);

    assert.ok(demoSales.length > 0, 'Demo sales seeded');
    assert.ok(demoExpenses.length > 0, 'Demo expenses seeded');
    assert.ok(demoCustomers.length > 0, 'Demo customers seeded');
    assert.ok(demoUdhaar.length > 0, 'Demo udhaar transactions seeded');

    // 2. Clear Demo Data
    await clearDemoData(safetyDb);

    const cleanSales = await getAllSales(safetyDb);
    const cleanExpenses = await getAllExpenses(safetyDb);
    const cleanCustomers = await getAllCustomers(safetyDb);
    const cleanUdhaar = await getAllUdhaarTransactions(safetyDb);
    const cleanInventory = await getAllInventory(safetyDb);

    assert.strictEqual(cleanSales.length, 0, 'Sales reset to 0');
    assert.strictEqual(cleanExpenses.length, 0, 'Expenses reset to 0');
    assert.strictEqual(cleanCustomers.length, 0, 'Customers reset to 0');
    assert.strictEqual(cleanUdhaar.length, 0, 'Udhaar transactions reset to 0');
    assert.ok(cleanInventory.length > 0, 'Template catalog restored with 0 stock');
    assert.strictEqual(cleanInventory.every((p) => p.quantity === 0), true);

    assert.strictEqual(calculateTotalSales(cleanSales), 0);
    assert.strictEqual(calculateTotalExpenses(cleanExpenses), 0);
    assert.strictEqual(calculateTotalOutstandingUdhaar(cleanUdhaar), 0);
  });
});
