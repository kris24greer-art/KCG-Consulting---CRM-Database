import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  FileCheck2,
  Info,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Client,
  ComplianceCategory,
  ComplianceItem,
  FollowUpTask,
  NavModule,
  TileDetailRequest,
  TrackedWebsite,
} from '../types/crm';
import { calculateBusinessEfficiency } from '../utils/businessLogic';
import { ModalLayover3D, TiltCard3D } from './Motion3D';

interface EfficiencyViewProps {
  clients: Client[];
  websites: TrackedWebsite[];
  tasks: FollowUpTask[];
  complianceItems: ComplianceItem[];
  onToggleCompliance: (id: string) => void;
  onUpdateComplianceNote: (id: string, note: string) => void;
  onAddComplianceItem: (item: Omit<ComplianceItem, 'id'>) => void;
  onDeleteComplianceItem: (id: string) => void;
  onNavigate: (module: NavModule) => void;
  onOpenTileDetail: (detail: TileDetailRequest) => void;
  onNotify: (msg: string) => void;
}

const COMPLIANCE_CATEGORIES: ComplianceCategory[] = [
  'Oregon Formation',
  'Banking & Taxes',
  'Contracts & Protection',
  'SMS & A2P Compliance',
  'Operations & Security',
];

export function EfficiencyView({
  clients,
  websites,
  tasks,
  complianceItems,
  onToggleCompliance,
  onUpdateComplianceNote,
  onAddComplianceItem,
  onDeleteComplianceItem,
  onNavigate,
  onOpenTileDetail,
  onNotify,
}: EfficiencyViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const report = useMemo(
    () =>
      calculateBusinessEfficiency(clients, websites, tasks, complianceItems, todayIso),
    [clients, websites, tasks, complianceItems, todayIso]
  );

  const [selectedCategory, setSelectedCategory] = useState<ComplianceCategory | 'All'>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add custom item form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ComplianceCategory>('Oregon Formation');
  const [newGuidance, setNewGuidance] = useState('');
  const [newRequired, setNewRequired] = useState(false);

  const visibleCategories = useMemo(() => {
    if (selectedCategory === 'All') return COMPLIANCE_CATEGORIES;
    return [selectedCategory];
  }, [selectedCategory]);

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddComplianceItem({
      category: newCategory,
      title: newTitle.trim(),
      guidance:
        newGuidance.trim() || 'Custom operational or legal tracking item for KCG Consulting.',
      completed: false,
      requiredForLaunch: newRequired,
      note: '',
    });
    setNewTitle('');
    setNewGuidance('');
    setNewRequired(false);
    setAddModalOpen(false);
    onNotify('Added checklist item to Business Ops & Legal');
  };

  // Circular gauge math
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - report.overallScore / 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Business Efficiency &amp; Oregon Legal Hub
          </h1>
          <p className="mt-1 text-sm text-muted">
            Click your score or any pillar tile to expand full audit details and action steps
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Checklist Item</span>
        </button>
      </div>

      {/* Efficiency Scoreboard + 4 Transparent Pillars — All Clickable */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4">
          <TiltCard3D
            glowAccent
            onClick={() => onOpenTileDetail({ kind: 'efficiency_score' })}
            ariaLabel="Expand Business Efficiency Score formula and action plan"
            className="rounded-2xl border border-accent/35 bg-surface p-6 items-center text-center justify-center"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-accent-hi">
              Business Efficiency Score
            </div>

            <div className="relative mt-4 mb-2 flex items-center justify-center">
              <svg width="144" height="144" viewBox="0 0 144 144" className="-rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth="10"
                />
                <motion.circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke={
                    report.overallScore >= 80
                      ? 'var(--status-emerald)'
                      : report.overallScore >= 55
                      ? 'var(--accent)'
                      : 'var(--status-amber)'
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span className="font-display text-3xl font-bold text-ink">
                  {report.overallScore}%
                </span>
                <span className="text-[11px] font-medium text-muted">
                  efficiency
                </span>
              </div>
            </div>

            <div className="mb-3 inline-flex items-center rounded-md border border-accent/35 bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent-hi">
              {report.statusLabel}
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Click to expand weighted breakdown ({report.completedComplianceCount}/
              {report.totalComplianceCount} OR items, website health, tasks &amp; onboarding).
            </p>
          </TiltCard3D>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {report.pillars.map((pillar) => {
            const scoreTone =
              pillar.score >= 80
                ? 'text-status-emerald'
                : pillar.score >= 55
                ? 'text-accent-hi'
                : 'text-status-amber';
            const handlePillarClick = () => {
              if (pillar.targetModule === 'efficiency') {
                onOpenTileDetail({ kind: 'efficiency_score' });
              } else {
                onNavigate(pillar.targetModule);
              }
            };
            return (
              <TiltCard3D
                key={pillar.id}
                onClick={handlePillarClick}
                ariaLabel={`Open ${pillar.label} details`}
                className="rounded-2xl border border-hairline bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-ink">{pillar.label}</div>
                    <div className="mt-0.5 text-xs text-muted tabular-nums">
                      {pillar.metricSummary}
                    </div>
                  </div>
                  <span className={`font-display text-2xl font-bold tabular-nums ${scoreTone}`}>
                    {pillar.score}%
                  </span>
                </div>

                <div className="mt-3 h-2 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hi transition-all duration-300"
                    style={{ width: `${pillar.score}%` }}
                  />
                </div>

                <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted truncate">{pillar.nextAction}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent-hi group-hover:text-ink shrink-0">
                    <span>Expand</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </TiltCard3D>
            );
          })}
        </div>
      </div>

      {/* First-Time Oregon Founder Paperwork & Legal Checklist */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-accent" />
              <h2 className="font-display text-lg font-bold text-ink">
                First-Time Oregon Founder Paperwork &amp; Legal Checklist
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Click any item for plain-English guidance and save your LLC #, EIN, or CPA notes right inside
            </p>
          </div>
          <div className="text-xs font-semibold text-accent-hi tabular-nums">
            {report.completedComplianceCount} of {report.totalComplianceCount} Completed
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === 'All'
                ? 'bg-accent text-accent-ink'
                : 'border border-hairline bg-canvas text-muted hover:text-ink'
            }`}
          >
            All Categories
          </button>
          {COMPLIANCE_CATEGORIES.map((cat) => {
            const catItems = complianceItems.filter((i) => i.category === cat);
            const doneCount = catItems.filter((i) => i.completed).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
                  selectedCategory === cat
                    ? 'bg-accent text-accent-ink'
                    : 'border border-hairline bg-canvas text-muted hover:text-ink'
                }`}
              >
                {cat} ({doneCount}/{catItems.length})
              </button>
            );
          })}
        </div>

        {/* Grouped Checklist Items */}
        <div className="space-y-6">
          {visibleCategories.map((cat) => {
            const items = complianceItems.filter((i) => i.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat} className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-hairline pb-2">
                  <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-accent" />
                    <span>{cat}</span>
                  </h3>
                  <span className="text-xs text-muted tabular-nums">
                    {items.filter((i) => i.completed).length}/{items.length} done
                  </span>
                </div>

                <div className="space-y-2">
                  {items.map((item) => {
                    const isExpanded = expandedId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border transition-colors ${
                          item.completed
                            ? 'border-status-emerald/30 bg-canvas/60'
                            : 'border-hairline bg-canvas'
                        }`}
                      >
                        <div className="flex items-start gap-3 p-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleCompliance(item.id);
                              onNotify(
                                item.completed
                                  ? `Unchecked: ${item.title}`
                                  : `Completed: ${item.title}`
                              );
                            }}
                            aria-label={`Toggle ${item.title}`}
                            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-muted hover:text-status-emerald transition-colors"
                          >
                            {item.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-status-emerald" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="flex-1 text-left min-w-0"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  item.completed ? 'text-muted line-through' : 'text-ink'
                                }`}
                              >
                                {item.title}
                              </span>
                              {item.requiredForLaunch && !item.completed && (
                                <span className="rounded border border-status-amber/35 bg-status-amber/10 px-1.5 py-0.5 text-[10px] font-semibold text-status-amber">
                                  Launch Essential
                                </span>
                              )}
                            </div>
                            {!isExpanded && (
                              <p className="mt-1 text-xs text-muted line-clamp-1">
                                {item.guidance}
                              </p>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            aria-label={isExpanded ? 'Collapse guidance' : 'Expand guidance'}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:text-ink"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-1 border-t border-hairline/70 space-y-3">
                            <p className="text-xs text-ink/90 leading-relaxed">
                              {item.guidance}
                            </p>
                            {item.officialHint && (
                              <div className="text-xs text-accent-hi font-medium">
                                Reference: {item.officialHint}
                              </div>
                            )}
                            <div>
                              <label className="block text-[11px] font-medium text-muted mb-1">
                                Your Record / Filing Notes (saved locally)
                              </label>
                              <input
                                type="text"
                                value={item.note}
                                onChange={(e) =>
                                  onUpdateComplianceNote(item.id, e.target.value)
                                }
                                placeholder="e.g., Filed date, registry ID, renewal date, or CPA contact..."
                                className="w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                              />
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteComplianceItem(item.id);
                                  onNotify('Removed checklist item');
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-status-rose"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Remove item</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Plain operational note */}
        <div className="rounded-xl border border-hairline bg-canvas px-4 py-3 flex items-start gap-2.5 text-xs text-muted">
          <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
          <span>
            This tracker is an operational founder checklist tailored for solo Oregon web &amp; marketing LLCs — confirm final tax filings, local Central Point permits, and contract language with a licensed Oregon CPA or business attorney.
          </span>
        </div>
      </section>

      {/* Add Custom Compliance Item 3D Modal */}
      <ModalLayover3D
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        ariaLabel="Add Business Compliance Item"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
          <h2 className="font-display text-lg font-bold text-ink">
            Add Paperwork / Ops Item
          </h2>
          <button
            type="button"
            onClick={() => setAddModalOpen(false)}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleAddItem} className="mt-4 space-y-4">
          <label className="block text-xs">
            <span className="font-medium text-muted">Checklist Title *</span>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Schedule Q1 call with Medford CPA"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Category</span>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ComplianceCategory)}
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {COMPLIANCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Guidance / Details</span>
            <textarea
              rows={3}
              value={newGuidance}
              onChange={(e) => setNewGuidance(e.target.value)}
              placeholder="What needs to be filed, stored, or verified..."
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={newRequired}
              onChange={(e) => setNewRequired(e.target.checked)}
              className="h-4 w-4 rounded border-hairline accent-[var(--accent)]"
            />
            <span>Mark as Launch Essential (surfaces reminder in Notification Center)</span>
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              Add Item
            </button>
          </div>
        </form>
      </ModalLayover3D>
    </div>
  );
}
