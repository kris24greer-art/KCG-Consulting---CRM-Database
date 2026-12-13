import { useEffect, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Phone,
  Mail,
  ExternalLink,
  Copy,
  Check,
  Pencil,
  Trash2,
  ArrowLeft,
  Minus,
  AlertTriangle,
} from 'lucide-react';
import type { Client, OnboardingChecklist } from '../types/crm';
import {
  AUTO_OWNERSHIP_MONTHS,
  CHECKLIST_ITEMS,
  INITIAL_COMMITMENT_MONTHS,
  STATIC_CODE_BUYOUT_PRICE,
  formatCurrency,
  generateMonthlyRecapText,
  getChecklistProgress,
  getClientOwnershipStatus,
  getEditUsageStatus,
  getMonthlyRate,
} from '../utils/businessLogic';
import { ClientModal } from './ClientModal';

interface ClientsViewProps {
  clients: Client[];
  initialSelectedClientId?: string | null;
  onAddClient: (data: Omit<Client, 'id'>) => void;
  onUpdateClient: (id: string, updates: Partial<Client>) => void;
  onDeleteClient: (id: string) => void;
  onToggleChecklist: (clientId: string, key: keyof OnboardingChecklist) => void;
  onLogEdit: (clientId: string, note: string, date?: string) => void;
  onRemoveEdit: (clientId: string, editId: string) => void;
  onResetAllMonthlyEdits: () => void;
  onNotify: (text: string) => void;
}

