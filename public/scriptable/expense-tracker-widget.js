// ═══════════════════════════════════════════════════════════════════════════════
// 💰 PULSE — Expense Tracker Widget for Scriptable (iOS)
// ═══════════════════════════════════════════════════════════════════════════════
//
// SETUP:
//   1. Install Scriptable from the App Store
//   2. Create a new script and paste this code
//   3. Set your BASE_URL and API_KEY below
//   4. Add a Scriptable widget to your Home Screen
//   5. Choose this script
//
// Supports: Small, Medium, Large widget sizes
// ═══════════════════════════════════════════════════════════════════════════════

// ─── CONFIGURATION ───────────────────────────────────────────────────────────
const BASE_URL = "https://YOUR-DOMAIN.com"; // Change this!
const API_KEY = "YOUR_API_KEY_HERE";         // Change this!
const CURRENCY = "₹";                       // Currency symbol
const MONTHLY_BUDGET = 50000;                // Default, overridden by settings
// ─────────────────────────────────────────────────────────────────────────────

const COLORS = {
  bg: new Color("#0a0a0f"),
  card: new Color("#12121a"),
  expense: new Color("#f472b6"),
  expenseDark: new Color("#db2777"),
  textPrimary: new Color("#f0f0f5"),
  textSecondary: new Color("#8888a0"),
  textMuted: new Color("#55556a"),
  success: new Color("#34d399"),
  warning: new Color("#fbbf24"),
  danger: new Color("#f87171"),
};

const CATEGORY_COLORS = [
  new Color("#f472b6"), new Color("#38bdf8"), new Color("#34d399"),
  new Color("#fbbf24"), new Color("#818cf8"), new Color("#f87171"),
  new Color("#a78bfa"), new Color("#fb923c"),
];

