/**
 * Dukaan Saathi - Sales Repository
 * Handles all database operations and atomic transactions for sales.
 */

import { db } from '../database.js';
import { PAYMENT_MODES, UDHAAR_TYPES, INVENTORY_MOVEMENT_TYPES } from '../schema.js';
import { validateAmount, validateStockDeduction } from '../../services/businessLogic.js';

export async function getAllSales(database = db) {
  return database.sales.orderBy('timestamp').reverse().toArray();
}

export async function getSaleById(id, database = db) {
  return database.sales.get(id);
}

/**
 * Executes a sale transaction atomically across sales, udhaar, and inventory tables.
 *
 * @param {Object} saleData
 * @param {number} saleData.amount - Total sale amount
 * @param {string} [saleData.paymentMode='cash'] - cash, upi, or udhaar
 * @param {string} [saleData.customerName] - Optional customer name
 * @param {string|number} [saleData.customerId] - Optional customer ID
 * @param {Array} [saleData.items=[]] - Optional itemized products [{ id, quantity, price, buyPrice, name }]
 * @param {string} [saleData.notes] - Optional transaction notes
 * @param {Dexie} [database=db]
 */
export async function executeSaleTransaction(saleData, database = db) {
  let {
    amount,
    paymentMode = PAYMENT_MODES.CASH,
    customerName = '',
    customerId = null,
    items = [],
    notes = '',
  } = saleData;

  // 1. Validate Amount
  const amountVal = validateAmount(amount);
  if (!amountVal.isValid) {
    throw new Error(amountVal.error);
  }

  const cleanMode = (paymentMode || PAYMENT_MODES.CASH).toLowerCase();
  const nowIso = new Date().toISOString();

  let createdSaleId = null;

  await database.transaction(
    'rw',
    [
      database.sales,
      database.customers,
      database.udhaarTransactions,
      database.inventory,
      database.inventoryMovements,
    ],
    async () => {
      // 2. If itemized, verify and deduct stock atomically
      if (Array.isArray(items) && items.length > 0) {
        for (const item of items) {
          if (!item.id && !item.inventoryId) continue;
          const targetId = item.inventoryId || item.id;
          const stockItem = await database.inventory.get(targetId);

          if (stockItem) {
            const deductionCheck = validateStockDeduction(stockItem.quantity, item.quantity);
            if (!deductionCheck.isValid) {
              throw new Error(`Cannot complete sale: ${stockItem.productName} - ${deductionCheck.error}`);
            }

            // Deduct stock
            await database.inventory.update(targetId, {
              quantity: deductionCheck.remaining,
              updatedAt: nowIso,
            });

            // Record movement
            await database.inventoryMovements.add({
              inventoryId: targetId,
              type: INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED,
              quantity: Number(item.quantity),
              timestamp: nowIso,
              notes: `Sold in sale transaction: ${stockItem.productName} (${item.quantity} ${stockItem.unit})`,
            });
          }
        }
      }

      // 3. Resolve Customer for Udhaar
      let resolvedCustomerId = customerId;
      if (cleanMode === PAYMENT_MODES.UDHAAR) {
        if (!resolvedCustomerId && customerName.trim()) {
          // Look up customer by name
          const existingCust = await database.customers
            .filter((c) => c.name.toLowerCase().trim() === customerName.toLowerCase().trim())
            .first();

          if (existingCust) {
            resolvedCustomerId = existingCust.id;
          } else {
            // Create customer record if new
            resolvedCustomerId = await database.customers.add({
              name: customerName.trim(),
              phone: '',
              address: '',
              createdAt: nowIso,
            });
          }
        } else if (resolvedCustomerId && !customerName) {
          const custRec = await database.customers.get(resolvedCustomerId);
          if (custRec) {
            customerName = custRec.name;
          }
        }

        // Add udhaar debit record
        if (resolvedCustomerId) {
          await database.udhaarTransactions.add({
            customerId: resolvedCustomerId,
            type: UDHAAR_TYPES.CREDIT_GIVEN,
            amount: amountVal.value,
            paymentMode: cleanMode,
            timestamp: nowIso,
            notes: notes || `Credit purchase: ${customerName || 'Customer'}`,
          });
        }
      }

      // 4. Record the sale in sales table
      createdSaleId = await database.sales.add({
        amount: amountVal.value,
        paymentMode: cleanMode,
        timestamp: nowIso,
        notes: notes || (items.length > 0 ? items.map((i) => `${i.name} (${i.quantity})`).join(', ') : 'General sale'),
        customerName: customerName || '',
        customerId: resolvedCustomerId || null,
        itemsSummary: items.length > 0 ? items.map((i) => `${i.name} (${i.quantity})`).join(', ') : '',
      });
    }
  );

  return {
    id: createdSaleId,
    amount: amountVal.value,
    paymentMode: cleanMode,
    timestamp: nowIso,
    customerName,
    notes,
  };
}
