/* ============================================================
   SpendWise — UI rendering & interactions
   ============================================================ */

import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getTotals,
  filterTransactions,
  sortTransactions,
  formatINR,
  formatDateShort,
  formatDateFull,
  formatDateForInput,
  CATEGORIES,
  validateTransaction,
} from './transactions.js';
import {
  getBudgets,
  addBudget,
  updateBudget,
  deleteBudget,
  getBudgetUsage,
  getAllBudgetsUsage,
} from './budgets.js';
import {
  renderAllCharts,
  destroyCharts,
} from './charts.js';

// ---------- DOM refs ----------
const els = {
  sidebar: document.getElementById('sidebar'),
  menuToggle: document.getElementById('menu-toggle'),
  mobileOverlay: document.getElementById('mobile-overlay'),
  navItems: document.querySelectorAll('.nav-item'),
  sections: document.querySelectorAll('.dashboard-section'),
  pageTitle: document.getElementById('page-title'),
  themeToggleSidebar: document.getElementById('sidebar-theme-toggle'),
  themeToggleHeader: document.getElementById('header-theme-toggle'),
  settingsTheme: document.getElementById('settings-theme'),
  addTransactionBtn: document.getElementById('add-transaction-btn'),
  transactionsAddBtn: document.getElementById('transactions-add-btn'),
  budgetsAddBtn: document.getElementById('budgets-add-btn'),
};

