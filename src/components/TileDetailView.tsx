import {
  ArrowLeft,
  ArrowRight,
  Bug,
  CheckCircle2,
  ExternalLink,
  Globe,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  BillingStatus,
  BugStatus,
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
  FOUNDING_PARTNER_DISCOUNT,
  KCG_PRICING,
  STAGE_WEIGHTS,
  calculateBusinessEfficiency,
  calculateGoalRoadmap,
  calculateMrr,
  calculateNetProfit,
  calculateProspectContractValue,
  calculateSetupCollectedYtd,
  calculateWeightedPipelineValue,
  countFoundingPartnersUsed,
  formatCurrency,
  getMonthlyRate,
} from '../utils/businessLogic';
import { TiltCard3D } from './Motion3D';

interface TileDetailViewProps {
  detail: TileDetailRequest;
  originModule: NavModule;
  prospects: Prospect[];
  clients: Client[];
  websites: TrackedWebsite[];
  tasks: FollowUpTask[];
  complianceItems: ComplianceItem[];
  goalTargets: GoalTargets;
  settings: CrmSettings;
  onBack: () => void;
  onNavigate: (module: NavModule, entityId?: string) => void;
  onSetBillingStatus: (clientId: string, status: BillingStatus) => void;
  onRunWebsiteCheck: (websiteId: string) => void;
  onUpdateBugStatus: (websiteId: string, bugId: string, status: BugStatus) => void;
  onUpdateGoalTargets: (updates: Partial<GoalTargets>) => void;
  onToggleCompliance: (id: string) => void;
  onNotify: (msg: string) => void;
}

const MODULE_NAMES: Record<NavModule, string> = {
  dashboard: 'Executive Dashboard',
  goals: 'Goals & Roadmap',
  tasks: 'Daily Follow-Ups',
  websites: 'Live Websites',
  pipeline: 'Sales Pipeline',
  clients: 'Active Clients',
  efficiency: 'Ops & Oregon Legal',
  billing: 'Revenue & Billing',
  vault: 'Links & Demos Vault',
  settings: 'Settings & Backup',
};

