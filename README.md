# ⚡ Pulse — Personal Water & Expense Tracker

A modern, sleek personal tracker for water intake and expenses. Designed for iPhone Shortcuts integration and Scriptable widgets.

![Dashboard](https://via.placeholder.com/800x400?text=Pulse+Dashboard)

## Features

- 💧 **Water Tracking** — Log intake by ml, beverage type, with daily/weekly/monthly summaries
- 💰 **Expense Tracking** — Categories, payment methods, merchant tracking, budget monitoring
- 📊 **Beautiful Charts** — Recharts-powered visualizations
- 📱 **iPhone Shortcuts** — Quick-log endpoints for Siri/Shortcuts automation
- 🔧 **Scriptable Widgets** — iOS home screen widgets for at-a-glance stats
- 🌙 **Dark Mode** — Modern glass-morphism dark UI
- 📱 **Fully Responsive** — Works on all devices

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL + Drizzle ORM
- **Styling**: Tailwind CSS 4
- **Charts**: Recharts
- **Icons**: Lucide React

## Deployment to Vercel

### 1. Set up a PostgreSQL Database

Choose one of these free options:

- **[Neon](https://neon.tech)** (Recommended) — Generous free tier
- **[Vercel Postgres](https://vercel.com/storage/postgres)** — Integrated with Vercel
- **[Supabase](https://supabase.com)** — Free tier available

### 2. Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

Or manually:

\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel
\`\`\`

### 3. Configure Environment Variables

In Vercel Dashboard → Project → Settings → Environment Variables:

| Variable | Description |
|----------|-------------|
| \`DATABASE_URL\` | PostgreSQL connection string from your database provider |
| \`MASTER_API_KEY\` | A secure random string (generate with \`openssl rand -hex 32\`) |

### 4. Push Database Schema

After deployment, push the schema to your production database:

\`\`\`bash
# Set your production DATABASE_URL
export DATABASE_URL="postgresql://..."

# Push schema
npx drizzle-kit push
\`\`\`

### 5. Seed Initial Data

Call the seed endpoint to create default categories and settings:

\`\`\`bash
curl -X POST https://your-app.vercel.app/api/v1/seed \\
  -H "X-API-Key: YOUR_MASTER_API_KEY"
\`\`\`

## iPhone Shortcuts Integration

### Quick Log Water

\`\`\`
URL: https://your-app.vercel.app/api/v1/quick/water
Method: POST
Headers: X-API-Key: YOUR_API_KEY
Body: {"ml": 250, "type": "water"}
\`\`\`

### Quick Log Expense

\`\`\`
URL: https://your-app.vercel.app/api/v1/quick/expense
Method: POST
Headers: X-API-Key: YOUR_API_KEY
Body: {"amount": 150, "category": "Food", "description": "Lunch"}
\`\`\`

## Scriptable Widgets

Copy the widget files from \`/public/scriptable/\`:

- \`water-intake-widget.js\` — Water tracking widget
- \`expense-tracker-widget.js\` — Expense tracking widget

Configure your \`BASE_URL\` and \`API_KEY\` at the top of each file.

## API Endpoints

### Quick Endpoints (for Shortcuts)
- \`POST /api/v1/quick/water\` — Log water
- \`POST /api/v1/quick/expense\` — Log expense

### Water
- \`GET /api/v1/water\` — List entries
- \`POST /api/v1/water\` — Create entry
- \`GET /api/v1/water/summary\` — Get summary

### Expenses
- \`GET /api/v1/expenses\` — List expenses
- \`POST /api/v1/expenses\` — Create expense
- \`GET /api/v1/expenses/summary\` — Get summary

### Categories & Settings
- \`GET/POST /api/v1/categories\`
- \`GET/PUT /api/v1/settings\`
- \`POST /api/v1/seed\` — Seed default data

## Local Development

\`\`\`bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your database URL

# Push schema
npx drizzle-kit push

# Run development server
npm run dev
\`\`\`

## License

MIT — Personal use project
