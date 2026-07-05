"use client";

import { useEffect, useState, useCallback } from "react";
import { api, setApiKey, getStoredApiKey } from "@/lib/api-client";
import Modal from "@/components/modal";
import {
  Settings,
  Key,
  Droplets,
  Wallet,
  Globe,
  Plus,
  Copy,
  Check,
  RefreshCw,
  Shield,
  Smartphone,
} from "lucide-react";

interface ApiKeyEntry {
  id: string;
  name: string;
  key: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

interface SettingEntry {
  key: string;
  value: string;
  description: string | null;
}

export default function SettingsPage() {
  const [settingsEntries, setSettingsEntries] = useState<SettingEntry[]>([]);
  const [apiKeysEntries, setApiKeysEntries] = useState<ApiKeyEntry[]>([]);
  const [localApiKey, setLocalApiKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Editable settings
  const [waterGoal, setWaterGoal] = useState("3000");
  const [currency, setCurrency] = useState("INR");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [budget, setBudget] = useState("50000");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const load = useCallback(async () => {
    try {
      const [st, keys] = await Promise.all([
        api.getSettings(),
        api.getApiKeys(),
      ]);
      if (st.success) {
        const data = st.data as { entries: SettingEntry[] };
        setSettingsEntries(data.entries || []);
        for (const s of data.entries || []) {
          if (s.key === "daily_water_goal_ml") setWaterGoal(s.value);
          if (s.key === "default_currency") setCurrency(s.value);
          if (s.key === "timezone") setTimezone(s.value);
          if (s.key === "monthly_budget") setBudget(s.value);
        }
      }
      if (keys.success) setApiKeysEntries((keys.data as ApiKeyEntry[]) || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLocalApiKey(getStoredApiKey());
    load();
  }, [load]);

  const handleSaveSettings = async () => {
    setSaving(true);
    await Promise.all([
      api.updateSetting("daily_water_goal_ml", waterGoal),
      api.updateSetting("default_currency", currency),
      api.updateSetting("timezone", timezone),
      api.updateSetting("monthly_budget", budget),
    ]);
    setSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
    load();
  };

  const handleCreateKey = async () => {
    if (!newKeyName) return;
    const res = await api.createApiKey(newKeyName);
    if (res.success) {
      const data = res.data as ApiKeyEntry;
      setCreatedKey(data.key);
      setNewKeyName("");
      load();
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    await api.seed();
    setSeeding(false);
    load();
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSetLocalKey = () => {
    setApiKey(localApiKey);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="text-accent-light" size={28} />
          Settings
        </h1>
        <p className="text-text-secondary text-sm mt-1">Configure your tracker</p>
      </div>

      {/* API Key (local) */}
      <div className="bg-bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
            <Shield size={16} className="text-accent-light" />
          </div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
            Authentication
          </h3>
        </div>
        <p className="text-xs text-text-muted mb-3">
          Enter your API key to authenticate with the backend. This is stored locally in your browser.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={localApiKey}
            onChange={(e) => setLocalApiKey(e.target.value)}
            placeholder="Enter your API key"
            className="flex-1 px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary text-sm focus:border-accent focus:outline-none"
          />
          <button
            onClick={handleSetLocalKey}
            className="px-4 py-2.5 rounded-xl gradient-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Save
          </button>
        </div>
      </div>

      {/* Preferences */}
      <div className="bg-bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-water/10 flex items-center justify-center">
            <Droplets size={16} className="text-water" />
          </div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
            Preferences
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Droplets size={12} />
              Daily Water Goal (ml)
            </label>
            <input
              type="number"
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-water focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Wallet size={12} />
              Monthly Budget
            </label>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Globe size={12} />
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-accent focus:outline-none appearance-none"
            >
              {["INR", "USD", "EUR", "GBP", "JPY", "AUD", "CAD"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Globe size={12} />
              Timezone
            </label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="mt-4 px-6 py-2.5 rounded-xl gradient-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-2"
        >
          {saving ? (
            <RefreshCw size={14} className="animate-spin" />
          ) : saveSuccess ? (
            <Check size={14} />
          ) : null}
          {saveSuccess ? "Saved!" : saving ? "Saving..." : "Save Preferences"}
        </button>
      </div>

      {/* API Keys Management */}
      <div className="bg-bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center">
              <Key size={16} className="text-success" />
            </div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
              API Keys
            </h3>
          </div>
          <button
            onClick={() => {
              setShowKeyModal(true);
              setCreatedKey(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-sm font-medium hover:bg-success/20 transition-colors"
          >
            <Plus size={14} />
            New Key
          </button>
        </div>
        {apiKeysEntries.length === 0 ? (
          <p className="text-sm text-text-muted py-4 text-center">No API keys created yet</p>
        ) : (
          <div className="space-y-2">
            {apiKeysEntries.map((k) => (
              <div
                key={k.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-bg-primary/40 border border-border/50"
              >
                <div className="w-8 h-8 rounded-lg bg-bg-card-hover flex items-center justify-center">
                  <Smartphone size={14} className="text-text-muted" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{k.name}</p>
                  <p className="text-xs text-text-muted font-mono">{k.key}</p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${k.isActive ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}
                  >
                    {k.isActive ? "Active" : "Inactive"}
                  </span>
                  {k.lastUsedAt && (
                    <p className="text-[10px] text-text-muted mt-0.5">
                      Last used {new Date(k.lastUsedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Seed Data */}
      <div className="bg-bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center">
            <RefreshCw size={16} className="text-warning" />
          </div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
            Data Management
          </h3>
        </div>
        <p className="text-xs text-text-muted mb-3">
          Seed default categories and settings. This is safe to run multiple times.
        </p>
        <button
          onClick={handleSeed}
          disabled={seeding}
          className="px-5 py-2.5 rounded-xl bg-warning/10 text-warning text-sm font-medium hover:bg-warning/20 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {seeding && <RefreshCw size={14} className="animate-spin" />}
          {seeding ? "Seeding..." : "Seed Default Data"}
        </button>
      </div>

      {/* Active Settings Table */}
      {settingsEntries.length > 0 && (
        <div className="bg-bg-card rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
            All Settings
          </h3>
          <div className="space-y-2">
            {settingsEntries.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between p-3 rounded-xl bg-bg-primary/40 border border-border/50"
              >
                <div>
                  <p className="text-sm font-mono text-text-primary">{s.key}</p>
                  {s.description && (
                    <p className="text-xs text-text-muted">{s.description}</p>
                  )}
                </div>
                <span className="text-sm font-semibold text-accent-light">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Key Modal */}
      <Modal
        open={showKeyModal}
        onClose={() => {
          setShowKeyModal(false);
          setCreatedKey(null);
        }}
        title="🔑 Create API Key"
      >
        {createdKey ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-success/5 border border-success/20">
              <p className="text-sm text-success font-medium mb-2">
                ✅ Key created successfully!
              </p>
              <p className="text-xs text-text-muted mb-2">
                Copy this key now — it won&apos;t be shown again.
              </p>
              <div className="flex gap-2">
                <code className="flex-1 px-3 py-2 bg-bg-primary rounded-lg text-xs text-text-primary font-mono break-all">
                  {createdKey}
                </code>
                <button
                  onClick={() => handleCopy(createdKey)}
                  className="px-3 py-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition-colors"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>
            <button
              onClick={() => {
                setShowKeyModal(false);
                setCreatedKey(null);
              }}
              className="w-full py-3 rounded-xl bg-bg-card-hover text-text-primary font-semibold hover:bg-border transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">
                Key Name
              </label>
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="e.g. iPhone Shortcut, iPad"
                className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-success focus:outline-none"
              />
            </div>
            <button
              onClick={handleCreateKey}
              disabled={!newKeyName}
              className="w-full py-3 rounded-xl bg-success text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              Generate Key
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
