/**
 * Dukaan Saathi - Production Audit Fixes Verification Test Suite
 *
 * Verifies:
 * 1. FIX 1: Manual billing checkout async execution, success resolution, failure handling, and submission locking.
 * 2. FIX 2: Today's sales breakdown (Cash, UPI, Udhaar separated; Udhaar does not inflate cash/UPI collections; zero values handled cleanly).
 * 3. FIX 3: Estimated profit calculation and caption verification (no 18% claim, sales minus expenses).
 */

import 'fake-indexeddb/auto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  DukaanSaathiDatabase,
  initFreshDatabase,
  resetDatabase,
  executeSaleTransaction,
  getAllInventory,
  addCustomer,
  executeUdhaarCredit,
  executeUdhaarRepayment,
} from '../src/db/index.js';

import {
  calculateTotalSales,
  calculateNetOperatingResult,
  calculateCollectionsBreakdown,
  getReceiptAmountLabel,
  getReceiptBadgeInfo,
  formatCurrentDate,
} from '../src/services/businessLogic.js';



describe('Production Audit Fixes Test Suite', () => {
  const testDbName = 'DukaanSaathi_ProdFixesDB';
  const testDb = new DukaanSaathiDatabase(testDbName);

  it('1. FIX 1: Manual checkout resolves sale asynchronously with accurate transaction object', async () => {
    await resetDatabase(testDb);
    await initFreshDatabase(testDb);

    // Initial item stock in catalog
    const allInv = await getAllInventory(testDb);
    const atta = allInv.find((i) => i.productName.includes('Atta'));
    assert.ok(atta, 'Atta exists in inventory catalog');

    // Add stock of 10 to Atta
    await testDb.inventory.update(atta.id, { quantity: 10 });

    // Simulate async addSale as implemented in ShopContext and awaited in SalesPage
    const cart = [
      { id: atta.id, name: atta.productName, price: 210, quantity: 2 },
    ];
    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const saleResult = await executeSaleTransaction(
      {
        amount: totalAmount,
        paymentMode: 'cash',
        customerName: 'Walk-in Cash Customer',
        customerId: null,
        items: cart.map((i) => ({ inventoryId: i.id, quantity: i.quantity, name: i.name })),
        notes: 'Aashirvaad Atta (2)',
      },
      testDb
    );

    // Resolved transaction object checks
    assert.ok(saleResult.id, 'Transaction ID exists');
    assert.strictEqual(saleResult.amount, 420, 'Resolved transaction amount is 420');
    assert.strictEqual(saleResult.paymentMode, 'cash');
    assert.strictEqual(saleResult.customerName, 'Walk-in Cash Customer');

    // Verify inventory deduction
    const updatedAtta = await testDb.inventory.get(atta.id);
    assert.strictEqual(updatedAtta.quantity, 8, 'Inventory decremented from 10 to 8');
  });

  it('2. FIX 1: Checkout failure handling preserves cart and rejects over-deduction', async () => {
    const allInv = await getAllInventory(testDb);
    const atta = await testDb.inventory.get(allInv[0].id);

    // Attempt to sell 50 units when only 8 are available
    const overCart = [
      { id: atta.id, name: atta.productName, price: 210, quantity: 50 },
    ];

    let errorCaught = null;
    try {
      await executeSaleTransaction(
        {
          amount: 50 * 210,
          paymentMode: 'cash',
          items: overCart.map((i) => ({ inventoryId: i.id, quantity: i.quantity, name: i.name })),
        },
        testDb
      );
    } catch (err) {
      errorCaught = err;
    }

    assert.ok(errorCaught, 'Expected transaction to fail on stock over-deduction');
    assert.match(errorCaught.message, /Insufficient stock/i);

    // Verify stock was NOT altered
    const unchangedAtta = await testDb.inventory.get(atta.id);
    assert.strictEqual(unchangedAtta.quantity, 8, 'Stock remains 8 after failed checkout');
  });

  it('3. FIX 1: SalesPage source inspection verifies async handleCompleteSale, error banner, and submission lock', () => {
    const salesPageContent = fs.readFileSync(path.resolve('src/pages/SalesPage.jsx'), 'utf-8');

    // 1. handleCompleteSale is async
    assert.match(salesPageContent, /const handleCompleteSale = async \(\) =>/);

    // 2. await addSale()
    assert.match(salesPageContent, /await addSale\(/);

    // 3. Clear cart occurs after await
    const awaitIndex = salesPageContent.indexOf('await addSale(');
    const clearCartIndex = salesPageContent.indexOf('clearCart();', awaitIndex);
    assert.ok(clearCartIndex > awaitIndex, 'clearCart() must execute after await addSale()');

    // 4. Submission lock & finally reset
    assert.match(salesPageContent, /setIsSubmitting\(true\)/);
    assert.match(salesPageContent, /setIsSubmitting\(false\)/);
    assert.match(salesPageContent, /finally\s*\{[\s\S]*setIsSubmitting\(false\)/);

    // 5. Error state and error banner present
    assert.match(salesPageContent, /saleErrorMessage/);
    assert.match(salesPageContent, /Unable to complete sale/);
  });

  it('4. FIX 2: Collections breakdown accurately distinguishes Cash, UPI, and Udhaar without double counting', () => {
    const sales = [
      { amount: 500, paymentMode: 'cash' },
      { amount: 300, paymentMode: 'upi' },
      { amount: 400, paymentMode: 'udhaar' },
    ];

    const udhaarTxs = [
      { type: 'repayment', amount: 150, paymentMode: 'cash' },
    ];

    const totalSales = calculateTotalSales(sales);
    const breakdown = calculateCollectionsBreakdown(sales, udhaarTxs);

    // Total gross sales includes all 3 channels
    assert.strictEqual(totalSales, 1200);

    // Breakdown accurately distinguishes modes
    assert.strictEqual(breakdown.cashSales, 500);
    assert.strictEqual(breakdown.upiSales, 300);
    assert.strictEqual(breakdown.udhaarSales, 400);

    // Udhaar sales are NOT counted in cash or UPI collections
    assert.strictEqual(breakdown.totalCashCollected, 650); // 500 cash sale + 150 repayment
    assert.strictEqual(breakdown.totalUpiCollected, 300);   // 300 upi sale + 0 upi repayment
    assert.strictEqual(breakdown.totalCollections, 950);     // 650 + 300 (does not include 400 udhaar sale!)
  });

  it('5. FIX 2: Zero values handled cleanly in sales breakdown', () => {
    const breakdown = calculateCollectionsBreakdown([], []);
    assert.strictEqual(breakdown.cashSales, 0);
    assert.strictEqual(breakdown.upiSales, 0);
    assert.strictEqual(breakdown.udhaarSales, 0);
    assert.strictEqual(breakdown.totalCashCollected, 0);
    assert.strictEqual(breakdown.totalUpiCollected, 0);
    assert.strictEqual(breakdown.totalCollections, 0);
    assert.strictEqual(calculateTotalSales([]), 0);
  });

  it('6. FIX 2 & FIX 3: HomePage source inspection verifies updated labels and caption', () => {
    const homePageContent = fs.readFileSync(path.resolve('src/pages/HomePage.jsx'), 'utf-8');

    // FIX 2: Subtitle is "Total Gross Sales"
    assert.match(homePageContent, /subtitle="Total Gross Sales"/);

    // FIX 2: Displays Cash, UPI, and Udhaar in caption
    assert.match(homePageContent, /Cash: ₹\$\{.*cashSales.*\} • UPI: ₹\$\{.*upiSales.*\} • Udhaar: ₹\$\{.*udhaarSales.*\}/);

    // FIX 3: Metric remains labelled "Estimated Profit"
    assert.match(homePageContent, /title="Estimated Profit"/);

    // FIX 3: Inaccurate 18% claim removed
    assert.strictEqual(homePageContent.includes('18%'), false, '18% profit claim must be removed from HomePage.jsx');

    // FIX 3: Caption explains "Sales revenue minus store expenses"
    assert.match(homePageContent, /Sales revenue minus store expenses/);
  });

  it('7. FIX 3: Net operating result calculation matches (Sales - Expenses) without artificial percentages', () => {
    const netResult1 = calculateNetOperatingResult(1000, 150);
    assert.strictEqual(netResult1.netOperatingResult, 850);
    assert.strictEqual(netResult1.isEstimate, true);

    const netResultZero = calculateNetOperatingResult(0, 0);
    assert.strictEqual(netResultZero.netOperatingResult, 0);

    const netResultLoss = calculateNetOperatingResult(200, 500);
    assert.strictEqual(netResultLoss.netOperatingResult, -300);
  });

  it('8. FIX 1: Failed repayment leaves modal open, displays error message, and unlocks submission', async () => {
    // Create customer with ₹300 credit
    const cust = await addCustomer({ name: 'Ramesh Modal Test' }, testDb);
    await executeUdhaarCredit({ customerId: cust.id, amount: 300, notes: 'Initial credit' }, testDb);

    // Simulate UdhaarPage component state and submitPayment behavior
    let activeModal = 'payment';
    let modalError = null;
    let isSubmitting = false;

    const simulateSubmitPayment = async (amount) => {
      if (isSubmitting) return;
      if (!amount || Number(amount) <= 0) {
        modalError = 'Please enter a valid payment amount greater than zero.';
        return;
      }

      isSubmitting = true;
      modalError = null;

      try {
        await executeUdhaarRepayment(
          { customerId: cust.id, amount: Number(amount), paymentMode: 'Cash' },
          testDb
        );
        // Close modal only after successful repayment
        activeModal = null;
      } catch (err) {
        // Keep modal open and display user-friendly error
        modalError = err?.message || 'Failed to record repayment. Please try again.';
      } finally {
        isSubmitting = false;
      }
    };

    // Attempt overpayment of ₹500 against ₹300 debt
    await simulateSubmitPayment(500);

    // Modal stays OPEN after failed repayment
    assert.strictEqual(activeModal, 'payment', 'Modal must stay open after failed repayment');
    assert.ok(modalError, 'Error message must be set');
    assert.match(modalError, /cannot exceed the customer's outstanding balance of ₹300/i);
    assert.strictEqual(isSubmitting, false, 'isSubmitting lock must reset to false in finally block');

    // Verify DB: repayment was NOT recorded
    const txs = await testDb.udhaarTransactions
      .filter((t) => String(t.customerId) === String(cust.id))
      .toArray();
    assert.strictEqual(txs.length, 1, 'Only original credit transaction exists, overpayment was rejected');
  });

  it('9. FIX 1: Successful repayment closes modal, updates ledger, and resets loading state', async () => {
    const cust = await addCustomer({ name: 'Suresh Modal Test' }, testDb);
    await executeUdhaarCredit({ customerId: cust.id, amount: 500, notes: 'Store credit' }, testDb);

    // Simulate UdhaarPage component state and submitPayment behavior
    let activeModal = 'payment';
    let modalError = null;
    let isSubmitting = false;

    const simulateSubmitPayment = async (amount) => {
      if (isSubmitting) return;
      if (!amount || Number(amount) <= 0) {
        modalError = 'Please enter a valid payment amount greater than zero.';
        return;
      }

      isSubmitting = true;
      modalError = null;

      try {
        await executeUdhaarRepayment(
          { customerId: cust.id, amount: Number(amount), paymentMode: 'UPI', notes: 'Partial payback' },
          testDb
        );
        // Close modal only after successful repayment
        activeModal = null;
      } catch (err) {
        modalError = err?.message || 'Failed to record repayment. Please try again.';
      } finally {
        isSubmitting = false;
      }
    };

    // Valid partial repayment of ₹200 against ₹500 debt
    await simulateSubmitPayment(200);

    // Modal CLOSES after successful repayment
    assert.strictEqual(activeModal, null, 'Modal must close after successful repayment');
    assert.strictEqual(modalError, null, 'modalError remains null on success');
    assert.strictEqual(isSubmitting, false, 'isSubmitting lock must reset to false in finally block');

    // Customer ledger verification
    const txs = await testDb.udhaarTransactions
      .filter((t) => String(t.customerId) === String(cust.id))
      .toArray();
    assert.strictEqual(txs.length, 2, 'Ledger has credit and repayment entries');
  });


  it('10. FIX 1: UdhaarPage source inspection verifies async handlers, error preservation, and submit locks', () => {
    const udhaarPageContent = fs.readFileSync(path.resolve('src/pages/UdhaarPage.jsx'), 'utf-8');

    // 1. submitPayment is async and awaits recordUdhaarPayment
    assert.match(udhaarPageContent, /const submitPayment = async/);
    assert.match(udhaarPageContent, /await recordUdhaarPayment\(/);

    // 2. submitDebit is async and awaits addUdhaarDebit
    assert.match(udhaarPageContent, /const submitDebit = async/);
    assert.match(udhaarPageContent, /await addUdhaarDebit\(/);

    // 3. submitNewCustomer is async and awaits addCustomer
    assert.match(udhaarPageContent, /const submitNewCustomer = async/);
    assert.match(udhaarPageContent, /await addCustomer\(/);

    // 4. Modal closes only after await (inside try block)
    const tryPaymentIndex = udhaarPageContent.indexOf('const submitPayment = async');
    const awaitPaymentIndex = udhaarPageContent.indexOf('await recordUdhaarPayment(', tryPaymentIndex);
    const closeModalIndex = udhaarPageContent.indexOf('setActiveModal(null);', awaitPaymentIndex);
    assert.ok(closeModalIndex > awaitPaymentIndex, 'setActiveModal(null) must execute after await recordUdhaarPayment()');

    // 5. Catch block keeps modal open and sets modalError
    assert.match(udhaarPageContent, /catch \(err\) \{[\s\S]*setModalError\(err\?\.message/);

    // 6. Duplicate submission lock and finally reset
    assert.match(udhaarPageContent, /if \(isSubmitting\) return;/);
    assert.match(udhaarPageContent, /finally\s*\{[\s\S]*setIsSubmitting\(false\)/);

    // 7. Error banner rendered in modals
    assert.match(udhaarPageContent, /modalError &&/);
  });

  it('11. FIX 2: getReceiptAmountLabel and getReceiptBadgeInfo return accurate labels for all transaction types', () => {
    // 1. Expense
    assert.strictEqual(getReceiptAmountLabel({ type: 'expense', amount: 150 }), 'Expense Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'expense' }), {
      text: 'Store Expense',
      bg: 'bg-stone-100 text-stone-800',
    });

    // 2. Udhaar repayment
    assert.strictEqual(getReceiptAmountLabel({ type: 'udhaar_payment', amount: 200 }), 'Repayment Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'udhaar_payment', paymentMode: 'Cash' }), {
      text: 'Cash Repayment',
      bg: 'bg-blue-100 text-blue-800',
    });
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'udhaar_payment', paymentMode: 'UPI' }), {
      text: 'UPI Repayment',
      bg: 'bg-blue-100 text-blue-800',
    });

    // 3. Udhaar / Credit sale
    assert.strictEqual(getReceiptAmountLabel({ type: 'sale', amount: 300, paymentMode: 'Udhaar' }), 'Credit Purchase Amount');
    assert.strictEqual(getReceiptAmountLabel({ type: 'sale', amount: 300, paymentMode: 'credit' }), 'Credit Purchase Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'sale', paymentMode: 'Udhaar' }), {
      text: 'Credit Ledger Entry',
      bg: 'bg-amber-100 text-amber-900',
    });

    // 4. Cash sale
    assert.strictEqual(getReceiptAmountLabel({ type: 'sale', amount: 500, paymentMode: 'Cash' }), 'Total Paid Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'sale', paymentMode: 'Cash' }), {
      text: 'Cash Payment',
      bg: 'bg-emerald-100 text-emerald-800',
    });

    // 5. UPI sale
    assert.strictEqual(getReceiptAmountLabel({ type: 'sale', amount: 400, paymentMode: 'UPI' }), 'Total Paid Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo({ type: 'sale', paymentMode: 'UPI' }), {
      text: 'Online UPI Payment',
      bg: 'bg-purple-100 text-purple-800',
    });

    // 6. Null or unknown fallback
    assert.strictEqual(getReceiptAmountLabel(null), 'Total Amount');
    assert.deepStrictEqual(getReceiptBadgeInfo(null), {
      text: 'Transaction',
      bg: 'bg-stone-100 text-stone-800',
    });
  });

  it('12. FIX 2 & FIX 3: HistoryPage uses dynamic labels and README has no local filesystem leaks', () => {
    const historyPageContent = fs.readFileSync(path.resolve('src/pages/HistoryPage.jsx'), 'utf-8');

    // HistoryPage uses getReceiptAmountLabel and getReceiptBadgeInfo
    assert.match(historyPageContent, /getReceiptAmountLabel\(selectedTx\)/);
    assert.match(historyPageContent, /getReceiptBadgeInfo\(selectedTx\)/);

    // FIX 3: README verification
    const readmeContent = fs.readFileSync(path.resolve('README.md'), 'utf-8');

    // No file:/// links
    assert.strictEqual(readmeContent.includes('file:///'), false, 'README.md must not contain any file:/// links');

    // No local machine username leaks
    assert.strictEqual(readmeContent.includes('apekshachoudhary'), false, 'README.md must not leak personal username');

    // Contains clean relative vercel.json link
    assert.match(readmeContent, /\[`vercel\.json`\]\(\.\/vercel\.json\)/);
  });

  it('13. FINAL CLEANUP: Dynamic dates, gitignore rules, and asset cleanup verified', () => {
    // 1. Dynamic date formatter produces Indian formatted date
    const sampleDate = new Date(2026, 10, 29); // 29 Nov 2026
    const formatted = formatCurrentDate(sampleDate);
    assert.match(formatted, /29 November 2026/);

    // Dynamic date with default parameter produces non-empty string with year
    const todayFormatted = formatCurrentDate();
    assert.ok(todayFormatted.length > 5, 'Date string should be generated');

    // 2. HomePage.jsx and DesktopHeader.jsx use formatCurrentDate() and no hardcoded dates
    const homeContent = fs.readFileSync(path.resolve('src/pages/HomePage.jsx'), 'utf-8');
    assert.match(homeContent, /formatCurrentDate\(\)/);
    assert.strictEqual(homeContent.includes('29 November 2026'), false, 'HomePage must not contain hardcoded date');

    const headerContent = fs.readFileSync(path.resolve('src/components/layout/DesktopHeader.jsx'), 'utf-8');
    assert.match(headerContent, /formatCurrentDate\(\)/);
    assert.strictEqual(headerContent.includes('29 November 2026'), false, 'DesktopHeader must not contain hardcoded date');

    // 3. .gitignore rules verification
    const gitignoreContent = fs.readFileSync(path.resolve('.gitignore'), 'utf-8');
    const requiredRules = [
      'node_modules/',
      'dist/',
      '.env',
      '.env.*',
      '!.env.example',
      'coverage/',
      '*.db',
      '*.sqlite',
      '*.sqlite3',
      'Thumbs.db',
      '.DS_Store',
    ];
    for (const rule of requiredRules) {
      assert.ok(
        gitignoreContent.includes(rule),
        `.gitignore must include rule: ${rule}`
      );
    }

    // 4. Boilerplate assets removed
    assert.strictEqual(fs.existsSync(path.resolve('src/assets/react.svg')), false, 'react.svg must be removed');
    assert.strictEqual(fs.existsSync(path.resolve('src/assets/vite.svg')), false, 'vite.svg must be removed');
  });
});


