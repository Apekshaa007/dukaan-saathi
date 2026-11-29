/**
 * Dukaan Saathi - Command Parser
 * Classifies 12 business intents from multilingual Kirana speech
 * (Hindi, Hinglish, English, Marathi) and produces structured command objects.
 */

import {
  normalizeTranscript,
  extractAmount,
  extractCustomerName,
  extractProductAndQuantity,
} from './entityExtractor.js';
import { validateCommand } from './commandValidator.js';

export const INTENTS = {
  SALE_RECORD: 'SALE_RECORD',
  EXPENSE_RECORD: 'EXPENSE_RECORD',
  UDHAAR_ADD: 'UDHAAR_ADD',
  UDHAAR_REPAYMENT: 'UDHAAR_REPAYMENT',
  INVENTORY_ADD: 'INVENTORY_ADD',
  INVENTORY_REMOVE: 'INVENTORY_REMOVE',
  SALES_QUERY: 'SALES_QUERY',
  PROFIT_QUERY: 'PROFIT_QUERY',
  EXPENSE_QUERY: 'EXPENSE_QUERY',
  UDHAAR_QUERY: 'UDHAAR_QUERY',
  INVENTORY_QUERY: 'INVENTORY_QUERY',
  UNKNOWN: 'UNKNOWN',
};

/**
 * Classifies intent from normalized transcript
 */
export function classifyIntent(text = '') {
  const norm = normalizeTranscript(text);

  // 1. Analytical Queries (Questions asking for metrics)
  const isQuestion =
    norm.includes('kitn') ||
    norm.includes('kiti') ||
    norm.includes('how much') ||
    norm.includes('what') ||
    norm.includes('kiska') ||
    norm.includes('koni') ||
    norm.includes('konache') ||
    norm.includes('who') ||
    norm.includes('check') ||
    norm.includes('batao') ||
    norm.endsWith('?');

  if (isQuestion) {
    // 1A. Profit Query (strictly separated from Sales Query)
    if (
      norm.includes('profit') ||
      norm.includes('munafa') ||
      norm.includes('fayda') ||
      norm.includes('nafa') ||
      norm.includes('margin')
    ) {
      return { intent: INTENTS.PROFIT_QUERY, confidence: 0.95 };
    }

    // 1B. Sales Query
    if (
      norm.includes('sale') ||
      norm.includes('bikri') ||
      norm.includes('vikri') ||
      norm.includes('becha') ||
      norm.includes('aaj ki sale')
    ) {
      return { intent: INTENTS.SALES_QUERY, confidence: 0.95 };
    }

    // 1C. Expense Query
    if (
      norm.includes('kharcha') ||
      norm.includes('kharch') ||
      norm.includes('expense') ||
      norm.includes('spending')
    ) {
      return { intent: INTENTS.EXPENSE_QUERY, confidence: 0.95 };
    }

    // 1D. Udhaar Query
    if (
      norm.includes('udhaar') ||
      norm.includes('udhari') ||
      norm.includes('kiska baaki') ||
      norm.includes('kiska baki') ||
      norm.includes('konachi udhari') ||
      norm.includes('credit') ||
      norm.includes('dues')
    ) {
      return { intent: INTENTS.UDHAAR_QUERY, confidence: 0.95 };
    }

    // 1E. Inventory Query
    if (
      norm.includes('stock') ||
      norm.includes('bacha') ||
      norm.includes('shillak') ||
      norm.includes('maal') ||
      norm.includes('left') ||
      norm.includes('available')
    ) {
      return { intent: INTENTS.INVENTORY_QUERY, confidence: 0.9 };
    }
  }

  // 2. Udhaar Repayment (Credit collected/returned)
  // Must distinguish from credit addition
  const isRepayment =
    norm.includes('wapas') ||
    norm.includes('jama') ||
    norm.includes('chukta') ||
    norm.includes('repaid') ||
    norm.includes('paid udhaar') ||
    norm.includes('repayment') ||
    norm.includes('cleared') ||
    norm.includes('lautaya') ||
    norm.includes('parat') || // Marathi
    norm.includes('udhari aali') || // Marathi
    (norm.includes('kadun') && (norm.includes('aali') || norm.includes('aale') || norm.includes('jama'))) ||
    (norm.includes('paid') && !norm.includes('bill paid'));

  if (isRepayment) {
    return { intent: INTENTS.UDHAAR_REPAYMENT, confidence: 0.95 };
  }

  // 3. Udhaar Addition (Credit given to customer)
  const isUdhaarAdd =
    norm.includes('udhaar') ||
    norm.includes('udhari') ||
    norm.includes('udhar') ||
    norm.includes('credit') ||
    norm.includes('khate me') ||
    norm.includes('baaki likho') ||
    norm.includes('baki likho');

  if (isUdhaarAdd) {
    return { intent: INTENTS.UDHAAR_ADD, confidence: 0.95 };
  }

  // 4. Inventory Stock Modification
  // 4A. Inventory Remove / Damage
  const isInventoryRemove =
    norm.includes('kharab') ||
    norm.includes('damage') ||
    norm.includes('expire') ||
    norm.includes('kam ho gaya') ||
    norm.includes('ghat gaya') ||
    norm.includes('remove stock') ||
    norm.includes('tut gaya') ||
    norm.includes('waste') ||
    ((norm.includes('inventory') || norm.includes('stock')) && (norm.includes('remove') || norm.includes('damaged') || norm.includes('reduce')));

  if (isInventoryRemove) {
    return { intent: INTENTS.INVENTORY_REMOVE, confidence: 0.9 };
  }

  // 4B. Inventory Add / Incoming stock
  const isInventoryAdd =
    norm.includes('aaye') ||
    norm.includes('aaya') ||
    norm.includes('aaye hain') ||
    norm.includes('aale') ||
    norm.includes('aala') ||
    norm.includes('received') ||
    norm.includes('add stock') ||
    norm.includes('stock aaya') ||
    norm.includes('stock add') ||
    norm.includes('deliver hua') ||
    norm.includes('mandi se aaya') ||
    norm.includes('to inventory') ||
    norm.includes('in stock') ||
    ((norm.includes('inventory') || norm.includes('stock')) && (norm.includes('add') || norm.includes('incoming') || norm.includes('arrived')));

  if (isInventoryAdd) {
    return { intent: INTENTS.INVENTORY_ADD, confidence: 0.9 };
  }

  // 5. Expense Recording
  const isExpense =
    norm.includes('kharcha') ||
    norm.includes('kharch') ||
    norm.includes('expense') ||
    norm.includes('bill bhara') ||
    norm.includes('bhada diya') ||
    norm.includes('chai ka') ||
    norm.includes('kiraya');

  if (isExpense) {
    return { intent: INTENTS.EXPENSE_RECORD, confidence: 0.95 };
  }

  // 6. Sale Recording
  const isSale =
    norm.includes('sale') ||
    norm.includes('bikri') ||
    norm.includes('vikri') ||
    norm.includes('becha') ||
    norm.includes('beche') ||
    norm.includes('sold') ||
    norm.includes('bika') ||
    norm.includes('bill banao') ||
    norm.includes('cash mila') ||
    norm.includes('upi mila') ||
    norm.includes('ka saman');

  if (isSale) {
    return { intent: INTENTS.SALE_RECORD, confidence: 0.9 };
  }

  // Fallback: If sentence has amount with no explicit marker, default to sale record
  const { amount } = extractAmount(norm);
  if (amount && (norm.includes('rupaye') || norm.includes('rs') || norm.includes('rupees'))) {
    return { intent: INTENTS.SALE_RECORD, confidence: 0.75 };
  }

  return { intent: INTENTS.UNKNOWN, confidence: 0.2 };
}