// ---------- Theme ----------
export function initTheme() {
  const saved = localStorage.getItem('spendwise_theme') || 'system';
  const themeSelect = els.settingsTheme;
  if (themeSelect) themeSelect.value = saved;
  setTheme(saved);

  const toggleTheme = () => {
    const current = getEffectiveTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  els.themeToggleSidebar?.addEventListener('click', (e) => {
    e.preventDefault();
    toggleTheme();
  });
  els.themeToggleHeader?.addEventListener('click', toggleTheme);
  els.settingsTheme?.addEventListener('change', (e) => setTheme(e.target.value));

  // Balance visibility toggle
  const balanceToggle = document.getElementById('btn-toggle-balance');
  if (balanceToggle) {
    balanceToggle.addEventListener('click', () => {
      const balanceCard = document.getElementById('card-balance');
      const balanceVal = document.getElementById('val-balance');
      if (balanceCard && balanceVal) {
        const isHidden = balanceCard.dataset.hidden === 'true';
        balanceCard.dataset.hidden = String(!isHidden);
        balanceVal.textContent = isHidden ? formatINR(getTotals(getTransactions()).balance) : '••••••';
        balanceToggle.setAttribute('aria-label', isHidden ? 'Hide balance' : 'Show balance');
        balanceToggle.title = isHidden ? 'Hide balance' : 'Show balance';
      }
    });
  }
}

export function getEffectiveTheme() {
  const stored = localStorage.getItem('spendwise_theme') || 'system';
  if (stored === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return stored;
}

export function setTheme(theme) {
  localStorage.setItem('spendwise_theme', theme);
  const root = document.documentElement;
  if (theme === 'system') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
  } else {
    root.setAttribute('data-theme', theme);
  }
  const apply = els.settingsTheme;
  if (apply) apply.value = theme;
  destroyCharts();
  window.dispatchEvent(new Event('spendwise:themechange'));
}

// ---------- App state ----------
let currentSection = 'dashboard';
let transactions = [];
let budgets = [];

// ---------- Navigation ----------
export function initNavigation() {
  els.navItems.forEach((item) => {
    item.addEventListener('click', (e) => {
      const section = item.dataset.section;
      if (!section) return;
      e.preventDefault();
      switchSection(section);
      // Close sidebar on mobile
      els.sidebar.classList.remove('open');
      els.mobileOverlay.classList.remove('open');
    });
  });

  els.menuToggle.addEventListener('click', () => {
    const open = !els.sidebar.classList.contains('open');
    els.sidebar.classList.toggle('open');
    els.mobileOverlay.classList.toggle('open');
    els.menuToggle.setAttribute('aria-expanded', String(open));
  });

  els.mobileOverlay.addEventListener('click', () => {
    els.sidebar.classList.remove('open');
    els.mobileOverlay.classList.remove('open');
    els.menuToggle.setAttribute('aria-expanded', 'false');
  });
}

export function switchSection(section) {
  currentSection = section;
  els.navItems.forEach((item) => {
    const active = item.dataset.section === section;
    item.classList.toggle('active', active);
    item.setAttribute('aria-current', active ? 'page' : 'false');
  });
  els.sections.forEach((s) => {
    s.classList.toggle('active', s.id === `section-${section}`);
  });
  els.pageTitle.textContent = sectionLabel(section);

  // Render the section
  if (section === 'dashboard') renderDashboard();
  else if (section === 'transactions') renderTransactions();
  else if (section === 'budgets') renderBudgets();
  else if (section === 'analytics') renderAnalytics();
  else if (section === 'settings') renderSettings();
}

function sectionLabel(section) {
  const labels = {
    dashboard: 'Dashboard',
    transactions: 'Transactions',
    budgets: 'Budgets',
    analytics: 'Analytics',
    settings: 'Settings',
  };
  return labels[section] || 'Dashboard';
}

// ---------- Currency / date helpers ----------

// ---------- Dashboard ----------
function renderDashboard() {
  transactions = getTransactions();
  budgets = getBudgets();
  const totals = getTotals(transactions);

  // Summary cards
  setText('val-balance', formatINR(totals.balance));
  setText('sub-balance', `Total income minus total expenses`);
  setText('val-income', formatINR(totals.income));
  setText('val-expense', formatINR(totals.expense));
  setText('val-savings', formatINR(totals.balance));

  const budgetUsage = getAllBudgetsUsage(transactions);
  let overallPercent = 0;
  let totalBudgeted = 0;
  let totalSpent = 0;
  budgetUsage.forEach((b) => { totalBudgeted += b.budget; totalSpent += b.spent; });
  if (totalBudgeted > 0) overallPercent = Math.round((totalSpent / totalBudgeted) * 100);
  setText('val-budget', totalBudgeted > 0 ? `${overallPercent}%` : '—%');

  // Highlight balance card based on sign
  const balanceCard = document.getElementById('card-balance');
  const balanceVal = document.getElementById('val-balance');
  if (balanceCard && balanceVal) {
    balanceCard.classList.remove('income-card', 'expense-card');
    if (totals.balance < 0) balanceCard.classList.add('expense-card');
    else if (totals.balance > 0) balanceCard.classList.add('income-card');
  }

  // Recent transactions (last 5)
  const recent = sortTransactions(transactions, 'date_desc').slice(0, 5);
  renderTransactionRows('recent-transactions-body', recent, false);
  const recentWrap = document.getElementById('recent-transactions-wrap');
  const recentEmpty = document.getElementById('recent-empty-state');
  const table = document.getElementById('recent-transactions');
  if (recent.length === 0) {
    table.style.display = 'none';
    recentEmpty.style.display = 'flex';
    if (recentWrap) recentWrap.style.border = 'none';
  } else {
    table.style.display = '';
    recentEmpty.style.display = 'none';
    if (recentWrap) recentWrap.style.border = '';
  }

  // Budget overview
  const budgetCard = document.getElementById('budget-overview-card');
  const budgetList = document.getElementById('budget-list');
  if (budgets.length === 0) {
    budgetCard.style.display = 'none';
  } else {
    budgetCard.style.display = '';
    budgetList.innerHTML = '';
    budgetUsage.forEach((b) => {
      const row = document.createElement('div');
      row.className = 'budget-row';
      const pctClass = b.status === 'over' ? 'over' : b.status === 'approaching' ? 'approaching' : 'safe';
      row.innerHTML = `
        <div class="budget-category">${escapeHtml(categoryLabel(b.category))}</div>
        <div class="budget-meta">
          <span>₹${b.spent.toFixed(2)} spent</span>
          <span>•</span>
          <span>₹${b.remaining.toFixed(2)} remaining</span>
        </div>
        <div class="budget-progress">
          <div class="budget-progress-fill ${b.status}" style="width:${Math.min(b.percent, 100)}%"></div>
        </div>
        <div class="budget-pct ${pctClass}" style="font-size:12px;font-weight:700;white-space:nowrap;min-width:48px;text-align:right;">
          ${b.percent}%
        </div>
      `;
      budgetList.appendChild(row);
    });
  }

  // Charts
  renderAllCharts(transactions, budgets);
}

function renderTransactionRows(tbodyId, rows, showActions) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  tbody.innerHTML = '';
  rows.forEach((txn) => {
    const tr = document.createElement('tr');
    const typeLabel = txn.type === 'income' ? 'Income' : 'Expense';
    const catLabel = categoryLabel(txn.category);
    const amountCls = txn.type === 'expense' ? 'expense' : 'income';
    const sign = txn.type === 'expense' ? '−' : '+';
    const actions = showActions ? `
      <td class="actions-col">
        <button class="action-btn" data-action="edit" data-id="${txn.id}" title="Edit" aria-label="Edit transaction">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
        <button class="action-btn delete" data-action="delete" data-id="${txn.id}" title="Delete" aria-label="Delete transaction">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </td>
    ` : '';
    tr.innerHTML = `
      <td><span class="txn-date">${formatDateShort(txn.date)}</span></td>
      <td><span class="txn-desc">${escapeHtml(txn.description)}</span>${txn.note ? `<br><span style="font-size:11px;color:var(--color-text-muted);">${escapeHtml(txn.note)}</span>` : ''}</td>
      <td class="hide-mobile"><span class="txn-category" data-category="${txn.category}">${escapeHtml(catLabel)}</span></td>
      <td class="hide-mobile"><span class="txn-type ${txn.type}">${typeLabel}</span></td>
      <td><span class="txn-amount ${amountCls}">${sign} ${formatINR(Math.abs(txn.amount)).replace('₹', '₹')}</span></td>
      ${actions}
    `;
    tbody.appendChild(tr);
  });

  // Wire action buttons
  tbody.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === 'edit') openTransactionModal(id);
      else if (action === 'delete') confirmDeleteTransaction(id);
    });
  });
}