async function fetchData(endpoint) {
  const req = new Request(`${BASE_URL}/api/v1${endpoint}`);
  req.headers = { "X-API-Key": API_KEY };
  try {
    const res = await req.loadJSON();
    return res.success ? res.data : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}

async function getBudget() {
  const data = await fetchData("/settings");
  if (data && data.map && data.map.monthly_budget) {
    return parseInt(data.map.monthly_budget, 10);
  }
  return MONTHLY_BUDGET;
}

function formatAmount(amount) {
  if (amount >= 100000) return `${CURRENCY}${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `${CURRENCY}${(amount / 1000).toFixed(1)}K`;
  return `${CURRENCY}${Math.round(amount).toLocaleString()}`;
}

function getBudgetColor(pct) {
  if (pct >= 90) return COLORS.danger;
  if (pct >= 70) return COLORS.warning;
  return COLORS.success;
}

async function createSmallWidget() {
  const widget = new ListWidget();
  widget.backgroundColor = COLORS.bg;
  widget.setPadding(12, 12, 12, 12);

  const todaySummary = await fetchData("/expenses/summary?period=today");
  const monthSummary = await fetchData("/expenses/summary?period=month");
  const budget = await getBudget();

  const todayTotal = todaySummary ? todaySummary.totalAmount : 0;
  const monthTotal = monthSummary ? monthSummary.totalAmount : 0;
  const budgetPct = Math.round((monthTotal / budget) * 100);

  // Title
  const titleStack = widget.addStack();
  titleStack.layoutHorizontally();
  titleStack.centerAlignContent();
  const emoji = titleStack.addText("💰");
  emoji.font = Font.systemFont(14);
  titleStack.addSpacer(4);
  const title = titleStack.addText("Expenses");
  title.font = Font.boldSystemFont(14);
  title.textColor = COLORS.textPrimary;

  widget.addSpacer(6);

  // Today
  const todayLabel = widget.addText("TODAY");
  todayLabel.font = Font.systemFont(8);
  todayLabel.textColor = COLORS.textMuted;

  const todayVal = widget.addText(formatAmount(todayTotal));
  todayVal.font = Font.boldSystemFont(26);
  todayVal.textColor = COLORS.expense;

  widget.addSpacer(6);

  // Month progress
  const monthLabel = widget.addText(`Month: ${formatAmount(monthTotal)} / ${formatAmount(budget)}`);
  monthLabel.font = Font.systemFont(9);
  monthLabel.textColor = COLORS.textSecondary;

  const budgetText = widget.addText(`${budgetPct}% of budget`);
  budgetText.font = Font.boldSystemFont(10);
  budgetText.textColor = getBudgetColor(budgetPct);

  return widget;
}

async function createMediumWidget() {
  const widget = new ListWidget();
  widget.backgroundColor = COLORS.bg;
  widget.setPadding(14, 14, 14, 14);

  const todaySummary = await fetchData("/expenses/summary?period=today");
  const monthSummary = await fetchData("/expenses/summary?period=month");
  const budget = await getBudget();

  const todayTotal = todaySummary ? todaySummary.totalAmount : 0;
  const todayEntries = todaySummary ? todaySummary.totalEntries : 0;
  const monthTotal = monthSummary ? monthSummary.totalAmount : 0;
  const monthEntries = monthSummary ? monthSummary.totalEntries : 0;
  const budgetPct = Math.min(Math.round((monthTotal / budget) * 100), 100);
  const remaining = Math.max(0, budget - monthTotal);

  // Header
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  const h = header.addText("💰 Expense Tracker");
  h.font = Font.boldSystemFont(15);
  h.textColor = COLORS.textPrimary;
  header.addSpacer();
  const budgetBadge = header.addText(`${budgetPct}%`);
  budgetBadge.font = Font.boldSystemFont(13);
  budgetBadge.textColor = getBudgetColor(budgetPct);

  widget.addSpacer(10);

  // Main row
  const main = widget.addStack();
  main.layoutHorizontally();
  main.spacing = 16;

  // Left: today & month
  const left = main.addStack();
  left.layoutVertically();
  left.size = new Size(150, 0);

  // Today section
  const todayLbl = left.addText("TODAY");
  todayLbl.font = Font.systemFont(8);
  todayLbl.textColor = COLORS.textMuted;

  const todayVal = left.addText(formatAmount(todayTotal));
  todayVal.font = Font.boldSystemFont(24);
  todayVal.textColor = COLORS.expense;

  const todaySub = left.addText(`${todayEntries} transactions`);
  todaySub.font = Font.systemFont(9);
  todaySub.textColor = COLORS.textSecondary;

  left.addSpacer(6);

  // Month progress bar
  const monthLbl = left.addText("THIS MONTH");
  monthLbl.font = Font.systemFont(8);
  monthLbl.textColor = COLORS.textMuted;

  left.addSpacer(2);

  const monthVal = left.addText(`${formatAmount(monthTotal)} / ${formatAmount(budget)}`);
  monthVal.font = Font.systemFont(10);
  monthVal.textColor = COLORS.textSecondary;

  main.addSpacer();

  // Right: category breakdown
  const right = main.addStack();
  right.layoutVertically();
  right.spacing = 3;

  const catLabel = right.addText("TOP CATEGORIES");
  catLabel.font = Font.systemFont(8);
  catLabel.textColor = COLORS.textMuted;

  right.addSpacer(2);

  if (monthSummary && monthSummary.byCategory) {
    const sorted = monthSummary.byCategory
      .sort((a, b) => Number(b.totalAmount) - Number(a.totalAmount))
      .slice(0, 4);

    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i];
      const row = right.addStack();
      row.layoutHorizontally();
      row.spacing = 4;
      row.centerAlignContent();

      const dot = row.addText("●");
      dot.font = Font.systemFont(6);
      dot.textColor = CATEGORY_COLORS[i % CATEGORY_COLORS.length];

      const icon = c.categoryIcon || "📦";
      const catText = row.addText(`${icon} ${c.categoryName || "Other"}`);
      catText.font = Font.systemFont(9);
      catText.textColor = COLORS.textSecondary;
      catText.lineLimit = 1;

      row.addSpacer();

      const amt = row.addText(formatAmount(Number(c.totalAmount)));
      amt.font = Font.boldSystemFont(9);
      amt.textColor = COLORS.textPrimary;
    }
  }

  widget.addSpacer(8);

  // Remaining budget footer
  const footer = widget.addStack();
  footer.layoutHorizontally();
  footer.centerAlignContent();

  const remIcon = footer.addText(remaining > 0 ? "💚" : "🔴");
  remIcon.font = Font.systemFont(10);
  footer.addSpacer(4);

  const remText = footer.addText(
    remaining > 0
      ? `${formatAmount(remaining)} remaining (${monthEntries} txns this month)`
      : `Over budget by ${formatAmount(Math.abs(remaining))}!`
  );
  remText.font = Font.systemFont(9);
  remText.textColor = remaining > 0 ? COLORS.success : COLORS.danger;

  return widget;
}

async function createLargeWidget() {
  const widget = await createMediumWidget();

  widget.addSpacer(10);

  // Payment method breakdown
  const monthSummary = await fetchData("/expenses/summary?period=month");

  if (monthSummary && monthSummary.byPaymentMethod) {
    const pmLabel = widget.addText("PAYMENT METHODS");
    pmLabel.font = Font.systemFont(8);
    pmLabel.textColor = COLORS.textMuted;

    widget.addSpacer(4);

    const pmIcons = {
      cash: "💵", credit_card: "💳", debit_card: "💳",
      upi: "📱", bank_transfer: "🏦", wallet: "👛", other: "📦",
    };

    const pmRow = widget.addStack();
    pmRow.layoutHorizontally();
    pmRow.spacing = 8;

    for (const pm of monthSummary.byPaymentMethod.slice(0, 4)) {
      const chip = pmRow.addStack();
      chip.layoutVertically();
      chip.centerAlignContent();
      chip.spacing = 2;
      chip.setPadding(4, 8, 4, 8);
      chip.backgroundColor = new Color("#1a1a26");
      chip.cornerRadius = 8;

      const icon = chip.addText(pmIcons[pm.paymentMethod] || "📦");
      icon.font = Font.systemFont(14);
      icon.centerAlignText();

      const amt = chip.addText(formatAmount(Number(pm.totalAmount)));
      amt.font = Font.boldSystemFont(9);
      amt.textColor = COLORS.textPrimary;
      amt.centerAlignText();

      const cnt = chip.addText(`${pm.entryCount}`);
      cnt.font = Font.systemFont(7);
      cnt.textColor = COLORS.textMuted;
      cnt.centerAlignText();
    }
  }

  widget.addSpacer(8);

  // Daily spending streak
  if (monthSummary && monthSummary.dailyBreakdown) {
    const streakLabel = widget.addText("DAILY SPENDING");
    streakLabel.font = Font.systemFont(8);
    streakLabel.textColor = COLORS.textMuted;

    widget.addSpacer(4);

    const barsRow = widget.addStack();
    barsRow.layoutHorizontally();
    barsRow.spacing = 2;
    barsRow.bottomAlignContent();

    const maxAmt = Math.max(...monthSummary.dailyBreakdown.map(d => Number(d.totalAmount)), 1);
    const recent = monthSummary.dailyBreakdown.slice(-14);

    for (const d of recent) {
      const barCol = barsRow.addStack();
      barCol.layoutVertically();
      barCol.size = new Size(8, 40);
      barCol.centerAlignContent();

      barCol.addSpacer();

      const height = Math.max(2, (Number(d.totalAmount) / maxAmt) * 30);
      const bar = barCol.addStack();
      bar.backgroundColor = COLORS.expense;
      bar.cornerRadius = 2;
      bar.size = new Size(6, height);
    }
  }

  return widget;
}

// ─── MAIN ───────────────────────────────────────────────────────────────────

async function run() {
  let widget;
  const widgetSize = config.widgetFamily || "medium";

  switch (widgetSize) {
    case "small":
      widget = await createSmallWidget();
      break;
    case "large":
      widget = await createLargeWidget();
      break;
    default:
      widget = await createMediumWidget();
  }

  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }

  Script.complete();
}

await run();
