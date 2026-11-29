/**
 * Dukaan Saathi - Entity Extractor
 * Extracts amounts, customer names, product names, quantities, and units
 * from multilingual Kirana speech transcripts (Hindi, Hinglish, English, Marathi).
 *
 * SAFETY RULE: Never guess a missing amount or customer name!
 */

// Known Kirana product dictionary with multilingual aliases
export const PRODUCT_CATALOG = [
  {
    canonical: 'Aashirvaad Chakki Atta',
    category: 'Grains & Flour',
    defaultUnit: '5 kg',
    aliases: ['aata', 'atta', 'aate', 'chakki atta', 'gehu ka atta', 'peeth', 'flour', 'wheat flour'],
  },
  {
    canonical: 'Basmati Rice',
    category: 'Grains & Flour',
    defaultUnit: '1 kg',
    aliases: ['chawal', 'tandul', 'rice', 'basmati', 'basmati chawal', 'chaval'],
  },
  {
    canonical: 'Madhur Pure Sugar',
    category: 'Grains & Flour',
    defaultUnit: '1 kg',
    aliases: ['cheeni', 'chini', 'shakkar', 'sakhar', 'sugar'],
  },
  {
    canonical: 'Fortune Mustard Oil',
    category: 'Oils & Ghee',
    defaultUnit: '1 L',
    aliases: ['sarson tel', 'sarson ka tel', 'mustard oil', 'tel', 'oil', 'refined tel', 'refined oil', 'fortune tel'],
  },
  {
    canonical: 'Amul Taaza Milk',
    category: 'Dairy & Milk',
    defaultUnit: '500 ml',
    aliases: ['doodh', 'dudh', 'milk', 'amul doodh', 'taaza doodh'],
  },
  {
    canonical: 'Unpolished Toor Dal',
    category: 'Pulses & Dal',
    defaultUnit: '1 kg',
    aliases: ['toor dal', 'arhar dal', 'tuwar dal', 'dal', 'daal', 'pulses'],
  },
  {
    canonical: 'Tata Salt Iodized',
    category: 'Spices & Salt',
    defaultUnit: '1 kg',
    aliases: ['namak', 'tata namak', 'salt', 'meeth'],
  },
  {
    canonical: 'Tata Tea Gold',
    category: 'Beverages & Snacks',
    defaultUnit: '250 g',
    aliases: ['chai', 'chai patti', 'tea', 'tata tea', 'chai patti packet'],
  },
  {
    canonical: 'Maggi 2-Minute Noodles',
    category: 'Beverages & Snacks',
    defaultUnit: '70 g',
    aliases: ['maggi', 'maggie', 'noodles', 'noodle', 'maggi packet'],
  },
  {
    canonical: 'Parle-G Glucose Biscuits',
    category: 'Beverages & Snacks',
    defaultUnit: '250 g',
    aliases: ['parle-g', 'parle g', 'biscuit', 'biscuits', 'parle biscuit'],
  },
  {
    canonical: 'Surf Excel Easy Wash',
    category: 'Cleaning & Detergents',
    defaultUnit: '1 kg',
    aliases: ['surf excel', 'surf', 'detergent', 'detergent powder', 'washing powder'],
  },
  {
    canonical: 'Colgate Strong Teeth',
    category: 'Personal Care',
    defaultUnit: '200 g',
    aliases: ['colgate', 'toothpaste', 'paste', 'dantmanjan'],
  },
];

// Common units found in Indian grocery speech
export const UNIT_VARIANTS = {
  kg: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram'],
  g: ['g', 'gm', 'gms', 'gram', 'grams'],
  l: ['l', 'ltr', 'ltrs', 'litre', 'litres', 'liter', 'liters'],
  ml: ['ml', 'milli'],
  packet: ['packet', 'packets', 'pkt', 'pkts', 'puda'],
  bori: ['bori', 'boriyan', 'bag', 'bags', 'katta'],
  bottle: ['bottle', 'bottles', 'shishi'],
  piece: ['piece', 'pieces', 'pc', 'pcs', 'nag'],
};