function categoryLabel(key) {
  for (const type of Object.keys(CATEGORIES)) {
    const found = CATEGORIES[type].find((c) => c.key === key);
    if (found) return found.label;
  }
  return key.charAt(0).toUpperCase() + key.slice(1);
}

// ---------- Transactions section ----------
function renderTransactions() {
  transactions = getTransactions();
  budgets = getBudgets();

  // Populate category filter
  const catSelect = document.getElementById('txn-category-filter');
  if (catSelect) {
    const current = catSelect.value;
    catSelect.innerHTML = '<option value="">All categories</option>';
    const allCategories = [...new Set(
      Object.values(CATEGORIES).flat().map((c) => c.key)
    )];
    allCategories.forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = categoryLabel(key);
      catSelect.appendChild(opt);
    });
    catSelect.value = current;
  }

  applyTransactionFilters();
}

function applyTransactionFilters() {
  const search = document.getElementById('txn-search')?.value || '';
  const type = document.getElementById('txn-type-filter')?.value || '';
  const category = document.getElementById('txn-category-filter')?.value || '';
  const dateFrom = document.getElementById('txn-date-from')?.value || '';
  const dateTo = document.getElementById('txn-date-to')?.value || '';
  const sortBy = document.getElementById('txn-sort')?.value || 'date_desc';

  let filtered = filterTransactions({
    txns: transactions,
    search,
    type,
    category,
    dateFrom,
    dateTo,
  });
  filtered = sortTransactions(filtered, sortBy);

  const tbody = document.getElementById('transactions-body');
  const empty = document.getElementById('transactions-empty-state');
  const wrap = document.getElementById('transactions-table-wrap');
  const count = document.getElementById('txn-results-count');
  const table = document.getElementById('transactions-table');

  renderTransactionRows('transactions-body', filtered, true);

  if (count) count.textContent = `${filtered.length} transaction${filtered.length !== 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    if (table) table.style.display = 'none';
    if (empty) empty.style.display = 'flex';
    if (wrap) wrap.style.border = 'none';
    const msg = document.getElementById('transactions-empty-msg');
    if (msg) msg.textContent = 'No transactions match your filters.';
  } else {
    if (table) table.style.display = '';
    if (empty) empty.style.display = 'none';
    if (wrap) wrap.style.border = '';
  }
}

export function initTransactionFilters() {
  const fields = ['txn-search', 'txn-type-filter', 'txn-category-filter', 'txn-date-from', 'txn-date-to', 'txn-sort'];
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', applyTransactionFilters);
    if (el && el.tagName === 'INPUT' && el.type === 'text') {
      el.addEventListener('input', applyTransactionFilters);
    }
  });

  const resetBtn = document.getElementById('txn-reset-filters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      document.getElementById('txn-search').value = '';
      document.getElementById('txn-type-filter').value = '';
      document.getElementById('txn-category-filter').value = '';
      document.getElementById('txn-date-from').value = '';
      document.getElementById('txn-date-to').value = '';
      document.getElementById('txn-sort').value = 'date_desc';
      applyTransactionFilters();
    });
  }
}

// ---------- Budgets section ----------
function renderBudgets() {
  transactions = getTransactions();
  budgets = getBudgets();

  const usages = getAllBudgetsUsage(transactions);
  const tbody = document.getElementById('budgets-body');
  const empty = document.getElementById('budgets-empty-state');
  const wrap = document.getElementById('budgets-table-wrap');
  const table = document.getElementById('budgets-table');
  const summaryCard = document.getElementById('budgets-summary-card');

  // Summary
  let totalBudgeted = 0;
  let totalSpent = 0;
  usages.forEach((u) => { totalBudgeted += u.budget; totalSpent += u.spent; });
  setText('bs-total-budgeted', formatINR(totalBudgeted));
  setText('bs-total-spent', formatINR(totalSpent));
  setText('bs-total-remaining', formatINR(totalBudgeted - totalSpent));

  if (budgets.length === 0) {
    summaryCard.style.display = 'none';
    if (table) table.style.display = 'none';
    if (empty) empty.style.display = 'flex';
    if (wrap) wrap.style.border = 'none';
    return;
  }

  summaryCard.style.display = '';
  if (table) table.style.display = '';
  if (empty) empty.style.display = 'none';
  if (wrap) wrap.style.border = '';

  tbody.innerHTML = '';
  usages.forEach((u) => {
    const tr = document.createElement('tr');
    const statusText = u.status === 'over' ? 'Over budget' : u.status === 'approaching' ? 'Approaching' : 'Safe';
    tr.innerHTML = `
      <td><span class="txn-desc">${escapeHtml(categoryLabel(u.category))}</span></td>
      <td class="hide-mobile"><span class="txn-amount">₹${u.budget.toFixed(2)}</span></td>
      <td class="hide-mobile"><span class="txn-amount ${u.spent > u.budget ? 'expense' : 'income'}">₹${u.spent.toFixed(2)}</span></td>
      <td class="hide-mobile"><span class="txn-amount">${u.remaining >= 0 ? '₹' : '−₹'}${formatINR(Math.abs(u.remaining)).replace('₹', '₹')}</span></td>
      <td>
        <div class="budget-pct ${u.status}" style="font-size:12px;font-weight:700;">${u.percent}%</div>
        <div style="font-size:11px;color:var(--color-text-muted);">${statusText}</div>
      </td>
      <td class="actions-col">
        <button class="action-btn" data-baction="edit" data-id="${u.id}" title="Edit" aria-label="Edit budget">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
        <button class="action-btn delete" data-baction="delete" data-id="${u.id}" title="Delete" aria-label="Delete budget">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('[data-baction]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = btn.dataset.id;
      const action = btn.dataset.baction;
      if (action === 'edit') openBudgetModal(id);
      else if (action === 'delete') confirmDeleteBudget(id);
    });
  });
}

