/* ============================================================
   SpendWise — Storage layer (localStorage)
   ============================================================ */

const STORAGE_KEYS = {
  TRANSACTIONS: 'spendwise_transactions',
  BUDGETS: 'spendwise_budgets',
  THEME: 'spendwise_theme',
  SETTINGS: 'spendwise_settings',
};

const CURRENCY = 'INR';
const CURRENCY_SYMBOL = '₹';
const LOCALE = 'en-IN';

/**
 * Safe JSON parse with fallback. Returns defaultValue on any error.
 */
function safeParse(raw, defaultValue) {
  try {
    if (raw === null || raw === undefined || raw === '') return defaultValue;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? defaultValue : parsed;
  } catch (e) {
    // Corrupted localStorage — fall back to default
    return defaultValue;
  }
}

function safeStringify(value) {
  try {
    return JSON.stringify(value);
  } catch (e) {
    return null;
  }
}

const storage = {
  // ---------- Transactions ----------
  getTransactions() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS), []);
  },
  saveTransactions(transactions) {
    const json = safeStringify(transactions);
    if (json !== null) localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, json);
  },

  // ---------- Budgets ----------
  getBudgets() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.BUDGETS), []);
  },
  saveBudgets(budgets) {
    const json = safeStringify(budgets);
    if (json !== null) localStorage.setItem(STORAGE_KEYS.BUDGETS, json);
  },

  // ---------- Theme ----------
  getTheme() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.THEME), 'system');
  },
  saveTheme(theme) {
    const json = safeStringify(theme);
    if (json !== null) localStorage.setItem(STORAGE_KEYS.THEME, json);
  },

  // ---------- Settings ----------
  getSettings() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.SETTINGS), {
      currency: CURRENCY,
      locale: LOCALE,
    });
  },
  saveSettings(settings) {
    const json = safeStringify(settings);
    if (json !== null) localStorage.setItem(STORAGE_KEYS.SETTINGS, json);
  },

  // ---------- Reset ----------
  clearAll() {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  },
};

export { storage, STORAGE_KEYS, CURRENCY, CURRENCY_SYMBOL, LOCALE, safeParse, safeStringify };
