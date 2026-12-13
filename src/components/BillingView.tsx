import { useState } from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import type { BillingStatus, Client, CrmSettings, TileDetailRequest } from '../types/crm';
import {
  KCG_PRICING,
  calculateForecast,
  calculateMrr,
  calculateSetupCollectedYtd,
  formatCurrency,
  getEditUsageStatus,
  getMonthlyRate,
} from '../utils/businessLogic';
import { TiltCard3D } from './Motion3D';

interface BillingViewProps {
  clients: Client[];
  settings: CrmSettings;
  onSetBillingStatus: (clientId: string, status: BillingStatus) => void;
  onOpenTileDetail: (detail: TileDetailRequest) => void;
  onNotify: (text: string) => void;
}

const BILLING_STATUSES: BillingStatus[] = ['Paid', 'Pending', 'Overdue'];

export function BillingView({
  clients,
  settings,
  onSetBillingStatus,
  onOpenTileDetail,
  onNotify,
}: BillingViewProps) {
  const activeClients = clients.filter((c) => c.status === 'Active');
  const activeT1Count = activeClients.filter((c) => c.tier === 'Tier 1').length;
  const activeT2Count = activeClients.filter((c) => c.tier === 'Tier 2').length;

  // Path to Full-Time Calculator state (starts seeded near a realistic path)
  const [simTier1, setSimTier1] = useState<number>(() => Math.max(activeT1Count, 6));
  const [simTier2, setSimTier2] = useState<number>(() => Math.max(activeT2Count, 15));
  const [simOverhead, setSimOverhead] = useState<number>(settings.monthlyOverhead);

  const tier1Recurring = activeT1Count * KCG_PRICING['Tier 1'].monthlyRate;
  const tier2Recurring = activeT2Count * KCG_PRICING['Tier 2'].monthlyRate;
  const totalMrr = calculateMrr(clients);
  const setupCollected = calculateSetupCollectedYtd(clients);

  const paidMrr = activeClients
    .filter((c) => c.billingStatus === 'Paid')
    .reduce((sum, c) => sum + getMonthlyRate(c.tier), 0);
  const pendingOrOverdueMrr = totalMrr - paidMrr;

  const forecast = calculateForecast(simTier1, simTier2, simOverhead, settings.mrrGoal);

  const billingMonthLabel = (() => {
    const [y, m] = settings.currentBillingMonth.split('-');
    const date = new Date(Number(y) || 2026, (Number(m) || 1) - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  })();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Revenue, Billing & Forecasting
        </h1>
        <p className="mt-1 text-sm text-muted">
          Click any financial tile to expand itemized client billing · {billingMonthLabel}
        </p>
      </div>

      {/* Top 4 Financial Summary Cards — All Clickable */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'billing_tier', tier: 'Tier 1' })}
          ariaLabel="Expand Tier 1 recurring subscriptions"
          className="rounded-xl border border-hairline bg-surface p-5"
        >
          <div className="text-xs font-medium text-muted">
            Tier 1 Recurring ($149/mo)
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-ink tabular-nums">
            {formatCurrency(tier1Recurring)}
            <span className="text-xs font-normal text-muted">/mo</span>
          </div>
          <div className="mt-2 text-xs text-muted tabular-nums">
            {activeT1Count} active Pro Website client{activeT1Count === 1 ? '' : 's'}
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'billing_tier', tier: 'Tier 2' })}
          ariaLabel="Expand Tier 2 recurring subscriptions"
          className="rounded-xl border border-hairline bg-surface p-5"
        >
          <div className="text-xs font-medium text-muted">
            Tier 2 Recurring ($349/mo)
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-accent-hi tabular-nums">
            {formatCurrency(tier2Recurring)}
            <span className="text-xs font-normal text-muted">/mo</span>
          </div>
          <div className="mt-2 text-xs text-muted tabular-nums">
            {activeT2Count} active 60-Sec Lead Engine client{activeT2Count === 1 ? '' : 's'}
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'billing_collection' })}
          ariaLabel="Expand monthly invoice collection status"
          className="rounded-xl border border-hairline bg-surface p-5"
        >
          <div className="text-xs font-medium text-muted">
            {billingMonthLabel} Collection
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-status-emerald tabular-nums">
            {formatCurrency(paidMrr)}
          </div>
          <div className="mt-2 text-xs text-muted tabular-nums">
            {pendingOrOverdueMrr > 0
              ? `${formatCurrency(pendingOrOverdueMrr)} pending or overdue`
              : '100% of active MRR collected'}
          </div>
        </TiltCard3D>

        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'setup_ytd' })}
          ariaLabel="Expand total setup fees collected ledger"
          className="rounded-xl border border-hairline bg-surface p-5"
        >
          <div className="text-xs font-medium text-muted">
            Total Setup Fees Collected
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-ink tabular-nums">
            {formatCurrency(setupCollected)}
          </div>
          <div className="mt-2 text-xs text-muted tabular-nums">
            Combined upfront setup revenue
          </div>
        </TiltCard3D>
      </section>

      {/* Monthly Recurring Billing Tracker */}
      <section className="rounded-xl border border-hairline bg-surface overflow-hidden">
        <div className="border-b border-hairline px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Monthly Recurring Billing Tracker — {billingMonthLabel}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Tap Paid, Pending, or Overdue to track monthly Stripe / Square settlements
            </p>
          </div>
          <div className="text-xs font-semibold text-accent-hi tabular-nums">
            Total Billed: {formatCurrency(totalMrr)}/mo
          </div>
        </div>

        {activeClients.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            No active clients to bill yet. Convert a prospect or add a client in Active Clients.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-sidebar text-xs font-semibold text-muted">
                  <th className="py-3 px-5">Client</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-right">Monthly Rate</th>
                  <th className="py-3 px-4">Edit Overage</th>
                  <th className="py-3 px-5 text-right">Current Month Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-sm">
                {activeClients.map((client) => {
                  const rate = getMonthlyRate(client.tier);
                  const editUsage = getEditUsageStatus(client);

                  return (
                    <tr key={client.id} className="hover:bg-surface-hover/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-ink">
                          {client.businessName}
                        </div>
                        <div className="text-xs text-muted">
                          {client.ownerName} · Month {client.monthsPaid}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted">
                        {client.tier}
                        {client.foundingPartner ? ' · Founding' : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-ink tabular-nums">
                        {formatCurrency(rate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {editUsage.isOverCap ? (
                          <span className="font-semibold text-accent-hi">
                            +{editUsage.overageCount} overage ($75/hr)
                          </span>
                        ) : (
                          <span className="text-muted tabular-nums">
                            {editUsage.used}/{editUsage.cap} included
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div
                          role="group"
                          aria-label={`Billing status for ${client.businessName}`}
                          className="inline-flex rounded-xl border border-hairline bg-canvas p-1 gap-1"
                        >
                          {BILLING_STATUSES.map((st) => {
                            const active = client.billingStatus === st;
                            const activeClass =
                              st === 'Paid'
                                ? 'bg-status-emerald text-white'
                                : st === 'Pending'
                                  ? 'bg-status-amber text-[#061320]'
                                  : 'bg-status-rose text-white';

                            return (
                              <button
                                key={st}
                                type="button"
                                aria-pressed={active}
                                onClick={() => {
                                  onSetBillingStatus(client.id, st);
                                  onNotify(`${client.businessName} marked ${st}`);
                                }}
                                className={`rounded-lg px-2.5 py-1.5 min-h-[34px] text-xs font-bold transition-colors whitespace-nowrap ${
                                  active
                                    ? activeClass
                                    : 'text-muted hover:text-ink'
                                }`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Interactive "Path to Full-Time" Calculator */}
      <section
        aria-label="Path to Full-Time Calculator"
        className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-accent-hi">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Interactive &ldquo;Path to Full-Time&rdquo; Calculator
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Model your ideal mix of Tier 1 ($149/mo) and Tier 2 ($349/mo) clients against monthly software overhead
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSimTier1(activeT1Count);
              setSimTier2(activeT2Count);
              setSimOverhead(settings.monthlyOverhead);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3.5 py-2 min-h-[40px] text-xs font-semibold text-muted hover:text-ink hover:border-accent/50 transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Sync to Actuals</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sliders Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="slider-tier1" className="font-medium text-ink">
                  # of Tier 1 Clients ($149/mo)
                </label>
                <span className="font-display font-bold text-ink tabular-nums">
                  {simTier1} clients · {formatCurrency(forecast.tier1Mrr)}/mo
                </span>
              </div>
              <input
                id="slider-tier1"
                type="range"
                min={0}
                max={40}
                step={1}
                value={simTier1}
                onChange={(e) => setSimTier1(Number(e.target.value))}
                className="w-full accent-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="slider-tier2" className="font-medium text-ink">
                  # of Tier 2 Clients ($349/mo)
                </label>
                <span className="font-display font-bold text-accent-hi tabular-nums">
                  {simTier2} clients · {formatCurrency(forecast.tier2Mrr)}/mo
                </span>
              </div>
              <input
                id="slider-tier2"
                type="range"
                min={0}
                max={30}
                step={1}
                value={simTier2}
                onChange={(e) => setSimTier2(Number(e.target.value))}
                className="w-full accent-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="slider-overhead" className="font-medium text-ink">
                  Monthly Software / SMS Overhead
                </label>
                <span className="font-display font-bold text-muted tabular-nums">
                  {formatCurrency(simOverhead)}/mo
                </span>
              </div>
              <input
                id="slider-overhead"
                type="range"
                min={0}
                max={1500}
                step={25}
                value={simOverhead}
                onChange={(e) => setSimOverhead(Number(e.target.value))}
                className="w-full accent-slider"
              />
            </div>
          </div>

          {/* Live Projection Output */}
          <div className="lg:col-span-6 rounded-xl border border-hairline bg-canvas p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-muted">Gross MRR</div>
                <div
                  data-testid="forecast-gross-mrr"
                  className="mt-1 font-display text-2xl font-bold text-accent-hi tabular-nums"
                >
                  {formatCurrency(forecast.grossMrr)}
                </div>
                <div className="mt-0.5 text-[11px] text-muted tabular-nums">
                  {forecast.totalClients} total clients
                </div>
              </div>

              <div>
                <div className="text-xs text-muted">Net Monthly Profit</div>
                <div
                  data-testid="forecast-net-profit"
                  className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                    forecast.netMonthlyProfit >= 0 ? 'text-status-emerald' : 'text-status-rose'
                  }`}
                >
                  {formatCurrency(forecast.netMonthlyProfit)}
                </div>
                <div className="mt-0.5 text-[11px] text-muted tabular-nums">
                  {forecast.grossMrr > 0
                    ? `${Math.round((forecast.netMonthlyProfit / forecast.grossMrr) * 100)}% net margin`
                    : '0% net margin'}
                </div>
              </div>

              <div>
                <div className="text-xs text-muted">Annualized Run Rate</div>
                <div
                  data-testid="forecast-arr"
                  className="mt-1 font-display text-2xl font-bold text-ink tabular-nums"
                >
                  {formatCurrency(forecast.annualizedRunRate)}
                </div>
                <div className="mt-0.5 text-[11px] text-muted tabular-nums">
                  Net: {formatCurrency(forecast.annualizedNetProfit)}/yr
                </div>
              </div>
            </div>

            {/* Goal Comparison Bar */}
            <div className="pt-4 border-t border-hairline space-y-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="text-muted">
                  Simulated vs. Full-Time Goal ({formatCurrency(settings.mrrGoal)}/mo)
                </span>
                <span className="font-bold text-accent-hi">
                  {forecast.goalProgressPercent}%
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-surface overflow-hidden">
                <svg
                  viewBox="0 0 100 12"
                  preserveAspectRatio="none"
                  className="h-full w-full block"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="copperForecastGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="var(--accent)" />
                      <stop offset="100%" stopColor="var(--accent-hi)" />
                    </linearGradient>
                  </defs>
                  <rect
                    x="0"
                    y="0"
                    width={forecast.goalProgressPercent}
                    height="12"
                    rx="6"
                    fill="url(#copperForecastGrad)"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