export function TileDetailView({
  detail,
  originModule,
  prospects,
  clients,
  websites,
  tasks,
  complianceItems,
  goalTargets,
  settings,
  onBack,
  onNavigate,
  onSetBillingStatus,
  onRunWebsiteCheck,
  onUpdateBugStatus,
  onUpdateGoalTargets,
  onToggleCompliance,
  onNotify,
}: TileDetailViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const activeClients = clients.filter((c) => c.status === 'Active');
  const mrr = calculateMrr(clients);
  const netProfit = calculateNetProfit(mrr, settings.monthlyOverhead);
  const setupCollected = calculateSetupCollectedYtd(clients);
  const foundingUsed = countFoundingPartnersUsed(clients);
  const weightedPipeline = calculateWeightedPipelineValue(prospects);
  const roadmap = calculateGoalRoadmap(clients, goalTargets, todayIso);
  const efficiency = calculateBusinessEfficiency(
    clients,
    websites,
    tasks,
    complianceItems,
    todayIso
  );

  const renderHeader = (
    eyebrow: string,
    title: string,
    subtitle: string,
    action?: { label: string; module: NavModule; entityId?: string }
  ) => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 py-2 min-h-[42px] text-xs font-semibold text-ink hover:border-accent/60 hover:text-accent-hi transition-colors"
        >
          <ArrowLeft className="h-4 w-4 text-accent" />
          <span>Back to {MODULE_NAMES[originModule]}</span>
        </button>

        {action && (
          <button
            type="button"
            onClick={() => onNavigate(action.module, action.entityId)}
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 min-h-[42px] text-xs font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
          >
            <span>{action.label}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-accent/35 bg-surface p-5 sm:p-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-accent-hi">
          {eyebrow}
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
      </div>
    </div>
  );

  // 1. MRR Breakdown Detail
  if (detail.kind === 'mrr') {
    const tier1Clients = activeClients.filter((c) => c.tier === 'Tier 1');
    const tier2Clients = activeClients.filter((c) => c.tier === 'Tier 2');
    return (
      <div className="space-y-6">
        {renderHeader(
          'Recurring Revenue Deep-Dive',
          `${formatCurrency(mrr)}/mo Monthly Recurring Revenue`,
          `Live retainer ledger across ${activeClients.length} active Southern Oregon partners (${formatCurrency(mrr * 12)}/yr run rate).`,
          { label: 'Open Revenue & Billing', module: 'billing' }
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Tier 1 Pro Website ($149/mo)</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(tier1Clients.length * 149)}/mo
            </div>
            <div className="mt-1 text-xs text-muted">{tier1Clients.length} active clients</div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Tier 2 Lead Engine ($349/mo)</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
              {formatCurrency(tier2Clients.length * 349)}/mo
            </div>
            <div className="mt-1 text-xs text-muted">{tier2Clients.length} active clients</div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Annualized Run Rate (ARR)</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-status-emerald tabular-nums">
              {formatCurrency(mrr * 12)}/yr
            </div>
            <div className="mt-1 text-xs text-muted">
              Avg {activeClients.length > 0 ? formatCurrency(mrr / activeClients.length) : '$0'}/mo per client
            </div>
          </TiltCard3D>
        </div>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-ink">
            Active Retainer Contributors
          </h2>
          {activeClients.length === 0 ? (
            <p className="text-sm text-muted">No active recurring clients yet.</p>
          ) : (
            <div className="space-y-3">
              {activeClients.map((client) => {
                const rate = getMonthlyRate(client.tier);
                const share = mrr > 0 ? Math.round((rate / mrr) * 100) : 0;
                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => onNavigate('clients', client.id)}
                    className="w-full text-left rounded-xl border border-hairline bg-canvas p-4 hover:border-accent/50 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-ink">
                          {client.businessName}
                        </div>
                        <div className="text-xs text-muted">
                          {client.ownerName} · {client.city} · {client.tier} · Month {client.monthsPaid}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-display text-base font-bold text-accent-hi">
                          {formatCurrency(rate)}/mo
                        </div>
                        <div className="text-[11px] text-muted">{share}% of total MRR</div>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full rounded-full bg-surface overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 2. Net Profit & Oregon Tax Set-Aside Detail
  if (detail.kind === 'net_profit') {
    const taxReserve = Math.max(0, Math.round(netProfit * 0.275));
    const estTakeHome = Math.max(0, netProfit - taxReserve);
    const marginPct = mrr > 0 ? Math.round((netProfit / mrr) * 100) : 0;
    return (
      <div className="space-y-6">
        {renderHeader(
          'Margin & Founder Cashflow',
          `${formatCurrency(netProfit)}/mo Estimated Net Profit`,
          `Calculated as Gross MRR (${formatCurrency(mrr)}) minus Monthly Software/SMS Overhead (${formatCurrency(settings.monthlyOverhead)}).`,
          { label: 'Adjust Overhead in Settings', module: 'settings' }
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Gross Monthly Revenue</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(mrr)}
            </div>
            <div className="mt-1 text-xs text-muted">{activeClients.length} active clients</div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Monthly Tool Overhead</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-status-amber tabular-nums">
              -{formatCurrency(settings.monthlyOverhead)}
            </div>
            <div className="mt-1 text-xs text-muted">GoHighLevel / Twilio / Hosting</div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Est. Tax Set-Aside (27.5%)</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
              {formatCurrency(taxReserve)}
            </div>
            <div className="mt-1 text-xs text-muted">Federal SE + Oregon quarterly bucket</div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Est. Post-Tax Take-Home</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-status-emerald tabular-nums">
              {formatCurrency(estTakeHome)}
            </div>
            <div className="mt-1 text-xs text-muted">{marginPct}% operating margin</div>
          </TiltCard3D>
        </div>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-ink">
            Annualized Founder Projection
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-sm tabular-nums">
            <div className="rounded-xl border border-hairline bg-canvas p-4">
              <div className="text-xs text-muted">Annual Net Profit (Pre-Tax)</div>
              <div className="mt-1 font-display text-xl font-bold text-ink">
                {formatCurrency(netProfit * 12)}/yr
              </div>
            </div>
            <div className="rounded-xl border border-hairline bg-canvas p-4">
              <div className="text-xs text-muted">Quarterly Tax Transfer Target</div>
              <div className="mt-1 font-display text-xl font-bold text-accent-hi">
                {formatCurrency(taxReserve * 3)}/qtr
              </div>
            </div>
            <div className="rounded-xl border border-hairline bg-canvas p-4">
              <div className="text-xs text-muted">Annual Take-Home Estimate</div>
              <div className="mt-1 font-display text-xl font-bold text-status-emerald">
                {formatCurrency(estTakeHome * 12)}/yr
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // 3. Setup Collected YTD Detail
  if (detail.kind === 'setup_ytd') {
    const paidClients = clients.filter((c) => c.setupFeePaid || c.checklist.setupFeePaid);
    const unpaidClients = clients.filter((c) => !(c.setupFeePaid || c.checklist.setupFeePaid));
    const totalDiscounts = clients.filter((c) => c.foundingPartner).length * FOUNDING_PARTNER_DISCOUNT;

    return (
      <div className="space-y-6">
        {renderHeader(
          'Upfront Build Revenue',
          `${formatCurrency(setupCollected)} Setup Fees Collected (YTD)`,
          `${paidClients.length} paid onboarding builds · ${unpaidClients.length} pending setup invoices · ${formatCurrency(totalDiscounts)} in Founding Partner incentives issued.`,
          { label: 'Manage Clients & Onboarding', module: 'clients' }
        )}

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-ink">Setup Fee Ledger</h2>
          <div className="divide-y divide-hairline">
            {clients.map((client) => {
              const paid = client.setupFeePaid || client.checklist.setupFeePaid;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => onNavigate('clients', client.id)}
                  className="w-full py-3.5 text-left flex flex-wrap items-center justify-between gap-3 hover:bg-surface-hover/50 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{client.businessName}</div>
                    <div className="text-xs text-muted">
                      {client.tier} · Launched {client.launchDate}
                      {client.foundingPartner ? ' · $500 Founding Discount Applied' : ' · Standard Rate'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-display text-base font-bold text-ink">
                      {formatCurrency(client.setupFeeAmount)}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                        paid
                          ? 'border-status-emerald/40 bg-status-emerald/15 text-status-emerald'
                          : 'border-status-amber/40 bg-status-amber/15 text-status-amber'
                      }`}
                    >
                      {paid ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // 4. Founding Partner Spots Detail
  if (detail.kind === 'founding_spots') {
    const foundingClients = clients.filter((c) => c.foundingPartner);
    const foundingProspects = prospects.filter(
      (p) => p.foundingPartnerCandidate && p.stage !== 'Lost / Park'
    );
    const remaining = Math.max(0, FOUNDING_PARTNER_CAP - foundingUsed);

    return (
      <div className="space-y-6">
        {renderHeader(
          '2026 Founding Partner Program',
          `${foundingUsed} of ${FOUNDING_PARTNER_CAP} Founding Partner Spots Used`,
          `${remaining} spot${remaining === 1 ? '' : 's'} remaining ($500 off upfront setup: $495 Tier 1 / $995 Tier 2).`,
          { label: 'Open Sales Pipeline', module: 'pipeline' }
        )}

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {Array.from({ length: FOUNDING_PARTNER_CAP }).map((_, idx) => {
            const occupant = foundingClients[idx];
            return (
              <TiltCard3D
                key={idx}
                onClick={occupant ? () => onNavigate('clients', occupant.id) : () => onNavigate('pipeline')}
                className={`rounded-xl border p-4 ${
                  occupant
                    ? 'border-accent/50 bg-surface'
                    : 'border-dashed border-hairline bg-surface/60'
                }`}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Spot #{idx + 1}
                </div>
                {occupant ? (
                  <>
                    <div className="mt-2 font-display text-sm font-bold text-ink">
                      {occupant.businessName}
                    </div>
                    <div className="mt-1 text-xs text-accent-hi">
                      {occupant.tier} · {formatCurrency(occupant.setupFeeAmount)} setup
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-2 font-display text-sm font-bold text-muted">
                      Open Slot
                    </div>
                    <div className="mt-1 text-xs text-muted">
                      $500 setup discount available
                    </div>
                  </>
                )}
              </TiltCard3D>
            );
          })}
        </div>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-ink">
            Active Pipeline Candidates Tagged for Founding Discount ({foundingProspects.length})
          </h2>
          {foundingProspects.length === 0 ? (
            <p className="text-sm text-muted">No active prospects currently flagged as Founding Partner candidates.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {foundingProspects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onNavigate('pipeline', p.id)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-3 hover:bg-surface-hover/50 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{p.businessName}</div>
                    <div className="text-xs text-muted">
                      {p.ownerName} · {p.city} · {p.stage} · {p.targetTier}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-accent-hi inline-flex items-center gap-1">
                    Open Deal <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 5. Active Clients & Weighted Pipeline Detail
  if (detail.kind === 'clients_pipeline') {
    const openProspects = prospects.filter((p) => p.stage !== 'Lost / Park');
    return (
      <div className="space-y-6">
        {renderHeader(
          'Portfolio & Deal Flow',
          `${activeClients.length} Active Clients · ${formatCurrency(weightedPipeline)} Weighted Pipeline`,
          `Full breakdown of active retainers plus ${openProspects.length} open Southern Oregon deals weighted by pipeline stage probability.`,
          { label: 'Open Sales Pipeline', module: 'pipeline' }
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">
                Active Clients ({activeClients.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('clients')}
                className="text-xs font-semibold text-accent-hi hover:text-ink"
              >
                Manage All →
              </button>
            </div>
            <div className="divide-y divide-hairline">
              {activeClients.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onNavigate('clients', c.id)}
                  className="w-full py-3 text-left flex items-center justify-between gap-2 hover:bg-surface-hover/50 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{c.businessName}</div>
                    <div className="text-xs text-muted">
                      {c.ownerName} · {c.tier} · {c.city}
                    </div>
                  </div>
                  <span className="font-display text-sm font-bold text-accent-hi tabular-nums">
                    {formatCurrency(getMonthlyRate(c.tier))}/mo
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">
                Weighted Pipeline Deals ({openProspects.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('pipeline')}
                className="text-xs font-semibold text-accent-hi hover:text-ink"
              >
                Open Board →
              </button>
            </div>
            <div className="divide-y divide-hairline">
              {openProspects.map((p) => {
                const rawVal = calculateProspectContractValue(p);
                const weight = STAGE_WEIGHTS[p.stage];
                const weighted = Math.round(rawVal * weight);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNavigate('pipeline', p.id)}
                    className="w-full py-3 text-left flex items-center justify-between gap-2 hover:bg-surface-hover/50 px-2 rounded-lg transition-colors"
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink">{p.businessName}</div>
                      <div className="text-xs text-muted">
                        {p.stage} ({Math.round(weight * 100)}% prob) · {p.targetTier}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-display text-sm font-bold text-accent-hi">
                        {formatCurrency(weighted)}
                      </div>
                      <div className="text-[11px] text-muted">
                        of {formatCurrency(rawVal)} 6-mo value
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // 6. Goal Milestone Blueprint Detail ($2k / $5k / $10k)
  if (detail.kind === 'goal_milestone') {
    const milestone =
      roadmap.milestones.find((m) => m.id === detail.milestoneId) ?? roadmap.milestones[0];
    const tier2OnlyNeeded = Math.ceil(milestone.remainingMrr / KCG_PRICING['Tier 2'].monthlyRate);
    const tier1OnlyNeeded = Math.ceil(milestone.remainingMrr / KCG_PRICING['Tier 1'].monthlyRate);
    const estAnnual = milestone.targetMrr * 12;
    const estNetAtGoal = Math.max(0, milestone.targetMrr - settings.monthlyOverhead);
    const hotDeals = prospects.filter(
      (p) => p.stage !== 'Lost / Park' && p.stage !== 'New Prospect'
    );

    return (
      <div className="space-y-6">
        {renderHeader(
          'Milestone Blueprint',
          `${milestone.label}: ${formatCurrency(milestone.targetMrr)}/mo`,
          milestone.subtitle,
          { label: 'Work Sales Pipeline', module: 'pipeline' }
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Current Progress</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
              {milestone.progressPercent}%
            </div>
            <div className="mt-1 text-xs text-muted tabular-nums">
              {formatCurrency(roadmap.currentMrr)} of {formatCurrency(milestone.targetMrr)}
            </div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Remaining Gap</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(milestone.remainingMrr)}/mo
            </div>
            <div className="mt-1 text-xs text-muted tabular-nums">
              {tier2OnlyNeeded} Tier 2 or {tier1OnlyNeeded} Tier 1 clients
            </div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">Projected Timeline</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-status-emerald tabular-nums">
              {milestone.reached
                ? 'Achieved!'
                : `${milestone.monthsAtStretchPace}–${milestone.monthsAtMinPace} mo`}
            </div>
            <div className="mt-1 text-xs text-muted">
              At {roadmap.monthlySigningsStretch} vs {roadmap.monthlySigningsMin} signings/mo
            </div>
          </TiltCard3D>
          <TiltCard3D className="rounded-xl border border-hairline bg-surface p-5">
            <div className="text-xs text-muted">At This Milestone</div>
            <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(estAnnual)}/yr
            </div>
            <div className="mt-1 text-xs text-muted tabular-nums">
              ~{formatCurrency(estNetAtGoal)}/mo pre-tax net
            </div>
          </TiltCard3D>
        </div>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Active Pipeline Deals That Accelerate This Milestone</span>
            </h2>
          </div>
          {hotDeals.length === 0 ? (
            <p className="text-sm text-muted">
              Add new prospects or schedule walk-ins in Daily Follow-Ups to build deal momentum.
            </p>
          ) : (
            <div className="divide-y divide-hairline">
              {hotDeals.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onNavigate('pipeline', p.id)}
                  className="w-full py-3.5 text-left flex items-center justify-between gap-3 hover:bg-surface-hover/50 px-2 rounded-lg transition-colors"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{p.businessName}</div>
                    <div className="text-xs text-muted">
                      {p.ownerName} · {p.stage} · {p.city}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-display text-sm font-bold text-accent-hi">
                      +{formatCurrency(getMonthlyRate(p.targetTier))}/mo
                    </div>
                    <div className="text-[11px] text-muted">{p.targetTier}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 7. Monthly Signings Detail
  if (detail.kind === 'monthly_signings') {
    const monthPrefix = todayIso.slice(0, 7);
    const signedThisMonth = clients.filter(
      (c) => c.status !== 'Churned' && c.launchDate.slice(0, 7) === monthPrefix
    );
    const closestProspects = prospects.filter(
      (p) => p.stage !== 'Lost / Park'
    );

    return (
      <div className="space-y-6">
        {renderHeader(
          'Monthly Acquisition Pace',
          `${roadmap.signingsThisMonth} of ${roadmap.monthlySigningsMin}–${roadmap.monthlySigningsStretch} Clients Signed This Month`,
          'Hitting 2–3 new Southern Oregon partners every month is the core engine to reach $2k ASAP, $5k full-time, and $10k scale.',
          { label: 'Close Deals in Pipeline', module: 'pipeline' }
        )}

        <div className="rounded-2xl border border-hairline bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-ink">Manual Signing Counter Adjustment</div>
            <div className="text-xs text-muted">
              Auto-counted from launched clients this month: {roadmap.autoSigningsThisMonth} · Manual offset: {goalTargets.manualSigningsThisMonth}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (roadmap.signingsThisMonth <= 0) return;
                onUpdateGoalTargets({
                  manualSigningsThisMonth: goalTargets.manualSigningsThisMonth - 1,
                });
                onNotify('Adjusted monthly signing count');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-canvas text-ink hover:border-accent"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateGoalTargets({
                  manualSigningsThisMonth: goalTargets.manualSigningsThisMonth + 1,
                });
                onNotify('Logged new client signing!');
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-ink hover:bg-accent-hi"
            >
              <Plus className="h-4 w-4" />
              <span>Log Signed Client</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <Target className="h-4 w-4 text-status-emerald" />
              <span>Launched This Month ({signedThisMonth.length})</span>
            </h2>
            {signedThisMonth.length === 0 ? (
              <p className="text-xs text-muted">No clients launched yet in {monthPrefix}.</p>
            ) : (
              signedThisMonth.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onNavigate('clients', c.id)}
                  className="w-full text-left rounded-xl border border-status-emerald/35 bg-canvas p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{c.businessName}</div>
                    <div className="text-xs text-muted">Launched {c.launchDate} · {c.tier}</div>
                  </div>
                  <span className="font-display text-sm font-bold text-status-emerald tabular-nums">
                    +{formatCurrency(getMonthlyRate(c.tier))}/mo
                  </span>
                </button>
              ))
            )}
          </section>

          <section className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-accent" />
              <span>Closest Prospects to Sign Next ({closestProspects.length})</span>
            </h2>
            {closestProspects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate('pipeline', p.id)}
                className="w-full text-left rounded-xl border border-hairline bg-canvas p-3.5 hover:border-accent/50 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-ink">{p.businessName}</div>
                  <div className="text-xs text-muted">{p.ownerName} · {p.stage}</div>
                </div>
                <span className="text-xs font-semibold text-accent-hi">{p.targetTier} →</span>
              </button>
            ))}
          </section>
        </div>
      </div>
    );
  }

  // 8. Websites Portfolio / Bugs / SSL / Uptime / Single Website Detail
  if (
    detail.kind === 'websites_overview' ||
    detail.kind === 'websites_bugs' ||
    detail.kind === 'websites_ssl' ||
    detail.kind === 'websites_uptime' ||
    detail.kind === 'website_single'
  ) {
    if (detail.kind === 'website_single') {
      const site = websites.find((w) => w.id === detail.websiteId);
      if (!site) {
        return (
          <div className="space-y-4">
            {renderHeader('Live Website', 'Website Not Found', 'This site may have been removed.')}
          </div>
        );
      }
      const linkedClient = clients.find((c) => c.id === site.clientId);
      const openBugs = site.bugs.filter((b) => b.status !== 'Resolved');
      const resolvedBugs = site.bugs.filter((b) => b.status === 'Resolved');

      return (
        <div className="space-y-6">
          {renderHeader(
            `Live Website Deep-Dive · ${site.hostingProvider}`,
            site.name,
            `${site.url} · Launched ${site.launchDate} · Last checked ${site.lastCheckedAt.slice(0, 10)}`,
            linkedClient
              ? { label: `Open Client: ${linkedClient.businessName}`, module: 'clients', entityId: linkedClient.id }
              : { label: 'All Live Websites', module: 'websites' }
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <TiltCard3D className="rounded-xl border border-hairline bg-surface p-4">
              <div className="text-xs text-muted">Site Health</div>
              <div className="mt-1 font-display text-xl font-bold text-ink">{site.healthStatus}</div>
            </TiltCard3D>
            <TiltCard3D className="rounded-xl border border-hairline bg-surface p-4">
              <div className="text-xs text-muted">SSL Certificate</div>
              <div className="mt-1 font-display text-xl font-bold text-ink">{site.sslStatus}</div>
            </TiltCard3D>
            <TiltCard3D className="rounded-xl border border-hairline bg-surface p-4">
              <div className="text-xs text-muted">Uptime</div>
              <div className="mt-1 font-display text-xl font-bold text-accent-hi tabular-nums">
                {site.uptimePercent}%
              </div>
            </TiltCard3D>
            <TiltCard3D className="rounded-xl border border-hairline bg-surface p-4">
              <div className="text-xs text-muted">Open Bugs</div>
              <div className="mt-1 font-display text-xl font-bold text-status-rose tabular-nums">
                {openBugs.length}
              </div>
            </TiltCard3D>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink hover:bg-accent-hi"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Visit Live Site</span>
            </a>
            <button
              type="button"
              onClick={() => {
                onRunWebsiteCheck(site.id);
                onNotify(`Re-checked ${site.name}`);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-accent"
            >
              <RefreshCw className="h-4 w-4 text-accent" />
              <span>Run Status Check</span>
            </button>
          </div>

          <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-ink">
              Bug &amp; Issue Log ({openBugs.length} open · {resolvedBugs.length} resolved)
            </h2>
            {site.bugs.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted">
                <CheckCircle2 className="h-4 w-4 text-status-emerald" />
                <span>Clean record — no bugs logged for {site.name}.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {site.bugs.map((bug) => (
                  <div
                    key={bug.id}
                    className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase text-accent-hi">
                          {bug.severity}
                        </span>
                        <span className="text-sm font-semibold text-ink">{bug.title}</span>
                        <span className="text-xs text-muted">({bug.status})</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">{bug.description}</p>
                    </div>
                    {bug.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBugStatus(site.id, bug.id, 'Resolved');
                          onNotify(`Resolved bug on ${site.name}`);
                        }}
                        className="rounded-lg border border-status-emerald/40 bg-status-emerald/15 px-3 py-1.5 text-xs font-semibold text-status-emerald hover:bg-status-emerald/25 shrink-0"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      );
    }

    if (detail.kind === 'websites_bugs') {
      const allOpenBugs = websites.flatMap((site) =>
        site.bugs
          .filter((b) => b.status !== 'Resolved')
          .map((bug) => ({ site, bug }))
      );
      return (
        <div className="space-y-6">
          {renderHeader(
            'Bug Triage Queue',
            `${allOpenBugs.length} Open Website Bug${allOpenBugs.length === 1 ? '' : 's'}`,
            'Every open issue across your launched websites — resolve directly here to clear alerts.',
            { label: 'Back to Live Websites', module: 'websites' }
          )}

          <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
            {allOpenBugs.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-status-emerald" />
                <p className="mt-2 font-display text-sm font-bold text-ink">
                  Zero open website bugs!
                </p>
              </div>
            ) : (
              allOpenBugs.map(({ site, bug }) => (
                <div
                  key={bug.id}
                  className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Bug className="h-4 w-4 text-status-rose" />
                      <span className="text-sm font-bold text-ink">
                        {site.name}: {bug.title}
                      </span>
                      <span className="text-xs font-semibold text-status-amber">
                        {bug.severity} · {bug.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{bug.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateBugStatus(site.id, bug.id, 'Resolved');
                      onNotify(`Resolved: ${bug.title}`);
                    }}
                    className="rounded-lg border border-status-emerald/40 bg-status-emerald/15 px-3 py-2 text-xs font-semibold text-status-emerald hover:bg-status-emerald/25 shrink-0"
                  >
                    Mark Resolved
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      );
    }

    // websites_overview, websites_ssl, websites_uptime
    const sortedSites =
      detail.kind === 'websites_uptime'
        ? [...websites].sort((a, b) => a.uptimePercent - b.uptimePercent)
        : websites;

    return (
      <div className="space-y-6">
        {renderHeader(
          detail.kind === 'websites_ssl'
            ? 'HTTPS & SSL Security Audit'
            : detail.kind === 'websites_uptime'
            ? 'Portfolio Uptime & Reliability'
            : 'Live Website Portfolio',
          detail.kind === 'websites_ssl'
            ? 'SSL Certificate Status Across All Sites'
            : detail.kind === 'websites_uptime'
            ? 'Uptime Ranking & Host Health'
            : `${websites.length} Tracked Live Websites`,
          'Click any site below to open its full website deep-dive or run an instant status check.',
          { label: 'Manage Live Websites', module: 'websites' }
        )}

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          {sortedSites.map((site) => (
            <div
              key={site.id}
              className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-accent shrink-0" />
                  <span className="text-sm font-bold text-ink truncate">{site.name}</span>
                </div>
                <div className="mt-1 text-xs text-muted tabular-nums">
                  {site.url} · Host: {site.hostingProvider} · SSL: {site.sslStatus} · Uptime: {site.uptimePercent}%
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onRunWebsiteCheck(site.id);
                    onNotify(`Checked ${site.name}`);
                  }}
                  className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent"
                >
                  Run Check
                </button>
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hi"
                >
                  Open Live
                </a>
              </div>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // 9. Efficiency Score Formula & Action Plan
  if (detail.kind === 'efficiency_score') {
    const openLegalItems = complianceItems.filter((i) => !i.completed);
    return (
      <div className="space-y-6">
        {renderHeader(
          'Operational Efficiency Audit',
          `${efficiency.overallScore}% Overall Efficiency — ${efficiency.statusLabel}`,
          'Weighted live score: 30% Oregon Legal & Paperwork + 25% Website Reliability + 25% Follow-Up Execution + 20% Client Delivery.',
          { label: 'Back to Oregon Legal Checklist', module: 'efficiency' }
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {efficiency.pillars.map((p) => (
            <TiltCard3D
              key={p.id}
              onClick={() => onNavigate(p.targetModule)}
              className="rounded-xl border border-hairline bg-surface p-5"
            >
              <div className="text-xs text-muted">{p.label}</div>
              <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
                {p.score}%
              </div>
              <div className="mt-1 text-xs text-muted">{p.metricSummary}</div>
              <div className="mt-3 text-xs font-semibold text-ink">{p.nextAction}</div>
            </TiltCard3D>
          ))}
        </div>

        <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
          <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" />
            <span>Open Oregon Paperwork Items ({openLegalItems.length} left)</span>
          </h2>
          {openLegalItems.length === 0 ? (
            <p className="text-sm text-status-emerald font-semibold">
              Every Oregon legal &amp; paperwork item is complete!
            </p>
          ) : (
            <div className="space-y-2">
              {openLegalItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-hairline bg-canvas p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{item.title}</div>
                    <div className="text-xs text-muted">{item.category} · {item.guidance}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleCompliance(item.id);
                      onNotify(`Completed: ${item.title}`);
                    }}
                    className="rounded-lg border border-status-emerald/40 bg-status-emerald/15 px-3 py-1.5 text-xs font-semibold text-status-emerald hover:bg-status-emerald/25 shrink-0"
                  >
                    Mark Done
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // 10. Billing Tier or Collection Detail
  const billingClients =
    detail.kind === 'billing_tier'
      ? activeClients.filter((c) => c.tier === detail.tier)
      : activeClients;

  const billingTitle =
    detail.kind === 'billing_tier'
      ? `${detail.tier} Active Subscriptions (${formatCurrency(
          billingClients.length * getMonthlyRate(detail.tier)
        )}/mo)`
      : `Monthly Invoice Collection Status`;

  return (
    <div className="space-y-6">
      {renderHeader(
        'Billing & Retainer Drill-Down',
        billingTitle,
        'Update Paid, Pending, or Overdue settlement statuses directly from this view.',
        { label: 'Open Full Billing & Calculator', module: 'billing' }
      )}

      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 space-y-3">
        {billingClients.length === 0 ? (
          <p className="text-sm text-muted">No active clients match this tier yet.</p>
        ) : (
          billingClients.map((client) => (
            <div
              key={client.id}
              className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-bold text-ink">{client.businessName}</div>
                <div className="text-xs text-muted tabular-nums">
                  {client.ownerName} · {client.tier} · {formatCurrency(getMonthlyRate(client.tier))}/mo · Month {client.monthsPaid}
                </div>
              </div>
              <div className="inline-flex rounded-xl border border-hairline bg-surface p-1 gap-1 self-start sm:self-auto">
                {(['Paid', 'Pending', 'Overdue'] as BillingStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onSetBillingStatus(client.id, st);
                      onNotify(`${client.businessName} marked ${st}`);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      client.billingStatus === st
                        ? st === 'Paid'
                          ? 'bg-status-emerald text-white'
                          : st === 'Pending'
                          ? 'bg-status-amber text-[#061320]'
                          : 'bg-status-rose text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
