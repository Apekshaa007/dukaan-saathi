/**
 * Dukaan Saathi - Expenses Repository
 * Handles all database operations for shop expenses.
 */

import { db } from '../database.js';
import { validateAmount } from '../../services/businessLogic.js';

export async function getAllExpenses(database = db) {
  return database.expenses.orderBy('timestamp').reverse().toArray();
}

export async function getExpenseById(id, database = db) {
  return database.expenses.get(id);
}

/**
 * Records an expense in the database
 *
 * @param {Object} expenseData
 * @param {number} expenseData.amount - Expense amount
 * @param {string} [expenseData.category='Store Expense'] - Expense category
 * @param {string} [expenseData.description=''] - Expense description
 * @param {string} [expenseData.timestamp] - ISO timestamp
 * @param {Dexie} [database=db]
 */
export async function addExpense(expenseData, database = db) {
  const {
    amount,
    category = 'Store Expense',
    description = '',
    timestamp = new Date().toISOString(),
  } = expenseData;

  const amountVal = validateAmount(amount);
  if (!amountVal.isValid) {
    throw new Error(amountVal.error);
  }

  const id = await database.expenses.add({
    amount: amountVal.value,
    category: category || 'Store Expense',
    description: description || 'Store expense',
    timestamp,
  });

  return {
    id,
    amount: amountVal.value,
    category,
    description,
    timestamp,
  };
}
