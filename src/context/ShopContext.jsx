import { useState, useMemo, useEffect, useCallback } from 'react';
import { ShopContext } from './ShopContextInstance.js';
import {
  liveDb,
  demoDb,
  seedInitialData,
  isDemoModeActive,
  loadDemoData,
  clearDemoData,
  DEMO_MODE_STORAGE_KEY,
  getAllSales,
  executeSaleTransaction,
  getAllExpenses,
  addExpense as dbAddExpense,
  getAllCustomers,
  addCustomer as dbAddCustomer,
  getAllUdhaarTransactions,
  executeUdhaarRepayment,
  executeUdhaarCredit,
  getAllInventory,
  addProduct as dbAddProduct,
  executeInventoryMovement,
  INVENTORY_MOVEMENT_TYPES,
} from '../db/index.js';
import {
  calculateTotalSales,
  calculateTotalExpenses,
  calculateCustomerUdhaar,
  calculateTotalOutstandingUdhaar,
  calculateNetOperatingResult,
  calculateCollectionsBreakdown,
} from '../services/businessLogic.js';
import { initialShopInfo } from '../data/initialData.js';

function formatDate(isoStr) {
  if (!isoStr) return 'Today';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return 'Today';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTime(isoStr) {
  if (!isoStr) return '12:00';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '12:00';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function capitalize(str = '') {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function ShopProvider({ children }) {
  const [shopInfo] = useState(initialShopInfo);
  const [isDbReady, setIsDbReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(isDemoModeActive());

  // Distinct database isolation: points to demoDb in demo presentation mode, liveDb in live mode
  const activeDb = useMemo(() => (isDemoMode ? demoDb : liveDb), [isDemoMode]);

  // Raw DB collections
  const [dbSales, setDbSales] = useState([]);
  const [dbExpenses, setDbExpenses] = useState([]);
  const [dbCustomers, setDbCustomers] = useState([]);
  const [dbUdhaarTxs, setDbUdhaarTxs] = useState([]);
  const [dbInventory, setDbInventory] = useState([]);

  /**
   * Refreshes all data collections from the active IndexedDB instance
   */
  const refreshData = useCallback(async (targetDb = activeDb) => {
    try {
      const [sales, expenses, customers, udhaarTxs, inventory] = await Promise.all([
        getAllSales(targetDb),
        getAllExpenses(targetDb),
        getAllCustomers(targetDb),
        getAllUdhaarTransactions(targetDb),
        getAllInventory(targetDb),
      ]);

      setDbSales(sales);
      setDbExpenses(expenses);
      setDbCustomers(customers);
      setDbUdhaarTxs(udhaarTxs);
      setDbInventory(inventory);
      setIsDemoMode(isDemoModeActive());
    } catch (err) {
      console.error('Failed to refresh data from IndexedDB:', err);
    }
  }, [activeDb]);

  // Initialize DB and seed on first launch
  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        await seedInitialData(liveDb);
        if (isMounted) {
          const currentDemo = isDemoModeActive();
          setIsDemoMode(currentDemo);
          await refreshData(currentDemo ? demoDb : liveDb);
          setIsDbReady(true);
        }
      } catch (err) {
        console.error('Error initializing DukaanSaathiDB:', err);
        if (isMounted) setIsDbReady(true);
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, [refreshData]);

  /**
   * Loads presentation demo data into the isolated demo database (demoDb)
   */
  const enableDemoMode = async () => {
    try {
      setIsDbReady(false);
      await loadDemoData(demoDb);
      setIsDemoMode(true);
      await refreshData(demoDb);
    } finally {
      setIsDbReady(true);
    }
  };

  /**
   * Switches back to the real shop database (liveDb)
   * Real records are 100% preserved and untouched.
   */
  const switchToLiveMode = async () => {
    try {
      setIsDbReady(false);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(DEMO_MODE_STORAGE_KEY);
        }
      } catch {
        // Ignore private browsing restrictions
      }
      setIsDemoMode(false);
      await refreshData(liveDb);
    } finally {
      setIsDbReady(true);
    }
  };

  /**
   * Clears the demo database (demoDb) and returns to real shop (liveDb).
   * Real records in liveDb are NEVER wiped or altered.
   */
  const resetToCleanShop = async () => {
    try {
      setIsDbReady(false);
      await clearDemoData(demoDb);
      setIsDemoMode(false);
      await refreshData(liveDb);
    } finally {
      setIsDbReady(true);
    }
  };

  // Derived Products format for UI compatibility
  const products = useMemo(() => {
    return dbInventory.map((item) => ({
      id: item.id,
      name: item.productName,
      engName: item.engName || item.productName,
      unit: item.unit || '1 kg',
      category: item.category || 'General',
      buyPrice: item.buyPrice || 0,
      price: item.price || 0,
      stock: item.quantity,
      minStock: item.minStock || 5,
    }));
  }, [dbInventory]);

  // Derived Customers with calculated totalDue and ledger history
  const customers = useMemo(() => {
    return dbCustomers.map((c) => {
      const totalDue = calculateCustomerUdhaar(dbUdhaarTxs, c.id);
      const customerTxs = dbUdhaarTxs
        .filter((t) => String(t.customerId) === String(c.id))
        .map((t) => ({
          id: `h-${t.id}`,
          date: formatDate(t.timestamp),
          type: t.type === 'repayment' ? 'credit' : 'debit',
          amount: Number(t.amount) || 0,
          note: t.notes || (t.type === 'repayment' ? 'Repayment received' : 'Credit purchase'),
        }));

      return {
        id: c.id,
        name: c.name,
        phone: c.phone || '',
        address: c.address || '',
        totalDue,
        lastDate: customerTxs.length > 0 ? customerTxs[0].date : 'No credit yet',
        history: customerTxs,
      };
    });
  }, [dbCustomers, dbUdhaarTxs]);

  // Unified Transactions feed for HomePage and HistoryPage
  const transactions = useMemo(() => {
    const list = [];
    const customerNameMap = new Map(dbCustomers.map((c) => [String(c.id), c.name]));

    // 1. Sales
    for (const s of dbSales) {
      list.push({
        id: `tx-sale-${s.id}`,
        date: formatDate(s.timestamp),
        time: formatTime(s.timestamp),
        type: 'sale',
        paymentMode: capitalize(s.paymentMode || 'Cash'),
        customer: s.customerName || (s.paymentMode === 'udhaar' ? 'Credit Customer' : 'Cash Customer'),
        itemsSummary: s.notes || s.itemsSummary || 'General sale',
        amount: Number(s.amount) || 0,
        profit: Math.round((Number(s.amount) || 0) * 0.18),
        timestamp: s.timestamp,
      });
    }

    // 2. Udhaar Repayments (Collections, not sales)
    for (const u of dbUdhaarTxs) {
      if (u.type === 'repayment') {
        const cName = customerNameMap.get(String(u.customerId)) || 'Customer';
        list.push({
          id: `tx-udhaar-${u.id}`,
          date: formatDate(u.timestamp),
          time: formatTime(u.timestamp),
          type: 'udhaar_payment',
          paymentMode: capitalize(u.paymentMode || 'Cash'),
          customer: cName,
          itemsSummary: `Credit Payment: ₹${Number(u.amount).toLocaleString('en-IN')}`,
          amount: Number(u.amount) || 0,
          profit: 0,
          timestamp: u.timestamp,
        });
      }
    }

    // 3. Expenses
    for (const e of dbExpenses) {
      list.push({
        id: `tx-exp-${e.id}`,
        date: formatDate(e.timestamp),
        time: formatTime(e.timestamp),
        type: 'expense',
        paymentMode: 'Cash',
        customer: 'Store Expense',
        itemsSummary: e.description || e.category || 'Store expense',
        amount: Number(e.amount) || 0,
        profit: -(Number(e.amount) || 0),
        timestamp: e.timestamp,
      });
    }

    // Sort by timestamp descending
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [dbSales, dbUdhaarTxs, dbExpenses, dbCustomers]);

  // Derived live metrics calculated with pure businessLogic functions
  const metrics = useMemo(() => {
    const todaySales = calculateTotalSales(dbSales);
    const todayExpenses = calculateTotalExpenses(dbExpenses);
    const netResultObj = calculateNetOperatingResult(todaySales, todayExpenses);
    const pendingUdhaarTotal = calculateTotalOutstandingUdhaar(dbUdhaarTxs);
    const pendingUdhaarCount = customers.filter((c) => c.totalDue > 0).length;
    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
    const collections = calculateCollectionsBreakdown(dbSales, dbUdhaarTxs);

    return {
      todaySales,
      todayExpenses,
      estimatedProfit: Math.max(0, netResultObj.netOperatingResult),
      netOperatingResult: netResultObj.netOperatingResult,
      isEstimate: netResultObj.isEstimate,
      pendingUdhaarTotal,
      pendingUdhaarCount,
      lowStockCount,
      totalProductsCount: products.length,
      collections,
    };
  }, [dbSales, dbExpenses, dbUdhaarTxs, customers, products]);

  // -----------------------------------------------------------
  // Action Handlers
  // -----------------------------------------------------------

  /**
   * Records a sale transaction into Dexie
   */
  const addSale = async ({ items = [], paymentMode = 'Cash', customerName, customerId }) => {
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemsSummary = items.map((i) => `${i.name} (${i.quantity})`).join(', ');

    const result = await executeSaleTransaction(
      {
        amount: totalAmount,
        paymentMode: paymentMode.toLowerCase(),
        customerName: customerName || '',
        customerId: customerId || null,
        items: items.map((i) => ({
          inventoryId: i.id,
          quantity: i.quantity,
          name: i.name,
        })),
        notes: itemsSummary,
      },
      activeDb
    );

    await refreshData(activeDb);

    return {
      id: `new-tx-${result.id}`,
      amount: totalAmount,
      customer: customerName || (paymentMode === 'Udhaar' ? 'Credit Customer' : 'Cash Customer'),
      paymentMode,
      itemsSummary,
    };
  };

  /**
   * Records an udhaar repayment into Dexie (does NOT create a sale)
   */
  const recordUdhaarPayment = async ({
    customerId,
    amount,
    paymentMode = 'Cash',
    note = 'Account Payment',
  }) => {
    const result = await executeUdhaarRepayment(
      {
        customerId,
        amount: Number(amount),
        paymentMode,
        notes: note,
      },
      activeDb
    );

    await refreshData(activeDb);
    return result;
  };

  /**
   * Records a credit purchase (udhaar debit) for a customer into Dexie
   */
  const addUdhaarDebit = async ({ customerId, customerName, amount, note = 'Grocery Items' }) => {
    const result = await executeSaleTransaction(
      {
        amount: Number(amount),
        paymentMode: 'udhaar',
        customerId,
        customerName: customerName || '',
        notes: note,
      },
      activeDb
    );

    await refreshData(activeDb);
    return result;
  };

  /**
   * Updates inventory stock level and records movement in Dexie
   */
  const updateStock = async (productId, delta) => {
    const numDelta = Number(delta);
    if (!numDelta) return;

    const type = numDelta > 0 ? INVENTORY_MOVEMENT_TYPES.STOCK_ADDED : INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED;
    const quantity = Math.abs(numDelta);

    const result = await executeInventoryMovement(
      {
        inventoryId: productId,
        type,
        quantity,
        notes: numDelta > 0 ? 'Stock added from inventory manager' : 'Stock reduced from inventory manager',
      },
      activeDb
    );

    await refreshData(activeDb);
    return result;
  };

  /**
   * Adds a new product to Dexie inventory with duplicate protection
   */
  const addProduct = async (newProduct) => {
    const result = await dbAddProduct(
      {
        productName: newProduct.name || newProduct.productName,
        quantity: Number(newProduct.stock) || 0,
        unit: newProduct.unit || '1 kg',
        price: Number(newProduct.price) || 0,
        buyPrice: Number(newProduct.buyPrice) || 0,
        category: newProduct.category || 'General',
        minStock: Number(newProduct.minStock) || 5,
      },
      activeDb
    );

    await refreshData(activeDb);
    return result;
  };

  /**
   * Adds a new customer to Dexie with duplicate protection and optional opening balance
   */
  const addCustomer = async (newCustomer) => {
    const result = await dbAddCustomer(
      {
        name: newCustomer.name,
        phone: newCustomer.phone || '',
        address: newCustomer.address || '',
      },
      activeDb
    );

    const openingDue = Number(newCustomer.totalDue) || 0;
    if (openingDue > 0) {
      await executeUdhaarCredit(
        {
          customerId: result.id,
          amount: openingDue,
          notes: 'Opening balance due',
        },
        activeDb
      );
    }

    await refreshData(activeDb);
    return result;
  };

  /**
   * Records an expense in Dexie
   */
  const addExpense = async ({ title, amount, category = 'Store Expense' }) => {
    const result = await dbAddExpense(
      {
        amount: Number(amount),
        category,
        description: title,
      },
      activeDb
    );

    await refreshData(activeDb);
    return result;
  };

  /**
   * Executes a verified voice command into Dexie
   */
  const executeVoiceAction = async (command) => {
    if (!command || !command.isValid) {
      throw new Error(command?.clarificationQuestion || 'Invalid command.');
    }

    const { intent, entities, rawTranscript } = command;
    let result;

    switch (intent) {
      case 'SALE_RECORD': {
        const paymentMode = (entities.paymentMode || 'Cash').toLowerCase();
        result = await executeSaleTransaction(
          {
            amount: entities.amount,
            paymentMode,
            customerName: entities.customerName || '',
            notes: rawTranscript,
          },
          activeDb
        );
        break;
      }

      case 'EXPENSE_RECORD': {
        result = await dbAddExpense(
          {
            amount: entities.amount,
            category: 'Store Expense',
            description: rawTranscript,
          },
          activeDb
        );
        break;
      }

      case 'UDHAAR_ADD': {
        // Udhaar sale: increases total sales and customer debt, cash/UPI collections unchanged
        result = await executeSaleTransaction(
          {
            amount: entities.amount,
            paymentMode: 'udhaar',
            customerName: entities.customerName || '',
            notes: rawTranscript,
          },
          activeDb
        );
        break;
      }

      case 'UDHAAR_REPAYMENT': {
        const customer = dbCustomers.find(
          (c) => c.name.toLowerCase().trim() === (entities.customerName || '').toLowerCase().trim()
        );
        if (!customer) {
          throw new Error(`Customer "${entities.customerName}" not found in your shop accounts.`);
        }

        result = await executeUdhaarRepayment(
          {
            customerId: customer.id,
            amount: entities.amount,
            paymentMode: entities.paymentMode || 'Cash',
            notes: rawTranscript,
          },
          activeDb
        );
        break;
      }

      case 'INVENTORY_ADD': {
        const item = dbInventory.find(
          (i) => (i.productName || '').toLowerCase().trim() === (entities.productName || '').toLowerCase().trim()
        );
        if (!item) {
          // Add as new product
          result = await dbAddProduct(
            {
              productName: entities.productName,
              quantity: entities.quantity || 1,
              unit: entities.unit || 'packet',
            },
            activeDb
          );
        } else {
          result = await executeInventoryMovement(
            {
              inventoryId: item.id,
              type: INVENTORY_MOVEMENT_TYPES.STOCK_ADDED,
              quantity: entities.quantity || 1,
              notes: rawTranscript,
            },
            activeDb
          );
        }
        break;
      }

      case 'INVENTORY_REMOVE': {
        const item = dbInventory.find(
          (i) => (i.productName || '').toLowerCase().trim() === (entities.productName || '').toLowerCase().trim()
        );
        if (!item) {
          throw new Error(`Product "${entities.productName}" not found in your inventory.`);
        }

        result = await executeInventoryMovement(
          {
            inventoryId: item.id,
            type: INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED,
            quantity: entities.quantity || 1,
            notes: rawTranscript,
          },
          activeDb
        );
        break;
      }

      default:
        // Informational queries do not mutate IndexedDB
        return { success: true, intent, isQuery: true, message: 'Informational query processed.' };
    }

    await refreshData(activeDb);
    return result;
  };

  const value = {
    isDbReady,
    isDemoMode,
    enableDemoMode,
    switchToLiveMode,
    resetToCleanShop,
    clearDemoData: resetToCleanShop,
    shopInfo,
    products,
    customers,
    transactions,
    expenses: dbExpenses,
    metrics,
    addSale,
    recordUdhaarPayment,
    addUdhaarDebit,
    updateStock,
    addProduct,
    addCustomer,
    addExpense,
    executeVoiceAction,
    refreshData,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