// Verbal number words in Hindi / Marathi / English
const VERBAL_NUMBERS = {
  // Special compounds
  'dedh sau': 150,
  'dhai sau': 250,
  'panchshe': 500, // Marathi
  'she': 100,      // Marathi
  'hajar': 1000,   // Marathi
  // Hundreds
  'ek sau': 100,
  'sau': 100,
  'do sau': 200,
  'teen sau': 300,
  'char sau': 400,
  'paanch sau': 500,
  'panch sau': 500,
  'chhe sau': 600,
  'saat sau': 700,
  'aath sau': 800,
  'nau sau': 900,
  'one hundred': 100,
  'two hundred': 200,
  'three hundred': 300,
  'four hundred': 400,
  'five hundred': 500,
  // Thousands
  'ek hazaar': 1000,
  'ek hazar': 1000,
  'hazaar': 1000,
  'hazar': 1000,
  'do hazaar': 2000,
  'do hazar': 2000,
  'paanch hazaar': 5000,
  'paanch hazar': 5000,
  'das hazaar': 10000,
  'das hazar': 10000,
  'one thousand': 1000,
  'two thousand': 2000,
  'five thousand': 5000,
  // Basic digits
  'ek': 1, 'one': 1,
  'do': 2, 'don': 2, 'two': 2,
  'teen': 3, 'tin': 3, 'three': 3,
  'char': 4, 'four': 4,
  'paanch': 5, 'panch': 5, 'five': 5,
  'chhe': 6, 'six': 6,
  'saat': 7, 'seven': 7,
  'aath': 8, 'eight': 8,
  'nau': 9, 'nine': 9,
  'das': 10, 'daha': 10, 'ten': 10,
  'pandrah': 15, 'fifteen': 15,
  'bees': 20, 'twenty': 20,
  'pachaas': 50, 'pachas': 50, 'pannas': 50, 'fifty': 50,
};

// Known regular customer names to assist boundary matching
const KNOWN_NAMES = [
  'ramesh', 'suresh', 'sharma', 'verma', 'rajesh', 'kavita', 'sonu',
  'rahul', 'amit', 'gupta', 'pooja', 'vikas', 'manoj', 'pavitra',
  'deepak', 'anita', 'sunil', 'vijay', 'ajay', 'rohit', 'priya',
  'raju', 'pandit', 'mishra', 'patel', 'singh', 'yadav', 'devi',
  'patil', 'deshmukh', 'kadam', 'shinde'
];

// Non-name stop words that should never be identified as customer names
const NON_NAMES = new Set([
  'aaj', 'kal', 'parson', 'dukaan', 'shop', 'kiska', 'konache', 'mai', 'hum', 'sab',
  'rupaye', 'rupees', 'rupee', 'rs', 'inr', 'rupya', 'paisa', 'paise', 'cash', 'upi',
  'inventory', 'stock', 'godown', 'kharcha', 'kharch', 'sale', 'bikri', 'vikri', 'bill',
  'packet', 'bori', 'kilo', 'kg', 'litre', 'bottle', 'box', 'nag', 'item', 'items',
  'me', 'you', 'him', 'her', 'us', 'them', 'today', 'yesterday', 'total', 'profit'
]);

// Automatically add all product catalog aliases and units to NON_NAMES
for (const p of PRODUCT_CATALOG) {
  for (const a of p.aliases) {
    NON_NAMES.add(a.toLowerCase());
  }
}
for (const unitList of Object.values(UNIT_VARIANTS)) {
  for (const u of unitList) {
    NON_NAMES.add(u.toLowerCase());
  }
}

// Sort verbal numbers by phrase length descending to ensure longest matches first
// (e.g. "do sau" / "paanch sau" matches before "sau")
const SORTED_VERBAL_NUMBERS = Object.entries(VERBAL_NUMBERS).sort(
  (a, b) => b[0].length - a[0].length
);

