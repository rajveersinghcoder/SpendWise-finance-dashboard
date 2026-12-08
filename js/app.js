/* ============================================================
   SpendWise — Application entry point
   ============================================================ */

import {
  initTheme,
  setTheme,
  initNavigation,
  initTransactionModal,
  initTransactionFilters,
  initBudgetModal,
  initConfirmModal,
  initDataActions,
  switchSection,
  refreshCurrentSection,
} from './ui.js';
import { initTransactions, onTransactionsChange } from './transactions.js';
import { initBudgets, onBudgetsChange } from './budgets.js';
import { storage } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize storage-backed data
  initTransactions();
  initBudgets();

  // Re-render whenever data changes (e.g. from another tab/window)
  onTransactionsChange(() => refreshCurrentSection());
  onBudgetsChange(() => refreshCurrentSection());

  // Theme
  initTheme();

  // Navigation (handles section switching + rendering inside ui.js)
  initNavigation();

  // Modals
  initTransactionModal();
  initTransactionFilters();
  initBudgetModal();
  initConfirmModal();

  // Data actions (demo, reset, export)
  initDataActions();

  // Start on dashboard
  switchSection('dashboard');

  // Handle system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (localStorage.getItem('spendwise_theme') === 'system') {
      setTheme('system');
    }
  });
});