// ---------- Analytics section ----------
function renderAnalytics() {
  transactions = getTransactions();
  budgets = getBudgets();
  const totals = getTotals(transactions);
  const income = totals.income;
  const expense = totals.expense;
  const savings = income - expense;
  const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

  setText('analytics-total-income', formatINR(income));
  setText('analytics-total-expense', formatINR(expense));
  setText('analytics-net-savings', formatINR(savings));
  setText('analytics-savings-rate', `${savingsRate}%`);

  // Insights
  const insights = generateInsights(transactions, budgets, totals);
  const list = document.getElementById('insights-list');
  list.innerHTML = '';
  insights.forEach((ins) => {
    const el = document.createElement('div');
    el.className = 'insight-item';
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12.01" y2="8"></line></svg><span class="insight-text">${escapeHtml(ins)}</span>`;
    list.appendChild(el);
  });

  renderAllCharts(transactions, budgets);
}

function generateInsights(txns, budgets, totals) {
  const insights = [];
  const { income, expense, balance } = totals;

  if (txns.length === 0) {
    insights.push('No transactions recorded yet. Add your first transaction to see insights.');
    return insights;
  }

  const spending = {};
  txns.forEach((t) => {
    if (t.type === 'expense') spending[t.category] = (spending[t.category] || 0) + t.amount;
  });

  const topCategory = Object.entries(spending).sort((a, b) => b[1] - a[1])[0];
  if (topCategory) {
    insights.push(`Your highest spending category is ${categoryLabel(topCategory[0])} at ${formatINR(topCategory[1])}.`);
  }

  const incomeByCat = {};
  txns.forEach((t) => {
    if (t.type === 'income') incomeByCat[t.category] = (incomeByCat[t.category] || 0) + t.amount;
  });
  const topIncome = Object.entries(incomeByCat).sort((a, b) => b[1] - a[1])[0];
  if (topIncome) {
    insights.push(`Your largest income source is ${categoryLabel(topIncome[0])} at ${formatINR(topIncome[1])}.`);
  }

  // Average daily spending (expenses over date range)
  const expenses = txns.filter((t) => t.type === 'expense');
  if (expenses.length > 0) {
    const dates = expenses.map((t) => new Date(t.date).getTime());
    const min = Math.min(...dates);
    const max = Math.max(...dates);
    const days = Math.max(1, Math.ceil((max - min) / (1000 * 60 * 60 * 24)));
    const avgDaily = expense / days;
    insights.push(`Average daily spending: ${formatINR(avgDaily)} over ${days} day${days !== 1 ? 's' : ''}.`);
  }

  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
  if (rate >= 0) insights.push(`Savings rate: ${rate}% (${formatINR(income)} income vs ${formatINR(expense)} expenses).`);
  else insights.push(`You're spending more than you earn this period by ${formatINR(expense - income)}.`);

  // Budget over
  const overBudgets = getAllBudgetsUsage(txns).filter((b) => b.status === 'over');
  if (overBudgets.length > 0) {
    insights.push(`${overBudgets.length} budget${overBudgets.length !== 1 ? 's' : ''} ${overBudgets.length === 1 ? 'is' : 'are'} over limit.`);
  }

  return insights;
}

