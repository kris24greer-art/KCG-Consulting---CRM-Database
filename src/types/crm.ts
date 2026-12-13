export type Tier = 'Tier 1' | 'Tier 2';

export type Industry =
  | 'Auto & Detailing'
  | 'Trades & Contractors'
  | 'Salons, Clinics & Wellness'
  | 'Insurance & Offices'
  | 'Local Retail / Other';

export type City =
  | 'Central Point'
  | 'Medford'
  | 'Grants Pass'
  | 'Ashland'
  | 'Other';

export type WebsiteStatus =
  | 'No Website'
  | 'Outdated / Not Mobile'
  | 'Has Site — Needs Lead Engine';

export type PipelineStage =
  | 'New Prospect'
  | 'Contacted'
  | 'Live 60-Sec Demo Sent'
  | 'Proposal / Agreement Sent'
  | 'Closed Won (Onboarding)'
  | 'Lost / Park';

export type BillingStatus = 'Paid' | 'Pending' | 'Overdue';

export type ClientStatus = 'Active' | 'Paused' | 'Churned';

export type NavModule =
  | 'dashboard'
  | 'goals'
  | 'tasks'
  | 'websites'
  | 'pipeline'
  | 'clients'
  | 'efficiency'
  | 'billing'
  | 'vault'
  | 'settings';

export type ThemeId =
  | 'glacial-navy'
  | 'carbon-crimson'
  | 'monolith-grey'
  | 'pine-gold'
  | 'royal-amethyst'
  | 'stealth-emerald'
  | 'arctic-teal'
  | 'obsidian-copper'
  | 'executive-light'
  | 'sandstone-light';

export type TileDetailRequest =
  | { kind: 'mrr' }
  | { kind: 'net_profit' }
  | { kind: 'setup_ytd' }
  | { kind: 'founding_spots' }
  | { kind: 'clients_pipeline' }
  | { kind: 'goal_milestone'; milestoneId: 'phase1' | 'phase2' | 'phase3' }
  | { kind: 'monthly_signings' }
  | { kind: 'websites_overview' }
  | { kind: 'websites_bugs' }
  | { kind: 'websites_ssl' }
  | { kind: 'websites_uptime' }
  | { kind: 'website_single'; websiteId: string }
  | { kind: 'efficiency_score' }
  | { kind: 'billing_tier'; tier: Tier }
  | { kind: 'billing_collection' };

export interface Prospect {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  city: City;
  industry: Industry;
  websiteStatus: WebsiteStatus;
  targetTier: Tier;
  foundingPartnerCandidate: boolean;
  stage: PipelineStage;
  nextFollowUpDate: string; // YYYY-MM-DD
  notes: string;
  createdAt: string; // ISO date string
  isSample?: boolean;
}

export interface OnboardingChecklist {
  agreementSigned: boolean;
  exitSummaryInitialed: boolean;
  setupFeePaid: boolean;
  domainAccessConfirmed: boolean;
  logoAndPhotosReceived: boolean;
  googleBusinessProfileLinked: boolean;
  // Tier 2 specific
  einCollected: boolean;
  a2pSubmitted: boolean;
  a2pApproved: boolean;
  localSmsNumberLive: boolean;
  missedCallTestPassed: boolean;
  foundingGoogleReviewCollected: boolean;
}

export interface EditLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  note: string;
}

export interface Client {
  id: string;
  businessName: string;
  ownerName: string;
  phone: string;
  email: string;
  city: City;
  industry: Industry;
  tier: Tier;
  foundingPartner: boolean;
  setupFeeAmount: number;
  setupFeePaid: boolean;
  launchDate: string; // YYYY-MM-DD
  monthsPaid: number;
  status: ClientStatus;
  billingStatus: BillingStatus;
  buyoutCompleted: boolean;
  checklist: OnboardingChecklist;
  monthlyEdits: EditLogEntry[];
  missedCallsCaught: number;
  googleReviewsRequested: number;
  liveWebsiteUrl: string;
  domainRegistrar: string;
  trackingSmsNumber: string;
  notes: string;
  isSample?: boolean;
}

