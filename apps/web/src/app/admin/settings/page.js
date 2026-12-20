"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

export default function AdminSettingsPage() {
  const [ragEnabled, setRagEnabled] = useState(true);
  const [pricingRows, setPricingRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminService.getSettings();
      setRagEnabled(data.ragEnabled !== false);
      setPricingRows(data.modelPricing || []);
    } catch (err) {
      setError(err?.message || "Failed to load settings.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadSettings();
    });
  }, [loadSettings]);

  const handleAddPricingRow = () => {
    setPricingRows((prev) => [
      ...prev,
      { model: "gpt-4o-mini", inputPer1M: 0.15, outputPer1M: 0.6 },
    ]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      await adminService.updateSettings({
        ragEnabled,
        modelPricing: pricingRows.map((r) => ({
          model: String(r.model).trim(),
          inputPer1M: Number(r.inputPer1M) || 0,
          outputPer1M: Number(r.outputPer1M) || 0,
        })),
      });
      setMessage("Settings saved.");
    } catch (err) {
      setError(err?.message || "Failed to save settings.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminShell title="Admin Settings" allowedRoles={["admin"]}>
      <form onSubmit={handleSave} className="max-w-2xl space-y-6">
        {error && (
          <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-2 text-xs text-[#047857] dark:border-[#065F46] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7]">
            {message}
          </div>
        )}

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
          <label className="flex items-center gap-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={ragEnabled}
              onChange={(e) => setRagEnabled(e.target.checked)}
              disabled={isLoading}
              className="h-4 w-4 rounded border-[#D1D5DB] text-[#2563EB]"
            />
            <span>Enable Knowledge Base (RAG) retrieval</span>
          </label>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 dark:border-[#1E293B] dark:bg-[#13192B]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">
                Model Pricing (USD per 1M tokens)
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                Used to compute estimated AI costs from provider-reported token
                usage.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddPricingRow}
            >
              Add Model
            </Button>
          </div>

          {pricingRows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-4 gap-2 items-center">
              <input
                type="text"
                value={row.model}
                onChange={(e) =>
                  setPricingRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, model: e.target.value } : r
                    )
                  )
                }
                placeholder="Model name"
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#0D1321]"
              />
              <input
                type="number"
                step="0.001"
                min="0"
                value={row.inputPer1M}
                onChange={(e) =>
                  setPricingRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, inputPer1M: e.target.value } : r
                    )
                  )
                }
                placeholder="Input / 1M"
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#0D1321]"
              />
              <input
                type="number"
                step="0.001"
                min="0"
                value={row.outputPer1M}
                onChange={(e) =>
                  setPricingRows((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, outputPer1M: e.target.value } : r
                    )
                  )
                }
                placeholder="Output / 1M"
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs dark:border-[#1E293B] dark:bg-[#0D1321]"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setPricingRows((prev) => prev.filter((_, i) => i !== idx))
                }
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        <Button type="submit" variant="primary" size="md" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    </AdminShell>
  );
}