// ---------- Settings section ----------
function renderSettings() {
  budgets = getBudgets();
  transactions = getTransactions();
}

// ---------- Modals (transactions) ----------
const txnModal = document.getElementById('transaction-modal');
const txnForm = document.getElementById('transaction-form');
const modalCloseBtns = {
  txn: document.getElementById('modal-close'),
  cancel: document.getElementById('modal-cancel'),
};
let editingTxnId = null;

export function openTransactionModal(id) {
  editingTxnId = id ? id : null;
  const txn = id ? findTxnById(id) : null;
  const title = document.getElementById('modal-title');
  if (title) title.textContent = id ? 'Edit Transaction' : 'Add Transaction';

  // Reset form
  txnForm.reset();
  document.getElementById('txn-id').value = '';
  setSegment('income');
  populateCategories('income');
  document.getElementById('txn-date').value = formatDateForInput(new Date());
  clearTxnErrors();

  if (txn) {
    document.getElementById('txn-id').value = txn.id;
    document.getElementById('txn-description').value = txn.description;
    document.getElementById('txn-amount').value = Math.abs(txn.amount);
    setSegment(txn.type);
    populateCategories(txn.type);
    document.getElementById('txn-category').value = txn.category;
    document.getElementById('txn-date').value = formatDateForInput(txn.date);
    document.getElementById('txn-note').value = txn.note;
  }

  txnModal.classList.add('open');
  document.getElementById('modal-overlay').classList.add('open');
  document.getElementById('txn-description').focus();
}

