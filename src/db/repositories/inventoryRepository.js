/**
 * Dukaan Saathi - Inventory Repository
 * Handles stock management, product additions, and stock movement records.
 *
 * SAFETY RULES:
 * - Inventory quantity must never become negative.
 * - Damaged inventory MUST NOT be recorded as a sale.
 * - Do not silently create duplicate products.
 */

import { db } from '../database.js';
import { INVENTORY_MOVEMENT_TYPES } from '../schema.js';
import {
  validateStockDeduction,
  validateProductUnique,
} from '../../services/businessLogic.js';

export async function getAllInventory(database = db) {
  return database.inventory.toArray();
}

export async function getInventoryItem(id, database = db) {
  return database.inventory.get(id);
}

export async function findProductByName(name, database = db) {
  if (!name) return null;
  const clean = name.trim().toLowerCase();
  return database.inventory
    .filter((p) => (p.productName || p.name || '').trim().toLowerCase() === clean)
    .first();
}

export async function getAllInventoryMovements(database = db) {
  return database.inventoryMovements.orderBy('timestamp').reverse().toArray();
}

/**
 * Adds a new product to inventory with duplicate protection
 *
 * @param {Object} productData
 * @param {string} productData.productName
 * @param {number} [productData.quantity=0]
 * @param {string} [productData.unit='1 kg']
 * @param {number} [productData.price=0]
 * @param {number} [productData.buyPrice=0]
 * @param {string} [productData.category='General']
 * @param {number} [productData.minStock=5]
 * @param {Dexie} [database=db]
 */
export async function addProduct(productData, database = db) {
  const {
    productName,
    quantity = 0,
    unit = '1 kg',
    price = 0,
    buyPrice = 0,
    category = 'General',
    minStock = 5,
  } = productData;

  const existingProducts = await database.inventory.toArray();
  const uniqueCheck = validateProductUnique(productName, existingProducts);
  if (!uniqueCheck.isValid) {
    throw new Error(uniqueCheck.error);
  }

  const nowIso = new Date().toISOString();
  let createdId = null;

  await database.transaction(
    'rw',
    [database.inventory, database.inventoryMovements],
    async () => {
      createdId = await database.inventory.add({
        productName: productName.trim(),
        quantity: Math.max(0, Number(quantity) || 0),
        unit: unit || '1 kg',
        price: Number(price) || 0,
        buyPrice: Number(buyPrice) || 0,
        category: category || 'General',
        minStock: Number(minStock) || 5,
        updatedAt: nowIso,
      });

      if (Number(quantity) > 0) {
        await database.inventoryMovements.add({
          inventoryId: createdId,
          type: INVENTORY_MOVEMENT_TYPES.STOCK_ADDED,
          quantity: Number(quantity),
          timestamp: nowIso,
          notes: 'Initial product stock created',
        });
      }
    }
  );

  return {
    id: createdId,
    productName: productName.trim(),
    quantity: Math.max(0, Number(quantity) || 0),
    unit,
    price,
    buyPrice,
    category,
    minStock,
    updatedAt: nowIso,
  };
}

/**
 * Executes a stock movement (stock_added, stock_removed, damaged) atomically.
 * Prevents stock from becoming negative.
 * NOTE: Damaged or removed stock is NOT added to the sales table.
 *
 * @param {Object} movementData
 * @param {string|number} movementData.inventoryId
 * @param {string} movementData.type - stock_added, stock_removed, or damaged
 * @param {number} movementData.quantity
 * @param {string} [movementData.notes='']
 * @param {Dexie} [database=db]
 */
export async function executeInventoryMovement(movementData, database = db) {
  const {
    inventoryId,
    type = INVENTORY_MOVEMENT_TYPES.STOCK_ADDED,
    quantity,
    notes = '',
  } = movementData;

  if (!inventoryId) {
    throw new Error('Inventory ID is required for stock movements.');
  }

  const numQty = Number(quantity);
  if (Number.isNaN(numQty) || numQty <= 0) {
    throw new Error('Movement quantity must be a positive number.');
  }

  const nowIso = new Date().toISOString();
  let updatedItem = null;
  let movementId = null;

  await database.transaction(
    'rw',
    [database.inventory, database.inventoryMovements],
    async () => {
      const item = await database.inventory.get(inventoryId);
      if (!item) {
        throw new Error(`Inventory item with ID ${inventoryId} not found.`);
      }

      let newQuantity = item.quantity;

      if (type === INVENTORY_MOVEMENT_TYPES.STOCK_ADDED) {
        newQuantity = item.quantity + numQty;
      } else if (
        type === INVENTORY_MOVEMENT_TYPES.STOCK_REMOVED ||
        type === INVENTORY_MOVEMENT_TYPES.DAMAGED
      ) {
        const deductionCheck = validateStockDeduction(item.quantity, numQty);
        if (!deductionCheck.isValid) {
          throw new Error(`Cannot update inventory: ${deductionCheck.error}`);
        }
        newQuantity = deductionCheck.remaining;
      } else {
        throw new Error(`Invalid movement type: ${type}`);
      }

      await database.inventory.update(inventoryId, {
        quantity: newQuantity,
        updatedAt: nowIso,
      });

      movementId = await database.inventoryMovements.add({
        inventoryId,
        type,
        quantity: numQty,
        timestamp: nowIso,
        notes: notes || `Stock ${type}: ${numQty} ${item.unit}`,
      });

      updatedItem = {
        ...item,
        quantity: newQuantity,
        updatedAt: nowIso,
      };
    }
  );

  return {
    movementId,
    item: updatedItem,
  };
}