/**
 * Normalizes input transcript string
 */
export function normalizeTranscript(text = '') {
  return text
    .toLowerCase()
    .replace(/[₹,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts financial amount from speech transcript.
 * Returns null if no amount is mentioned (NEVER GUESSES).
 */
export function extractAmount(transcript = '') {
  const text = normalizeTranscript(transcript);

  // 1. Check for explicit currency expressions with digits:
  // e.g. "500 rupaye", "500 rupees", "500 rs", "rs 500", "500 ka", "500/-", "500/- rs"
  const currencyPatterns = [
    /(?:rs\.?|inr|₹)\s*(\d+(?:\.\d{1,2})?)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:rupaye|rupayee|rupees|rupee|rupya|rs\.?|inr|\/-)/i,
    /(\d+(?:\.\d{1,2})?)\s*(?:ka|ki|chi|cha)\s*(?:sale|kharcha|kharch|udhaar|udhari|vikri)/i,
  ];

  for (const pattern of currencyPatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const val = parseFloat(match[1]);
      if (!isNaN(val) && val > 0) {
        return { amount: val, rawText: match[0].trim() };
      }
    }
  }

  // 2. Check verbal number compounds (longest phrase first)
  for (const [phrase, value] of SORTED_VERBAL_NUMBERS) {
    const phraseRegex = new RegExp(`(?:^|\\s)${phrase}(?:\\s*(?:rupaye|rupees|rs|ka|ki|chi|cha)|$)`, 'i');
    if (phraseRegex.test(text) || (new RegExp(`\\b${phrase}\\b`, 'i').test(text) && value >= 100)) {
      return { amount: value, rawText: phrase };
    }
  }

  // 3. Standalone number when in sale/expense/udhaar context
  // Make sure not to capture a quantity number (e.g., "5 packet" or "2 kg")
  const words = text.split(' ');
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (/^\d+(\.\d{1,2})?$/.test(word)) {
      const num = parseFloat(word);
      const nextWord = words[i + 1] || '';

      // Check if next word is a unit word (packet, kg, etc.) -> if so, it's quantity, not amount
      const isUnit = Object.values(UNIT_VARIANTS).some((list) => list.includes(nextWord));
      if (!isUnit && num > 0) {
        return { amount: num, rawText: word };
      }
    }
  }

  return { amount: null, rawText: null };
}

/**
 * Extracts customer name from speech transcript.
 * Recognizes Indic postpositions ("ne", "ko", "se", "ka", "kadun", "la")
 * and English prepositions ("to", "from", "customer Vikram").
 * Returns null if no customer name is mentioned (NEVER GUESSES).
 */
