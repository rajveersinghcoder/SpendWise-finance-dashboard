# SpendWise

A modern, lightweight personal finance dashboard for tracking income, expenses, budgets, and spending patterns — entirely local, with no accounts, no APIs, and no tracking.

## Overview

SpendWise is a front-end only personal finance application built with HTML, CSS, vanilla JavaScript, and Chart.js. All data is stored in your browser's localStorage, so nothing ever leaves your device. It works offline and requires no server, no database, and no credentials.

Designed to look like a polished SaaS dashboard, SpendWise gives you a clear view of your finances at a glance: summary balances, income vs. expense trends, category spending, budget progress, and recent transactions.

## Features

- **Dashboard** — total balance, monthly income, monthly expenses, savings, and budget usage at a glance
- **Transactions** — add, edit, delete, search, filter, and sort income and expense transactions
- **Budgets** — set monthly category budgets with progress bars and safe/approaching/over status
- **Analytics** — total income/expenses, net savings, savings rate, highest spending category, average daily spending, and monthly trends
- **Charts** — income vs. expenses, spending by category (donut), monthly spending trend, and budget vs. actual spending
- **Demo data** — one-click load of realistic sample data for instant exploration
- **Dark mode** — light and dark themes, remembered across sessions
- **Local storage** — all data persists in localStorage; refreshing the browser keeps your data
- **Export** — download transactions as CSV
- **Responsive** — works on desktop, tablet, and mobile

## Tech Stack

- HTML5
- CSS3 (custom design system with CSS variables)
- Vanilla JavaScript (ES modules)
- [Chart.js](https://www.chartjs.org/) (via CDN) for visualizations
- [Inter](https://fonts.rs/) typeface (via Google Fonts)
- `localStorage` for persistence

No build step, no dependencies to install, no backend.

## How It Works

1. Open `index.html` in any modern browser.
2. Use the sidebar to navigate between Dashboard, Transactions, Budgets, Analytics, and Settings.
3. Add transactions via the "+ Add Transaction" button or the Dashboard card.
4. Set monthly budgets per category under Budgets.
5. View charts and insights under Analytics.
6. Switch themes or export/reset data under Settings.

All data is saved to `localStorage` automatically. Closing or refreshing the page does not lose your data.

## Project Structure

```
spendwise-finance-dashboard/
├── index.html          # Main application HTML
├── css/
│   └── styles.css      # Design system and component styles
├── js/
│   ├── app.js          # Application entry point
│   ├── storage.js      # localStorage persistence layer
│   ├── transactions.js # Transaction business logic
│   ├── budgets.js      # Budget business logic
│   ├── charts.js       # Chart.js visualizations
│   └── ui.js           # UI rendering and interactions
├── assets/             # Images, icons, screenshots
├── screenshots/        # Application screenshots (add your own)
├── README.md           # This file
├── LICENSE             # MIT License
└── .gitignore          # Git ignore rules
```

## Getting Started

No installation required. Just clone or download the folder and open `index.html` in your browser:

```bash
# Clone or unzip the project folder
cd spendwise-finance-dashboard

# Open in your default browser
open index.html        # macOS
start index.html       # Windows
xdg-open index.html    # Linux
```

Or use any local static server (e.g. VS Code "Live Server", Python `http.server`, etc.).

## Usage

- **Dashboard** — view your financial summary, recent transactions, charts, and budget overview.
- **Transactions** — search, filter by type/category/date, sort, add, edit, or delete transactions.
- **Budgets** — create monthly budgets per category and track spending against them with progress bars.
- **Analytics** — review totals, savings rate, category insights, and trend charts.
- **Settings** — switch themes, export transactions to CSV, load demo data, or reset all data.

## Data Storage

SpendWise uses `localStorage` to persist:

- transactions
- budgets
- selected theme
- settings

No data is sent to any server or third-party service. Everything stays on your device.

## Privacy

- No accounts or authentication
- No API keys or paid services
- No network requests except for the Chart.js and Inter font CDN resources
- No analytics or tracking
- All financial data remains in your browser's localStorage

## Responsive Design

The layout adapts to desktop, tablet, and mobile viewports. On mobile, the sidebar becomes a slide-out drawer and transaction tables convert to a card-friendly layout to avoid horizontal scrolling.

## Future Improvements

- Savings goals with progress tracking
- Date-range picker for analytics
- Recurring transactions
- Data import (CSV)
- More chart types and comparison views

## Contributing

Contributions are welcome. Fork the project locally, make your changes, and submit a pull request. Please keep the code modular and dependency-free where possible.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
