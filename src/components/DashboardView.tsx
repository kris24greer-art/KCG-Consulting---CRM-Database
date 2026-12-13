import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bug,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type {
  ActionQueueItem,
  Client,
  ComplianceItem,
  CrmSettings,
  FollowUpTask,
  GoalTargets,
  NavModule,
  Prospect,
  TileDetailRequest,
  TrackedWebsite,
} from '../types/crm';
import {
  FOUNDING_PARTNER_CAP,
  KCG_PRICING,
  buildActionQueue,
  calculateBusinessEfficiency,
  calculateGoalRoadmap,
  calculateMrr,
  calculateNetProfit,
  calculateSetupCollectedYtd,
  calculateWeightedPipelineValue,
  classifyTasks,
  countFoundingPartnersUsed,
  formatCurrency,
} from '../utils/businessLogic';
import { TiltCard3D } from './Motion3D';

interface DashboardViewProps {
  prospects: Prospect[];
  clients: Client[];
  websites: TrackedWebsite[];
  tasks: FollowUpTask[];
  complianceItems: ComplianceItem[];
  goalTargets: GoalTargets;
  settings: CrmSettings;
  onNavigate: (module: NavModule, entityId?: string) => void;
  onOpenTileDetail: (detail: TileDetailRequest) => void;
  onOpenNewProspect: () => void;
  onOpenNotifications: () => void;
}

