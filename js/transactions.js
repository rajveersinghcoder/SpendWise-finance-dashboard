/* ============================================================
   SpendWise — Transactions business logic
   ============================================================ */

import { storage } from './storage.js';

// Category definitions keyed by type
export const CATEGORIES = {
  income: [
    { key: 'salary', label: 'Salary', icon: 'salary' },
    { key: 'freelance', label: 'Freelance', icon: 'freelance' },
    { key: 'investment', label: 'Investment', icon: 'investment' },
    { key: 'gift', label: 'Gift', icon: 'gift' },
    { key: 'other', label: 'Other', icon: 'other' },
  ],
  expense: [
    { key: 'food', label: 'Food', icon: 'food' },
    { key: 'shopping', label: 'Shopping', icon: 'shopping' },
    { key: 'transport', label: 'Transport', icon: 'transport' },
    { key: 'entertainment', label: 'Entertainment', icon: 'entertainment' },
    { key: 'bills', label: 'Bills', icon: 'bills' },
    { key: 'health', label: 'Health', icon: 'health' },
    { key: 'education', label: 'Education', icon: 'education' },
    { key: 'travel', label: 'Travel', icon: 'travel' },
    { key: 'other', label: 'Other', icon: 'other' },
  ],
};

export const CATEGORY_ICONS = {
  salary: 'Briefcase',
  freelance: 'Laptop',
  investment: 'TrendingUp',
  gift: 'Gift',
  other: 'MoreHorizontal',
  food: 'Utensils',
  shopping: 'ShoppingBag',
  transport: 'Bus',
  entertainment: 'Film',
  bills: 'FileText',
  health: 'Heart',
  education: 'BookOpen',
  travel: 'MapPin',
};

let transactions = [];
let onChangeListeners = [];

// ---------- Initialization ----------
export function initTransactions() {
  transactions = storage.getTransactions();
  if (!Array.isArray(transactions)) transactions = [];
}

// ---------- Listeners ----------
export function onTransactionsChange(fn) {
  onChangeListeners.push(fn);
}

function notify() {
  storage.saveTransactions(transactions);
  onChangeListeners.forEach((fn) => fn());
}

