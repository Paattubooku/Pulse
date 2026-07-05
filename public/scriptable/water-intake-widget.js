// ═══════════════════════════════════════════════════════════════════════════════
// 💧 PULSE — Water Intake Widget for Scriptable (iOS)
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
const DAILY_GOAL_ML = 3000;                  // Default, overridden by settings
// ─────────────────────────────────────────────────────────────────────────────

const COLORS = {
  bg: new Color("#0a0a0f"),
  card: new Color("#12121a"),
  water: new Color("#38bdf8"),
  waterDark: new Color("#0284c7"),
  textPrimary: new Color("#f0f0f5"),
  textSecondary: new Color("#8888a0"),
  textMuted: new Color("#55556a"),
  ring: new Color("#38bdf8", 0.1),
  success: new Color("#34d399"),
};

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

async function getWaterGoal() {
  const data = await fetchData("/settings");
  if (data && data.map && data.map.daily_water_goal_ml) {
    return parseInt(data.map.daily_water_goal_ml, 10);
  }
  return DAILY_GOAL_ML;
}

function drawCircularProgress(dc, cx, cy, radius, progress, lineWidth) {
  const startAngle = -90;
  const endAngle = startAngle + (progress * 360);

  // Background ring
  dc.setStrokeColor(COLORS.ring);
  dc.setLineWidth(lineWidth);
  dc.addEllipse(new Rect(cx - radius, cy - radius, radius * 2, radius * 2));
  dc.strokeEllipse(new Rect(cx - radius, cy - radius, radius * 2, radius * 2));

  // Progress arc
  if (progress > 0) {
    dc.setStrokeColor(COLORS.water);
    dc.setLineWidth(lineWidth);
    const path = new Path();
    const steps = Math.max(1, Math.floor(progress * 60));
    for (let i = 0; i <= steps; i++) {
      const angle = (startAngle + (i / steps) * (endAngle - startAngle)) * (Math.PI / 180);
      const x = cx + radius * Math.cos(angle);
      const y = cy + radius * Math.sin(angle);
      if (i === 0) path.move(new Point(x, y));
      else path.addLine(new Point(x, y));
    }
    dc.addPath(path);
    dc.strokePath();
  }
}

async function createSmallWidget() {
  const widget = new ListWidget();
  widget.backgroundColor = COLORS.bg;
  widget.setPadding(12, 12, 12, 12);

  const summary = await fetchData("/water/summary?period=today");
  const goal = await getWaterGoal();
  const totalMl = summary ? summary.totalMl : 0;
  const entries = summary ? summary.totalEntries : 0;
  const pct = Math.min(Math.round((totalMl / goal) * 100), 100);

  // Title
  const titleStack = widget.addStack();
  titleStack.layoutHorizontally();
  titleStack.centerAlignContent();
  const droplet = titleStack.addText("💧");
  droplet.font = Font.systemFont(14);
  titleStack.addSpacer(4);
  const title = titleStack.addText("Water");
  title.font = Font.boldSystemFont(14);
  title.textColor = COLORS.textPrimary;

  widget.addSpacer(8);

  // Percentage
  const pctText = widget.addText(`${pct}%`);
  pctText.font = Font.boldSystemFont(36);
  pctText.textColor = pct >= 100 ? COLORS.success : COLORS.water;

  widget.addSpacer(4);

  // Details
  const detail = widget.addText(
    `${totalMl >= 1000 ? (totalMl / 1000).toFixed(1) + "L" : totalMl + "ml"} / ${goal >= 1000 ? (goal / 1000).toFixed(1) + "L" : goal + "ml"}`
  );
  detail.font = Font.systemFont(11);
  detail.textColor = COLORS.textSecondary;

  const entriesText = widget.addText(`${entries} entries today`);
  entriesText.font = Font.systemFont(10);
  entriesText.textColor = COLORS.textMuted;

  return widget;
}

