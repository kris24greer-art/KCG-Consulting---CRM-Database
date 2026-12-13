import type {
  ActionQueueItem,
  City,
  Client,
  ComplianceItem,
  CrmSettings,
  CrmState,
  FollowUpTask,
  GoalTargets,
  Industry,
  NotificationItem,
  OnboardingChecklist,
  PipelineStage,
  Prospect,
  Tier,
  TrackedWebsite,
} from '../types/crm';

export const KCG_PRICING = {
  'Tier 1': {
    label: 'Pro Website & Care',
    standardSetup: 995,
    foundingSetup: 495,
    monthlyRate: 149,
    includedEdits: 2,
  },
  'Tier 2': {
    label: 'Website + 60-Sec Lead Engine',
    standardSetup: 1495,
    foundingSetup: 995,
    monthlyRate: 349,
    includedEdits: 4,
  },
} as const;

export const FOUNDING_PARTNER_DISCOUNT = 500;
export const FOUNDING_PARTNER_CAP = 5;
export const INITIAL_COMMITMENT_MONTHS = 6;
export const AUTO_OWNERSHIP_MONTHS = 24;
export const STATIC_CODE_BUYOUT_PRICE = 1750;
export const EDIT_OVERAGE_HOURLY_RATE = 75;

export const PIPELINE_STAGES: PipelineStage[] = [
  'New Prospect',
  'Contacted',
  'Live 60-Sec Demo Sent',
  'Proposal / Agreement Sent',
  'Closed Won (Onboarding)',
  'Lost / Park',
];

export const INDUSTRIES: Industry[] = [
  'Auto & Detailing',
  'Trades & Contractors',
  'Salons, Clinics & Wellness',
  'Insurance & Offices',
  'Local Retail / Other',
];

export const CITIES: City[] = [
  'Central Point',
  'Medford',
  'Grants Pass',
  'Ashland',
  'Other',
];

export const STAGE_WEIGHTS: Record<PipelineStage, number> = {
  'New Prospect': 0.15,
  Contacted: 0.25,
  'Live 60-Sec Demo Sent': 0.45,
  'Proposal / Agreement Sent': 0.75,
  'Closed Won (Onboarding)': 1.0,
  'Lost / Park': 0,
};

export interface ChecklistFieldMeta {
  key: keyof OnboardingChecklist;
  label: string;
  tier2Only: boolean;
}

export const CHECKLIST_ITEMS: ChecklistFieldMeta[] = [
  { key: 'agreementSigned', label: 'Agreement Signed', tier2Only: false },
  {
    key: 'exitSummaryInitialed',
    label: 'Plain-English Exit Summary Initialed',
    tier2Only: false,
  },
  { key: 'setupFeePaid', label: 'Setup Fee Paid', tier2Only: false },
  { key: 'domainAccessConfirmed', label: 'Domain Access Confirmed', tier2Only: false },
  { key: 'logoAndPhotosReceived', label: 'Logo & Photos Received', tier2Only: false },
  {
    key: 'googleBusinessProfileLinked',
    label: 'Google Business Profile Linked',
    tier2Only: false,
  },
  { key: 'einCollected', label: 'EIN Collected', tier2Only: true },
  { key: 'a2pSubmitted', label: 'A2P 10DLC Submitted', tier2Only: true },
  { key: 'a2pApproved', label: 'A2P Approved', tier2Only: true },
  {
    key: 'localSmsNumberLive',
    label: 'Local (541) SMS Number Live',
    tier2Only: true,
  },
  {
    key: 'missedCallTestPassed',
    label: '60-Sec Missed-Call Test Passed',
    tier2Only: true,
  },
  {
    key: 'foundingGoogleReviewCollected',
    label: 'Founding Google Review Collected',
    tier2Only: true,
  },
];

export function createEmptyChecklist(): OnboardingChecklist {
  return {
    agreementSigned: false,
    exitSummaryInitialed: false,
    setupFeePaid: false,
    domainAccessConfirmed: false,
    logoAndPhotosReceived: false,
    googleBusinessProfileLinked: false,
    einCollected: false,
    a2pSubmitted: false,
    a2pApproved: false,
    localSmsNumberLive: false,
    missedCallTestPassed: false,
    foundingGoogleReviewCollected: false,
  };
}

export function getSetupFee(tier: Tier, foundingPartner: boolean): number {
  const cfg = KCG_PRICING[tier];
  return foundingPartner ? cfg.foundingSetup : cfg.standardSetup;
}

export function getMonthlyRate(tier: Tier): number {
  return KCG_PRICING[tier].monthlyRate;
}

export function getIncludedEdits(tier: Tier): number {
  return KCG_PRICING[tier].includedEdits;
}

export function calculateMrr(clients: Client[]): number {
  return clients
    .filter((c) => c.status === 'Active')
    .reduce((sum, c) => sum + getMonthlyRate(c.tier), 0);
}