// ---------- Helpers ----------
function nextId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function parseDateInput(value) {
  // value is "YYYY-MM-DD" from <input type="date">; treat as local date
  if (!value) return new Date();
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateForInput(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatINR(amount) {
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateShort(date) {
  const d = new Date(date);
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
}

export function formatDateFull(date) {
  const d = new Date(date);
  return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}

// ---------- CRUD ----------
export function getTransactions() {
  return transactions;
}

export function getTransactionById(id) {
  return transactions.find((t) => t.id === id);
}

export function addTransaction(txn) {
  const record = {
    id: nextId(),
    description: String(txn.description).trim(),
    amount: Number(txn.amount),
    type: txn.type, // 'income' | 'expense'
    category: txn.category || 'other',
    note: String(txn.note || '').trim(),
    date: txn.date ? new Date(txn.date).toISOString() : new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  transactions.push(record);
  notify();
  return record;
}

export function updateTransaction(id, updates) {
  const idx = transactions.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  transactions[idx] = {
    ...transactions[idx],
    description: updates.description !== undefined ? String(updates.description).trim() : transactions[idx].description,
    amount: updates.amount !== undefined ? Number(updates.amount) : transactions[idx].amount,
    type: updates.type !== undefined ? updates.type : transactions[idx].type,
    category: updates.category !== undefined ? updates.category : transactions[idx].category,
    note: updates.note !== undefined ? String(updates.note || '').trim() : transactions[idx].note,
    date: updates.date !== undefined ? new Date(updates.date).toISOString() : transactions[idx].date,
  };
  notify();
  return transactions[idx];
}

export function deleteTransaction(id) {
  const before = transactions.length;
  transactions = transactions.filter((t) => t.id !== id);
  if (transactions.length !== before) {
    notify();
    return true;
  }
  return false;
}

// ---------- Aggregation ----------
export function getTotals(filteredTransactions = transactions) {
  let income = 0;
  let expense = 0;
  filteredTransactions.forEach((t) => {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expense += t.amount;
  });
  return { income, expense, balance: income - expense };
}

export function getMonthlyTotals(month, year, txns = transactions) {
  let income = 0;
  let expense = 0;
  txns.forEach((t) => {
    const d = new Date(t.date);
    if (d.getMonth() === month && d.getFullYear() === year) {
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'expense') expense += t.amount;
    }
  });
  return { income, expense, balance: income - expense };
}

export function getCategorySpending(txns = transactions) {
  const map = {};
  txns.forEach((t) => {
    if (t.type === 'expense') {
      map[t.category] = (map[t.category] || 0) + t.amount;
    }
  });
  return map;
}

export function getIncomeByCategory(txns = transactions) {
  const map = {};
  txns.forEach((t) => {
    if (t.type === 'income') {
      map[t.category] = (map[t.category] || 0) + t.amount;
    }
  });
  return map;
}

export function getMonthlySeries(months = 6, txns = transactions) {
  // Returns array of { monthLabel, income, expense } for last N months
  const now = new Date();
  const series = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = d.getMonth();
    const year = d.getFullYear();
    let income = 0;
    let expense = 0;
    txns.forEach((t) => {
      const td = new Date(t.date);
      if (td.getMonth() === month && td.getFullYear() === year) {
        if (t.type === 'income') income += t.amount;
        else if (t.type === 'expense') expense += t.amount;
      }
    });
    series.push({
      monthLabel: d.toLocaleDateString(LOCALE, { month: 'short' }),
      income,
      expense,
    });
  }
  return series;
}

// ---------- Validation ----------
export function validateTransaction(data) {
  const errors = {};
  if (!data.description || !data.description.trim()) {
    errors.description = 'Description is required';
  } else if (data.description.trim().length > 100) {
    errors.description = 'Description must be under 100 characters';
  }
  const amount = Number(data.amount);
  if (!data.amount || amount <= 0 || !isFinite(amount)) {
    errors.amount = 'Enter a valid amount greater than 0';
  }
  if (!data.type || (data.type !== 'income' && data.type !== 'expense')) {
    errors.type = 'Please select a type';
  }
  if (!data.date) {
    errors.date = 'Date is required';
  }
  return errors;
}

// ---------- Filter / sort ----------
const TYPE_FILTER_KEYS = { income: 'income', expense: 'expense' };

export function filterTransactions({
  txns = transactions,
  search = '',
  type = '',
  category = '',
  dateFrom = '',
  dateTo = '',
} = {}) {
  const term = search.toLowerCase().trim();
  const from = dateFrom ? new Date(dateFrom) : null;
  const to = dateTo ? new Date(dateTo) : null;

  return txns.filter((t) => {
    if (term) {
      const haystack = [
        t.description,
        t.category,
        t.note,
        CATEGORIES[t.type]?.find((c) => c.key === t.category)?.label || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    if (type && t.type !== type) return false;
    if (category && t.category !== category) return false;
    if (from) {
      const td = new Date(t.date);
      td.setHours(0, 0, 0, 0);
      if (td < from) return false;
    }
    if (to) {
      const td = new Date(t.date);
      td.setHours(23, 59, 59, 999);
      if (td > to) return false;
    }
    return true;
  });
}

export function sortTransactions(txns, sortBy = 'date_desc') {
  const sorted = [...txns].sort((a, b) => {
    const da = new Date(a.date);
    const db = new Date(b.date);
    switch (sortBy) {
      case 'date_desc': return db - da;
      case 'date_asc': return da - db;
      case 'amount_desc': return b.amount - a.amount;
      case 'amount_asc': return a.amount - b.amount;
      default: return db - da;
    }
  });
  return sorted;
}

// ---------- Exports ----------
export { CATEGORIES as default };
export { formatDateForInput, parseDateInput };