export type SiteHealthStatus = 'Healthy' | 'Warning' | 'Down';
export type SslStatus = 'Valid' | 'Expiring Soon' | 'Error';
export type BugSeverity = 'Critical' | 'Medium' | 'Low';
export type BugStatus = 'Open' | 'Investigating' | 'Resolved';

export interface WebsiteBug {
  id: string;
  title: string;
  description: string;
  severity: BugSeverity;
  status: BugStatus;
  reportedAt: string; // YYYY-MM-DD
  resolvedAt?: string;
}

export interface TrackedWebsite {
  id: string;
  name: string;
  url: string;
  clientId?: string;
  hostingProvider: string;
  healthStatus: SiteHealthStatus;
  sslStatus: SslStatus;
  uptimePercent: number;
  lastCheckedAt: string; // ISO date string
  launchDate: string; // YYYY-MM-DD
  notes: string;
  bugs: WebsiteBug[];
  isSample?: boolean;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskCategory =
  | 'Call'
  | 'Text / SMS'
  | 'Walk-In'
  | 'Demo Follow-Up'
  | 'Website Fix'
  | 'Admin / Legal';

export interface FollowUpTask {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  priority: TaskPriority;
  category: TaskCategory;
  completed: boolean;
  completedAt?: string;
  linkedType?: 'prospect' | 'client' | 'website';
  linkedId?: string;
  linkedName?: string;
  linkedPhone?: string;
  notes: string;
  isSample?: boolean;
}

export type ComplianceCategory =
  | 'Oregon Formation'
  | 'Banking & Taxes'
  | 'Contracts & Protection'
  | 'SMS & A2P Compliance'
  | 'Operations & Security';

export interface ComplianceItem {
  id: string;
  category: ComplianceCategory;
  title: string;
  guidance: string;
  officialHint?: string;
  completed: boolean;
  requiredForLaunch: boolean;
  note: string;
}

export interface GoalTargets {
  phase1Mrr: number; // Default 2000 ASAP
  phase1TargetDate: string; // YYYY-MM-DD (~60 days out)
  phase2Mrr: number; // Default 5000
  phase3Mrr: number; // Default 10000
  monthlySigningsMin: number; // Default 2
  monthlySigningsStretch: number; // Default 3
  manualSigningsThisMonth: number; // Optional manual boost/override
  focusMantra: string;
}

export interface VaultLink {
  id: string;
  title: string;
  category: 'Website & Demos' | 'Google Drive' | 'Operations & Billing';
  description: string;
  url: string;
}

export interface CrmSettings {
  monthlyOverhead: number;
  mrrGoal: number;
  pinEnabled: boolean;
  pinCode: string; // 4 digits
  lastBackupDate: string | null; // ISO string or null
  currentBillingMonth: string; // e.g. "2026-12"
  theme?: ThemeId;
}

export interface CrmState {
  prospects: Prospect[];
  clients: Client[];
  websites: TrackedWebsite[];
  tasks: FollowUpTask[];
  complianceItems: ComplianceItem[];
  goalTargets: GoalTargets;
  vaultLinks: VaultLink[];
  settings: CrmSettings;
}

export interface ActionQueueItem {
  id: string;
  type: 'overdue_followup' | 'a2p_waiting' | 'commitment_ending' | 'backup_reminder';
  severity: 'rose' | 'amber' | 'copper';
  title: string;
  subtitle: string;
  targetModule: NavModule;
  entityId?: string;
  badgeLabel: string;
}

export interface NotificationItem {
  id: string;
  category: 'website_bug' | 'site_health' | 'task_due' | 'compliance';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  timestamp: string;
  targetModule: NavModule;
  websiteId?: string;
  bugId?: string;
  taskId?: string;
}
