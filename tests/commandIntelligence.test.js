import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  INTENTS,
  classifyIntent,
  checkAmbiguity,
  parseCommand,
} from '../src/services/commandParser.js';
import {
  extractAmount,
  extractCustomerName,
  extractProductAndQuantity,
  normalizeTranscript,
  PRODUCT_CATALOG,
  UNIT_VARIANTS,
} from '../src/services/entityExtractor.js';
import { validateCommand } from '../src/services/commandValidator.js';

describe('Dukaan Saathi - Milestone 4: Command Intelligence Test Suite', () => {
  // Category 1: Hindi Command Parsing
  describe('1. Hindi Kirana Command Parsing', () => {
    test('parses Hindi sale record: "Aaj 500 rupaye ki sale hui."', () => {
      const res = parseCommand('Aaj 500 rupaye ki sale hui.');
      assert.equal(res.intent, INTENTS.SALE_RECORD);
      assert.equal(res.entities.amount, 500);
      assert.equal(res.isValid, true);
      assert.equal(res.requiresConfirmation, true);
    });

    test('parses Hindi udhaar credit addition: "Ramesh ne 200 rupaye udhaar liye."', () => {
      const res = parseCommand('Ramesh ne 200 rupaye udhaar liye.');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.entities.amount, 200);
      assert.equal(res.entities.customerName, 'Ramesh');
      assert.equal(res.isValid, true);
    });

    test('parses Hindi expense record: "Aaj 100 rupaye ka kharcha hua."', () => {
      const res = parseCommand('Aaj 100 rupaye ka kharcha hua.');
      assert.equal(res.intent, INTENTS.EXPENSE_RECORD);
      assert.equal(res.entities.amount, 100);
      assert.equal(res.isValid, true);
    });

    test('parses Hindi inventory arrival: "Chawal ke 5 packet aaye hain."', () => {
      const res = parseCommand('Chawal ke 5 packet aaye hain.');
      assert.equal(res.intent, INTENTS.INVENTORY_ADD);
      assert.equal(res.entities.productName, 'Basmati Rice');
      assert.equal(res.entities.quantity, 5);
      assert.equal(res.entities.unit, 'packet');
      assert.equal(res.isValid, true);
    });

    test('parses Hindi credit repayment: "Suresh ne 300 rupaye wapas kiye."', () => {
      const res = parseCommand('Suresh ne 300 rupaye wapas kiye.');
      assert.equal(res.intent, INTENTS.UDHAAR_REPAYMENT);
      assert.equal(res.entities.amount, 300);
      assert.equal(res.entities.customerName, 'Suresh');
      assert.equal(res.isValid, true);
    });

    test('parses Hindi queries: "Aaj kitni sale hui?" and "Kiska udhaar baaki hai?"', () => {
      const salesQuery = parseCommand('Aaj kitni sale hui?');
      assert.equal(salesQuery.intent, INTENTS.SALES_QUERY);
      assert.equal(salesQuery.isValid, true);

      const udhaarQuery = parseCommand('Kiska udhaar baaki hai?');
      assert.equal(udhaarQuery.intent, INTENTS.UDHAAR_QUERY);
      assert.equal(udhaarQuery.isValid, true);
    });

    test('classifyIntent directly classifies intent', () => {
      assert.equal(classifyIntent('Aaj 500 rupaye ki sale hui.').intent, INTENTS.SALE_RECORD);
      assert.equal(classifyIntent('Aaj kitna munafa hua?').intent, INTENTS.PROFIT_QUERY);
    });
  });

  // Category 2: Hinglish Command Parsing
  describe('2. Hinglish Kirana Command Parsing', () => {
    test('parses Hinglish cash sale: "Record sale of 450 cash"', () => {
      const res = parseCommand('Record sale of 450 cash');
      assert.equal(res.intent, INTENTS.SALE_RECORD);
      assert.equal(res.entities.amount, 450);
      assert.equal(res.entities.paymentMode, 'Cash');
      assert.equal(res.isValid, true);
    });

    test('parses Hinglish credit entry: "Amit ko 300 credit diya"', () => {
      const res = parseCommand('Amit ko 300 credit diya');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.entities.amount, 300);
      assert.equal(res.entities.customerName, 'Amit');
      assert.equal(res.isValid, true);
    });

    test('parses Hinglish inventory addition: "2 packet Surf Excel stock mein add karo"', () => {
      const res = parseCommand('2 packet Surf Excel stock mein add karo');
      assert.equal(res.intent, INTENTS.INVENTORY_ADD);
      assert.equal(res.entities.productName, 'Surf Excel Easy Wash');
      assert.equal(res.entities.quantity, 2);
      assert.equal(res.entities.unit, 'packet');
      assert.equal(res.isValid, true);
    });

    test('parses Hinglish expense: "Electricity bill 500 kharcha"', () => {
      const res = parseCommand('Electricity bill 500 kharcha');
      assert.equal(res.intent, INTENTS.EXPENSE_RECORD);
      assert.equal(res.entities.amount, 500);
      assert.equal(res.isValid, true);
    });
  });

  // Category 3: English Command Parsing
  describe('3. English Kirana Command Parsing', () => {
    test('parses English UPI sale: "Add sale of 1200 rupees via UPI"', () => {
      const res = parseCommand('Add sale of 1200 rupees via UPI');
      assert.equal(res.intent, INTENTS.SALE_RECORD);
      assert.equal(res.entities.amount, 1200);
      assert.equal(res.entities.paymentMode, 'UPI');
      assert.equal(res.isValid, true);
    });

    test('parses English credit entry: "Customer Vikram took 500 on credit"', () => {
      const res = parseCommand('Customer Vikram took 500 on credit');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.entities.amount, 500);
      assert.equal(res.entities.customerName, 'Vikram');
      assert.equal(res.isValid, true);
    });

    test('parses English repayment: "Received 400 repayment from Rahul"', () => {
      const res = parseCommand('Received 400 repayment from Rahul');
      assert.equal(res.intent, INTENTS.UDHAAR_REPAYMENT);
      assert.equal(res.entities.amount, 400);
      assert.equal(res.entities.customerName, 'Rahul');
      assert.equal(res.isValid, true);
    });

    test('parses English stock add: "Add 10 bags of sugar to inventory"', () => {
      const res = parseCommand('Add 10 bags of sugar to inventory');
      assert.equal(res.intent, INTENTS.INVENTORY_ADD);
      assert.equal(res.entities.productName, 'Madhur Pure Sugar');
      assert.equal(res.entities.quantity, 10);
      assert.equal(res.entities.unit, 'bori');
      assert.equal(res.isValid, true);
    });

    test('parses English questions: "What is today\'s total sales?" and "What is today\'s profit?"', () => {
      const salesQuery = parseCommand("What is today's total sales?");
      assert.equal(salesQuery.intent, INTENTS.SALES_QUERY);
      assert.equal(salesQuery.isValid, true);

      const profitQuery = parseCommand("What is today's profit?");
      assert.equal(profitQuery.intent, INTENTS.PROFIT_QUERY);
      assert.equal(profitQuery.isValid, true);
    });
  });

  // Category 4: Marathi Command Parsing
  describe('4. Marathi Kirana Command Parsing', () => {
    test('parses Marathi sale: "Aaj 600 rupaye bikri jhali"', () => {
      const res = parseCommand('Aaj 600 rupaye bikri jhali');
      assert.equal(res.intent, INTENTS.SALE_RECORD);
      assert.equal(res.entities.amount, 600);
      assert.equal(res.isValid, true);
    });

    test('parses Marathi repayment: "Ganesh ne 250 rupaye wapas kele"', () => {
      const res = parseCommand('Ganesh ne 250 rupaye wapas kele');
      assert.equal(res.intent, INTENTS.UDHAAR_REPAYMENT);
      assert.equal(res.entities.amount, 250);
      assert.equal(res.entities.customerName, 'Ganesh');
      assert.equal(res.isValid, true);
    });

    test('parses Marathi credit given: "Sachin la 400 rupaye udhar dile"', () => {
      const res = parseCommand('Sachin la 400 rupaye udhar dile');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.entities.amount, 400);
      assert.equal(res.entities.customerName, 'Sachin');
      assert.equal(res.isValid, true);
    });

    test('parses Marathi queries: "Aaj kiti sale jhala?" and "Aaj kiti nafa jhala?"', () => {
      const sale = parseCommand('Aaj kiti sale jhala?');
      assert.equal(sale.intent, INTENTS.SALES_QUERY);

      const nafa = parseCommand('Aaj kiti nafa jhala?');
      assert.equal(nafa.intent, INTENTS.PROFIT_QUERY);
    });
  });

  // Category 5: Amount Extraction
  describe('5. Amount Extraction (Digits, Currency Symbols & Verbal Numbers)', () => {
    test('extracts plain numbers with currency markers', () => {
      assert.equal(extractAmount('500 rupaye').amount, 500);
      assert.equal(extractAmount('Rs 1250').amount, 1250);
      assert.equal(extractAmount('₹350').amount, 350);
      assert.equal(extractAmount('120.50 rupaye').amount, 120.5);
    });

    test('extracts verbal numbers in Hindi, Hinglish, Marathi', () => {
      assert.equal(extractAmount('Sau rupaye').amount, 100);
      assert.equal(extractAmount('Dedh sau rupaye ki sale').amount, 150);
      assert.equal(extractAmount('Do sau rupaye').amount, 200);
      assert.equal(extractAmount('Dhai sau rupaye udhaar').amount, 250);
      assert.equal(extractAmount('Panch sau rupaye').amount, 500);
      assert.equal(extractAmount('Panchshe rupaye vikri').amount, 500);
      assert.equal(extractAmount('Hazaar rupaye wapas').amount, 1000);
    });

    test('financial safety: never guesses an unmentioned amount', () => {
      assert.equal(extractAmount('Ramesh ne udhaar liya').amount, null);
      assert.equal(extractAmount('Stock mein chawal add karo').amount, null);
      assert.equal(extractAmount('').amount, null);
    });
  });

  // Category 6: Customer Name Extraction
  describe('6. Customer Name Extraction & Boundaries', () => {
    test('extracts customer names using Indic postpositions (ne, ko, se, kadun, la)', () => {
      assert.equal(extractCustomerName('Ramesh ne 500 diye'), 'Ramesh');
      assert.equal(extractCustomerName('Suresh ko 200 udhaar diya'), 'Suresh');
      assert.equal(extractCustomerName('Amit se 300 rupaye jama'), 'Amit');
      assert.equal(extractCustomerName('Ganesh kadun 250 aale'), 'Ganesh');
      assert.equal(extractCustomerName('Sachin la 400 udhar'), 'Sachin');
    });

    test('extracts honorific customer names', () => {
      assert.equal(extractCustomerName('Sharma ji ne 400 rupaye udhaar liye'), 'Sharma Ji');
      assert.equal(extractCustomerName('Gupta bhai ko 300 rupaye diye'), 'Gupta Bhai');
    });

    test('filters common non-name words from false positives', () => {
      assert.equal(extractCustomerName('Aaj 500 rupaye ki sale hui'), null);
      assert.equal(extractCustomerName('Dukaan ka kharcha 200'), null);
      assert.equal(extractCustomerName('Chawal ka 5 packet'), null);
      assert.equal(extractCustomerName('Total bill 450'), null);
    });

    test('financial safety: never guesses a customer name when none is mentioned', () => {
      assert.equal(extractCustomerName('500 rupaye udhaar diya'), null);
      assert.equal(extractCustomerName('Credit repayment of 300'), null);
    });
  });

  // Category 7: Product & Quantity Extraction
  describe('7. Product and Quantity Extraction with Kirana Catalog', () => {
    test('extracts canonical product names from aliases', () => {
      assert.equal(extractProductAndQuantity('Chawal ke 5 packet').productName, 'Basmati Rice');
      assert.equal(extractProductAndQuantity('Atta 10 kg').productName, 'Aashirvaad Chakki Atta');
      assert.equal(extractProductAndQuantity('Cheeni 2 bori').productName, 'Madhur Pure Sugar');
      assert.equal(extractProductAndQuantity('Sarson tel 1 litre').productName, 'Fortune Mustard Oil');
      assert.equal(extractProductAndQuantity('Amul doodh 3 packet').productName, 'Amul Taaza Milk');
      assert.equal(extractProductAndQuantity('Toor dal 5 kg').productName, 'Unpolished Toor Dal');
      assert.equal(extractProductAndQuantity('Tata Namak 2 packet').productName, 'Tata Salt Iodized');
    });

    test('extracts quantities and standard units (kg, packet, bori, litre)', () => {
      const q1 = extractProductAndQuantity('Basmati rice 5 packet aaye');
      assert.equal(q1.quantity, 5);
      assert.equal(q1.unit, 'packet');

      const q2 = extractProductAndQuantity('Atta 10 kg');
      assert.equal(q2.quantity, 10);
      assert.equal(q2.unit, 'kg');

      const q3 = extractProductAndQuantity('Sugar 2 bori');
      assert.equal(q3.quantity, 2);
      assert.equal(q3.unit, 'bori');
    });

    test('catalog, units dictionary, and transcript normalization integrity', () => {
      assert.ok(PRODUCT_CATALOG.length >= 10);
      assert.ok(UNIT_VARIANTS.kg.includes('kilo'));
      assert.equal(normalizeTranscript(' ₹ 500 , '), '500');
    });
  });

  // Category 8: Missing Information Identification & Clarification Prompts
  describe('8. Missing Information Identification & Clarification Prompts', () => {
    test('flags missing amount in sale record with clarification question', () => {
      const res = parseCommand('Aaj sale hui');
      assert.equal(res.intent, INTENTS.SALE_RECORD);
      assert.equal(res.isValid, false);
      assert.deepEqual(res.missingFields, ['amount']);
      assert.match(res.clarificationQuestion, /amount/i);
    });

    test('flags missing customer name in udhaar addition', () => {
      const res = parseCommand('500 rupaye udhaar diye');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.isValid, false);
      assert.deepEqual(res.missingFields, ['customerName']);
      assert.match(res.clarificationQuestion, /customer name/i);
    });

    test('flags missing amount in udhaar addition when customer is known', () => {
      const res = parseCommand('Ramesh ne udhaar liya');
      assert.equal(res.intent, INTENTS.UDHAAR_ADD);
      assert.equal(res.isValid, false);
      assert.deepEqual(res.missingFields, ['amount']);
      assert.match(res.clarificationQuestion, /how much udhaar did ramesh take/i);
    });

    test('flags missing product and quantity in inventory addition', () => {
      const res = parseCommand('Naya stock godown mein aaya');
      assert.equal(res.intent, INTENTS.INVENTORY_ADD);
      assert.equal(res.isValid, false);
      assert.ok(res.missingFields.includes('productName'));
      assert.ok(res.missingFields.includes('quantity'));
      assert.match(res.clarificationQuestion, /which product and how many units/i);
    });
  });

  // Category 9: Ambiguous & Contradictory Command Detection
  describe('9. Ambiguous Command Detection', () => {
    test('detects contradictory sale and expense command: "Sale hui aur 200 rupaye ka kharcha hua"', () => {
      const isAmb = checkAmbiguity('Sale hui aur 200 rupaye ka kharcha hua');
      assert.equal(isAmb, true);

      const parsed = parseCommand('Sale hui aur 200 rupaye ka kharcha hua');
      assert.equal(parsed.isValid, false);
      assert.equal(parsed.intent, INTENTS.UNKNOWN);
      assert.match(parsed.clarificationQuestion, /ambiguous/i);
    });

    test('detects contradictory udhaar given and repayment command', () => {
      const isAmb = checkAmbiguity('Ramesh ko udhaar diya aur wapas jama bhi kiya');
      assert.equal(isAmb, true);

      const parsed = parseCommand('Ramesh ko udhaar diya aur wapas jama bhi kiya');
      assert.equal(parsed.isValid, false);
    });
  });

  // Category 10: Udhaar Addition vs Repayment Distinction
  describe('10. Udhaar Addition vs Repayment Distinction', () => {
    test('strictly distinguishes credit creation from credit repayment', () => {
      const addRes = parseCommand('Ramesh ne 500 rupaye udhaar liye');
      assert.equal(addRes.intent, INTENTS.UDHAAR_ADD);

      const repayRes = parseCommand('Ramesh ne 500 rupaye wapas kiye');
      assert.equal(repayRes.intent, INTENTS.UDHAAR_REPAYMENT);

      const englishAdd = parseCommand('Given 400 credit to Suresh');
      assert.equal(englishAdd.intent, INTENTS.UDHAAR_ADD);

      const englishRepay = parseCommand('Received 400 repayment from Suresh');
      assert.equal(englishRepay.intent, INTENTS.UDHAAR_REPAYMENT);
    });
  });

  // Category 11: Sales Query vs Profit Query Distinction
  describe('11. Sales Query vs Profit Query Strict Separation', () => {
    test('distinguishes sales query from profit query in Hindi, English, and Marathi', () => {
      const hindiSale = parseCommand('Aaj kitni sale hui?');
      assert.equal(hindiSale.intent, INTENTS.SALES_QUERY);

      const hindiProfit = parseCommand('Aaj kitna profit hua?');
      assert.equal(hindiProfit.intent, INTENTS.PROFIT_QUERY);

      const englishSale = parseCommand('What is today total sales?');
      assert.equal(englishSale.intent, INTENTS.SALES_QUERY);

      const englishProfit = parseCommand('What is today total profit?');
      assert.equal(englishProfit.intent, INTENTS.PROFIT_QUERY);

      const marathiSale = parseCommand('Aaj kiti bikri jhali?');
      assert.equal(marathiSale.intent, INTENTS.SALES_QUERY);

      const marathiProfit = parseCommand('Aaj kiti nafa jhala?');
      assert.equal(marathiProfit.intent, INTENTS.PROFIT_QUERY);
    });
  });

  // Category 12: Unknown Command Handling
  describe('12. Unknown Command Handling', () => {
    test('handles non-business / random queries safely without crashing', () => {
      const weather = parseCommand('Aaj mausam kaisa hai?');
      assert.equal(weather.intent, INTENTS.UNKNOWN);
      assert.equal(weather.isValid, false);
      assert.match(weather.clarificationQuestion, /didn't recognize/i);

      const gibberish = parseCommand('xyz blabla foo bar');
      assert.equal(gibberish.intent, INTENTS.UNKNOWN);
      assert.equal(gibberish.isValid, false);

      const empty = parseCommand('');
      assert.equal(empty.intent, INTENTS.UNKNOWN);
      assert.equal(empty.isValid, false);
    });
  });

  // Category 13: Financial Safety & Validation Logic
  describe('13. Financial Safety Rules & Entity Overrides', () => {
    test('validation succeeds when missing fields are resolved', () => {
      // Initially missing customer name
      const incomplete = parseCommand('500 rupaye udhaar liye');
      assert.equal(incomplete.isValid, false);
      assert.deepEqual(incomplete.missingFields, ['customerName']);

      // Manually provided customer name updates validation to valid
      const updatedEntities = {
        ...incomplete.entities,
        customerName: 'Ramesh',
      };
      const validation = validateCommand({
        intent: incomplete.intent,
        entities: updatedEntities,
      });

      assert.equal(validation.isValid, true);
      assert.deepEqual(validation.missingFields, []);
      assert.equal(validation.clarificationQuestion, null);
    });

    test('command output schema adheres to specification', () => {
      const res = parseCommand('Aaj 500 rupaye ki sale hui.');
      assert.ok('intent' in res);
      assert.ok('entities' in res);
      assert.ok('confidence' in res);
      assert.ok('missingFields' in res);
      assert.ok('isValid' in res);
      assert.ok('requiresConfirmation' in res);
      assert.ok('clarificationQuestion' in res);
      assert.ok('rawTranscript' in res);

      const e = res.entities;
      assert.ok('amount' in e);
      assert.ok('currency' in e);
      assert.ok('customerName' in e);
      assert.ok('productName' in e);
      assert.ok('quantity' in e);
      assert.ok('unit' in e);
      assert.ok('paymentMode' in e);
      assert.ok('description' in e);
    });
  });
});
