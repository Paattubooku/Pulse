import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  boolean,
  jsonb,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const beverageTypeEnum = pgEnum("beverage_type", [
  "water",
  "tea",
  "coffee",
  "juice",
  "soda",
  "milk",
  "smoothie",
  "other",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "credit_card",
  "debit_card",
  "upi",
  "bank_transfer",
  "wallet",
  "other",
]);

export const currencyEnum = pgEnum("currency", [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "JPY",
  "AUD",
  "CAD",
  "OTHER",
]);

export const recurrenceEnum = pgEnum("recurrence", [
  "none",
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "quarterly",
  "yearly",
]);

// ─── API Keys (for iPhone Shortcuts auth) ─────────────────────────────────────

export const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(), // e.g. "iPhone Shortcut", "iPad"
  key: text("key").notNull().unique(),
  isActive: boolean("is_active").notNull().default(true),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Settings / Preferences ───────────────────────────────────────────────────

export const settings = pgTable("settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Water Intake ─────────────────────────────────────────────────────────────

export const waterIntake = pgTable(
  "water_intake",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    amountMl: integer("amount_ml").notNull(), // always stored in ml
    beverageType: beverageTypeEnum("beverage_type").notNull().default("water"),
    temperature: text("temperature"), // hot, cold, room
    notes: text("notes"),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    metadata: jsonb("metadata"), // extensible JSON for future fields
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("water_intake_logged_at_idx").on(table.loggedAt),
    index("water_intake_beverage_type_idx").on(table.beverageType),
  ]
);

// ─── Expense Categories ───────────────────────────────────────────────────────

export const expenseCategories = pgTable("expense_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  icon: text("icon"), // emoji or icon name
  color: text("color"), // hex color for UI
  parentId: uuid("parent_id"), // self-reference for sub-categories
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Expenses ─────────────────────────────────────────────────────────────────

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: currencyEnum("currency").notNull().default("INR"),
    categoryId: uuid("category_id").references(() => expenseCategories.id),
    description: text("description"),
    paymentMethod: paymentMethodEnum("payment_method").default("other"),
    merchant: text("merchant"),
    isRecurring: boolean("is_recurring").notNull().default(false),
    recurrence: recurrenceEnum("recurrence").default("none"),
    notes: text("notes"),
    spentAt: timestamp("spent_at", { withTimezone: true }).notNull().defaultNow(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("expenses_spent_at_idx").on(table.spentAt),
    index("expenses_category_id_idx").on(table.categoryId),
    index("expenses_payment_method_idx").on(table.paymentMethod),
  ]
);

// ─── Tags (generic, for any entity) ──────────────────────────────────────────

export const tags = pgTable("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  color: text("color"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const entityTags = pgTable(
  "entity_tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(), // "water_intake" | "expense" | future types
    entityId: uuid("entity_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("entity_tags_entity_idx").on(table.entityType, table.entityId),
    index("entity_tags_tag_id_idx").on(table.tagId),
  ]
);

// ─── Generic Tracker (for future extensibility: sleep, exercise, mood, etc.) ─

export const trackerTypes = pgTable("tracker_types", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(), // e.g. "sleep", "exercise", "mood"
  unit: text("unit"), // e.g. "hours", "minutes", "scale_1_10"
  icon: text("icon"),
  color: text("color"),
  isActive: boolean("is_active").notNull().default(true),
  schema: jsonb("schema"), // JSON schema defining the shape of entries
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trackerEntries = pgTable(
  "tracker_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trackerTypeId: uuid("tracker_type_id")
      .notNull()
      .references(() => trackerTypes.id),
    value: numeric("value", { precision: 12, scale: 4 }),
    data: jsonb("data"), // flexible JSON data per tracker schema
    notes: text("notes"),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("tracker_entries_type_idx").on(table.trackerTypeId),
    index("tracker_entries_logged_at_idx").on(table.loggedAt),
  ]
);

// ─── Type exports ─────────────────────────────────────────────────────────────

export type ApiKey = typeof apiKeys.$inferSelect;
export type NewApiKey = typeof apiKeys.$inferInsert;
export type Setting = typeof settings.$inferSelect;
export type WaterIntakeEntry = typeof waterIntake.$inferSelect;
export type NewWaterIntakeEntry = typeof waterIntake.$inferInsert;
export type ExpenseCategory = typeof expenseCategories.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type TrackerType = typeof trackerTypes.$inferSelect;
export type TrackerEntry = typeof trackerEntries.$inferSelect;