function closeTransactionModal() {
  txnModal.classList.remove('open');
  document.getElementById('modal-overlay').classList.remove('open');
  editingTxnId = null;
}

function setSegment(type) {
  const incomeBtn = document.querySelector('.seg-btn[data-type="income"]');
  const expenseBtn = document.querySelector('.seg-btn[data-type="expense"]');
  const hidden = document.getElementById('txn-type');
  if (type === 'income') {
    incomeBtn.classList.add('active'); incomeBtn.setAttribute('aria-checked', 'true');
    expenseBtn.classList.remove('active'); expenseBtn.setAttribute('aria-checked', 'false');
    hidden.value = 'income';
  } else {
    expenseBtn.classList.add('active'); expenseBtn.setAttribute('aria-checked', 'true');
    incomeBtn.classList.remove('active'); incomeBtn.setAttribute('aria-checked', 'false');
    hidden.value = 'expense';
  }
}

function populateCategories(type) {
  const sel = document.getElementById('txn-category');
  const current = sel.value;
  sel.innerHTML = '';
  (CATEGORIES[type] || []).forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.key;
    opt.textContent = c.label;
    sel.appendChild(opt);
  });
  if (current && [...sel.options].some((o) => o.value === current)) sel.value = current;
  // Trigger change to update category preview if any
  sel.dispatchEvent(new Event('change'));
}

function clearTxnErrors() {
  ['txn-description', 'txn-amount'].forEach((id) => {
    const err = document.getElementById(id + '-error');
    if (err) err.style.display = 'none';
  });
}

function showTxnError(field, message) {
  const err = document.getElementById(field + '-error');
  if (err) {
    err.textContent = message;
    err.style.display = 'block';
  }
}

export function initTransactionModal() {
  // Open buttons
  [els.addTransactionBtn, els.transactionsAddBtn, document.getElementById('link-view-all-transactions')].forEach((btn) => {
    if (btn) btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (btn.id === 'link-view-all-transactions') {
        switchSection('transactions');
      } else {
        openTransactionModal(null);
      }
    });
  });

  // Type segment
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setSegment(btn.dataset.type);
    });
  });

  // Type change updates categories
  document.getElementById('txn-type')?.addEventListener('change', () => {
    // handled by segment buttons
  });

  // Close
  modalCloseBtns.txn.addEventListener('click', closeTransactionModal);
  modalCloseBtns.cancel.addEventListener('click', closeTransactionModal);

  // Submit
  txnForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTxnErrors();
    const data = {
      description: document.getElementById('txn-description').value,
      amount: document.getElementById('txn-amount').value,
      type: document.getElementById('txn-type').value,
      category: document.getElementById('txn-category').value,
      date: document.getElementById('txn-date').value,
      note: document.getElementById('txn-note').value,
    };

    const errors = validateTransaction(data);
    if (Object.keys(errors).length > 0) {
      Object.entries(errors).forEach(([field, msg]) => showTxnError(field, msg));
      return;
    }

    const payload = {
      description: data.description,
      amount: Number(data.amount),
      type: data.type,
      category: data.category,
      note: data.note,
      date: data.date,
    };

    if (editingTxnId) {
      updateTransaction(editingTxnId, payload);
      showToast('Transaction updated');
    } else {
      addTransaction(payload);
      showToast('Transaction added');
    }
    closeTransactionModal();
    refreshCurrentSection();
  });
}

// ---------- Modals (budgets) ----------
const budgetModal = document.getElementById('budget-modal');
let editingBudgetId = null;

export function openBudgetModal(id) {
  editingBudgetId = id ? id : null;
  const budget = id ? budgets.find((b) => b.id === id) : null;
  document.getElementById('budget-modal-title').textContent = id ? 'Edit Budget' : 'Add Budget';
  document.getElementById('budget-form').reset();
  document.getElementById('budget-id').value = '';
  populateBudgetCategories();
  document.getElementById('budget-amount').value = '';
  clearBudgetErrors();

  if (budget) {
    document.getElementById('budget-id').value = budget.id;
    document.getElementById('budget-category').value = budget.category;
    document.getElementById('budget-amount').value = budget.amount;
  }

  budgetModal.classList.add('open');
  document.getElementById('modal-overlay').classList.add('open');
  document.getElementById('budget-category').focus();
}