/**
 * Checks for ambiguous or contradictory expressions
 */
export function checkAmbiguity(text = '') {
  const norm = normalizeTranscript(text);

  // Example: user says both sale and expense in same command
  const hasSale = norm.includes('sale') || norm.includes('bikri');
  const hasExpense = norm.includes('kharcha') || norm.includes('kharch');
  if (hasSale && hasExpense) {
    return true;
  }

  // Example: user says both credit given and repayment
  const hasRepayment = norm.includes('wapas') || norm.includes('jama');
  const hasCreditGiven = norm.includes('udhaar diya') || norm.includes('udhaar liya');
  if (hasRepayment && hasCreditGiven) {
    return true;
  }

  return false;
}

/**
 * Main parseCommand pipeline:
 * Takes raw transcript, normalizes it, classifies intent,
 * extracts entities, validates fields, and returns a structured object.
 */
export function parseCommand(rawTranscript = '') {
  const cleanTranscript = (rawTranscript || '').trim();
  if (!cleanTranscript) {
    return {
      intent: INTENTS.UNKNOWN,
      entities: {
        amount: null,
        currency: 'INR',
        customerName: null,
        productName: null,
        quantity: null,
        unit: null,
        paymentMode: 'Cash',
        description: null,
      },
      confidence: 0,
      missingFields: [],
      isValid: false,
      requiresConfirmation: false,
      clarificationQuestion: 'Please speak or type a command.',
      rawTranscript: '',
    };
  }

  const isAmbiguous = checkAmbiguity(cleanTranscript);
  const { intent, confidence } = isAmbiguous
    ? { intent: INTENTS.UNKNOWN, confidence: 0.3 }
    : classifyIntent(cleanTranscript);

  // Extract entities
  const { amount } = extractAmount(cleanTranscript);
  const customerName = extractCustomerName(cleanTranscript);
  const { productName, quantity, unit } = extractProductAndQuantity(cleanTranscript);

  // Determine payment mode if specified
  let paymentMode = 'Cash';
  const norm = normalizeTranscript(cleanTranscript);
  if (norm.includes('upi') || norm.includes('phonepe') || norm.includes('gpay') || norm.includes('paytm') || norm.includes('online')) {
    paymentMode = 'UPI';
  } else if (norm.includes('udhaar') || norm.includes('udhari') || norm.includes('credit')) {
    paymentMode = 'Udhaar';
  }

  const entities = {
    amount,
    currency: 'INR',
    customerName,
    productName,
    quantity,
    unit,
    paymentMode,
    description: cleanTranscript,
  };

  // Validate command
  const validation = validateCommand({ intent, entities, isAmbiguous });

  return {
    intent,
    entities,
    confidence: isAmbiguous ? 0.3 : confidence,
    missingFields: validation.missingFields,
    isValid: validation.isValid,
    requiresConfirmation: validation.requiresConfirmation,
    clarificationQuestion: validation.clarificationQuestion,
    rawTranscript: cleanTranscript,
  };
}
