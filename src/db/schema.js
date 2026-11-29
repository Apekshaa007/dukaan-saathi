/**
 * Dukaan Saathi - IndexedDB Database Schema
 * Defines table structures, primary keys, and index configurations for Dexie.
 *
 * TABLES:
 * 1. sales: ++id, amount, paymentMode, timestamp
 * 2. expenses: ++id, amount, category, timestamp
 * 3. customers: ++id, name, phone, createdAt
 * 4. udhaarTransactions: ++id, customerId, type, timestamp
 * 5. inventory: ++id, productName, quantity, unit, updatedAt
 * 6. inventoryMovements: ++id, inventoryId, type, timestamp
 */

export const LIVE_DB_NAME = 'DukaanSaathiDB';
export const DEMO_DB_NAME = 'DukaanSaathiDB_Demo';
export const DB_NAME = LIVE_DB_NAME;
export const DB_VERSION = 1;

export const DB_SCHEMA = {
  sales: '++id, amount, paymentMode, timestamp',
  expenses: '++id, amount, category, timestamp',
  customers: '++id, name, phone, createdAt',
  udhaarTransactions: '++id, customerId, type, timestamp',
  inventory: '++id, productName, quantity, unit, updatedAt',
  inventoryMovements: '++id, inventoryId, type, timestamp',
};

export const PAYMENT_MODES = {
  CASH: 'cash',
  UPI: 'upi',
  UDHAAR: 'udhaar',
};

export const UDHAAR_TYPES = {
  CREDIT_GIVEN: 'credit_given',
  REPAYMENT: 'repayment',
};

export const INVENTORY_MOVEMENT_TYPES = {
  STOCK_ADDED: 'stock_added',
  STOCK_REMOVED: 'stock_removed',
  DAMAGED: 'damaged',
};
