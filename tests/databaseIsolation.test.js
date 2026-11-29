/**
 * Dukaan Saathi - Milestone 7: Database Isolation & Integrity Test Suite
 *
 * Verifies strict separation between Live Shop Data and Demo Presentation Data:
 * 1. Fresh installation starts clean at ₹0 in liveDb.
 * 2. Real transactions recorded in liveDb persist without pollution.
 * 3. Loading demo data seeds demoDb without altering liveDb.
 * 4. Mutations performed in demo mode affect ONLY demoDb.
 * 5. Switching back to live mode displays original live records completely intact.
 * 6. Clearing demo data wipes demoDb and NEVER clears liveDb records.
 * 7. Refresh persistence preserves live records across connection restarts.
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
  getAllExpenses,
  getAllCustomers,
  getAllUdhaarTransactions,
  getAllInventory,
} from '../src/db/index.js';

import {
  calculateTotalSales,
  calculateTotalExpenses,
  calculateTotalOutstandingUdhaar,
  calculateCollectionsBreakdown,
} from '../src/services/businessLogic.js';

describe('Milestone 7: Demo & Live Data Isolation Architecture', () => {
  const liveDbName = 'DukaanSaathi_Live_Test';
  const demoDbName = 'DukaanSaathi_Demo_Test';

  const testLiveDb = new DukaanSaathiDatabase(liveDbName);
  const testDemoDb = new DukaanSaathiDatabase(demoDbName);

  it('1. Fresh installation initializes liveDb with ₹0 metrics and empty ledgers', async () => {
    await resetDatabase(testLiveDb);
    await initFreshDatabase(testLiveDb);

    const liveSales = await getAllSales(testLiveDb);
    const liveExpenses = await getAllExpenses(testLiveDb);
    const liveCustomers = await getAllCustomers(testLiveDb);
    const liveUdhaar = await getAllUdhaarTransactions(testLiveDb);
    const liveInventory = await getAllInventory(testLiveDb);

    assert.strictEqual(liveSales.length, 0, 'Zero live sales');
    assert.strictEqual(liveExpenses.length, 0, 'Zero live expenses');
    assert.strictEqual(liveCustomers.length, 0, 'Zero live customers');
    assert.strictEqual(liveUdhaar.length, 0, 'Zero live credit ledgers');
    assert.ok(liveInventory.length > 0, 'Catalog templates exist');
    assert.strictEqual(liveInventory.every((p) => p.quantity === 0), true, 'All catalog stock starts at 0');

    assert.strictEqual(calculateTotalSales(liveSales), 0);
    assert.strictEqual(calculateTotalExpenses(liveExpenses), 0);
    assert.strictEqual(calculateTotalOutstandingUdhaar(liveUdhaar), 0);
  });

  it('2. Records real shop transaction of ₹500 cash in liveDb', async () => {
    const saleResult = await executeSaleTransaction(
      {
        amount: 500,
        paymentMode: 'cash',
        notes: 'Real shop morning sale',
      },
      testLiveDb
    );

    assert.ok(saleResult.id);
    const liveSales = await getAllSales(testLiveDb);
    assert.strictEqual(liveSales.length, 1, 'Exactly 1 real sale');
    assert.strictEqual(calculateTotalSales(liveSales), 500, 'Live total sales = ₹500');

    const collections = calculateCollectionsBreakdown(liveSales, []);
    assert.strictEqual(collections.totalCashCollected, 500);
  });

  it('3. Loading demo data seeds demoDb while leaving liveDb 100% untouched', async () => {
    // Seed demoDb with sample presentation data
    await resetDatabase(testDemoDb);
    await loadDemoData(testDemoDb);

    const demoSales = await getAllSales(testDemoDb);
    const demoExpenses = await getAllExpenses(testDemoDb);
    const demoCustomers = await getAllCustomers(testDemoDb);

    assert.ok(demoSales.length > 0, 'Demo sales exist in demoDb');
    assert.ok(demoExpenses.length > 0, 'Demo expenses exist in demoDb');
    assert.ok(demoCustomers.length > 0, 'Demo customers exist in demoDb');

    // CRITICAL CHECK: liveDb must remain COMPLETELY UNTOUCHED!
    const liveSales = await getAllSales(testLiveDb);
    const liveExpenses = await getAllExpenses(testLiveDb);
    const liveCustomers = await getAllCustomers(testLiveDb);

    assert.strictEqual(liveSales.length, 1, 'liveDb still has exactly 1 real sale');
    assert.strictEqual(calculateTotalSales(liveSales), 500, 'liveDb total sales remain ₹500');
    assert.strictEqual(liveExpenses.length, 0, 'liveDb expenses remain 0 (no sample expenses mixed)');
    assert.strictEqual(liveCustomers.length, 0, 'liveDb customers remain 0 (no sample customers mixed)');
  });

  it('4. Transactions added during demo mode mutate ONLY demoDb', async () => {
    // Add a demonstration sale of ₹250 UPI in demoDb
    const demoSaleResult = await executeSaleTransaction(
      {
        amount: 250,
        paymentMode: 'upi',
        notes: 'Presentation demo sale',
      },
      testDemoDb
    );

    assert.ok(demoSaleResult.id);

    // Verify demoDb recorded the sale
    const demoSales = await getAllSales(testDemoDb);
    const hasDemoTx = demoSales.some((s) => s.id === demoSaleResult.id);
    assert.ok(hasDemoTx, 'Demo sale found in demoDb');

    // Verify liveDb was NOT mutated
    const liveSales = await getAllSales(testLiveDb);
    assert.strictEqual(liveSales.length, 1, 'liveDb count unchanged');
    assert.strictEqual(calculateTotalSales(liveSales), 500, 'liveDb total sales remains ₹500');
  });

  it('5. Switching back to Live Mode yields original live records completely intact', async () => {
    // Simulate reading liveDb on mode switch
    const liveSales = await getAllSales(testLiveDb);
    const liveExpenses = await getAllExpenses(testLiveDb);
    const liveCustomers = await getAllCustomers(testLiveDb);

    assert.strictEqual(liveSales.length, 1);
    assert.strictEqual(liveSales[0].amount, 500);
    assert.strictEqual(liveSales[0].notes, 'Real shop morning sale');
    assert.strictEqual(liveExpenses.length, 0);
    assert.strictEqual(liveCustomers.length, 0);
  });

  it('6. Clearing demo data wipes demoDb and NEVER clears liveDb records', async () => {
    // Clear demo database
    await clearDemoData(testDemoDb);

    // Verify demoDb is wiped
    const demoSales = await getAllSales(testDemoDb);
    const demoExpenses = await getAllExpenses(testDemoDb);
    const demoCustomers = await getAllCustomers(testDemoDb);

    assert.strictEqual(demoSales.length, 0, 'Demo sales wiped');
    assert.strictEqual(demoExpenses.length, 0, 'Demo expenses wiped');
    assert.strictEqual(demoCustomers.length, 0, 'Demo customers wiped');

    // CRITICAL: Verify liveDb records are 100% PRESERVED
    const liveSales = await getAllSales(testLiveDb);
    assert.strictEqual(liveSales.length, 1, 'Real shop records NOT cleared');
    assert.strictEqual(liveSales[0].amount, 500, 'Real shop record value intact');
    assert.strictEqual(calculateTotalSales(liveSales), 500, 'Real sales metric intact at ₹500');
  });

  it('7. Fresh re-instantiation preserves liveDb across restarts', async () => {
    // Open a new connection to liveDbName (simulating page reload)
    const reloadedLiveDb = new DukaanSaathiDatabase(liveDbName);
    const sales = await getAllSales(reloadedLiveDb);

    assert.strictEqual(sales.length, 1);
    assert.strictEqual(sales[0].amount, 500);
    assert.strictEqual(calculateTotalSales(sales), 500);
  });
});
