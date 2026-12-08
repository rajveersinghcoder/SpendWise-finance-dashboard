/* ============================================================
   SpendWise — Charts (Chart.js)
   ============================================================ */

import { formatINR } from './transactions.js';

let chartInstances = {};

// Destroy existing charts when theme or data changes
export function destroyCharts() {
  Object.values(chartInstances).forEach((c) => {
    try { c.destroy(); } catch (e) { /* ignore */ }
  });
  chartInstances = {};
}

function getTextColor() {
  return getComputedStyle(document.documentElement).color || '#0f172a';
}

function getPalette(alpha = 0.5) {
  const root = document.documentElement;
  const get = (name) => getComputedStyle(root).getPropertyValue(name).trim() || '#000';
  return {
    primary: get('--color-primary'),
    primaryLight: get('--color-primary-light'),
    success: get('--color-success'),
    successLight: get('--color-success-light'),
    warning: get('--color-warning'),
    warningLight: get('--color-warning-light'),
    error: get('--color-error'),
    errorLight: get('--color-error-light'),
    info: get('--color-info'),
    infoLight: get('--color-info-light'),
    muted: get('--color-text-muted'),
    text: get('--color-text'),
    border: get('--color-border'),
  };
}

function buildIncomeExpenseChart(ctx, series) {
  const labels = series.map((s) => s.monthLabel);
  const incomeData = series.map((s) => s.income);
  const expenseData = series.map((s) => s.expense);
  const p = getPalette();

  // Handle empty state
  if (labels.length === 0 || (incomeData.every(v => v === 0) && expenseData.every(v => v === 0))) {
    return new Chart(ctx, {
      type: 'bar',
      data: { labels: ['No data'], datasets: [{ label: 'No data', data: [0], backgroundColor: p.muted + '44', borderRadius: 6 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          title: { display: true, text: 'No transaction data', color: p.muted, font: { size: 14 } },
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { display: false }, ticks: { display: false } },
        },
      },
    });
  }

  // Create gradient backgrounds
  const gradientIncome = ctx.createLinearGradient(0, 0, 0, 300);
  gradientIncome.addColorStop(0, p.success);
  gradientIncome.addColorStop(1, p.successLight || p.success);

  const gradientExpense = ctx.createLinearGradient(0, 0, 0, 300);
  gradientExpense.addColorStop(0, p.error);
  gradientExpense.addColorStop(1, p.errorLight || p.error);

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: gradientIncome,
          borderRadius: 8,
          barPercentage: 0.6,
          categoryPercentage: 0.8,
          borderWidth: 0,
        },
        {
          label: 'Expenses',
          data: expenseData,
          backgroundColor: gradientExpense,
          borderRadius: 8,
          barPercentage: 0.6,
          categoryPercentage: 0.8,
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      plugins: {
        legend: { position: 'top', labels: { color: p.text, padding: 24, font: { size: 12, weight: '500' }, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#fff',
          bodyColor: '#fff',
          padding: 14,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: (ctx) => (ctx.dataset.label || '') + ': ' + formatINR(ctx.parsed.y),
          },
        },
      },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      scales: {
        x: {
          grid: { display: false, color: p.border },
          ticks: { color: p.muted, font: { size: 11 } },
        },
        y: {
          grid: { color: p.border },
          ticks: {
            color: p.muted,
            font: { size: 11 },
            callback: (v) => formatINR(v).replace('₹', '₹'),
          },
          beginAtZero: true,
        },
      },
    },
  });
}

