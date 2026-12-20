"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";

export default function AdminSettingsPage() {
  const [ragEnabled, setRagEnabled] = useState(true);
  const [pricingRows, setPricingRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftModel, setDraftModel] = useState({
    model: "gemini-3.5-flash-lite",
    inputPer1M: "0.10",
    outputPer1M: "0.40",
  });
  const [confirmAction, setConfirmAction] = useState(null);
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

  const handleAddPricingFromDrawer = (e) => {
    e.preventDefault();
    const modelName = draftModel.model.trim();
    if (!modelName) return;

    setPricingRows((prev) => {
      const filtered = prev.filter((r) => r.model !== modelName);
      return [
        ...filtered,
        {
          model: modelName,
          inputPer1M: Number(draftModel.inputPer1M) || 0,
          outputPer1M: Number(draftModel.outputPer1M) || 0,
        },
      ];
    });
    setDrawerOpen(false);
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setIsSaving(true);
    setError(null);
    setMessage(null);

    try {
      let nextPricing = pricingRows;
      if (confirmAction.type === "remove") {
        nextPricing = pricingRows.filter(
          (r) => r.model !== confirmAction.model
        );
        setPricingRows(nextPricing);
      }

      await adminService.updateSettings({
        ragEnabled,
        modelPricing: nextPricing.map((r) => ({
          model: String(r.model).trim(),
          inputPer1M: Number(r.inputPer1M) || 0,
          outputPer1M: Number(r.outputPer1M) || 0,
        })),
      });
      setMessage("Settings saved successfully.");
      setConfirmAction(null);
    } catch (err) {
      setError(err?.message || "Failed to save settings.");
      setConfirmAction(null);
    } finally {
      setIsSaving(false);
    }
  };

  const columns = [
    {
      key: "model",
      label: "Model",
      render: (r) => <span className="font-mono text-xs">{r.model}</span>,
    },
    {
      key: "inputPer1M",
      label: "Input / 1M Tokens",
      render: (r) => <span>${r.inputPer1M}</span>,
    },
    {
      key: "outputPer1M",
      label: "Output / 1M Tokens",
      render: (r) => <span>${r.outputPer1M}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setDraftModel({
                model: r.model,
                inputPer1M: String(r.inputPer1M),
                outputPer1M: String(r.outputPer1M),
              });
              setDrawerOpen(true);
            }}
          >
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setConfirmAction({ type: "remove", model: r.model })
            }
          >
            Remove
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminShell title="Admin Settings" allowedRoles={["admin"]}>
      <div className="space-y-5">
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

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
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

          <Button
            variant="primary"
            size="sm"
            onClick={() => setConfirmAction({ type: "save" })}
          >
            Save Settings
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
              variant="secondary"
              size="sm"
              onClick={() => {
                setDraftModel({
                  model: "gpt-4o-mini",
                  inputPer1M: "0.15",
                  outputPer1M: "0.60",
                });
                setDrawerOpen(true);
              }}
            >
              Add Model Pricing
            </Button>
          </div>

          <DataTable
            columns={columns}
            rows={pricingRows}
            rowKey={(r) => r.model}
            isLoading={isLoading}
            emptyMessage="No model pricing configured yet."
          />
        </div>
      </div>

      <SlideOverDrawer
        isOpen={drawerOpen}
        title="Configure Model Pricing"
        subtitle="Add or update USD cost per 1M tokens"
        onClose={() => setDrawerOpen(false)}
      >
        <form onSubmit={handleAddPricingFromDrawer} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-[#374151] dark:text-[#CBD5E1]">
              Model Name
            </label>
            <input
              type="text"
              required
              value={draftModel.model}
              onChange={(e) =>
                setDraftModel((p) => ({ ...p, model: e.target.value }))
              }
              placeholder="e.g. gpt-4o-mini"
              className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#374151] dark:text-[#CBD5E1]">
              Input Cost (USD / 1M tokens)
            </label>
            <input
              type="number"
              step="0.001"
              min="0"
              required
              value={draftModel.inputPer1M}
              onChange={(e) =>
                setDraftModel((p) => ({ ...p, inputPer1M: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            />
          </div>
          <div>
            <label className="block font-medium text-[#374151] dark:text-[#CBD5E1]">
              Output Cost (USD / 1M tokens)
            </label>
            <input
              type="number"
              step="0.001"
              min="0"
              required
              value={draftModel.outputPer1M}
              onChange={(e) =>
                setDraftModel((p) => ({ ...p, outputPer1M: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#13192B]"
            />
          </div>

          <Button type="submit" variant="primary" size="md" className="w-full">
            Apply (Click Save Settings to Persist)
          </Button>
        </form>
      </SlideOverDrawer>

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === "remove"
            ? "Remove model pricing?"
            : "Save admin settings?"
        }
        message={
          confirmAction?.type === "remove"
            ? `Remove pricing for "${confirmAction.model}" and save settings?`
            : "Save updated RAG and model pricing configuration?"
        }
        confirmLabel="Yes, Save"
        cancelLabel="No"
        isLoading={isSaving}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </AdminShell>
  );
}