export function calculateNetProfit(mrr: number, monthlyOverhead: number): number {
  return mrr - monthlyOverhead;
}

export function calculateSetupCollectedYtd(clients: Client[]): number {
  return clients
    .filter((c) => c.setupFeePaid || c.checklist.setupFeePaid)
    .reduce((sum, c) => sum + c.setupFeeAmount, 0);
}

export function countFoundingPartnersUsed(clients: Client[]): number {
  return clients.filter((c) => c.foundingPartner).length;
}

/**
 * Open deal value = 6-month initial commitment recurring + setup fee.
 * Weighted pipeline sums each open prospect's deal value × stage probability.
 */
export function calculateProspectContractValue(prospect: Prospect): number {
  const setup = getSetupFee(prospect.targetTier, prospect.foundingPartnerCandidate);
  const sixMonthMrr = getMonthlyRate(prospect.targetTier) * INITIAL_COMMITMENT_MONTHS;
  return setup + sixMonthMrr;
}

export function calculateWeightedPipelineValue(prospects: Prospect[]): number {
  return Math.round(
    prospects
      .filter((p) => p.stage !== 'Lost / Park')
      .reduce(
        (sum, p) => sum + calculateProspectContractValue(p) * STAGE_WEIGHTS[p.stage],
        0
      )
  );
}

export interface OwnershipStatus {
  commitmentMonth: number; // clamped 0..6
  commitmentComplete: boolean;
  ownershipMonth: number; // clamped 0..24
  autoOwned: boolean;
  buyoutEligible: boolean;
  summaryLabel: string;
}

export function getClientOwnershipStatus(client: Client): OwnershipStatus {
  const months = Math.max(0, client.monthsPaid);
  const commitmentMonth = Math.min(months, INITIAL_COMMITMENT_MONTHS);
  const commitmentComplete = months >= INITIAL_COMMITMENT_MONTHS;
  const ownershipMonth = Math.min(months, AUTO_OWNERSHIP_MONTHS);
  const autoOwned = months >= AUTO_OWNERSHIP_MONTHS || client.buyoutCompleted;
  const buyoutEligible = commitmentComplete && !autoOwned;

  let summaryLabel = `In 6-Mo Commitment (Month ${commitmentMonth}/6)`;
  if (client.buyoutCompleted) {
    summaryLabel = 'Code Ownership Transferred (Buyout Complete)';
  } else if (months >= AUTO_OWNERSHIP_MONTHS) {
    summaryLabel = 'Automatic Static Code Ownership Earned (24+ Mo)';
  } else if (commitmentComplete) {
    summaryLabel = `Month-to-Month · $${STATIC_CODE_BUYOUT_PRICE.toLocaleString()} Buyout Eligible`;
  }

  return {
    commitmentMonth,
    commitmentComplete,
    ownershipMonth,
    autoOwned,
    buyoutEligible,
    summaryLabel,
  };
}

export interface EditUsageStatus {
  used: number;
  cap: number;
  overageCount: number;
  isOverCap: boolean;
  warningLabel: string | null;
}

export function getEditUsageStatus(client: Client): EditUsageStatus {
  const used = client.monthlyEdits.length;
  const cap = getIncludedEdits(client.tier);
  const overageCount = Math.max(0, used - cap);
  const isOverCap = used > cap;
  return {
    used,
    cap,
    overageCount,
    isOverCap,
    warningLabel: isOverCap ? `Overage — Bill $${EDIT_OVERAGE_HOURLY_RATE}/hr` : null,
  };
}

