/**
 * Client-side API helper. Reads the API key from localStorage.
 */

const BASE = "/api/v1";

function getApiKey(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pulse_api_key") || "";
}

export function setApiKey(key: string) {
  localStorage.setItem("pulse_api_key", key);
}

export function getStoredApiKey(): string {
  return getApiKey();
}

async function request<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string; meta?: Record<string, unknown> }> {
  const key = getApiKey();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };
  if (key) headers["X-API-Key"] = key;

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) return { success: true };

  const json = await res.json();
  return json;
}

export const api = {
  // Water
  getWater: (params = "") => request(`/water${params ? `?${params}` : ""}`),
  getWaterSummary: (period = "today") => request(`/water/summary?period=${period}`),
  logWater: (data: { amount_ml: number; beverage_type?: string; notes?: string }) =>
    request("/water", { method: "POST", body: JSON.stringify(data) }),
  deleteWater: (id: string) => request(`/water/${id}`, { method: "DELETE" }),

  // Expenses
  getExpenses: (params = "") => request(`/expenses${params ? `?${params}` : ""}`),
  getExpenseSummary: (period = "month") => request(`/expenses/summary?period=${period}`),
  logExpense: (data: {
    amount: number;
    category_name?: string;
    category_id?: string;
    description?: string;
    payment_method?: string;
    merchant?: string;
    notes?: string;
  }) => request("/expenses", { method: "POST", body: JSON.stringify(data) }),
  deleteExpense: (id: string) => request(`/expenses/${id}`, { method: "DELETE" }),

  // Categories
  getCategories: () => request("/categories"),
  createCategory: (data: { name: string; icon?: string; color?: string }) =>
    request("/categories", { method: "POST", body: JSON.stringify(data) }),

  // Settings
  getSettings: () => request("/settings"),
  updateSetting: (key: string, value: string) =>
    request("/settings", { method: "PUT", body: JSON.stringify({ key, value }) }),

  // Seed
  seed: () => request("/seed", { method: "POST" }),

  // API Keys
  getApiKeys: () => request("/api-keys"),
  createApiKey: (name: string) =>
    request("/api-keys", { method: "POST", body: JSON.stringify({ name }) }),
};