export function ClientsView({
  clients,
  initialSelectedClientId,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
  onToggleChecklist,
  onLogEdit,
  onRemoveEdit,
  onResetAllMonthlyEdits,
  onNotify,
}: ClientsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedClientId ?? clients[0]?.id ?? null
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState<boolean>(
    Boolean(initialSelectedClientId)
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Edit logger state
  const [showEditForm, setShowEditForm] = useState(false);
  const [editNote, setEditNote] = useState('');
  const [editDate, setEditDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editFormError, setEditFormError] = useState('');
  const [copiedRecap, setCopiedRecap] = useState(false);

  useEffect(() => {
    if (initialSelectedClientId) {
      setSelectedId(initialSelectedClientId);
      setMobileDetailOpen(true);
    }
  }, [initialSelectedClientId]);

  useEffect(() => {
    if (clients.length > 0 && (!selectedId || !clients.some((c) => c.id === selectedId))) {
      setSelectedId(clients[0].id);
    } else if (clients.length === 0) {
      setSelectedId(null);
    }
  }, [clients, selectedId]);

  const selectedClient = clients.find((c) => c.id === selectedId) ?? null;

  const handleLogEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (!editNote.trim()) {
      setEditFormError('Enter a short description of the site edit.');
      return;
    }
    onLogEdit(selectedClient.id, editNote.trim(), editDate);
    setEditNote('');
    setEditFormError('');
    setShowEditForm(false);
    onNotify(`Logged edit for ${selectedClient.businessName}`);
  };

  const handleCopyRecap = async (client: Client) => {
    const text = generateMonthlyRecapText(client);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedRecap(true);
    onNotify(`Copied Monthly Value Recap for ${client.businessName}`);
    setTimeout(() => setCopiedRecap(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Active Clients, Onboarding & Retention
          </h1>
          <p className="mt-1 text-sm text-muted">
            6-month commitment tracking, A2P 10DLC checklists, fair-use edit caps & anti-churn recaps
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {confirmReset ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-status-amber/40 bg-surface px-3 py-1.5">
              <span className="text-xs text-status-amber font-medium">
                Reset all edits to 0?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetAllMonthlyEdits();
                  setConfirmReset(false);
                  onNotify('Monthly fair-use edit counters reset for all clients');
                }}
                className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-accent-ink"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg px-2 py-1 text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent-hi transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-accent" />
              <span>Reset Monthly Counters</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setEditingClient(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface p-10 text-center">
          <p className="font-display text-base font-bold text-ink">
            No active clients yet
          </p>
          <p className="mt-1 text-sm text-muted">
            Convert a Closed Won prospect from Sales Pipeline or add your first client directly.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingClient(null);
              setModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Client</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Client Directory */}
          <div
            className={`lg:col-span-4 space-y-3 ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            {clients.map((client) => {
              const isSelected = client.id === selectedClient?.id;
              const editUsage = getEditUsageStatus(client);
              const checklistProg = getChecklistProgress(client);
              const needsA2p =
                client.tier === 'Tier 2' &&
                client.status === 'Active' &&
                !client.checklist.a2pApproved;

              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(client.id);
                    setMobileDetailOpen(true);
                    setShowEditForm(false);
                  }}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-accent bg-surface-hover'
                      : 'border-hairline bg-surface hover:border-hairline-hover'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-ink truncate">
                        {client.businessName}
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        {client.ownerName} · {client.city}
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-sm font-bold text-accent-hi">
                        {formatCurrency(getMonthlyRate(client.tier))}/mo
                      </div>
                      <div className="text-[11px] text-muted">{client.tier}</div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-muted tabular-nums">
                      Checklist {checklistProg.completed}/{checklistProg.total} · Edits{' '}
                      <span className={editUsage.isOverCap ? 'text-accent-hi font-semibold' : ''}>
                        {editUsage.used}/{editUsage.cap}
                      </span>
                    </span>
                    <span
                      className={`font-semibold ${
                        needsA2p
                          ? 'text-status-amber'
                          : client.status === 'Active'
                            ? 'text-status-emerald'
                            : 'text-muted'
                      }`}
                    >
                      {needsA2p ? 'A2P Waiting' : client.status}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Client Workspace Detail */}
          {selectedClient && (
            <div
              className={`lg:col-span-8 space-y-5 ${
                mobileDetailOpen ? 'block' : 'hidden lg:block'
              }`}
            >
              {/* Mobile Back Trigger */}
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="lg:hidden inline-flex items-center gap-1.5 text-sm font-semibold text-accent-hi min-h-[44px]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Clients ({clients.length})</span>
              </button>

              {(() => {
                const ownership = getClientOwnershipStatus(selectedClient);
                const editUsage = getEditUsageStatus(selectedClient);
                const checklistProgress = getChecklistProgress(selectedClient);
                const applicableChecklist = CHECKLIST_ITEMS.filter(
                  (item) => !item.tier2Only || selectedClient.tier === 'Tier 2'
                );
                const commitPct = Math.round(
                  (ownership.commitmentMonth / INITIAL_COMMITMENT_MONTHS) * 100
                );
                const ownerPct = Math.round(
                  (ownership.ownershipMonth / AUTO_OWNERSHIP_MONTHS) * 100
                );
                const recapPreview = generateMonthlyRecapText(selectedClient);

                return (
                  <>
                    {/* Workspace Header Card */}
                    <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="font-display text-xl font-bold text-ink">
                              {selectedClient.businessName}
                            </h2>
                            <span
                              className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                selectedClient.status === 'Active'
                                  ? 'border-status-emerald/35 bg-status-emerald/10 text-status-emerald'
                                  : 'border-status-amber/35 bg-status-amber/10 text-status-amber'
                              }`}
                            >
                              {selectedClient.status}
                            </span>
                            {selectedClient.foundingPartner && (
                              <span className="rounded-md border border-accent/40 bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent-hi">
                                Founding Partner (-$500)
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                            <span>{selectedClient.ownerName}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {selectedClient.city} / {selectedClient.industry}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              Launch: {selectedClient.launchDate}
                            </span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                            {selectedClient.phone && (
                              <a
                                href={`tel:${selectedClient.phone.replace(/[^\d+]/g, '')}`}
                                className="inline-flex items-center gap-1.5 text-accent-hi hover:underline tabular-nums"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {selectedClient.phone}
                              </a>
                            )}
                            {selectedClient.email && (
                              <a
                                href={`mailto:${selectedClient.email}`}
                                className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                {selectedClient.email}
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClient(selectedClient);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-2 min-h-[40px] text-xs font-semibold text-ink hover:border-accent/60"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const name = selectedClient.businessName;
                              onDeleteClient(selectedClient.id);
                              setMobileDetailOpen(false);
                              onNotify(`Removed ${name}`);
                            }}
                            aria-label={`Delete client ${selectedClient.businessName}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-canvas text-muted hover:border-status-rose/50 hover:text-status-rose"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Plan & Commitment / Ownership Bars */}
                      <div className="pt-4 border-t border-hairline space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-sm font-semibold text-ink tabular-nums">
                            {selectedClient.tier} ({formatCurrency(getMonthlyRate(selectedClient.tier))}/mo) · Setup{' '}
                            {formatCurrency(selectedClient.setupFeeAmount)} (
                            {selectedClient.setupFeePaid ? 'Paid' : 'Unpaid'})
                          </div>

                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-muted">Paid Months:</span>
                            <button
                              type="button"
                              aria-label="Decrease paid months"
                              onClick={() =>
                                onUpdateClient(selectedClient.id, {
                                  monthsPaid: Math.max(0, selectedClient.monthsPaid - 1),
                                })
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink hover:border-accent"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center font-display text-sm font-bold text-accent-hi tabular-nums">
                              {selectedClient.monthsPaid}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase paid months"
                              onClick={() =>
                                onUpdateClient(selectedClient.id, {
                                  monthsPaid: selectedClient.monthsPaid + 1,
                                })
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink hover:border-accent"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
                          {/* 6-Month Initial Commitment Bar */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="font-medium text-muted">
                                6-Month Initial Commitment
                              </span>
                              <span className="font-bold text-ink">
                                Month {ownership.commitmentMonth} / {INITIAL_COMMITMENT_MONTHS}
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-canvas overflow-hidden">
                              <div
                                className="h-full rounded-full bg-accent"
                                style={{ width: `${commitPct}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-muted">
                              {ownership.commitmentComplete
                                ? 'Initial commitment met — month-to-month active'
                                : `${INITIAL_COMMITMENT_MONTHS - ownership.commitmentMonth} month(s) remaining in initial term`}
                            </div>
                          </div>

                          {/* 24-Month Ownership Progress */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className="font-medium text-muted">
                                24-Month Code Ownership
                              </span>
                              <span className="font-bold text-status-emerald">
                                Month {ownership.ownershipMonth} / {AUTO_OWNERSHIP_MONTHS}
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-canvas overflow-hidden">
                              <div
                                className="h-full rounded-full bg-status-emerald"
                                style={{ width: `${ownerPct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-muted truncate">
                                {ownership.summaryLabel}
                              </span>
                              {ownership.buyoutEligible && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateClient(selectedClient.id, {
                                      buyoutCompleted: true,
                                    });
                                    onNotify(
                                      `Recorded $${STATIC_CODE_BUYOUT_PRICE} buyout for ${selectedClient.businessName}`
                                    );
                                  }}
                                  className="shrink-0 font-semibold text-accent-hi hover:underline"
                                >
                                  Mark Buyout
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    {/* Monthly Fair-Use Edit Counter & Interactive Onboarding Checklist */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                      {/* Monthly Fair-Use Edit Counter */}
                      <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-sm font-bold text-ink">
                              Monthly Fair-Use Edit Counter
                            </h3>
                            <p className="mt-0.5 text-xs text-muted">
                              {selectedClient.tier === 'Tier 2'
                                ? '4 included minor edits/month'
                                : '2 included minor edits/month'}
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <span
                              className={`font-display text-xl font-bold ${
                                editUsage.isOverCap ? 'text-accent-hi' : 'text-ink'
                              }`}
                            >
                              {editUsage.used} / {editUsage.cap}
                            </span>
                          </div>
                        </div>

                        {editUsage.warningLabel && (
                          <div
                            role="alert"
                            className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent/20 px-3.5 py-1.5 text-xs font-bold text-accent-hi"
                          >
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-accent" />
                            <span>{editUsage.warningLabel}</span>
                          </div>
                        )}

                        {showEditForm ? (
                          <form
                            onSubmit={handleLogEditSubmit}
                            className="rounded-xl border border-hairline bg-canvas p-3.5 space-y-3"
                          >
                            {editFormError && (
                              <div className="text-xs text-status-rose">{editFormError}</div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <input
                                type="date"
                                aria-label="Edit date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                className="rounded-lg border border-hairline bg-surface px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                              />
                              <input
                                type="text"
                                aria-label="Edit note"
                                value={editNote}
                                onChange={(e) => setEditNote(e.target.value)}
                                placeholder="e.g. Updated holiday hours & service photo"
                                className="sm:col-span-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink placeholder-muted/60 focus:border-accent focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowEditForm(false);
                                  setEditFormError('');
                                }}
                                className="rounded-lg px-3 py-1.5 text-xs text-muted hover:text-ink"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-ink hover:bg-accent-hi"
                              >
                                Save Edit
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowEditForm(true)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-accent/50 bg-accent/10 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-accent-hi hover:bg-accent/20 transition-colors"
                          >
                            <Plus className="h-4 w-4" />
                            <span>Log Edit</span>
                          </button>
                        )}

                        <div className="divide-y divide-hairline max-h-48 overflow-y-auto">
                          {selectedClient.monthlyEdits.length === 0 ? (
                            <p className="py-3 text-xs text-muted">
                              No edits logged this month.
                            </p>
                          ) : (
                            selectedClient.monthlyEdits.map((entry) => (
                              <div
                                key={entry.id}
                                className="py-2.5 flex items-start justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="text-ink">{entry.note}</div>
                                  <div className="text-muted tabular-nums mt-0.5">
                                    {entry.date}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveEdit(selectedClient.id, entry.id)}
                                  aria-label={`Remove edit ${entry.note}`}
                                  className="text-muted hover:text-status-rose p-1 shrink-0"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </section>

                      {/* Onboarding & A2P 10DLC Checklist */}
                      <section className="rounded-xl border border-hairline bg-surface p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-sm font-bold text-ink">
                              Onboarding & A2P 10DLC Checklist
                            </h3>
                            <p className="mt-0.5 text-xs text-muted">
                              {selectedClient.tier === 'Tier 2'
                                ? 'Includes A2P 10DLC & (541) missed-call launch items'
                                : 'Core Tier 1 launch & legal milestones'}
                            </p>
                          </div>
                          <span className="font-display text-sm font-bold text-status-emerald tabular-nums">
                            {checklistProgress.completed}/{checklistProgress.total}
                          </span>
                        </div>

                        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                          {applicableChecklist.map((item) => {
                            const checked = selectedClient.checklist[item.key];
                            return (
                              <label
                                key={item.key}
                                className="flex items-center gap-3 rounded-lg px-2.5 py-2 min-h-[40px] cursor-pointer hover:bg-canvas transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    onToggleChecklist(selectedClient.id, item.key)
                                  }
                                  className="h-4 w-4 rounded accent-status-emerald shrink-0"
                                />
                                <span
                                  className={`text-xs leading-snug ${
                                    checked
                                      ? 'text-muted line-through'
                                      : 'text-ink font-medium'
                                  }`}
                                >
                                  {item.label}
                                </span>
                                {item.tier2Only && (
                                  <span className="ml-auto text-[10px] font-semibold text-accent shrink-0">
                                    Tier 2
                                  </span>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </section>
                    </div>

                    {/* Tier 2 Anti-Churn Monthly Value Recap Generator */}
                    {selectedClient.tier === 'Tier 2' && (
                      <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-sm font-bold text-ink">
                              Tier 2 Anti-Churn &ldquo;Monthly Value Recap&rdquo; Generator
                            </h3>
                            <p className="mt-0.5 text-xs text-muted">
                              Prove ROI before billing hits — update monthly lead numbers & text the owner in one tap
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="recap-missed-calls"
                              className="block text-xs font-medium text-muted mb-1.5"
                            >
                              Missed Calls Caught This Month
                            </label>
                            <input
                              id="recap-missed-calls"
                              type="number"
                              min={0}
                              value={selectedClient.missedCallsCaught}
                              onChange={(e) =>
                                onUpdateClient(selectedClient.id, {
                                  missedCallsCaught: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                })
                              }
                              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink tabular-nums focus:border-accent focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="recap-reviews"
                              className="block text-xs font-medium text-muted mb-1.5"
                            >
                              Google Reviews Requested
                            </label>
                            <input
                              id="recap-reviews"
                              type="number"
                              min={0}
                              value={selectedClient.googleReviewsRequested}
                              onChange={(e) =>
                                onUpdateClient(selectedClient.id, {
                                  googleReviewsRequested: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                })
                              }
                              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink tabular-nums focus:border-accent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="rounded-xl border border-hairline bg-canvas p-4 text-sm text-ink leading-relaxed">
                          {recapPreview}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyRecap(selectedClient)}
                          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
                        >
                          {copiedRecap ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Copied Recap Text</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4" />
                              <span>Copy Monthly Recap Text</span>
                            </>
                          )}
                        </button>
                      </section>
                    )}

                    {/* Client Quick Links & Internal Notes */}
                    <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
                      <h3 className="font-display text-sm font-bold text-ink">
                        Client Quick Links & Internal Notes
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="quick-website-url"
                            className="block text-xs font-medium text-muted mb-1.5"
                          >
                            Live Website URL
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id="quick-website-url"
                              type="url"
                              value={selectedClient.liveWebsiteUrl}
                              onChange={(e) =>
                                onUpdateClient(selectedClient.id, {
                                  liveWebsiteUrl: e.target.value,
                                })
                              }
                              placeholder="https://client-site.com"
                              className="w-full min-w-0 rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                            />
                            {selectedClient.liveWebsiteUrl && (
                              <a
                                href={selectedClient.liveWebsiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Open live client website"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-hairline bg-canvas text-accent-hi hover:border-accent"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="quick-registrar"
                            className="block text-xs font-medium text-muted mb-1.5"
                          >
                            Domain Registrar
                          </label>
                          <input
                            id="quick-registrar"
                            type="text"
                            value={selectedClient.domainRegistrar}
                            onChange={(e) =>
                              onUpdateClient(selectedClient.id, {
                                domainRegistrar: e.target.value,
                              })
                            }
                            placeholder="Cloudflare / GoDaddy"
                            className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="quick-sms"
                            className="block text-xs font-medium text-muted mb-1.5"
                          >
                            Dedicated Tracking SMS #
                          </label>
                          <input
                            id="quick-sms"
                            type="text"
                            value={selectedClient.trackingSmsNumber}
                            onChange={(e) =>
                              onUpdateClient(selectedClient.id, {
                                trackingSmsNumber: e.target.value,
                              })
                            }
                            placeholder="(541) 555-0188"
                            className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="quick-client-notes"
                          className="block text-xs font-medium text-muted mb-1.5"
                        >
                          Internal Notes
                        </label>
                        <textarea
                          id="quick-client-notes"
                          rows={3}
                          value={selectedClient.notes}
                          onChange={(e) =>
                            onUpdateClient(selectedClient.id, {
                              notes: e.target.value,
                            })
                          }
                          placeholder="Account preferences, upsell opportunities, DNS notes..."
                          className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
                        />
                      </div>
                    </section>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      <ClientModal
        isOpen={modalOpen}
        editingClient={editingClient}
        onClose={() => setModalOpen(false)}
        onSaveNew={(data) => {
          onAddClient(data);
          onNotify(`Added ${data.businessName} to Active Clients`);
        }}
        onSaveEdit={(id, updates) => {
          onUpdateClient(id, updates);
          onNotify(`Updated ${updates.businessName || 'client'}`);
        }}
      />
    </div>
  );
}