export function getChecklistProgress(client: Client): {
  completed: number;
  total: number;
  percent: number;
} {
  const applicable = CHECKLIST_ITEMS.filter(
    (item) => !item.tier2Only || client.tier === 'Tier 2'
  );
  const completed = applicable.filter((item) => client.checklist[item.key]).length;
  const total = applicable.length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function daysBetweenIsoDates(fromDateStr: string, toDateStr: string): number {
  const from = new Date(fromDateStr.slice(0, 10) + 'T00:00:00Z');
  const to = new Date(toDateStr.slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function buildActionQueue(
  prospects: Prospect[],
  clients: Client[],
  settings: CrmSettings,
  todayIso: string
): ActionQueueItem[] {
  const items: ActionQueueItem[] = [];
  const todayStr = todayIso.slice(0, 10);

  // (a) Prospects with overdue follow-up dates
  for (const prospect of prospects) {
    if (
      prospect.stage === 'Lost / Park' ||
      prospect.stage === 'Closed Won (Onboarding)' ||
      !prospect.nextFollowUpDate
    ) {
      continue;
    }
    const overdueDays = daysBetweenIsoDates(prospect.nextFollowUpDate, todayStr);
    if (overdueDays >= 0) {
      items.push({
        id: `followup-${prospect.id}`,
        type: 'overdue_followup',
        severity: overdueDays > 0 ? 'rose' : 'amber',
        title: `Follow up with ${prospect.businessName}`,
        subtitle: `${prospect.ownerName} · ${prospect.stage} · ${
          overdueDays === 0
            ? 'Due today'
            : `${overdueDays} day${overdueDays === 1 ? '' : 's'} overdue`
        }`,
        targetModule: 'pipeline',
        entityId: prospect.id,
        badgeLabel: overdueDays === 0 ? 'Due Today' : 'Overdue Follow-Up',
      });
    }
  }

  // (b) Tier 2 clients waiting on A2P 10DLC approval
  for (const client of clients) {
    if (
      client.status === 'Active' &&
      client.tier === 'Tier 2' &&
      !client.checklist.a2pApproved
    ) {
      items.push({
        id: `a2p-${client.id}`,
        type: 'a2p_waiting',
        severity: 'amber',
        title: `${client.businessName} — A2P 10DLC Approval`,
        subtitle: client.checklist.a2pSubmitted
          ? 'Campaign submitted — awaiting carrier approval to launch (541) SMS'
          : 'Tier 2 onboarding — collect EIN and submit A2P 10DLC registration',
        targetModule: 'clients',
        entityId: client.id,
        badgeLabel: 'A2P Waiting',
      });
    }
  }

  // (c) Clients approaching Month 6 commitment end (Month 5 or Month 6)
  for (const client of clients) {
    if (
      client.status === 'Active' &&
      client.monthsPaid >= 5 &&
      client.monthsPaid <= 6 &&
      !client.buyoutCompleted
    ) {
      items.push({
        id: `commit-${client.id}`,
        type: 'commitment_ending',
        severity: 'copper',
        title: `${client.businessName} — Month ${client.monthsPaid}/6 Commitment`,
        subtitle:
          client.monthsPaid === 6
            ? 'Final month of initial commitment — confirm month-to-month transition & recap value'
            : 'Approaching Month 6 milestone — send ROI recap to lock in long-term retention',
        targetModule: 'clients',
        entityId: client.id,
        badgeLabel: `Month ${client.monthsPaid} / 6`,
      });
    }
  }

  // (d) Weekly Backup Reminder (7+ days since last backup or never backed up)
  const daysSinceBackup = settings.lastBackupDate
    ? daysBetweenIsoDates(settings.lastBackupDate, todayStr)
    : 999;
  if (daysSinceBackup >= 7) {
    items.push({
      id: 'backup-weekly-reminder',
      type: 'backup_reminder',
      severity: 'amber',
      title: 'Weekly JSON Backup Due',
      subtitle: settings.lastBackupDate
        ? `Last exported ${daysSinceBackup} days ago — save a fresh .json copy to Google Drive (05 - Backups)`
        : 'No backup exported yet — download your first .json backup to Google Drive',
      targetModule: 'settings',
      badgeLabel: 'Backup Reminder',
    });
  }

  return items;
}

export interface PitchTemplates {
  walkInOpener: string;
  coldTextEmail: string;
  postDemoFollowUp: string;
  objections: {
    question: string;
    answer: string;
  }[];
}

export function generatePersonalizedPitch(prospect: Prospect): PitchTemplates {
  const owner = prospect.ownerName.trim() || 'there';
  const business = prospect.businessName.trim() || 'your business';
  const city = prospect.city === 'Other' ? 'Southern Oregon' : prospect.city;
  const tierLine =
    prospect.targetTier === 'Tier 2'
      ? 'a mobile-first website plus our 60-second missed-call text-back and automated Google review engine ($349/mo)'
      : 'a clean, fast mobile-first website with ongoing updates and hosting handled for you ($149/mo)';
  const setupLine = prospect.foundingPartnerCandidate
    ? `I still have one of my 5 Founding Partner spots open, which knocks $500 off the upfront setup (${
        prospect.targetTier === 'Tier 2' ? '$995 instead of $1,495' : '$495 instead of $995'
      }).`
    : `Standard setup is ${
        prospect.targetTier === 'Tier 2' ? '$1,495' : '$995'
      } with everything launched in under two weeks.`;

  return {
    walkInOpener: `Hey ${owner}, I'm Kris with KCG Consulting right here in Central Point. I noticed ${business} while looking at local ${prospect.industry.toLowerCase()} businesses in ${city}. Quick question — when you're busy with a customer and miss a call, do you have a system that texts them back within 60 seconds so they don't call the next shop on Google? I built a quick live demo showing how it works — mind if I text it to you?`,
    coldTextEmail: `Hi ${owner} — Kris Greer here with KCG Consulting (Central Point). I'm helping ${city} small businesses capture missed calls and modernize their web presence without agency bloat.\n\nFor ${business}, I'd set you up with ${tierLine}. ${setupLine}\n\nWant me to send over a 60-second live demo link you can test right from your phone?`,
    postDemoFollowUp: `Hey ${owner}, hope your week at ${business} is going great! Just checking in on the live demo I sent over. If you want to lock in ${
      prospect.foundingPartnerCandidate
        ? 'the $500 Founding Partner discount before those 5 local spots fill up'
        : 'a launch slot for this month'
    }, I can send the simple 1-page agreement and Plain-English Exit Summary today. Any questions I can clear up?`,
    objections: [
      {
        question: '"I already have a site"',
        answer: `Totally fair, ${owner}. Most ${city} owners I talk to have a site, too — the leak is usually speed on mobile or missed calls going to voicemail when you're with a customer. We can either modernize ${business}'s site cleanly or plug in our 60-second missed-call text-back and Google review flow so every local call turns into a booked job.`,
      },
      {
        question: '"Why monthly?"',
        answer: `Instead of charging $4,000+ upfront and disappearing when something breaks, our monthly care covers fast hosting, security, domain management, ${
          prospect.targetTier === 'Tier 2'
            ? '4 monthly site edits, local (541) SMS automation, and automated review requests'
            : 'and 2 monthly site edits'
        } — so ${business} always stays fresh and you have a local Central Point partner one text away.`,
      },
      {
        question: '"Do I own my site?"',
        answer: `100% transparent — we include a Plain-English Exit Summary right on page one. You always own your domain, logo, and Google Business Profile. After the 6-month initial commitment, it rolls month-to-month, you can buy out the static website code anytime for $1,750, and after 24 consecutive paid months, full static code ownership transfers to ${business} automatically at $0.`,
      },
    ],
  };
}

export function generateMonthlyRecapText(client: Client): string {
  const owner = client.ownerName.trim() || 'there';
  const business = client.businessName.trim() || 'your business';
  return `Hey ${owner}, quick KCG monthly update for ${business}: your 60-second text-back caught ${client.missedCallsCaught} missed calls and sent ${client.googleReviewsRequested} review requests this month. Let me know if you need any site updates!`;
}

export interface ForecastResult {
  tier1Mrr: number;
  tier2Mrr: number;
  grossMrr: number;
  netMonthlyProfit: number;
  annualizedRunRate: number;
  annualizedNetProfit: number;
  totalClients: number;
  goalProgressPercent: number;
}

export function calculateForecast(
  tier1Count: number,
  tier2Count: number,
  monthlyOverhead: number,
  mrrGoal: number
): ForecastResult {
  const safeT1 = Math.max(0, Math.round(tier1Count));
  const safeT2 = Math.max(0, Math.round(tier2Count));
  const safeOverhead = Math.max(0, monthlyOverhead);

  const tier1Mrr = safeT1 * KCG_PRICING['Tier 1'].monthlyRate;
  const tier2Mrr = safeT2 * KCG_PRICING['Tier 2'].monthlyRate;
  const grossMrr = tier1Mrr + tier2Mrr;
  const netMonthlyProfit = grossMrr - safeOverhead;
  const annualizedRunRate = grossMrr * 12;
  const annualizedNetProfit = netMonthlyProfit * 12;
  const totalClients = safeT1 + safeT2;
  const goalProgressPercent =
    mrrGoal > 0 ? Math.min(100, Math.round((grossMrr / mrrGoal) * 100)) : 0;

  return {
    tier1Mrr,
    tier2Mrr,
    grossMrr,
    netMonthlyProfit,
    annualizedRunRate,
    annualizedNetProfit,
    totalClients,
    goalProgressPercent,
  };
}

export function convertProspectToClient(
  prospect: Prospect,
  todayIso: string,
  newId: string
): Client {
  const setupFeeAmount = getSetupFee(
    prospect.targetTier,
    prospect.foundingPartnerCandidate
  );
  return {
    id: newId,
    businessName: prospect.businessName,
    ownerName: prospect.ownerName,
    phone: prospect.phone,
    email: prospect.email,
    city: prospect.city,
    industry: prospect.industry,
    tier: prospect.targetTier,
    foundingPartner: prospect.foundingPartnerCandidate,
    setupFeeAmount,
    setupFeePaid: false,
    launchDate: todayIso.slice(0, 10),
    monthsPaid: 1,
    status: 'Active',
    billingStatus: 'Pending',
    buyoutCompleted: false,
    checklist: createEmptyChecklist(),
    monthlyEdits: [],
    missedCallsCaught: 0,
    googleReviewsRequested: 0,
    liveWebsiteUrl: '',
    domainRegistrar: '',
    trackingSmsNumber: '',
    notes: prospect.notes
      ? `Converted from pipeline: ${prospect.notes}`
      : 'Converted from Sales Pipeline.',
  };
}

function normalizeCity(raw: string): City {
  const cleaned = raw.trim().toLowerCase();
  const match = CITIES.find((c) => c.toLowerCase() === cleaned);
  return match ?? 'Other';
}

function normalizeIndustry(raw: string): Industry {
  const cleaned = raw.trim().toLowerCase();
  const exact = INDUSTRIES.find((ind) => ind.toLowerCase() === cleaned);
  if (exact) return exact;
  if (cleaned.includes('auto') || cleaned.includes('detail') || cleaned.includes('mechanic')) {
    return 'Auto & Detailing';
  }
  if (
    cleaned.includes('trade') ||
    cleaned.includes('contract') ||
    cleaned.includes('hvac') ||
    cleaned.includes('plumb') ||
    cleaned.includes('roof') ||
    cleaned.includes('electric')
  ) {
    return 'Trades & Contractors';
  }
  if (
    cleaned.includes('salon') ||
    cleaned.includes('clinic') ||
    cleaned.includes('wellness') ||
    cleaned.includes('dental') ||
    cleaned.includes('spa') ||
    cleaned.includes('barber')
  ) {
    return 'Salons, Clinics & Wellness';
  }
  if (
    cleaned.includes('insur') ||
    cleaned.includes('office') ||
    cleaned.includes('law') ||
    cleaned.includes('cpa') ||
    cleaned.includes('tax')
  ) {
    return 'Insurance & Offices';
  }
  return 'Local Retail / Other';
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export interface CsvParseResult {
  prospects: Omit<Prospect, 'id' | 'createdAt'>[];
  skippedRows: number;
}

export function parseProspectsCsv(
  csvText: string,
  defaultFollowUpDate: string
): CsvParseResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { prospects: [], skippedRows: 0 };
  }

  let startIdx = 0;
  const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  if (
    firstCols[0]?.includes('business') ||
    firstCols[0]?.includes('company') ||
    firstCols[1]?.includes('owner')
  ) {
    startIdx = 1;
  }

  const prospects: Omit<Prospect, 'id' | 'createdAt'>[] = [];
  let skippedRows = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const businessName = cols[0]?.trim() ?? '';
    if (!businessName) {
      skippedRows++;
      continue;
    }
    const ownerName = cols[1]?.trim() || 'Owner';
    const phone = cols[2]?.trim() || '';
    const email = cols[3]?.trim() || '';
    const city = normalizeCity(cols[4] ?? '');
    const industry = normalizeIndustry(cols[5] ?? '');

    prospects.push({
      businessName,
      ownerName,
      phone,
      email,
      city,
      industry,
      websiteStatus: 'Outdated / Not Mobile',
      targetTier: 'Tier 2',
      foundingPartnerCandidate: true,
      stage: 'New Prospect',
      nextFollowUpDate: defaultFollowUpDate,
      notes: 'Imported via CSV bulk loader.',
    });
  }

  return { prospects, skippedRows };
}

export function validateBackupJson(raw: unknown): CrmState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<CrmState>;
  if (
    !Array.isArray(candidate.prospects) ||
    !Array.isArray(candidate.clients) ||
    !Array.isArray(candidate.vaultLinks) ||
    !candidate.settings ||
    typeof candidate.settings !== 'object'
  ) {
    return null;
  }
  const s = candidate.settings;
  if (
    typeof s.monthlyOverhead !== 'number' ||
    typeof s.mrrGoal !== 'number' ||
    typeof s.pinEnabled !== 'boolean' ||
    typeof s.pinCode !== 'string'
  ) {
    return null;
  }
  return {
    prospects: candidate.prospects,
    clients: candidate.clients,
    websites: Array.isArray(candidate.websites) ? candidate.websites : [],
    tasks: Array.isArray(candidate.tasks) ? candidate.tasks : [],
    complianceItems: Array.isArray(candidate.complianceItems) ? candidate.complianceItems : [],
    goalTargets: candidate.goalTargets ?? {
      phase1Mrr: 2000,
      phase1TargetDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
      phase2Mrr: 5000,
      phase3Mrr: 10000,
      monthlySigningsMin: 2,
      monthlySigningsStretch: 3,
      manualSigningsThisMonth: 0,
      focusMantra: 'Build recurring freedom — 2 to 3 local partners every month.',
    },
    vaultLinks: candidate.vaultLinks,
    settings: candidate.settings,
  };
}

