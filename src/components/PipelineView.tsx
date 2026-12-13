import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Phone,
  MessageSquareText,
  ArrowRightCircle,
  Pencil,
  Trash2,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';
import type { City, Industry, PipelineStage, Prospect } from '../types/crm';
import {
  CITIES,
  INDUSTRIES,
  PIPELINE_STAGES,
  calculateProspectContractValue,
  daysBetweenIsoDates,
  formatCurrency,
} from '../utils/businessLogic';
import { PitchDrawer } from './PitchDrawer';

interface PipelineViewProps {
  prospects: Prospect[];
  highlightedProspectId?: string | null;
  onOpenNewProspect: () => void;
  onEditProspect: (prospect: Prospect) => void;
  onMoveStage: (id: string, stage: PipelineStage) => void;
  onDeleteProspect: (id: string) => void;
  onConvertProspect: (id: string) => void;
  onNotify: (text: string) => void;
}

export function PipelineView({
  prospects,
  highlightedProspectId,
  onOpenNewProspect,
  onEditProspect,
  onMoveStage,
  onDeleteProspect,
  onConvertProspect,
  onNotify,
}: PipelineViewProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState<Industry | 'All'>('All');
  const [cityFilter, setCityFilter] = useState<City | 'All'>('All');
  const [pitchProspect, setPitchProspect] = useState<Prospect | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filteredProspects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prospects.filter((p) => {
      if (industryFilter !== 'All' && p.industry !== industryFilter) return false;
      if (cityFilter !== 'All' && p.city !== cityFilter) return false;
      if (!q) return true;
      return (
        p.businessName.toLowerCase().includes(q) ||
        p.ownerName.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
      );
    });
  }, [prospects, searchQuery, industryFilter, cityFilter]);

  const isFollowUpOverdue = (p: Prospect) => {
    if (
      !p.nextFollowUpDate ||
      p.stage === 'Lost / Park' ||
      p.stage === 'Closed Won (Onboarding)'
    ) {
      return false;
    }
    return daysBetweenIsoDates(p.nextFollowUpDate, todayIso) > 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Sales Pipeline & Prospects
          </h1>
          <p className="mt-1 text-sm text-muted">
            Southern Oregon outbound funnel, personalized pitch scripts & 1-click onboarding conversion
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewProspect}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Prospect</span>
        </button>
      </div>

      {/* Filter & View Bar */}
      <div className="rounded-xl border border-hairline bg-surface p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search business, owner, phone, or city..."
            aria-label="Search prospects"
            className="w-full rounded-xl border border-hairline bg-canvas pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm text-ink placeholder-muted/60 focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by Industry"
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value as Industry | 'All')}
            className="rounded-xl border border-hairline bg-canvas px-3 py-2.5 min-h-[44px] text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            <option value="All">All Industries</option>
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by City"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value as City | 'All')}
            className="rounded-xl border border-hairline bg-canvas px-3 py-2.5 min-h-[44px] text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            <option value="All">All Cities</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Pipeline view mode"
            className="inline-flex rounded-xl border border-hairline bg-canvas p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              aria-pressed={viewMode === 'kanban'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'kanban'
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-accent text-accent-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredProspects.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface p-10 text-center">
          <p className="font-display text-base font-bold text-ink">
            No prospects match your current filters
          </p>
          <p className="mt-1 text-sm text-muted">
            Add a new Southern Oregon prospect or bulk-load your spreadsheet from Settings.
          </p>
          <button
            type="button"
            onClick={onOpenNewProspect}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add First Prospect</span>
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        /* Kanban Board */
        <div className="overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="grid grid-flow-col auto-cols-[minmax(285px,1fr)] gap-4 min-w-max lg:min-w-0">
            {PIPELINE_STAGES.map((stage) => {
              const stageItems = filteredProspects.filter((p) => p.stage === stage);
              const stageValue = stageItems.reduce(
                (acc, p) => acc + calculateProspectContractValue(p),
                0
              );

              return (
                <div
                  key={stage}
                  className="w-[295px] rounded-xl border border-hairline bg-sidebar flex flex-col max-h-[70vh]"
                >
                  <div className="border-b border-hairline px-4 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-xs font-bold text-ink truncate">
                        {stage}
                      </h2>
                      <div className="mt-0.5 text-[11px] text-muted tabular-nums">
                        {stageItems.length} deal{stageItems.length === 1 ? '' : 's'} ·{' '}
                        {formatCurrency(stageValue)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 space-y-3 overflow-y-auto flex-1">
                    {stageItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-hairline px-3 py-6 text-center text-xs text-muted/70">
                        No prospects in stage
                      </div>
                    ) : (
                      stageItems.map((prospect) => {
                        const overdue = isFollowUpOverdue(prospect);
                        const isHighlighted = highlightedProspectId === prospect.id;

                        return (
                          <article
                            key={prospect.id}
                            className={`rounded-xl border bg-surface p-4 space-y-3 transition-colors ${
                              isHighlighted
                                ? 'border-accent'
                                : 'border-hairline hover:border-hairline-hover'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-display text-sm font-bold text-ink leading-snug">
                                  {prospect.businessName}
                                </h3>
                                <div className="mt-0.5 text-xs text-muted">
                                  {prospect.ownerName}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onEditProspect(prospect)}
                                  aria-label={`Edit ${prospect.businessName}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteProspect(prospect.id)}
                                  aria-label={`Delete ${prospect.businessName}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-status-rose/15 hover:text-status-rose transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="text-xs text-muted space-y-1">
                              <div>
                                {prospect.city} · {prospect.industry}
                              </div>
                              <div>
                                {prospect.targetTier}
                                {prospect.foundingPartnerCandidate
                                  ? ' · Founding (-$500)'
                                  : ''}{' '}
                                · {prospect.websiteStatus}
                              </div>
                              {prospect.phone && (
                                <a
                                  href={`tel:${prospect.phone.replace(/[^\d+]/g, '')}`}
                                  className="inline-flex items-center gap-1.5 text-accent-hi hover:underline font-medium pt-0.5"
                                >
                                  <Phone className="h-3 w-3" />
                                  <span className="tabular-nums">{prospect.phone}</span>
                                </a>
                              )}
                            </div>

                            {prospect.nextFollowUpDate && (
                              <div
                                className={`text-xs font-medium tabular-nums ${
                                  overdue ? 'text-status-rose' : 'text-muted'
                                }`}
                              >
                                {overdue ? 'Overdue follow-up: ' : 'Next follow-up: '}
                                {prospect.nextFollowUpDate}
                              </div>
                            )}

                            {/* Stage Move Control */}
                            <div>
                              <label className="sr-only" htmlFor={`stage-${prospect.id}`}>
                                Move stage for {prospect.businessName}
                              </label>
                              <select
                                id={`stage-${prospect.id}`}
                                value={prospect.stage}
                                onChange={(e) =>
                                  onMoveStage(prospect.id, e.target.value as PipelineStage)
                                }
                                className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                              >
                                {PIPELINE_STAGES.map((s) => (
                                  <option key={s} value={s}>
                                    Stage: {s}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-col gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setPitchProspect(prospect)}
                                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 py-2 min-h-[38px] text-xs font-semibold text-ink hover:border-accent/60 hover:text-accent-hi transition-colors"
                              >
                                <MessageSquareText className="h-3.5 w-3.5 text-accent" />
                                <span>Copy Personalized Pitch</span>
                              </button>

                              {prospect.stage === 'Closed Won (Onboarding)' && (
                                <button
                                  type="button"
                                  onClick={() => onConvertProspect(prospect.id)}
                                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-status-emerald px-3 py-2 min-h-[40px] text-xs font-bold text-white hover:opacity-90 transition-colors"
                                >
                                  <ArrowRightCircle className="h-4 w-4" />
                                  <span>Convert to Active Client</span>
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Searchable Table View */
        <div className="rounded-xl border border-hairline bg-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-sidebar text-xs font-semibold text-muted">
                  <th className="py-3.5 px-4">Business & Owner</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Location & Industry</th>
                  <th className="py-3.5 px-4">Tier & Deal Value</th>
                  <th className="py-3.5 px-4">Stage</th>
                  <th className="py-3.5 px-4">Follow-Up</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {filteredProspects.map((prospect) => {
                  const overdue = isFollowUpOverdue(prospect);
                  return (
                    <tr
                      key={prospect.id}
                      className="hover:bg-surface-hover/50 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-ink">
                          {prospect.businessName}
                        </div>
                        <div className="text-xs text-muted">
                          {prospect.ownerName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {prospect.phone ? (
                          <a
                            href={`tel:${prospect.phone.replace(/[^\d+]/g, '')}`}
                            className="text-accent-hi hover:underline tabular-nums block"
                          >
                            {prospect.phone}
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                        <div className="text-muted truncate max-w-[180px]">
                          {prospect.email || '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted">
                        <div className="text-ink">{prospect.city}</div>
                        <div>{prospect.industry}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums">
                        <div className="font-semibold text-ink">
                          {prospect.targetTier}
                          {prospect.foundingPartnerCandidate ? ' · FP' : ''}
                        </div>
                        <div className="text-muted">
                          {formatCurrency(calculateProspectContractValue(prospect))} (6-mo)
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Stage for ${prospect.businessName}`}
                          value={prospect.stage}
                          onChange={(e) =>
                            onMoveStage(prospect.id, e.target.value as PipelineStage)
                          }
                          className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                        >
                          {PIPELINE_STAGES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums">
                        <span className={overdue ? 'text-status-rose font-semibold' : 'text-muted'}>
                          {prospect.nextFollowUpDate || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPitchProspect(prospect)}
                            className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-accent-hi hover:border-accent transition-colors whitespace-nowrap"
                          >
                            Pitch
                          </button>
                          {prospect.stage === 'Closed Won (Onboarding)' && (
                            <button
                              type="button"
                              onClick={() => onConvertProspect(prospect.id)}
                              className="rounded-lg bg-status-emerald px-2.5 py-1.5 text-xs font-bold text-white hover:opacity-90 transition-colors whitespace-nowrap"
                            >
                              Convert
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditProspect(prospect)}
                            aria-label={`Edit ${prospect.businessName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProspect(prospect.id)}
                            aria-label={`Delete ${prospect.businessName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-status-rose/15 hover:text-status-rose"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Personalized Pitch Drawer */}
      <PitchDrawer
        prospect={pitchProspect}
        onClose={() => setPitchProspect(null)}
        onCopied={(label) => onNotify(`Copied ${label}`)}
      />
    </div>
  );
}
