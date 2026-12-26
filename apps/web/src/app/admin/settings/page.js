"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import DataTable from "@/components/admin/DataTable";
import SlideOverDrawer from "@/components/admin/SlideOverDrawer";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Button from "@/components/ui/Button";
import { adminService } from "@/services/admin.service";
import { API_BASE_URL } from "@/services/apiClient";

export default function AdminSettingsPage() {
  const [ragEnabled, setRagEnabled] = useState(true);
  const [widget, setWidget] = useState({
    enabled: true,
    publicKey: "",
    brandName: "Risho Support",
    welcomeMessage: "Hi! How can we help you today?",
    accentColor: "#2563EB",
    allowedDomainsText: "",
  });
  const [copiedSnippet, setCopiedSnippet] = useState(false);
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
      if (data.widget) {
        setWidget({
          enabled: data.widget.enabled !== false,
          publicKey: data.widget.publicKey || "",
          brandName: data.widget.brandName || "Risho Support",
          welcomeMessage:
            data.widget.welcomeMessage || "Hi! How can we help you today?",
          accentColor: data.widget.accentColor || "#2563EB",
          allowedDomainsText: Array.isArray(data.widget.allowedDomains)
            ? data.widget.allowedDomains.join(", ")
            : "",
        });
      }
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

      const updated = await adminService.updateSettings({
        ragEnabled,
        regenerateWidgetKey: confirmAction.type === "regenerate_key",
        widget: {
          enabled: widget.enabled,
          brandName: widget.brandName.trim() || "Risho Support",
          welcomeMessage:
            widget.welcomeMessage.trim() || "Hi! How can we help you today?",
          accentColor: /^#[0-9A-Fa-f]{6}$/.test(widget.accentColor.trim())
            ? widget.accentColor.trim()
            : "#2563EB",
          allowedDomains: widget.allowedDomainsText
            .split(",")
            .map((d) => d.trim())
            .filter(Boolean),
        },
        modelPricing: nextPricing.map((r) => ({
          model: String(r.model).trim(),
          inputPer1M: Number(r.inputPer1M) || 0,
          outputPer1M: Number(r.outputPer1M) || 0,
        })),
      });
      if (updated?.widget?.publicKey) {
        setWidget((prev) => ({
          ...prev,
          publicKey: updated.widget.publicKey,
        }));
      }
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

        <div className="space-y-4 rounded-lg border border-[#E5E7EB] bg-white p-4 dark:border-[#1E293B] dark:bg-[#13192B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">
                Embeddable Website Chat Widget
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                Add Risho AI Support + live human handoff to any external website.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={widget.enabled}
                onChange={(e) =>
                  setWidget((p) => ({ ...p, enabled: e.target.checked }))
                }
                disabled={isLoading}
                className="h-4 w-4 rounded border-[#D1D5DB] text-[#2563EB]"
              />
              <span>Widget Enabled</span>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                Brand Title
              </label>
              <input
                type="text"
                value={widget.brandName}
                onChange={(e) =>
                  setWidget((p) => ({ ...p, brandName: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                Accent Color (Hex)
              </label>
              <input
                type="text"
                value={widget.accentColor}
                onChange={(e) =>
                  setWidget((p) => ({ ...p, accentColor: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 font-mono text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                Welcome Message
              </label>
              <input
                type="text"
                value={widget.welcomeMessage}
                onChange={(e) =>
                  setWidget((p) => ({ ...p, welcomeMessage: e.target.value }))
                }
                className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                Allowed Domains (comma-separated, leave blank to allow all)
              </label>
              <input
                type="text"
                value={widget.allowedDomainsText}
                onChange={(e) =>
                  setWidget((p) => ({ ...p, allowedDomainsText: e.target.value }))
                }
                placeholder="example.com, app.example.com"
                className="mt-1 h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-3 text-xs dark:border-[#1E293B] dark:bg-[#0F172A]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1]">
                Embed Script Snippet
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmAction({ type: "regenerate_key" })}
                >
                  Regenerate Key
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const origin =
                      typeof window !== "undefined" ? window.location.origin : "";
                    const snippet = `<script src="${origin}/widget.js" data-key="${widget.publicKey}" data-api-url="${API_BASE_URL}" defer></script>`;
                    navigator.clipboard?.writeText(snippet);
                    setCopiedSnippet(true);
                    setTimeout(() => setCopiedSnippet(false), 2000);
                  }}
                >
                  {copiedSnippet ? "Copied!" : "Copy Snippet"}
                </Button>
              </div>
            </div>
            <pre className="overflow-x-auto rounded-md border border-[#E5E7EB] bg-[#F8FAFC] p-2.5 font-mono text-[11px] text-[#111827] dark:border-[#1E293B] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
              {`<script src="${typeof window !== "undefined" ? window.location.origin : ""}/widget.js" data-key="${widget.publicKey || "saving..."}" data-api-url="${API_BASE_URL}" defer></script>`}
            </pre>
          </div>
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
            : confirmAction?.type === "regenerate_key"
              ? "Regenerate widget public key?"
              : "Save admin settings?"
        }
        message={
          confirmAction?.type === "remove"
            ? `Remove pricing for "${confirmAction.model}" and save settings?`
            : confirmAction?.type === "regenerate_key"
              ? "Regenerating the widget public key will immediately invalidate the old embed snippet on external sites."
              : "Save updated RAG, widget, and model pricing configuration?"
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
