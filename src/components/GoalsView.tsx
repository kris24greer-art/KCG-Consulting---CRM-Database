import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  Settings2,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import type { Client, GoalTargets, NavModule, TileDetailRequest } from '../types/crm';
import {
  calculateGoalRoadmap,
  formatCurrency,
  KCG_PRICING,
} from '../utils/businessLogic';
import { ModalLayover3D, TiltCard3D } from './Motion3D';

interface GoalsViewProps {
  clients: Client[];
  goalTargets: GoalTargets;
  onUpdateGoalTargets: (updates: Partial<GoalTargets>) => void;
  onNavigate: (module: NavModule) => void;
  onOpenTileDetail: (detail: TileDetailRequest) => void;
  onNotify: (msg: string) => void;
}

export function GoalsView({
  clients,
  goalTargets,
  onUpdateGoalTargets,
  onNavigate,
  onOpenTileDetail,
  onNotify,
}: GoalsViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const roadmap = useMemo(
    () => calculateGoalRoadmap(clients, goalTargets, todayIso),
    [clients, goalTargets, todayIso]
  );

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [draft, setDraft] = useState<GoalTargets>(goalTargets);

  const openEditModal = () => {
    setDraft(goalTargets);
    setEditModalOpen(true);
  };

  const handleSaveTargets = () => {
    onUpdateGoalTargets({
      phase1Mrr: Math.max(500, Number(draft.phase1Mrr) || 2000),
      phase1TargetDate: draft.phase1TargetDate || goalTargets.phase1TargetDate,
      phase2Mrr: Math.max(1000, Number(draft.phase2Mrr) || 5000),
      phase3Mrr: Math.max(2000, Number(draft.phase3Mrr) || 10000),
      monthlySigningsMin: Math.max(1, Number(draft.monthlySigningsMin) || 2),
      monthlySigningsStretch: Math.max(
        Math.max(1, Number(draft.monthlySigningsMin) || 2),
        Number(draft.monthlySigningsStretch) || 3
      ),
      focusMantra: draft.focusMantra.trim() || goalTargets.focusMantra,
    });
    setEditModalOpen(false);
    onNotify('Updated agency revenue & signing goals');
  };

  const adjustManualSignings = (delta: number) => {
    const nextTotal = roadmap.signingsThisMonth + delta;
    if (nextTotal < 0) return;
    onUpdateGoalTargets({
      manualSigningsThisMonth: goalTargets.manualSigningsThisMonth + delta,
    });
  };

  const phase1 = roadmap.milestones[0];
  const tier2NeededForPhase1 = Math.ceil(
    phase1.remainingMrr / KCG_PRICING['Tier 2'].monthlyRate
  );

  // SVG chart dimensions for 12-month projection
  const chartW = 640;
  const chartH = 220;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 32;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxChartY = Math.max(
    goalTargets.phase3Mrr * 1.08,
    roadmap.projectionPoints[roadmap.projectionPoints.length - 1]?.mrrAtStretchPace || 10000
  );

  const xPos = (idx: number) =>
    padL + (idx / Math.max(1, roadmap.projectionPoints.length - 1)) * plotW;
  const yPos = (val: number) => padT + plotH - (Math.min(val, maxChartY) / maxChartY) * plotH;

  const minPath = roadmap.projectionPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(pt.mrrAtMinPace).toFixed(1)}`)
    .join(' ');
  const stretchPath = roadmap.projectionPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(pt.mrrAtStretchPace).toFixed(1)}`)
    .join(' ');
  const stretchArea = `${stretchPath} L ${xPos(roadmap.projectionPoints.length - 1).toFixed(1)} ${(
    padT + plotH
  ).toFixed(1)} L ${padL.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Full-Time Goals &amp; Roadmap
          </h1>
          <p className="mt-1 text-sm text-muted">
            {goalTargets.focusMantra}
          </p>
        </div>
        <button
          type="button"
          onClick={openEditModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5 min-h-[44px] text-sm font-semibold text-ink hover:border-accent/50 hover:text-accent-hi transition-colors whitespace-nowrap shrink-0"
        >
          <Settings2 className="h-4 w-4 text-accent" />
          <span>Edit Goals</span>
        </button>
      </div>

      {/* ASAP $2,000/mo Sprint Hero + Monthly Signing Pace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <TiltCard3D
            glowAccent
            onClick={() => onOpenTileDetail({ kind: 'goal_milestone', milestoneId: 'phase1' })}
            ariaLabel="Expand Phase 1 ASAP Sprint Target blueprint"
            className="rounded-2xl border border-accent/40 bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-hi">
                  <Flame className="h-3.5 w-3.5 text-accent" />
                  <span>ASAP Sprint Target</span>
                </div>
                <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-ink tabular-nums">
                  {formatCurrency(roadmap.currentMrr)}
                  <span className="text-base font-normal text-muted">
                    {' '}/ {formatCurrency(phase1.targetMrr)} per month
                  </span>
                </h2>
              </div>
              <div className="rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-right tabular-nums">
                <div className="text-[11px] font-medium text-muted">Sprint Target Date</div>
                <div className="text-sm font-bold text-ink flex items-center justify-end gap-1.5 mt-0.5">
                  <CalendarClock className="h-3.5 w-3.5 text-accent" />
                  <span>
                    {roadmap.daysUntilPhase1Target >= 0
                      ? `${roadmap.daysUntilPhase1Target}d left`
                      : 'Sprint date reached'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs mb-2 tabular-nums">
                <span className="font-medium text-muted">
                  {phase1.reached
                    ? 'Phase 1 $2,000/mo target achieved — push to $5,000/mo!'
                    : `${formatCurrency(phase1.remainingMrr)}/mo remaining (~${tier2NeededForPhase1} more Tier 2 clients)`}
                </span>
                <span className="font-display font-bold text-accent-hi">
                  {phase1.progressPercent}%
                </span>
              </div>
              <div className="h-4 w-full rounded-full bg-canvas border border-hairline overflow-hidden p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(phase1.progressPercent, roadmap.currentMrr > 0 ? 4 : 0)}%` }}
                  transition={{ type: 'spring', stiffness: 110, damping: 20 }}
                  className="h-full rounded-full bg-gradient-to-r from-accent to-accent-hi"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-muted tabular-nums">
                Current avg partner value: <strong className="text-ink">{formatCurrency(roadmap.avgClientMrr)}/mo</strong> ({roadmap.activeClientCount} active)
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('pipeline');
                }}
                className="inline-flex items-center gap-1 font-semibold text-accent-hi hover:text-ink transition-colors"
              >
                <span>Close next partner in Pipeline</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </TiltCard3D>
        </div>

        {/* Monthly Client Signings Goal (2-3/month) */}
        <div className="lg:col-span-5">
          <TiltCard3D
            onClick={() => onOpenTileDetail({ kind: 'monthly_signings' })}
            ariaLabel="Expand Monthly Client Signing Goal details"
            className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Monthly Client Signing Goal
                </div>
                <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                  <span className="font-display text-3xl font-bold text-ink">
                    {roadmap.signingsThisMonth}
                  </span>
                  <span className="text-sm text-muted">
                    of {roadmap.monthlySigningsMin}–{roadmap.monthlySigningsStretch} new clients
                  </span>
                </div>
              </div>
              <span
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                  roadmap.stretchSigningReached
                    ? 'border-status-emerald/40 bg-status-emerald/15 text-status-emerald'
                    : roadmap.minSigningReached
                    ? 'border-accent/40 bg-accent/15 text-accent-hi'
                    : 'border-status-amber/40 bg-status-amber/15 text-status-amber'
                }`}
              >
                {roadmap.stretchSigningReached
                  ? 'Stretch Hit'
                  : roadmap.minSigningReached
                  ? 'Min Target Hit'
                  : `${roadmap.monthlySigningsMin - roadmap.signingsThisMonth} more to hit min`}
              </span>
            </div>

            {/* Slot Visuals for 1..Stretch */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {Array.from({ length: Math.max(3, roadmap.monthlySigningsStretch) })
                .slice(0, 3)
                .map((_, idx) => {
                  const slotNum = idx + 1;
                  const filled = roadmap.signingsThisMonth >= slotNum;
                  const isStretchSlot = slotNum > roadmap.monthlySigningsMin;
                  return (
                    <div
                      key={slotNum}
                      className={`rounded-xl border p-3 text-center transition-colors ${
                        filled
                          ? 'border-status-emerald/45 bg-status-emerald/15'
                          : 'border-hairline bg-canvas'
                      }`}
                    >
                      <div className="flex items-center justify-center">
                        {filled ? (
                          <CheckCircle2 className="h-5 w-5 text-status-emerald" />
                        ) : (
                          <Target className="h-5 w-5 text-muted" />
                        )}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-ink">
                        Client #{slotNum}
                      </div>
                      <div className="text-[11px] text-muted">
                        {isStretchSlot ? 'Stretch' : 'Core Goal'}
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-xs text-muted">
              <span className="tabular-nums">
                Auto-counted this month: <strong className="text-ink">{roadmap.autoSigningsThisMonth}</strong>
              </span>
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => adjustManualSignings(-1)}
                  aria-label="Decrease monthly signing count"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink hover:border-accent/50 transition-colors"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustManualSignings(1)}
                  aria-label="Log a signed client this month"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-2.5 text-xs font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log Signing</span>
                </button>
              </div>
            </div>
          </TiltCard3D>
        </div>
      </div>

      {/* 3-Phase Revenue Staircase ($2k -> $5k -> $10k) — Click Any Milestone to Expand */}
      <section aria-label="Recurring Income Staircase">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink">
            Recurring Revenue Staircase
          </h2>
          <span className="text-xs text-muted tabular-nums">
            Click any milestone for exact client blueprint
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roadmap.milestones.map((m, idx) => (
            <TiltCard3D
              key={m.id}
              glowAccent={idx === 0}
              onClick={() => onOpenTileDetail({ kind: 'goal_milestone', milestoneId: m.id })}
              ariaLabel={`Expand ${m.label} milestone blueprint`}
              className={`rounded-2xl border p-5 ${
                m.reached
                  ? 'border-status-emerald/45 bg-surface'
                  : idx === 0
                  ? 'border-accent/40 bg-surface'
                  : 'border-hairline bg-surface'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-accent-hi">
                    {m.label}
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
                    {formatCurrency(m.targetMrr)}
                    <span className="text-xs font-normal text-muted">/mo</span>
                  </div>
                </div>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    m.reached
                      ? 'border-status-emerald/40 bg-status-emerald/15 text-status-emerald'
                      : 'border-hairline bg-canvas text-accent'
                  }`}
                >
                  {m.reached ? <Trophy className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                </div>
              </div>

              <p className="mt-2 text-xs text-muted leading-relaxed">{m.subtitle}</p>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                  <span className="text-muted">
                    {m.reached ? 'Milestone unlocked' : `${formatCurrency(m.remainingMrr)} left`}
                  </span>
                  <span className="font-semibold text-ink">{m.progressPercent}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      m.reached
                        ? 'bg-status-emerald'
                        : 'bg-gradient-to-r from-accent to-accent-hi'
                    }`}
                    style={{ width: `${Math.max(m.progressPercent, roadmap.currentMrr > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-hairline/70 grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div>
                  <div className="text-muted">At {roadmap.monthlySigningsMin}/mo pace</div>
                  <div className="mt-0.5 font-semibold text-ink">
                    {m.reached ? 'Achieved' : `~${m.monthsAtMinPace} mo`}
                  </div>
                </div>
                <div>
                  <div className="text-muted">At {roadmap.monthlySigningsStretch}/mo pace</div>
                  <div className="mt-0.5 font-semibold text-accent-hi">
                    {m.reached ? 'Achieved' : `~${m.monthsAtStretchPace} mo`}
                  </div>
                </div>
              </div>
            </TiltCard3D>
          ))}
        </div>
      </section>

      {/* 12-Month Growth Trajectory Chart */}
      <section className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              12-Month Recurring Income Trajectory
            </h2>
            <p className="text-xs text-muted">
              Compounding MRR assuming {formatCurrency(roadmap.avgClientMrr)}/mo average partner value with zero churn
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-accent-hi font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" />
              {roadmap.monthlySigningsStretch} clients/mo
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-status-emerald" />
              {roadmap.monthlySigningsMin} clients/mo
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[500px] h-auto"
            role="img"
            aria-label="12-month recurring revenue projection chart"
          >
            <defs>
              <linearGradient id="kcgStretchFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Milestone reference lines: $2k, $5k, $10k */}
            {[goalTargets.phase1Mrr, goalTargets.phase2Mrr, goalTargets.phase3Mrr].map((lvl) => {
              const y = yPos(lvl);
              return (
                <g key={lvl}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--text-muted)"
                    fontSize="10"
                    className="tabular-nums"
                  >
                    ${(lvl / 1000).toFixed(lvl % 1000 === 0 ? 0 : 1)}k
                  </text>
                </g>
              );
            })}

            {/* Stretch area & curves */}
            <path d={stretchArea} fill="url(#kcgStretchFill)" />
            <path
              d={minPath}
              fill="none"
              stroke="var(--status-emerald)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d={stretchPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* X-axis ticks every 2 months */}
            {roadmap.projectionPoints.map((pt, i) => {
              if (i % 2 !== 0) return null;
              return (
                <g key={pt.monthOffset}>
                  <circle
                    cx={xPos(i)}
                    cy={yPos(pt.mrrAtStretchPace)}
                    r="3.2"
                    fill="var(--accent-hi)"
                  />
                  <text
                    x={xPos(i)}
                    y={chartH - 10}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="10"
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Edit Goals 3D Modal Layover */}
      <ModalLayover3D
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        ariaLabel="Edit Revenue and Signing Goals"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Customize Full-Time Goals
            </h2>
            <p className="text-xs text-muted">
              Adjust your 3-stage MRR ladder and monthly client signing cadence
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditModalOpen(false)}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Phase 1 ASAP ($/mo)</span>
              <input
                type="number"
                min={500}
                step={250}
                value={draft.phase1Mrr}
                onChange={(e) => setDraft({ ...draft, phase1Mrr: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Phase 2 Full-Time ($/mo)</span>
              <input
                type="number"
                min={1000}
                step={500}
                value={draft.phase2Mrr}
                onChange={(e) => setDraft({ ...draft, phase2Mrr: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Phase 3 Scale ($/mo)</span>
              <input
                type="number"
                min={2000}
                step={500}
                value={draft.phase3Mrr}
                onChange={(e) => setDraft({ ...draft, phase3Mrr: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Phase 1 Target Date</span>
              <input
                type="date"
                value={draft.phase1TargetDate}
                onChange={(e) => setDraft({ ...draft, phase1TargetDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Min Signings / Mo</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.monthlySigningsMin}
                onChange={(e) =>
                  setDraft({ ...draft, monthlySigningsMin: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Stretch Signings / Mo</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.monthlySigningsStretch}
                onChange={(e) =>
                  setDraft({ ...draft, monthlySigningsStretch: Number(e.target.value) })
                }
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-muted">Daily Focus Mantra</span>
            <input
              type="text"
              value={draft.focusMantra}
              onChange={(e) => setDraft({ ...draft, focusMantra: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setEditModalOpen(false)}
            className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveTargets}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
          >
            Save Goals
          </button>
        </div>
      </ModalLayover3D>
    </div>
  );
}