function buildCategoriesChart(ctx, categorySpending) {
  const entries = Object.entries(categorySpending).sort((a, b) => b[1] - a[1]);
  const labels = entries.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1));
  const data = entries.map(([, v]) => v);
  const p = getPalette();

  // Custom colors for each category with gradients
  const categoryColors = {
    food: p.warning,
    shopping: '#ec4899',
    transport: p.primary,
    entertainment: p.info,
    bills: p.error,
    health: p.success,
    education: '#8b5cf6',
    travel: '#f97316',
    other: p.muted,
  };

  const colors = labels.map(l => categoryColors[l.toLowerCase()] || p.muted);

  // Handle empty state
  if (labels.length === 0) {
    return new Chart(ctx, {
      type: 'doughnut',
      data: { labels: ['No data'], datasets: [{ data: [1], backgroundColor: [p.muted + '44'], borderWidth: 0 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          title: { display: true, text: 'No expense data', color: p.muted, font: { size: 14 } },
        },
      },
    });
  }

  return new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 3,
          borderColor: p.surface || '#ffffff',
          hoverOffset: 16,
          hoverBorderWidth: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      animation: { duration: 1200, easing: 'easeOutQuart' },
      plugins: {
        legend: { position: 'bottom', labels: { color: p.text, padding: 20, font: { size: 12 }, boxWidth: 12, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#fff',
          bodyColor: '#fff',
          padding: 14,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: (ctx) => ctx.label + ': ' + formatINR(ctx.parsed),
            title: () => null,
          },
        },
      },
    },
  });
}

function buildMonthlyTrendChart(ctx, series) {
  const labels = series.map((s) => s.monthLabel);
  const expenseData = series.map((s) => s.expense);
  const p = getPalette();

  // Handle empty state
  if (labels.length === 0 || expenseData.every(v => v === 0)) {
    return new Chart(ctx, {
      type: 'line',
      data: { labels: ['No data'], datasets: [{ label: 'No data', data: [0], borderColor: p.muted + '44', backgroundColor: p.muted + '22', fill: true, tension: 0.4, pointRadius: 0 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          title: { display: true, text: 'No expense data', color: p.muted, font: { size: 14 } },
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { display: false }, ticks: { display: false } },
        },
      },
    });
  }

  // Create gradient fill
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, p.error + '44');
  gradient.addColorStop(1, p.error + '00');

  return new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Monthly Expenses',
          data: expenseData,
          borderColor: p.error,
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointHoverRadius: 7,
          pointBackgroundColor: p.error,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          borderWidth: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1200, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#fff',
          bodyColor: '#fff',
          padding: 14,
          cornerRadius: 10,
          displayColors: false,
          callbacks: { label: () => formatINR(ctx.parsed.y) },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: p.muted, font: { size: 11 } } },
        y: {
          grid: { color: p.border },
          ticks: { color: p.muted, font: { size: 11 }, callback: (v) => formatINR(v).replace('₹', '₹') },
          beginAtZero: true,
        },
      },
    },
  });
}

function buildBudgetVsActualChart(ctx, usages) {
  const labels = usages.map((u) => u.category.charAt(0).toUpperCase() + u.category.slice(1));
  const budgetData = usages.map((u) => u.budget);
  const spentData = usages.map((u) => u.spent);
  const p = getPalette();

  // Handle empty state
  if (labels.length === 0 || (budgetData.every(v => v === 0) && spentData.every(v => v === 0))) {
    return new Chart(ctx, {
      type: 'bar',
      data: { labels: ['No data'], datasets: [{ label: 'No data', data: [0], backgroundColor: p.muted + '44', borderRadius: 4 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false },
          title: { display: true, text: 'No budget data', color: p.muted, font: { size: 14 } },
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { display: false }, ticks: { display: false } },
        },
      },
    });
  }

  // Create gradient backgrounds
  const gradientBudget = ctx.createLinearGradient(0, 0, 0, 300);
  gradientBudget.addColorStop(0, p.muted + '66');
  gradientBudget.addColorStop(1, p.muted + '22');

  const gradientSpent = ctx.createLinearGradient(0, 0, 0, 300);
  gradientSpent.addColorStop(0, p.primary);
  gradientSpent.addColorStop(1, p.primary);

  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Budget',
          data: budgetData,
          backgroundColor: gradientBudget,
          borderRadius: 8,
          barPercentage: 0.6,
          categoryPercentage: 0.8,
          borderWidth: 0,
        },
        {
          label: 'Spent',
          data: spentData,
          backgroundColor: gradientSpent,
          borderRadius: 8,
          barPercentage: 0.6,
          categoryPercentage: 0.8,
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      plugins: {
        legend: { position: 'top', labels: { color: p.text, padding: 24, font: { size: 12, weight: '500' }, usePointStyle: true, pointStyle: 'circle' } },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#fff',
          bodyColor: '#fff',
          padding: 14,
          cornerRadius: 10,
          displayColors: true,
          callbacks: { label: (ctx) => (ctx.dataset.label || '') + ': ' + formatINR(ctx.parsed.y) },
        },
      },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      scales: {
        x: { grid: { display: false, color: p.border }, ticks: { color: p.muted, font: { size: 11 } } },
        y: {
          grid: { color: p.border },
          ticks: { color: p.muted, font: { size: 11 }, callback: (v) => formatINR(v).replace('₹', '₹') },
          beginAtZero: true,
        },
      },
    },
  });
}