async function createMediumWidget() {
  const widget = new ListWidget();
  widget.backgroundColor = COLORS.bg;
  widget.setPadding(14, 14, 14, 14);

  const summary = await fetchData("/water/summary?period=today");
  const weekSummary = await fetchData("/water/summary?period=week");
  const goal = await getWaterGoal();
  const totalMl = summary ? summary.totalMl : 0;
  const entries = summary ? summary.totalEntries : 0;
  const pct = Math.min(Math.round((totalMl / goal) * 100), 100);

  // Header row
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  const h = header.addText("💧 Water Intake");
  h.font = Font.boldSystemFont(15);
  h.textColor = COLORS.textPrimary;
  header.addSpacer();
  const badge = header.addText(pct >= 100 ? "✅ Goal Met!" : `${pct}%`);
  badge.font = Font.boldSystemFont(13);
  badge.textColor = pct >= 100 ? COLORS.success : COLORS.water;

  widget.addSpacer(10);

  // Main content row
  const main = widget.addStack();
  main.layoutHorizontally();
  main.spacing = 16;

  // Left: stats
  const left = main.addStack();
  left.layoutVertically();
  left.size = new Size(140, 0);

  const val = left.addText(
    totalMl >= 1000 ? `${(totalMl / 1000).toFixed(1)}L` : `${totalMl}ml`
  );
  val.font = Font.boldSystemFont(28);
  val.textColor = COLORS.water;

  left.addSpacer(2);

  const sub = left.addText(`of ${goal >= 1000 ? (goal / 1000).toFixed(1) + "L" : goal + "ml"} goal • ${entries} entries`);
  sub.font = Font.systemFont(10);
  sub.textColor = COLORS.textSecondary;

  left.addSpacer(6);

  // Breakdown
  if (summary && summary.breakdown) {
    const bev = { water: "💧", tea: "🍵", coffee: "☕", juice: "🧃" };
    const breakRow = left.addStack();
    breakRow.layoutHorizontally();
    breakRow.spacing = 8;
    for (const b of summary.breakdown.slice(0, 3)) {
      const icon = bev[b.beverageType] || "🫗";
      const chip = breakRow.addText(`${icon} ${b.totalMl}ml`);
      chip.font = Font.systemFont(9);
      chip.textColor = COLORS.textMuted;
    }
  }

  main.addSpacer();

  // Right: weekly mini bars
  const right = main.addStack();
  right.layoutVertically();
  right.spacing = 2;

  const weekLabel = right.addText("THIS WEEK");
  weekLabel.font = Font.systemFont(8);
  weekLabel.textColor = COLORS.textMuted;

  right.addSpacer(2);

  if (weekSummary && weekSummary.dailyBreakdown) {
    const days = ["M", "T", "W", "T", "F", "S", "S"];
    const maxMl = Math.max(...weekSummary.dailyBreakdown.map(d => Number(d.totalMl)), goal);

    const barsStack = right.addStack();
    barsStack.layoutHorizontally();
    barsStack.spacing = 3;
    barsStack.bottomAlignContent();

    for (let i = 0; i < weekSummary.dailyBreakdown.length && i < 7; i++) {
      const d = weekSummary.dailyBreakdown[i];
      const barStack = barsStack.addStack();
      barStack.layoutVertically();
      barStack.size = new Size(12, 50);
      barStack.centerAlignContent();

      const height = Math.max(3, (Number(d.totalMl) / maxMl) * 35);
      barStack.addSpacer();

      const bar = barStack.addStack();
      bar.backgroundColor = COLORS.water;
      bar.cornerRadius = 3;
      bar.size = new Size(10, height);

      barStack.addSpacer(2);
      const dayLabel = barStack.addText(days[i] || "");
      dayLabel.font = Font.systemFont(7);
      dayLabel.textColor = COLORS.textMuted;
      dayLabel.centerAlignText();
    }
  }

  return widget;
}

async function createLargeWidget() {
  // For large, we reuse medium with extra details
  const widget = await createMediumWidget();
  const summary = await fetchData("/water/summary?period=today");

  widget.addSpacer(12);

  // Progress bar
  const goal = await getWaterGoal();
  const totalMl = summary ? summary.totalMl : 0;
  const pct = Math.min(totalMl / goal, 1);

  const barBg = widget.addStack();
  barBg.backgroundColor = COLORS.ring;
  barBg.cornerRadius = 4;
  barBg.size = new Size(0, 8);
  barBg.layoutHorizontally();

  if (pct > 0) {
    const barFill = barBg.addStack();
    barFill.backgroundColor = COLORS.water;
    barFill.cornerRadius = 4;
    // We can't set percentage width directly, but we can use a spacer trick
    barFill.size = new Size(pct * 280, 8);
  }

  widget.addSpacer(8);

  // Tip
  const tips = [
    "💡 Drink water first thing in the morning",
    "💡 Keep a water bottle at your desk",
    "💡 Set reminders every hour",
    "💡 Drink water before each meal",
    "💡 Add lemon for extra flavor",
  ];
  const tip = widget.addText(tips[new Date().getDay() % tips.length]);
  tip.font = Font.italicSystemFont(10);
  tip.textColor = COLORS.textMuted;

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