export function extractCustomerName(transcript = '') {
  const text = normalizeTranscript(transcript);

  // Pattern 1: Explicit customer prefix: "Customer Vikram took 500 on credit"
  const prefixPattern = /(?:customer|grahak|client|account of|ac of|khata)\s+([a-z]+(?:\s+(?:ji|bhai|aunty|uncle))?)(?:\s+|$)/i;
  const prefixMatch = text.match(prefixPattern);
  if (prefixMatch && prefixMatch[1]) {
    const candidate = prefixMatch[1].trim();
    if (!NON_NAMES.has(candidate.toLowerCase()) && !/^\d+$/.test(candidate)) {
      return capitalize(candidate);
    }
  }

  // Pattern 2: [Customer] ne / ko / se / ka / kadun / la / kade
  // e.g. "Ramesh ne 200 rupaye udhaar liye", "Suresh ko 300 diye", "Suresh kadun 300 jama"
  const markerPattern = /(?:^|\s)([a-z]+(?:\s+(?:ji|bhai|seth|aunty|uncle))?)\s+(?:ne|ko|se|ka|ki|kadun|la|kade)(?:\s+|$)/i;
  const markerMatch = text.match(markerPattern);
  if (markerMatch && markerMatch[1]) {
    const candidate = markerMatch[1].trim();
    if (!NON_NAMES.has(candidate.toLowerCase()) && !/^\d+$/.test(candidate)) {
      return capitalize(candidate);
    }
  }

  // Pattern 3: English "to [Customer]" or "from [Customer]" or "paid by [Customer]"
  const englishPattern = /(?:to|from|for|paid by)\s+([a-z]+(?:\s+(?:ji|bhai|aunty|uncle))?)(?:\s+|$)/i;
  const englishMatch = text.match(englishPattern);
  if (englishMatch && englishMatch[1]) {
    const candidate = englishMatch[1].trim();
    if (!NON_NAMES.has(candidate.toLowerCase()) && !/^\d+$/.test(candidate)) {
      return capitalize(candidate);
    }
  }

  // Pattern 4: Subject verb pattern "[Customer] took / borrowed / repaid / paid back"
  const verbPattern = /(?:^|\s)([a-z]+(?:\s+(?:ji|bhai|aunty|uncle))?)\s+(?:took|taken|has taken|got|borrowed|repaid|paid back)\b/i;
  const verbMatch = text.match(verbPattern);
  if (verbMatch && verbMatch[1]) {
    const candidate = verbMatch[1].trim();
    if (!NON_NAMES.has(candidate.toLowerCase()) && !/^\d+$/.test(candidate)) {
      return capitalize(candidate);
    }
  }

  // Pattern 5: Direct match against known regular customer catalog
  for (const name of KNOWN_NAMES) {
    const regex = new RegExp(`\\b${name}(?:\\s+ji|\\s+bhai)?\\b`, 'i');
    const match = text.match(regex);
    if (match) {
      return capitalize(match[0]);
    }
  }

  return null;
}

/**
 * Extracts product name, quantity and unit from speech transcript
 */
export function extractProductAndQuantity(transcript = '') {
  const text = normalizeTranscript(transcript);

  let extractedProduct = null;
  let extractedQuantity = null;
  let extractedUnit = null;

  // 1. Match Product from catalog
  for (const prod of PRODUCT_CATALOG) {
    for (const alias of prod.aliases) {
      const aliasRegex = new RegExp(`\\b${alias}\\b`, 'i');
      if (aliasRegex.test(text)) {
        extractedProduct = prod.canonical;
        break;
      }
    }
    if (extractedProduct) break;
  }

  // 2. Extract Quantity and Unit
  // Pattern: [Number/Word] [Unit] (e.g., "5 packet", "10 kg", "2 bori", "1 litre", "doh packet")
  for (const [canonicalUnit, variants] of Object.entries(UNIT_VARIANTS)) {
    const variantStr = variants.join('|');
    const qtyUnitRegex = new RegExp(`(\\d+|ek|do|don|teen|tin|char|paanch|panch|chhe|saat|aath|nau|das)\\s*(?:ke\\s+)?(${variantStr})\\b`, 'i');
    const match = text.match(qtyUnitRegex);
    if (match) {
      const rawQty = match[1];
      const parsedQty = /^\d+$/.test(rawQty) ? parseInt(rawQty, 10) : (VERBAL_NUMBERS[rawQty] || 1);
      extractedQuantity = parsedQty;
      extractedUnit = canonicalUnit;
      break;
    }
  }

  // If quantity was specified without unit (e.g. "chawal 5 aaye" or "sold 2 maggi")
  if (!extractedQuantity) {
    const numMatch = text.match(/\b(\d+)\s*(?:packet|piece|nag|aaye|aaya|kharab|sold)?\b/);
    if (numMatch && parseInt(numMatch[1], 10) < 50) {
      // Reasonable single-order item quantity
      extractedQuantity = parseInt(numMatch[1], 10);
    }
  }

  return {
    productName: extractedProduct,
    quantity: extractedQuantity,
    unit: extractedUnit,
  };
}

/**
 * Capitalizes string words cleanly
 */
function capitalize(str = '') {
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
