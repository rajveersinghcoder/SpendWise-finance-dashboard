/* ============================================================
   SpendWise — Budgets business logic
   ============================================================ */

import { storage } from './storage.js';
import { getCategorySpending, CATEGORIES } from './transactions.js';

let budgets = [];
let onChangeListeners = [];

export function initBudgets() {
  budgets = storage.getBudgets();
  if (!Array.isArray(budgets)) budgets = [];
}

export function onBudgetsChange(fn) {
  onChangeListeners.push(fn);
}

function notify() {
  storage.saveBudgets(budgets);
  onChangeListeners.forEach((fn) => fn());
}

function nextId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function getBudgets() {
  return budgets;
}

export function getBudgetForCategory(category) {
  return budgets.find((b) => b.category === category);
}

export function addBudget(budget) {
  // Upsert: replace existing budget for same category
  const existing = budgets.findIndex((b) => b.category === budget.category);
  const record = {
    id: nextId(),
    category: budget.category,
    amount: Number(budget.amount),
    createdAt: new Date().toISOString(),
  };
  if (existing !== -1) {
    budgets[existing] = { ...budgets[existing], ...record, id: budgets[existing].id };
  } else {
    budgets.push(record);
  }
  notify();
  return record;
}

export function updateBudget(id, updates) {
  const idx = budgets.findIndex((b) => b.id === id);
  if (idx === -1) return null;
  budgets[idx] = {
    ...budgets[idx],
    category: updates.category !== undefined ? updates.category : budgets[idx].category,
    amount: updates.amount !== undefined ? Number(updates.amount) : budgets[idx].amount,
  };
  notify();
  return budgets[idx];
}

export function deleteBudget(id) {
  const before = budgets.length;
  budgets = budgets.filter((b) => b.id !== id);
  if (budgets.length !== before) {
    notify();
    return true;
  }
  return false;
}

// ---------- Budget usage given transactions ----------
export function getBudgetUsage(category, txns) {
  const budget = getBudgetForCategory(category);
  const spendingMap = getCategorySpending(txns);
  const spent = spendingMap[category] || 0;
  if (!budget) {
    return { budget: 0, spent, remaining: 0, percent: 0, status: 'safe' };
  }
  const percent = budget.amount <= 0 ? 0 : (spent / budget.amount) * 100;
  let status = 'safe';
  if (percent >= 100) status = 'over';
  else if (percent >= 80) status = 'approaching';
  return {
    budget: budget.amount,
    spent,
    remaining: budget.amount - spent,
    percent: Math.round(percent * 10) / 10,
    status,
  };
}

export function getAllBudgetsUsage(txns) {
  return budgets.map((b) => ({
    ...getBudgetUsage(b.category, txns),
    category: b.category,
    id: b.id,
  }));
}

export { CATEGORIES };
