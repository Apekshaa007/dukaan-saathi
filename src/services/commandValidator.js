/**
 * Dukaan Saathi - Command Validator
 * Validates extracted entities, checks missing required fields,
 * prevents ambiguous execution, and generates friendly clarification questions.
 *
 * SAFETY RULES:
 * - Never guess a missing amount.
 * - Never guess a missing customer name.
 * - Reject ambiguous financial commands.
 * - Distinguish udhaar creation from udhaar repayment.
 * - Distinguish inventory addition from inventory removal.
 * - Do not confuse sales with profit.
 */

export function validateCommand({ intent, entities = {}, isAmbiguous = false }) {
  const missingFields = [];
  let clarificationQuestion = null;
  let isValid = true;

  if (isAmbiguous) {
    return {
      isValid: false,
      missingFields: ['clarification'],
      clarificationQuestion:
        'This command is ambiguous. Please clarify if you want to record a sale, an expense, or a credit entry.',
      requiresConfirmation: true,
    };
  }

  switch (intent) {
    case 'SALE_RECORD': {
      const hasAmount = typeof entities.amount === 'number' && entities.amount > 0;
      const hasItemAndQty = Boolean(entities.productName && entities.quantity && entities.quantity > 0);

      if (!hasAmount && !hasItemAndQty) {
        missingFields.push('amount');
        clarificationQuestion =
          'How much was the sale amount? Please specify the total in rupees.';
        isValid = false;
      }
      break;
    }

    case 'EXPENSE_RECORD': {
      const hasAmount = typeof entities.amount === 'number' && entities.amount > 0;
      if (!hasAmount) {
        missingFields.push('amount');
        clarificationQuestion =
          'How much was the expense? Please specify the amount in rupees.';
        isValid = false;
      }
      break;
    }

    case 'UDHAAR_ADD': {
      const hasAmount = typeof entities.amount === 'number' && entities.amount > 0;
      const hasCustomer = Boolean(entities.customerName && entities.customerName.trim());

      if (!hasCustomer) {
        missingFields.push('customerName');
      }
      if (!hasAmount) {
        missingFields.push('amount');
      }

      if (missingFields.length > 0) {
        isValid = false;
        if (!hasCustomer && !hasAmount) {
          clarificationQuestion =
            'Please specify who took the udhaar and how much amount was credited.';
        } else if (!hasCustomer) {
          clarificationQuestion =
            'Who took the udhaar? Please specify the customer name.';
        } else {
          clarificationQuestion = `How much udhaar did ${entities.customerName} take? Please specify the amount.`;
        }
      }
      break;
    }

    case 'UDHAAR_REPAYMENT': {
      const hasAmount = typeof entities.amount === 'number' && entities.amount > 0;
      const hasCustomer = Boolean(entities.customerName && entities.customerName.trim());

      if (!hasCustomer) {
        missingFields.push('customerName');
      }
      if (!hasAmount) {
        missingFields.push('amount');
      }

      if (missingFields.length > 0) {
        isValid = false;
        if (!hasCustomer && !hasAmount) {
          clarificationQuestion =
            'Please specify which customer repaid the udhaar and how much amount was collected.';
        } else if (!hasCustomer) {
          clarificationQuestion =
            'Which customer repaid the udhaar? Please specify their name.';
        } else {
          clarificationQuestion = `How much did ${entities.customerName} repay? Please specify the payment amount.`;
        }
      }
      break;
    }

    case 'INVENTORY_ADD': {
      const hasProduct = Boolean(entities.productName && entities.productName.trim());
      const hasQuantity = typeof entities.quantity === 'number' && entities.quantity > 0;

      if (!hasProduct) {
        missingFields.push('productName');
      }
      if (!hasQuantity) {
        missingFields.push('quantity');
      }

      if (missingFields.length > 0) {
        isValid = false;
        if (!hasProduct && !hasQuantity) {
          clarificationQuestion =
            'Which product and how many units were added to stock?';
        } else if (!hasProduct) {
          clarificationQuestion =
            'Which item was added to stock? Please specify the product name.';
        } else {
          clarificationQuestion = `How many units or packets of ${entities.productName} arrived?`;
        }
      }
      break;
    }

    case 'INVENTORY_REMOVE': {
      const hasProduct = Boolean(entities.productName && entities.productName.trim());
      const hasQuantity = typeof entities.quantity === 'number' && entities.quantity > 0;

      if (!hasProduct) {
        missingFields.push('productName');
      }
      if (!hasQuantity) {
        missingFields.push('quantity');
      }

      if (missingFields.length > 0) {
        isValid = false;
        if (!hasProduct && !hasQuantity) {
          clarificationQuestion =
            'Which item and how many units were damaged or removed?';
        } else if (!hasProduct) {
          clarificationQuestion =
            'Which item was removed or damaged? Please specify the product name.';
        } else {
          clarificationQuestion = `How many units of ${entities.productName} were damaged or removed?`;
        }
      }
      break;
    }

    case 'SALES_QUERY':
    case 'PROFIT_QUERY':
    case 'EXPENSE_QUERY':
    case 'UDHAAR_QUERY':
    case 'INVENTORY_QUERY': {
      // Queries are analytical and always executable
      isValid = true;
      break;
    }

    case 'UNKNOWN':
    default: {
      isValid = false;
      clarificationQuestion =
        "I didn't recognize that shop command. You can record sales, expenses, udhaar, stock updates, or ask for daily totals.";
      break;
    }
  }

  return {
    isValid,
    missingFields,
    clarificationQuestion,
    requiresConfirmation: true,
  };
}