function closeBudgetModal() {
  budgetModal.classList.remove('open');
  document.getElementById('modal-overlay').classList.remove('open');
  editingBudgetId = null;
}

function populateBudgetCategories() {
  const sel = document.getElementById('budget-category');
  const current = sel.value;
  sel.innerHTML = '';
  // Show expense categories primarily for budgets
  (CATEGORIES.expense || []).forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.key;
    opt.textContent = c.label;
    sel.appendChild(opt);
  });
  if (current && [...sel.options].some((o) => o.value === current)) sel.value = current;
}

function clearBudgetErrors() {
  const err = document.getElementById('budget-amount-error');
  if (err) err.style.display = 'none';
}

export function initBudgetModal() {
  document.getElementById('budgets-add-btn').addEventListener('click', (e) => {
    e.preventDefault();
    openBudgetModal(null);
  });
  document.getElementById('budget-modal-close').addEventListener('click', closeBudgetModal);
  document.getElementById('budget-modal-cancel').addEventListener('click', closeBudgetModal);

  document.getElementById('budget-form').addEventListener('submit', (e) => {
    e.preventDefault();
    clearBudgetErrors();
    const category = document.getElementById('budget-category').value;
    const amount = Number(document.getElementById('budget-amount').value);
    if (!category || !amount || amount <= 0 || !isFinite(amount)) {
      showBudgetError('budget-amount', 'Enter a valid monthly amount greater than 0');
      return;
    }
    if (editingBudgetId) {
      updateBudget(editingBudgetId, { category, amount });
      showToast('Budget updated');
    } else {
      addBudget({ category, amount });
      showToast('Budget added');
    }
    closeBudgetModal();
    refreshCurrentSection();
  });
}

function showBudgetError(field, message) {
  const err = document.getElementById(field + '-error');
  if (err) { err.textContent = message; err.style.display = 'block'; }
}

// ---------- Confirmation dialog ----------
const confirmModal = document.getElementById('confirm-modal');
const confirmOverlay = document.getElementById('modal-overlay');
let confirmCallback = null;

export function confirmAction(message, onConfirm) {
  document.getElementById('confirm-modal-title').textContent = 'Confirm';
  document.getElementById('confirm-modal-message').textContent = message;
  confirmCallback = onConfirm;
  confirmModal.classList.add('open');
  confirmOverlay.classList.add('open');
}

function closeConfirm() {
  confirmModal.classList.remove('open');
  confirmCallback = null;
}

export function initConfirmModal() {
  document.getElementById('confirm-cancel').addEventListener('click', closeConfirm);
  document.getElementById('confirm-confirm').addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeConfirm();
  });
}

// ---------- Delete confirmations ----------
export function confirmDeleteTransaction(id) {
  confirmAction('Delete this transaction? This cannot be undone.', () => {
    deleteTransaction(id);
    showToast('Transaction deleted');
    refreshCurrentSection();
  });
}

export function confirmDeleteBudget(id) {
  confirmAction('Delete this budget?', () => {
    deleteBudget(id);
    showToast('Budget deleted');
    refreshCurrentSection();
  });
}

// ---------- Demo data / reset / export ----------
export function initDataActions() {
  const demoBtn = document.getElementById('btn-load-demo');
  const resetBtn = document.getElementById('btn-reset-data');
  const exportBtn = document.getElementById('btn-export-csv');

  demoBtn.addEventListener('click', () => {
    const existing = getTransactions().length + getBudgets().length;
    if (existing > 0) {
      confirmAction('This will add demo data alongside your existing data. Continue?', loadDemoData);
    } else {
      loadDemoData();
    }
  });

  resetBtn.addEventListener('click', () => {
    confirmAction('Reset all data? This will clear transactions, budgets, and settings and cannot be undone.', () => {
      // Clear via storage
      import('./storage.js').then(({ storage }) => {
        storage.clearAll();
        location.reload();
      });
    });
  });

  exportBtn.addEventListener('click', exportTransactionsCSV);
}