export function DashboardView({
  prospects,
  clients,
  websites,
  tasks,
  complianceItems,
  goalTargets,
  settings,
  onNavigate,
  onOpenTileDetail,
  onOpenNewProspect,
  onOpenNotifications,
}: DashboardViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const activeClients = clients.filter((c) => c.status === 'Active');
  const tier1Active = activeClients.filter((c) => c.tier === 'Tier 1');
  const tier2Active = activeClients.filter((c) => c.tier === 'Tier 2');

  const mrr = calculateMrr(clients);
  const netProfit = calculateNetProfit(mrr, settings.monthlyOverhead);
  const setupCollected = calculateSetupCollectedYtd(clients);
  const foundingUsed = countFoundingPartnersUsed(clients);
  const weightedPipeline = calculateWeightedPipelineValue(prospects);
  const openProspectsCount = prospects.filter((p) => p.stage !== 'Lost / Park').length;

  const roadmap = calculateGoalRoadmap(clients, goalTargets, todayIso);
  const taskBuckets = classifyTasks(tasks, todayIso);
  const efficiency = calculateBusinessEfficiency(
    clients,
    websites,
    tasks,
    complianceItems,
    todayIso
  );

  const phase1 = roadmap.milestones[0];
  const tier2Needed = Math.ceil(phase1.remainingMrr / KCG_PRICING['Tier 2'].monthlyRate);

  const actionQueue = buildActionQueue(prospects, clients, settings, todayIso);

  const tier1Mrr = tier1Active.length * KCG_PRICING['Tier 1'].monthlyRate;
  const tier2Mrr = tier2Active.length * KCG_PRICING['Tier 2'].monthlyRate;
  const maxBarValue = Math.max(goalTargets.phase1Mrr, mrr + Math.round(weightedPipeline / 6), 2000);

  const chartSeries = [
    {
      label: 'Tier 1 MRR',
      value: tier1Mrr,
      color: 'var(--text-muted)',
      note: `${tier1Active.length} active`,
    },
    {
      label: 'Tier 2 MRR',
      value: tier2Mrr,
      color: 'var(--accent)',
      note: `${tier2Active.length} active`,
    },
    {
      label: 'Current Total MRR',
      value: mrr,
      color: 'var(--accent-hi)',
      note: `${phase1.progressPercent}% of Phase 1`,
    },
    {
      label: 'Est. Net Profit',
      value: Math.max(0, netProfit),
      color: 'var(--status-emerald)',
      note: `After ${formatCurrency(settings.monthlyOverhead)} overhead`,
    },
    {
      label: 'ASAP Phase 1 Target',
      value: goalTargets.phase1Mrr,
      color: 'var(--chart-muted)',
      note: 'Next 1–2 mo goal',
    },
  ];

  const handleQueueClick = (item: ActionQueueItem) => {
    onNavigate(item.targetModule, item.entityId);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Executive Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            KCG Consulting · Click any tile to expand full details
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {efficiency.openBugCount > 0 && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-2 rounded-xl border border-status-rose/40 bg-status-rose/10 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-status-rose hover:bg-status-rose/20 transition-colors whitespace-nowrap"
            >
              <Bell className="h-4 w-4" />
              <span className="tabular-nums">{efficiency.openBugCount} Site Bug Alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewProspect}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Prospect</span>
          </button>
        </div>
      </div>

      {/* Top 5 Live KPI Cards — Every Tile Clickable */}
      <section aria-label="Key Performance Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <TiltCard3D
          glowAccent
          onClick={() => onOpenTileDetail({ kind: 'mrr' })}
          ariaLabel="Expand Monthly Recurring Revenue details"
          className="rounded-xl border border-hairline bg-surface p-5 justify-between"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
            <span>Monthly Recurring (MRR)</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-accent-hi transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-ink tabular-nums">
            {formatCurrency(mrr)}
            <span className="text-xs font-normal text-muted">/mo</span>
          </div>
          <div className="mt-3 text-xs text-muted tabular-nums">
            {tier1Active.length} Tier 1 · {tier2Active.length} Tier 2
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'net_profit' })}
          ariaLabel="Expand Estimated Monthly Net Profit details"
          className="rounded-xl border border-hairline bg-surface p-5 justify-between"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
            <span>Est. Monthly Net Profit</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-accent-hi transition-colors" />
          </div>
          <div
            className={`mt-2 font-display text-2xl font-bold tabular-nums ${
              netProfit >= 0 ? 'text-status-emerald' : 'text-status-rose'
            }`}
          >
            {formatCurrency(netProfit)}
            <span className="text-xs font-normal text-muted">/mo</span>
          </div>
          <div className="mt-3 text-xs text-muted tabular-nums">
            Overhead: {formatCurrency(settings.monthlyOverhead)}/mo
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'setup_ytd' })}
          ariaLabel="Expand Upfront Setup Fees Collected details"
          className="rounded-xl border border-hairline bg-surface p-5 justify-between"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
            <span>Upfront Setup Collected (YTD)</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-accent-hi transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-accent-hi tabular-nums">
            {formatCurrency(setupCollected)}
          </div>
          <div className="mt-3 text-xs text-muted tabular-nums">
            {clients.filter((c) => c.setupFeePaid || c.checklist.setupFeePaid).length} paid setup builds
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'founding_spots' })}
          ariaLabel="Expand Founding Partner Spots details"
          className="rounded-xl border border-hairline bg-surface p-5 justify-between"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
            <span>Founding Partner Spots</span>
            <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-accent-hi transition-colors" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-ink tabular-nums">
            {foundingUsed} of {FOUNDING_PARTNER_CAP} Used
          </div>
          <div className="mt-3 flex items-center gap-1.5" aria-label={`${foundingUsed} of ${FOUNDING_PARTNER_CAP} founding spots used`}>
            {Array.from({ length: FOUNDING_PARTNER_CAP }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full ${
                  idx < foundingUsed ? 'bg-accent' : 'bg-hairline'
                }`}
              />
            ))}
          </div>
        </TiltCard3D>

        <div className="sm:col-span-2 xl:col-span-1">
          <TiltCard3D
            onClick={() => onOpenTileDetail({ kind: 'clients_pipeline' })}
            ariaLabel="Expand Active Clients and Weighted Pipeline details"
            className="rounded-xl border border-hairline bg-surface p-5 justify-between"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
              <span>Active Clients &amp; Pipeline</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-accent-hi transition-colors" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-ink tabular-nums">
                {activeClients.length}
              </span>
              <span className="text-xs text-muted">active</span>
              <span className="text-hairline">·</span>
              <span className="font-display text-lg font-bold text-accent-hi tabular-nums">
                {formatCurrency(weightedPipeline)}
              </span>
            </div>
            <div className="mt-3 text-xs text-muted tabular-nums">
              {openProspectsCount} open prospects (weighted)
            </div>
          </TiltCard3D>
        </div>
      </section>

      {/* Founder Daily Command Strip (Goals · Follow-Ups · Websites · Efficiency) */}
      <section
        aria-label="Founder Daily Command Strip"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <TiltCard3D
          onClick={() => onNavigate('goals')}
          ariaLabel="Open Goals and Roadmap"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">Monthly Signings Goal</div>
              <div className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                {roadmap.signingsThisMonth} of {roadmap.monthlySigningsMin}–{roadmap.monthlySigningsStretch} clients
              </div>
            </div>
            <Target className="h-5 w-5 text-accent shrink-0" />
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onNavigate('tasks')}
          ariaLabel="Open Daily Follow-Up Tasks"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">Today&apos;s Follow-Up Tasks</div>
              <div className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                {taskBuckets.overdue.length + taskBuckets.today.length} due
                {taskBuckets.overdue.length > 0 && (
                  <span className="ml-1.5 text-xs font-semibold text-status-rose">
                    ({taskBuckets.overdue.length} overdue)
                  </span>
                )}
              </div>
            </div>
            <ClipboardCheck className="h-5 w-5 text-accent shrink-0" />
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onNavigate('websites')}
          ariaLabel="Open Live Websites Monitor"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">Live Websites Monitor</div>
              <div className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                {websites.length} live ·{' '}
                <span
                  className={
                    efficiency.openBugCount > 0 ? 'text-status-rose' : 'text-status-emerald'
                  }
                >
                  {efficiency.openBugCount} bugs
                </span>
              </div>
            </div>
            <Bug
              className={`h-5 w-5 shrink-0 ${
                efficiency.openBugCount > 0 ? 'text-status-rose' : 'text-status-emerald'
              }`}
            />
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onNavigate('efficiency')}
          ariaLabel="Open Business Efficiency and Oregon Legal Hub"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted">Business Efficiency &amp; Legal</div>
              <div className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                {efficiency.overallScore}%{' '}
                <span className="text-xs font-medium text-accent-hi">
                  · {efficiency.completedComplianceCount}/{efficiency.totalComplianceCount} OR items
                </span>
              </div>
            </div>
            <ShieldCheck className="h-5 w-5 text-status-emerald shrink-0" />
          </div>
        </TiltCard3D>
      </section>

      {/* Full-Time Staircase Progress Bar — Entire Banner Clickable */}
      <TiltCard3D
        maxTilt={2}
        onClick={() => onNavigate('goals')}
        ariaLabel="Open Full-Time Goals and Roadmap"
        className="rounded-xl border border-hairline bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              ASAP Sprint: {formatCurrency(goalTargets.phase1Mrr)}/mo → {formatCurrency(goalTargets.phase2Mrr)}/mo → {formatCurrency(goalTargets.phase3Mrr)}/mo
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Phase 1 ignition goal for the next 1–2 months on the path to running KCG Consulting full time
            </p>
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="font-display text-2xl font-bold text-accent-hi">
              {formatCurrency(mrr)}
            </span>
            <span className="text-sm text-muted">
              / {formatCurrency(goalTargets.phase1Mrr)} mo ({phase1.progressPercent}%)
            </span>
          </div>
        </div>

        <div
          className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-canvas border border-hairline"
          role="progressbar"
          aria-valuenow={phase1.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Phase 1 MRR Goal Progress"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hi transition-all duration-300"
            style={{ width: `${Math.max(phase1.progressPercent, mrr > 0 ? 3 : 0)}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
          <span>
            {phase1.remainingMrr > 0
              ? `${formatCurrency(phase1.remainingMrr)}/mo left to hit $2k ASAP — approx. ${tier2Needed} more Tier 2 clients`
              : 'Phase 1 $2,000/mo milestone reached — push for $5,000/mo!'}
          </span>
          <span className="font-medium text-accent-hi group-hover:text-ink transition-colors inline-flex items-center gap-1">
            <span>Open $2k / $5k / $10k Roadmap</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </TiltCard3D>

      {/* Main 2-Column Executive Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 rounded-xl border border-hairline bg-surface p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Monthly Revenue &amp; Margin Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Live recurring mix across Tier 1 ($149/mo) and Tier 2 ($349/mo) vs. Phase 1 target
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="text-xs font-medium text-accent-hi hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              View Billing
            </button>
          </div>

          <div className="mt-6 space-y-4">
            {chartSeries.map((bar) => {
              const pct = Math.min(100, Math.round((bar.value / maxBarValue) * 100));
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-ink truncate">
                        {bar.label}
                      </span>
                      <span className="text-muted truncate hidden sm:inline">
                        · {bar.note}
                      </span>
                    </div>
                    <span className="font-semibold text-ink tabular-nums shrink-0">
                      {formatCurrency(bar.value)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                    <svg
                      viewBox="0 0 100 10"
                      preserveAspectRatio="none"
                      className="h-full w-full block"
                      aria-hidden="true"
                    >
                      <rect
                        x="0"
                        y="0"
                        width={Math.max(pct, bar.value > 0 ? 2 : 0)}
                        height="10"
                        rx="4"
                        fill={bar.color}
                      />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-auto pt-6 border-t border-hairline grid grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-muted">Annualized Run Rate</div>
              <div className="mt-1 font-display text-base font-bold text-ink tabular-nums">
                {formatCurrency(mrr * 12)}
              </div>
            </div>
            <div>
              <div className="text-muted">Gross Margin</div>
              <div className="mt-1 font-display text-base font-bold text-status-emerald tabular-nums">
                {mrr > 0 ? `${Math.round((netProfit / mrr) * 100)}%` : '0%'}
              </div>
            </div>
            <div>
              <div className="text-muted">Avg Revenue / Client</div>
              <div className="mt-1 font-display text-base font-bold text-accent-hi tabular-nums">
                {activeClients.length > 0
                  ? formatCurrency(mrr / activeClients.length)
                  : '$0'}
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Today's Action Queue"
          className="lg:col-span-5 rounded-xl border border-hairline bg-surface p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Today&apos;s Action Queue
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Auto-surfaced follow-ups, A2P approvals, Month 6 milestones &amp; backups
              </p>
            </div>
            <span className="font-display text-sm font-bold text-accent-hi tabular-nums">
              {actionQueue.length}
            </span>
          </div>

          <div className="mt-4 flex-1 divide-y divide-hairline">
            {actionQueue.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-status-emerald" />
                <p className="mt-3 text-sm font-medium text-ink">
                  All clear for today
                </p>
                <p className="mt-1 text-xs text-muted">
                  No overdue follow-ups, pending A2P items, or backup warnings.
                </p>
              </div>
            ) : (
              actionQueue.map((item) => {
                const badgeStyle =
                  item.severity === 'rose'
                    ? 'text-status-rose bg-status-rose/10 border-status-rose/30'
                    : item.severity === 'amber'
                      ? 'text-status-amber bg-status-amber/10 border-status-amber/30'
                      : 'text-accent-hi bg-accent/15 border-accent/35';

                const Icon =
                  item.severity === 'rose'
                    ? AlertCircle
                    : item.type === 'backup_reminder'
                      ? ShieldAlert
                      : Clock;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleQueueClick(item)}
                    className="w-full py-3.5 text-left flex items-start justify-between gap-3 hover:bg-surface-hover/60 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon
                        className={`h-4 w-4 mt-0.5 shrink-0 ${
                          item.severity === 'rose'
                            ? 'text-status-rose'
                            : item.severity === 'amber'
                              ? 'text-status-amber'
                              : 'text-accent'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink leading-snug">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs text-muted leading-relaxed">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${badgeStyle}`}
                    >
                      {item.badgeLabel}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