// ---------- Public render functions ----------
export function renderIncomeExpenseChart(txns) {
  const ctx = document.getElementById('chart-income-expense');
  if (!ctx) return;
  const series = getMonthlySeriesFromTxns(txns);
  destroyChart('chart-income-expense');
  chartInstances['chart-income-expense'] = buildIncomeExpenseChart(ctx.getContext('2d'), series);
}

export function renderCategoriesChart(txns) {
  const ctx = document.getElementById('chart-categories');
  if (!ctx) return;
  const categorySpending = getCategorySpendingFromTxns(txns);
  destroyChart('chart-categories');
  chartInstances['chart-categories'] = buildCategoriesChart(ctx.getContext('2d'), categorySpending);
}

export function renderMonthlyTrendChart(txns) {
  const ctx = document.getElementById('chart-monthly-trend');
  if (!ctx) return;
  const series = getMonthlySeriesFromTxns(txns);
  destroyChart('chart-monthly-trend');
  chartInstances['chart-monthly-trend'] = buildMonthlyTrendChart(ctx.getContext('2d'), series);
}

export function renderBudgetVsActualChart(txns, budgets) {
  const ctx = document.getElementById('chart-budget-vs-actual');
  if (!ctx) return;
  const usages = buildUsages(txns, budgets);
  destroyChart('chart-budget-vs-actual');
  chartInstances['chart-budget-vs-actual'] = buildBudgetVsActualChart(ctx.getContext('2d'), usages);
}

export function renderAllCharts(txns, budgets) {
  renderIncomeExpenseChart(txns);
  renderCategoriesChart(txns);
  renderMonthlyTrendChart(txns);
  renderBudgetVsActualChart(txns, budgets);
}

// ---------- Helpers (local, not imported to avoid circular deps) ----------
function destroyChart(id) {
  const inst = chartInstances[id];
  if (inst) { try { inst.destroy(); } catch (e) {} }
  chartInstances[id] = null;
}

function getCategorySpendingFromTxns(txns) {
  const map = {};
  txns.forEach((t) => {
    if (t.type === 'expense') map[t.category] = (map[t.category] || 0) + t.amount;
  });
  return map;
}

function getMonthlySeriesFromTxns(txns) {
  const now = new Date();
  const months = 6;
  const series = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    let income = 0;
    let expense = 0;
    txns.forEach((t) => {
      const td = new Date(t.date);
      if (td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear()) {
        if (t.type === 'income') income += t.amount;
        else if (t.type === 'expense') expense += t.amount;
      }
    });
    series.push({ monthLabel: d.toLocaleDateString('en-IN', { month: 'short' }), income, expense });
  }
  return series;
}

function buildUsages(txns, budgets) {
  const spending = getCategorySpendingFromTxns(txns);
  return budgets.map((b) => ({
    category: b.category,
    budget: b.amount,
    spent: spending[b.category] || 0,
  }));
}
