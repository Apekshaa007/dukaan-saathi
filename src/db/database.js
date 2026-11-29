/**
 * Dukaan Saathi - Dexie Database Instance & Demo Data Isolation
 * Local-first persistent storage using IndexedDB via Dexie.
 *
 * SAFETY RULES:
 * - Fresh installations start with accurate zero-value financial metrics.
 * - Sample presentation transactions are strictly isolated and never silently mixed with real data.
 * - An explicit demo-mode loader and cleaner are provided.
 */

import Dexie from 'dexie';
import {
  LIVE_DB_NAME,
  DEMO_DB_NAME,
  DB_NAME,
  DB_VERSION,
  DB_SCHEMA,
  UDHAAR_TYPES,
  INVENTORY_MOVEMENT_TYPES,
} from './schema.js';
import {
  initialProducts,
  initialCustomers,
  initialExpenses,
  initialTransactions,
} from '../data/initialData.js';

export const DEMO_MODE_STORAGE_KEY = 'dukaan_saathi_demo_mode';

export class DukaanSaathiDatabase extends Dexie {
  constructor(name = DB_NAME) {
    super(name);
    this.version(DB_VERSION).stores(DB_SCHEMA);

    this.sales = this.table('sales');
    this.expenses = this.table('expenses');
    this.customers = this.table('customers');
    this.udhaarTransactions = this.table('udhaarTransactions');
    this.inventory = this.table('inventory');
    this.inventoryMovements = this.table('inventoryMovements');
  }
}

// Distinct, completely isolated database instances
export const liveDb = new DukaanSaathiDatabase(LIVE_DB_NAME);
export const demoDb = new DukaanSaathiDatabase(DEMO_DB_NAME);

// Default db export defaults to liveDb
export const db = liveDb;

/**
 * Returns the appropriate database instance based on active mode
 */
export function getDatabase(isDemo = isDemoModeActive()) {
  return isDemo ? demoDb : liveDb;
}

/**
 * Checks if presentation demo mode is currently enabled in localStorage
 */
export function isDemoModeActive() {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(DEMO_MODE_STORAGE_KEY) === 'true';
    }
  } catch {
    // Ignore private browsing restrictions
  }
  return false;
}

/**
 * Initializes a clean, fresh installation of Dukaan Saathi.
 * Seeds standard Kirana product catalog templates with zero stock,
 * and leaves sales, expenses, customers, and udhaar transactions strictly empty.
 * All financial metrics start at ZERO.
 */
export async function initFreshDatabase(database = liveDb) {
  const inventoryCount = await database.inventory.count();

  // If already initialized with products, do not recreate
  if (inventoryCount > 0) {
    return false;
  }

  const nowIso = new Date().toISOString();

  await database.transaction('rw', [database.inventory], async () => {
    for (const prod of initialProducts) {
      await database.inventory.add({
        productName: prod.name,
        quantity: 0, // Fresh installation: 0 stock until stock arrives
        unit: prod.unit || '1 kg',
        updatedAt: nowIso,
        price: prod.price || 0,
        buyPrice: prod.buyPrice || 0,
        minStock: prod.minStock || 5,
        category: prod.category || 'General',
        engName: prod.engName || '',
        legacyId: prod.id,
      });
    }
  });

  return true;
}

/**
 * Explicit Demo Data Mode Loader
 * Seeds sample products with stock, sample customers, sample expenses,
 * and sample sales for presentation and demonstration purposes.
 * Marks demo mode active in localStorage.
 */