function loadDemoData() {
  const now = new Date();
  const txns = [
    // Income
    { description: 'Monthly Salary', amount: 75000, type: 'income', category: 'salary', note: 'September payroll', date: daysAgo(25) },
    { description: 'Freelance Web Project', amount: 22000, type: 'income', category: 'freelance', note: 'Client website', date: daysAgo(18) },
    { description: 'Investment Dividend', amount: 4500, type: 'income', category: 'investment', note: 'Mutual fund dividend', date: daysAgo(10) },
    { description: 'Birthday Gift', amount: 5000, type: 'income', category: 'gift', note: 'From family', date: daysAgo(5) },
    // Expenses
    { description: 'Groceries - BigBasket', amount: 3200, type: 'expense', category: 'food', note: 'Monthly groceries', date: daysAgo(22) },
    { description: 'Metro Pass', amount: 750, type: 'expense', category: 'transport', note: 'Monthly pass', date: daysAgo(20) },
    { description: 'Electricity Bill', amount: 2800, type: 'expense', category: 'bills', note: 'August bill', date: daysAgo(15) },
    { description: 'Dinner Out', amount: 1450, type: 'expense', category: 'food', note: 'Weekend dinner', date: daysAgo(12) },
    { description: 'Online Shopping', amount: 4200, type: 'expense', category: 'shopping', note: 'Clothing', date: daysAgo(8) },
    { description: 'Netflix Subscription', amount: 499, type: 'expense', category: 'entertainment', note: 'Monthly plan', date: daysAgo(6) },
    { description: 'Uber Ride', amount: 340, type: 'expense', category: 'transport', note: 'Airport drop', date: daysAgo(4) },
    { description: 'Medical Checkup', amount: 1200, type: 'expense', category: 'health', note: 'Dentist', date: daysAgo(3) },
    { description: 'Online Course', amount: 3499, type: 'expense', category: 'education', note: 'Udemy course', date: daysAgo(2) },
  ];

  const budgets = [
    { category: 'food', amount: 8000 },
    { category: 'transport', amount: 4000 },
    { category: 'entertainment', amount: 3000 },
    { category: 'shopping', amount: 5000 },
    { category: 'bills', amount: 6000 },
  ];

  import('./storage.js').then(({ storage }) => {
    storage.saveTransactions(txns);
    storage.saveBudgets(budgets);
    showToast('Demo data loaded');
    refreshCurrentSection();
  });
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function exportTransactionsCSV() {
  const txns = getTransactions();
  if (txns.length === 0) {
    showToast('No transactions to export');
    return;
  }
  const headers = ['Date', 'Description', 'Type', 'Category', 'Amount (₹)', 'Note'];
  const rows = txns.map((t) => [
    formatDateFull(t.date),
    `"${escapeCsv(t.description)}"`,
    t.type,
    categoryLabel(t.category),
    t.amount,
    `"${escapeCsv(t.note)}"`,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spendwise_transactions.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Transactions exported to CSV');
}

// ---------- Toast ----------
export function showToast(message) {
  const toast = document.getElementById('toast');
  const msg = document.getElementById('toast-message');
  msg.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---------- Utilities ----------
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function escapeCsv(text) {
  return String(text == null ? '' : text).replace(/"/g, '""');
}

function findTxnById(id) {
  return getTransactions().find((t) => t.id === id);
}

export function refreshCurrentSection() {
  if (currentSection === 'dashboard') renderDashboard();
  else if (currentSection === 'transactions') renderTransactions();
  else if (currentSection === 'budgets') renderBudgets();
  else if (currentSection === 'analytics') renderAnalytics();
  else if (currentSection === 'settings') renderSettings();
}

// Expose module functions for app.js (not already exported inline above)
export {
  renderDashboard,
  renderTransactions,
  renderBudgets,
  renderAnalytics,
  renderSettings,
  formatINR,
  formatDateShort,
  formatDateFull,
};