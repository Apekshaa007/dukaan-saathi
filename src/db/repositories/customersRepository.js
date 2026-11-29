/**
 * Dukaan Saathi - Customers Repository
 * Handles customer records and duplicate validation.
 */

import { db } from '../database.js';
import { validateCustomerUnique } from '../../services/businessLogic.js';

export async function getAllCustomers(database = db) {
  return database.customers.toArray();
}

export async function getCustomerById(id, database = db) {
  return database.customers.get(id);
}

export async function findCustomerByName(name, database = db) {
  if (!name) return null;
  const clean = name.trim().toLowerCase();
  return database.customers
    .filter((c) => (c.name || '').trim().toLowerCase() === clean)
    .first();
}

/**
 * Adds a new customer with duplicate protection
 *
 * @param {Object} customerData
 * @param {string} customerData.name - Customer name
 * @param {string} [customerData.phone=''] - Optional phone
 * @param {string} [customerData.address=''] - Optional address
 * @param {Dexie} [database=db]
 */
export async function addCustomer(customerData, database = db) {
  const { name, phone = '', address = '' } = customerData;

  const existingCustomers = await database.customers.toArray();
  const uniqueCheck = validateCustomerUnique(name, existingCustomers);
  if (!uniqueCheck.isValid) {
    throw new Error(uniqueCheck.error);
  }

  const nowIso = new Date().toISOString();
  const id = await database.customers.add({
    name: name.trim(),
    phone: phone ? phone.trim() : '',
    address: address ? address.trim() : '',
    createdAt: nowIso,
  });

  return {
    id,
    name: name.trim(),
    phone,
    address,
    createdAt: nowIso,
  };
}