export function formatCurrency(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export interface GoalMilestoneStatus {
  id: 'phase1' | 'phase2' | 'phase3';
  label: string;
  subtitle: string;
  targetMrr: number;
  remainingMrr: number;
  progressPercent: number;
  reached: boolean;
  monthsAtMinPace: number;
  monthsAtStretchPace: number;
}

export interface GoalRoadmapResult {
  currentMrr: number;
  avgClientMrr: number;
  activeClientCount: number;
  signingsThisMonth: number;
  autoSigningsThisMonth: number;
  monthlySigningsMin: number;
  monthlySigningsStretch: number;
  minSigningReached: boolean;
  stretchSigningReached: boolean;
  daysUntilPhase1Target: number;
  milestones: GoalMilestoneStatus[];
  projectionPoints: {
    monthOffset: number;
    label: string;
    mrrAtMinPace: number;
    mrrAtStretchPace: number;
  }[];
}

export function calculateGoalRoadmap(
  clients: Client[],
  goalTargets: GoalTargets,
  todayIso: string
): GoalRoadmapResult {
  const activeClients = clients.filter((c) => c.status === 'Active');
  const currentMrr = calculateMrr(clients);
  const currentMonthPrefix = todayIso.slice(0, 7);

  const autoSigningsThisMonth = clients.filter(
    (c) => c.status !== 'Churned' && c.launchDate.slice(0, 7) === currentMonthPrefix
  ).length;
  const signingsThisMonth = Math.max(
    0,
    autoSigningsThisMonth + (goalTargets.manualSigningsThisMonth || 0)
  );

  // Use average active client MRR when available, otherwise blended Tier 1/2 ($282) or Tier 2 ($349)
  const avgClientMrr =
    activeClients.length > 0
      ? Math.round(currentMrr / activeClients.length)
      : KCG_PRICING['Tier 2'].monthlyRate;

  const minPace = Math.max(1, goalTargets.monthlySigningsMin || 2);
  const stretchPace = Math.max(minPace, goalTargets.monthlySigningsStretch || 3);

  const minAddedPerMonth = minPace * avgClientMrr;
  const stretchAddedPerMonth = stretchPace * avgClientMrr;

  const daysUntilPhase1Target = daysBetweenIsoDates(todayIso, goalTargets.phase1TargetDate);

  const buildMilestone = (
    id: 'phase1' | 'phase2' | 'phase3',
    label: string,
    subtitle: string,
    targetMrr: number
  ): GoalMilestoneStatus => {
    const safeTarget = Math.max(100, targetMrr);
    const remainingMrr = Math.max(0, safeTarget - currentMrr);
    const progressPercent = Math.min(100, Math.round((currentMrr / safeTarget) * 100));
    const reached = currentMrr >= safeTarget;
    return {
      id,
      label,
      subtitle,
      targetMrr: safeTarget,
      remainingMrr,
      progressPercent,
      reached,
      monthsAtMinPace: reached ? 0 : Math.ceil(remainingMrr / minAddedPerMonth),
      monthsAtStretchPace: reached ? 0 : Math.ceil(remainingMrr / stretchAddedPerMonth),
    };
  };

  const milestones: GoalMilestoneStatus[] = [
    buildMilestone(
      'phase1',
      'Phase 1 — ASAP Ignition',
      'Immediate recurring income runway (next 1–2 months)',
      goalTargets.phase1Mrr
    ),
    buildMilestone(
      'phase2',
      'Phase 2 — Full-Time Freedom',
      'Replace day-job income & run KCG Consulting full time',
      goalTargets.phase2Mrr
    ),
    buildMilestone(
      'phase3',
      'Phase 3 — Agency Scale',
      'Six-figure annual recurring engine across Southern Oregon',
      goalTargets.phase3Mrr
    ),
  ];

  const baseDate = new Date(todayIso.slice(0, 10) + 'T00:00:00Z');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const projectionPoints = Array.from({ length: 13 }, (_, idx) => {
    const d = new Date(baseDate);
    d.setUTCMonth(d.getUTCMonth() + idx);
    const label = idx === 0 ? 'Now' : `${monthNames[d.getUTCMonth()]} '${String(d.getUTCFullYear()).slice(-2)}`;
    return {
      monthOffset: idx,
      label,
      mrrAtMinPace: currentMrr + idx * minAddedPerMonth,
      mrrAtStretchPace: currentMrr + idx * stretchAddedPerMonth,
    };
  });

  return {
    currentMrr,
    avgClientMrr,
    activeClientCount: activeClients.length,
    signingsThisMonth,
    autoSigningsThisMonth,
    monthlySigningsMin: minPace,
    monthlySigningsStretch: stretchPace,
    minSigningReached: signingsThisMonth >= minPace,
    stretchSigningReached: signingsThisMonth >= stretchPace,
    daysUntilPhase1Target,
    milestones,
    projectionPoints,
  };
}

export interface TaskBuckets {
  overdue: FollowUpTask[];
  today: FollowUpTask[];
  upcoming: FollowUpTask[];
  completed: FollowUpTask[];
}

export function classifyTasks(tasks: FollowUpTask[], todayIso: string): TaskBuckets {
  const todayStr = todayIso.slice(0, 10);
  const priorityOrder = { High: 0, Medium: 1, Low: 2 } as const;

  const sortByDueAndPriority = (a: FollowUpTask, b: FollowUpTask) => {
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  };

  const overdue: FollowUpTask[] = [];
  const today: FollowUpTask[] = [];
  const upcoming: FollowUpTask[] = [];
  const completed: FollowUpTask[] = [];

  for (const task of tasks) {
    if (task.completed) {
      completed.push(task);
      continue;
    }
    const diff = daysBetweenIsoDates(task.dueDate, todayStr);
    if (diff > 0) {
      overdue.push(task);
    } else if (diff === 0) {
      today.push(task);
    } else {
      upcoming.push(task);
    }
  }

  overdue.sort(sortByDueAndPriority);
  today.sort(sortByDueAndPriority);
  upcoming.sort(sortByDueAndPriority);
  completed.sort((a, b) => (b.completedAt || b.dueDate).localeCompare(a.completedAt || a.dueDate));

  return { overdue, today, upcoming, completed };
}

export function buildNotifications(
  websites: TrackedWebsite[],
  tasks: FollowUpTask[],
  complianceItems: ComplianceItem[],
  todayIso: string
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const todayStr = todayIso.slice(0, 10);

  // 1. Live website bugs (highest priority)
  for (const site of websites) {
    for (const bug of site.bugs) {
      if (bug.status === 'Resolved') continue;
      items.push({
        id: `notif-bug-${site.id}-${bug.id}`,
        category: 'website_bug',
        severity:
          bug.severity === 'Critical'
            ? 'critical'
            : bug.severity === 'Medium'
            ? 'warning'
            : 'info',
        title: `${site.name}: ${bug.title}`,
        detail: `${bug.severity} bug (${bug.status}) · ${bug.description}`,
        timestamp: bug.reportedAt,
        targetModule: 'websites',
        websiteId: site.id,
        bugId: bug.id,
      });
    }

    // 2. Site down / warning or SSL issue
    if (site.healthStatus === 'Down' || site.sslStatus === 'Error') {
      items.push({
        id: `notif-health-${site.id}`,
        category: 'site_health',
        severity: 'critical',
        title: `${site.name} requires immediate attention`,
        detail: `Health: ${site.healthStatus} · SSL: ${site.sslStatus} · ${site.url}`,
        timestamp: site.lastCheckedAt.slice(0, 10),
        targetModule: 'websites',
        websiteId: site.id,
      });
    } else if (site.sslStatus === 'Expiring Soon') {
      items.push({
        id: `notif-ssl-${site.id}`,
        category: 'site_health',
        severity: 'warning',
        title: `${site.name}: SSL certificate expiring soon`,
        detail: `Verify auto-renewal on ${site.hostingProvider} for ${site.url}`,
        timestamp: site.lastCheckedAt.slice(0, 10),
        targetModule: 'websites',
        websiteId: site.id,
      });
    }
  }

  // 3. Overdue & due-today follow-up tasks
  for (const task of tasks) {
    if (task.completed) continue;
    const diff = daysBetweenIsoDates(task.dueDate, todayStr);
    if (diff >= 0) {
      items.push({
        id: `notif-task-${task.id}`,
        category: 'task_due',
        severity: diff > 0 ? 'critical' : 'warning',
        title: task.title,
        detail: `${task.category}${task.linkedName ? ` · ${task.linkedName}` : ''} · ${
          diff === 0 ? 'Due today' : `${diff} day${diff === 1 ? '' : 's'} overdue`
        }`,
        timestamp: task.dueDate,
        targetModule: 'tasks',
        taskId: task.id,
      });
    }
  }

  // 4. Required-for-launch legal/paperwork items still open
  const openRequiredLegal = complianceItems.filter(
    (c) => c.requiredForLaunch && !c.completed
  );
  if (openRequiredLegal.length > 0) {
    items.push({
      id: 'notif-compliance-required',
      category: 'compliance',
      severity: 'info',
      title: `${openRequiredLegal.length} launch-essential Oregon paperwork item${
        openRequiredLegal.length === 1 ? '' : 's'
      } open`,
      detail: `Next up: ${openRequiredLegal[0].title} (${openRequiredLegal[0].category})`,
      timestamp: todayStr,
      targetModule: 'efficiency',
    });
  }

  const severityRank = { critical: 0, warning: 1, info: 2 } as const;
  items.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  return items;
}

export interface EfficiencyPillar {
  id: 'legal' | 'websites' | 'tasks' | 'operations';
  label: string;
  score: number; // 0-100
  metricSummary: string;
  nextAction: string;
  targetModule: 'efficiency' | 'websites' | 'tasks' | 'clients';
}

export interface BusinessEfficiencyReport {
  overallScore: number; // 0-100
  statusLabel: 'Dialed In' | 'Building Momentum' | 'Needs Focus';
  pillars: EfficiencyPillar[];
  openBugCount: number;
  overdueTaskCount: number;
  completedComplianceCount: number;
  totalComplianceCount: number;
}

export function calculateBusinessEfficiency(
  clients: Client[],
  websites: TrackedWebsite[],
  tasks: FollowUpTask[],
  complianceItems: ComplianceItem[],
  todayIso: string
): BusinessEfficiencyReport {
  // Pillar 1: Oregon Legal & Paperwork Readiness
  const totalCompliance = complianceItems.length;
  const completedCompliance = complianceItems.filter((i) => i.completed).length;
  const legalScore =
    totalCompliance === 0 ? 100 : Math.round((completedCompliance / totalCompliance) * 100);
  const nextLegalItem = complianceItems.find((i) => !i.completed);

  // Pillar 2: Live Website Health & Bug-Free Operations
  const openBugs = websites.flatMap((w) => w.bugs.filter((b) => b.status !== 'Resolved'));
  const criticalBugs = openBugs.filter((b) => b.severity === 'Critical').length;
  const downSites = websites.filter((w) => w.healthStatus === 'Down').length;
  const warningSites = websites.filter((w) => w.healthStatus === 'Warning').length;
  let websiteScore = 100;
  if (websites.length > 0) {
    const deductions =
      downSites * 30 + warningSites * 10 + criticalBugs * 20 + (openBugs.length - criticalBugs) * 8;
    websiteScore = Math.max(10, Math.min(100, 100 - deductions));
  }

  // Pillar 3: Daily Follow-Up Discipline
  const buckets = classifyTasks(tasks, todayIso);
  const overdueCount = buckets.overdue.length;
  const activeTaskCount = buckets.overdue.length + buckets.today.length + buckets.upcoming.length;
  const completedTasks = buckets.completed.length;
  let taskScore = 100;
  if (activeTaskCount + completedTasks > 0) {
    const overduePenalty = overdueCount * 18;
    const completionBonus = Math.min(20, completedTasks * 5);
    taskScore = Math.max(15, Math.min(100, 85 - overduePenalty + completionBonus));
  }

  // Pillar 4: Client Onboarding & Billing Health
  const activeClients = clients.filter((c) => c.status === 'Active');
  let opsScore = 100;
  if (activeClients.length > 0) {
    const avgChecklist =
      activeClients.reduce((sum, c) => sum + getChecklistProgress(c).percent, 0) /
      activeClients.length;
    const overdueBilling = activeClients.filter((c) => c.billingStatus === 'Overdue').length;
    opsScore = Math.max(10, Math.min(100, Math.round(avgChecklist - overdueBilling * 20)));
  }

  const overallScore = Math.round(
    legalScore * 0.3 + websiteScore * 0.25 + taskScore * 0.25 + opsScore * 0.2
  );

  const statusLabel: BusinessEfficiencyReport['statusLabel'] =
    overallScore >= 80
      ? 'Dialed In'
      : overallScore >= 55
      ? 'Building Momentum'
      : 'Needs Focus';

  return {
    overallScore,
    statusLabel,
    openBugCount: openBugs.length,
    overdueTaskCount: overdueCount,
    completedComplianceCount: completedCompliance,
    totalComplianceCount: totalCompliance,
    pillars: [
      {
        id: 'legal',
        label: 'Legal & Paperwork',
        score: legalScore,
        metricSummary: `${completedCompliance}/${totalCompliance} Oregon items done`,
        nextAction: nextLegalItem
          ? `Complete: ${nextLegalItem.title}`
          : 'All tracked business paperwork completed',
        targetModule: 'efficiency',
      },
      {
        id: 'websites',
        label: 'Website Reliability',
        score: websiteScore,
        metricSummary: `${websites.length} live site${websites.length === 1 ? '' : 's'} · ${openBugs.length} open bug${openBugs.length === 1 ? '' : 's'}`,
        nextAction:
          openBugs.length > 0
            ? `Resolve ${openBugs.length} open website issue${openBugs.length === 1 ? '' : 's'}`
            : 'All live client sites healthy & SSL active',
        targetModule: 'websites',
      },
      {
        id: 'tasks',
        label: 'Follow-Up Execution',
        score: taskScore,
        metricSummary: `${overdueCount} overdue · ${buckets.today.length} due today`,
        nextAction:
          overdueCount > 0
            ? `Clear ${overdueCount} overdue follow-up task${overdueCount === 1 ? '' : 's'}`
            : buckets.today.length > 0
            ? `Finish ${buckets.today.length} scheduled task${buckets.today.length === 1 ? '' : 's'} today`
            : 'Inbox zero — add tomorrow’s walk-ins or calls',
        targetModule: 'tasks',
      },
      {
        id: 'operations',
        label: 'Client Delivery & Billing',
        score: opsScore,
        metricSummary: `${activeClients.length} active client${activeClients.length === 1 ? '' : 's'}`,
        nextAction:
          activeClients.some((c) => c.tier === 'Tier 2' && !c.checklist.a2pApproved)
            ? 'Finish pending Tier 2 A2P 10DLC approval'
            : 'All onboarding steps & recurring billing on track',
        targetModule: 'clients',
      },
    ],
  };
}