export async function loadDemoData(database = demoDb) {
  await resetDatabase(database);

  const nowIso = new Date().toISOString();

  await database.transaction(
    'rw',
    [
      database.customers,
      database.inventory,
      database.inventoryMovements,
      database.expenses,
      database.sales,
      database.udhaarTransactions,
    ],
    async () => {
      // 1. Seed Inventory with sample stock
      for (const prod of initialProducts) {
        const id = await database.inventory.add({
          productName: prod.name,
          quantity: prod.stock || 0,
          unit: prod.unit || '1 kg',
          updatedAt: nowIso,
          price: prod.price || 0,
          buyPrice: prod.buyPrice || 0,
          minStock: prod.minStock || 5,
          category: prod.category || 'General',
          engName: prod.engName || '',
          legacyId: prod.id,
        });

        await database.inventoryMovements.add({
          inventoryId: id,
          type: INVENTORY_MOVEMENT_TYPES.STOCK_ADDED,
          quantity: prod.stock || 0,
          timestamp: nowIso,
          notes: 'Sample demo inventory stock',
        });
      }

      // 2. Seed Customers and sample udhaar history
      for (const cust of initialCustomers) {
        const custId = await database.customers.add({
          name: cust.name,
          phone: cust.phone || '',
          address: cust.address || '',
          createdAt: nowIso,
          legacyId: cust.id,
        });

        if (Array.isArray(cust.history) && cust.history.length > 0) {
          for (const h of cust.history) {
            await database.udhaarTransactions.add({
              customerId: custId,
              type: h.type === 'credit' ? UDHAAR_TYPES.REPAYMENT : UDHAAR_TYPES.CREDIT_GIVEN,
              amount: Number(h.amount) || 0,
              paymentMode: 'Cash',
              timestamp: nowIso,
              notes: h.note || (h.type === 'credit' ? 'Payment received' : 'Credit purchase'),
            });
          }
        } else if (cust.totalDue > 0) {
          await database.udhaarTransactions.add({
            customerId: custId,
            type: UDHAAR_TYPES.CREDIT_GIVEN,
            amount: Number(cust.totalDue),
            paymentMode: 'Udhaar',
            timestamp: nowIso,
            notes: 'Opening sample credit',
          });
        }
      }

      // 3. Seed Sample Expenses
      for (const exp of initialExpenses) {
        await database.expenses.add({
          amount: Number(exp.amount) || 0,
          category: 'Store Expense',
          description: exp.title || 'Sample expense',
          timestamp: nowIso,
        });
      }

      // 4. Seed Sample Sales
      for (const tx of initialTransactions) {
        if (tx.type === 'sale') {
          await database.sales.add({
            amount: Number(tx.amount) || 0,
            paymentMode: (tx.paymentMode || 'cash').toLowerCase(),
            timestamp: nowIso,
            notes: tx.itemsSummary || 'Sample demo sale',
            customerName: tx.customer || '',
          });
        }
      }
    }
  );

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEMO_MODE_STORAGE_KEY, 'true');
    }
  } catch {
    // Ignore private browsing restrictions
  }

  return true;
}

/**
 * Clears demo database and removes demo flag in localStorage.
 * Leaves liveDb completely untouched and intact.
 */
export async function clearDemoData(database = demoDb) {
  await resetDatabase(database);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(DEMO_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  await initFreshDatabase(database);
  return true;
}

/**
 * Bootstraps initial database:
 * - Always ensures liveDb is cleanly initialized with 0 stock catalog templates.
 * - If demo mode was previously active, loads demo data into demoDb.
 */
export async function seedInitialData(database = liveDb) {
  await initFreshDatabase(database);

  if (isDemoModeActive()) {
    const custCount = await demoDb.customers.count();
    if (custCount === 0) {
      await loadDemoData(demoDb);
    }
  }

  return true;
}

/**
 * Clears all tables in the database
 */
export async function resetDatabase(database = db) {
  await database.transaction(
    'rw',
    [
      database.sales,
      database.expenses,
      database.customers,
      database.udhaarTransactions,
      database.inventory,
      database.inventoryMovements,
    ],
    async () => {
      await database.sales.clear();
      await database.expenses.clear();
      await database.customers.clear();
      await database.udhaarTransactions.clear();
      await database.inventory.clear();
      await database.inventoryMovements.clear();
    }
  );
}
