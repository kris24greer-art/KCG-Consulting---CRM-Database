import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActionQueue,
  buildNotifications,
  calculateBusinessEfficiency,
  calculateForecast,
  calculateGoalRoadmap,
  calculateMrr,
  calculateNetProfit,
  calculateSetupCollectedYtd,
  calculateWeightedPipelineValue,
  classifyTasks,
  convertProspectToClient,
  countFoundingPartnersUsed,
  createEmptyChecklist,
  generateMonthlyRecapText,
  generatePersonalizedPitch,
  getChecklistProgress,
  getClientOwnershipStatus,
  getEditUsageStatus,
  getSetupFee,
  parseProspectsCsv,
  validateBackupJson,
} from './businessLogic';
import type {
  Client,
  ComplianceItem,
  CrmSettings,
  FollowUpTask,
  GoalTargets,
  Prospect,
  TrackedWebsite,
} from '../types/crm';

function makeClient(overrides: Partial<Client> = {}): Client {
  return {
    id: 'c-1',
    businessName: 'Rogue Valley Auto Spa',
    ownerName: 'Marcus Vance',
    phone: '(541) 555-0192',
    email: 'marcus@rogueautospa.com',
    city: 'Central Point',
    industry: 'Auto & Detailing',
    tier: 'Tier 2',
    foundingPartner: true,
    setupFeeAmount: 995,
    setupFeePaid: true,
    launchDate: '2026-07-01',
    monthsPaid: 5,
    status: 'Active',
    billingStatus: 'Paid',
    buyoutCompleted: false,
    checklist: createEmptyChecklist(),
    monthlyEdits: [],
    missedCallsCaught: 14,
    googleReviewsRequested: 22,
    liveWebsiteUrl: 'https://rogueautospa.example.com',
    domainRegistrar: 'Cloudflare',
    trackingSmsNumber: '(541) 555-0188',
    notes: '',
    ...overrides,
  };
}

function makeProspect(overrides: Partial<Prospect> = {}): Prospect {
  return {
    id: 'p-1',
    businessName: 'Crater Lake Plumbing',
    ownerName: 'Devon Miller',
    phone: '(541) 555-0144',
    email: 'devon@craterplumbing.com',
    city: 'Medford',
    industry: 'Trades & Contractors',
    websiteStatus: 'Outdated / Not Mobile',
    targetTier: 'Tier 2',
    foundingPartnerCandidate: true,
    stage: 'Proposal / Agreement Sent',
    nextFollowUpDate: '2026-12-10',
    notes: 'Interested in 60-sec missed-call text-back.',
    createdAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

test('KCG 2026 setup fees apply $500 Founding Partner discount accurately', () => {
  assert.equal(getSetupFee('Tier 1', false), 995);
  assert.equal(getSetupFee('Tier 1', true), 495);
  assert.equal(getSetupFee('Tier 2', false), 1495);
  assert.equal(getSetupFee('Tier 2', true), 995);
});

test('MRR, Net Profit, YTD Setup, and Founding Partner counts calculate accurately', () => {
  const clients: Client[] = [
    makeClient({ id: 'c1', tier: 'Tier 2', foundingPartner: true, setupFeeAmount: 995, setupFeePaid: true, status: 'Active' }),
    makeClient({ id: 'c2', tier: 'Tier 1', foundingPartner: true, setupFeeAmount: 495, setupFeePaid: true, status: 'Active' }),
    makeClient({ id: 'c3', tier: 'Tier 2', foundingPartner: false, setupFeeAmount: 1495, setupFeePaid: false, status: 'Paused' }),
  ];

  const mrr = calculateMrr(clients);
  assert.equal(mrr, 349 + 149);
  assert.equal(calculateNetProfit(mrr, 150), 348);
  assert.equal(calculateSetupCollectedYtd(clients), 995 + 495);
  assert.equal(countFoundingPartnersUsed(clients), 2);
});

test('6-month commitment, $1,750 buyout eligibility, and 24-month automatic ownership rules', () => {
  const month4 = getClientOwnershipStatus(makeClient({ monthsPaid: 4 }));
  assert.equal(month4.commitmentMonth, 4);
  assert.equal(month4.commitmentComplete, false);
  assert.equal(month4.buyoutEligible, false);
  assert.equal(month4.autoOwned, false);

  const month6 = getClientOwnershipStatus(makeClient({ monthsPaid: 6 }));
  assert.equal(month6.commitmentMonth, 6);
  assert.equal(month6.commitmentComplete, true);
  assert.equal(month6.buyoutEligible, true);
  assert.equal(month6.autoOwned, false);

  const month24 = getClientOwnershipStatus(makeClient({ monthsPaid: 24 }));
  assert.equal(month24.ownershipMonth, 24);
  assert.equal(month24.autoOwned, true);
  assert.equal(month24.buyoutEligible, false);
});

test('Monthly Fair-Use Edit Counter enforces Tier 1 (2) and Tier 2 (4) limits with $75/hr overage', () => {
  const t1Ok = getEditUsageStatus(
    makeClient({
      tier: 'Tier 1',
      monthlyEdits: [
        { id: '1', date: '2026-12-01', note: 'Hours update' },
        { id: '2', date: '2026-12-05', note: 'Banner photo' },
      ],
    })
  );
  assert.equal(t1Ok.isOverCap, false);
  assert.equal(t1Ok.warningLabel, null);

  const t1Over = getEditUsageStatus(
    makeClient({
      tier: 'Tier 1',
      monthlyEdits: [
        { id: '1', date: '2026-12-01', note: 'Hours' },
        { id: '2', date: '2026-12-05', note: 'Photo' },
        { id: '3', date: '2026-12-09', note: 'New promo' },
      ],
    })
  );
  assert.equal(t1Over.isOverCap, true);
  assert.equal(t1Over.overageCount, 1);
  assert.equal(t1Over.warningLabel, 'Overage — Bill $75/hr');

  const t2Over = getEditUsageStatus(
    makeClient({
      tier: 'Tier 2',
      monthlyEdits: [
        { id: '1', date: '2026-12-01', note: '1' },
        { id: '2', date: '2026-12-02', note: '2' },
        { id: '3', date: '2026-12-03', note: '3' },
        { id: '4', date: '2026-12-04', note: '4' },
        { id: '5', date: '2026-12-05', note: '5' },
      ],
    })
  );
  assert.equal(t2Over.isOverCap, true);
  assert.equal(t2Over.cap, 4);
});

test('Checklist progress counts 6 items for Tier 1 and 12 items for Tier 2', () => {
  const t1 = makeClient({ tier: 'Tier 1' });
  t1.checklist.agreementSigned = true;
  t1.checklist.setupFeePaid = true;
  assert.deepEqual(getChecklistProgress(t1), { completed: 2, total: 6, percent: 33 });

  const t2 = makeClient({ tier: 'Tier 2' });
  t2.checklist.agreementSigned = true;
  t2.checklist.einCollected = true;
  t2.checklist.a2pSubmitted = true;
  assert.deepEqual(getChecklistProgress(t2), { completed: 3, total: 12, percent: 25 });
});

test('Today Action Queue surfaces overdue follow-ups, A2P waiting, Month 6 ending, and weekly backup', () => {
  const settings: CrmSettings = {
    monthlyOverhead: 150,
    mrrGoal: 6000,
    pinEnabled: false,
    pinCode: '2026',
    lastBackupDate: '2026-12-01',
    currentBillingMonth: '2026-12',
  };
  const queue = buildActionQueue(
    [makeProspect({ nextFollowUpDate: '2026-12-10' })],
    [makeClient({ tier: 'Tier 2', monthsPaid: 5 })],
    settings,
    '2026-12-12'
  );
  const types = queue.map((q) => q.type);
  assert.ok(types.includes('overdue_followup'));
  assert.ok(types.includes('a2p_waiting'));
  assert.ok(types.includes('commitment_ending'));
  assert.ok(types.includes('backup_reminder'));
});

test('Personalized pitch & monthly recap substitute owner and business cleanly', () => {
  const prospect = makeProspect({ ownerName: 'Elena', businessName: 'Ashland Glow Studio' });
  const pitch = generatePersonalizedPitch(prospect);
  assert.ok(pitch.walkInOpener.includes('Elena'));
  assert.ok(pitch.walkInOpener.includes('Ashland Glow Studio'));
  assert.equal(pitch.objections.length, 3);

  const recap = generateMonthlyRecapText(
    makeClient({
      ownerName: 'Marcus',
      businessName: 'Rogue Auto Spa',
      missedCallsCaught: 19,
      googleReviewsRequested: 31,
    })
  );
  assert.equal(
    recap,
    'Hey Marcus, quick KCG monthly update for Rogue Auto Spa: your 60-second text-back caught 19 missed calls and sent 31 review requests this month. Let me know if you need any site updates!'
  );
});

test('Convert prospect to client, weighted pipeline, forecast calculator, and CSV parser', () => {
  const prospect = makeProspect({ targetTier: 'Tier 2', foundingPartnerCandidate: true });
  const weighted = calculateWeightedPipelineValue([prospect]);
  assert.equal(weighted, Math.round((995 + 349 * 6) * 0.75));

  const client = convertProspectToClient(prospect, '2026-12-12', 'c-new');
  assert.equal(client.businessName, prospect.businessName);
  assert.equal(client.setupFeeAmount, 995);
  assert.equal(client.tier, 'Tier 2');

  const forecast = calculateForecast(6, 12, 200, 6000);
  assert.equal(forecast.grossMrr, 6 * 149 + 12 * 349);
  assert.equal(forecast.netMonthlyProfit, forecast.grossMrr - 200);
  assert.equal(forecast.annualizedRunRate, forecast.grossMrr * 12);

  const csv = `Business Name, Owner, Phone, Email, City, Industry
"Table Rock HVAC", "Sam Carter", "(541) 555-2211", "sam@tablerockhvac.com", "Central Point", "HVAC"
"Applegate Coffee", "Tessa Ray", "(541) 555-8833", "tessa@applegate.co", "Grants Pass", "Retail"`;
  const parsed = parseProspectsCsv(csv, '2026-12-15');
  assert.equal(parsed.prospects.length, 2);
  assert.equal(parsed.prospects[0].city, 'Central Point');
  assert.equal(parsed.prospects[0].industry, 'Trades & Contractors');
  assert.equal(parsed.prospects[1].city, 'Grants Pass');
  assert.equal(parsed.prospects[1].industry, 'Local Retail / Other');

  assert.equal(validateBackupJson({ bad: true }), null);
});

test('Goal Roadmap tracks $2k/$5k/$10k staircase and 2-3 monthly signings pace', () => {
  const clients: Client[] = [
    makeClient({ id: 'c1', tier: 'Tier 2', launchDate: '2026-12-03', status: 'Active' }), // $349, signed this month
    makeClient({ id: 'c2', tier: 'Tier 2', launchDate: '2026-12-10', status: 'Active' }), // $349, signed this month
    makeClient({ id: 'c3', tier: 'Tier 1', launchDate: '2026-08-01', status: 'Active' }), // $149
  ];
  const targets: GoalTargets = {
    phase1Mrr: 2000,
    phase1TargetDate: '2027-01-26',
    phase2Mrr: 5000,
    phase3Mrr: 10000,
    monthlySigningsMin: 2,
    monthlySigningsStretch: 3,
    manualSigningsThisMonth: 0,
    focusMantra: 'Full-time focus',
  };

  const roadmap = calculateGoalRoadmap(clients, targets, '2026-12-12');
  assert.equal(roadmap.currentMrr, 847);
  assert.equal(roadmap.signingsThisMonth, 2);
  assert.equal(roadmap.minSigningReached, true);
  assert.equal(roadmap.stretchSigningReached, false);
  assert.equal(roadmap.milestones.length, 3);
  assert.equal(roadmap.milestones[0].targetMrr, 2000);
  assert.equal(roadmap.milestones[0].remainingMrr, 1153);
  assert.equal(roadmap.milestones[1].targetMrr, 5000);
  assert.equal(roadmap.milestones[2].targetMrr, 10000);
  assert.ok(roadmap.milestones[0].monthsAtStretchPace <= roadmap.milestones[0].monthsAtMinPace);
  assert.equal(roadmap.projectionPoints.length, 13);
});

test('Task classifier buckets overdue, today, upcoming, and completed accurately', () => {
  const tasks: FollowUpTask[] = [
    { id: 't1', title: 'Overdue call', dueDate: '2026-12-10', priority: 'High', category: 'Call', completed: false, notes: '' },
    { id: 't2', title: 'Today demo', dueDate: '2026-12-12', priority: 'Medium', category: 'Demo Follow-Up', completed: false, notes: '' },
    { id: 't3', title: 'Tomorrow walk-in', dueDate: '2026-12-13', priority: 'Low', category: 'Walk-In', completed: false, notes: '' },
    { id: 't4', title: 'Done item', dueDate: '2026-12-09', priority: 'High', category: 'Call', completed: true, completedAt: '2026-12-11', notes: '' },
  ];
  const buckets = classifyTasks(tasks, '2026-12-12');
  assert.equal(buckets.overdue.length, 1);
  assert.equal(buckets.today.length, 1);
  assert.equal(buckets.upcoming.length, 1);
  assert.equal(buckets.completed.length, 1);
});

test('Notification builder prioritizes critical website bugs, SSL warnings, and overdue tasks', () => {
  const sites: TrackedWebsite[] = [
    {
      id: 's1',
      name: 'Table Rock HVAC',
      url: 'https://tablerockhvac.example.com',
      hostingProvider: 'Vercel',
      healthStatus: 'Warning',
      sslStatus: 'Expiring Soon',
      uptimePercent: 99.1,
      lastCheckedAt: '2026-12-12T10:00:00Z',
      launchDate: '2026-11-01',
      notes: '',
      bugs: [
        { id: 'b1', title: '404 Quote CTA', description: 'Broken link', severity: 'Critical', status: 'Open', reportedAt: '2026-12-12' },
        { id: 'b2', title: 'Old resolved bug', description: 'Fixed', severity: 'Low', status: 'Resolved', reportedAt: '2026-12-01', resolvedAt: '2026-12-02' },
      ],
    },
  ];
  const tasks: FollowUpTask[] = [
    { id: 't1', title: 'Call lead', dueDate: '2026-12-11', priority: 'High', category: 'Call', completed: false, notes: '' },
  ];
  const compliance: ComplianceItem[] = [
    { id: 'c1', category: 'Oregon Formation', title: 'Sign Operating Agreement', guidance: '', completed: false, requiredForLaunch: true, note: '' },
  ];

  const notifications = buildNotifications(sites, tasks, compliance, '2026-12-12');
  assert.equal(notifications.length, 4); // 1 open bug (resolved excluded) + 1 SSL expiring + 1 overdue task + 1 compliance summary
  assert.equal(notifications[0].severity, 'critical');
  assert.ok(notifications.some((n) => n.bugId === 'b1'));
  assert.ok(!notifications.some((n) => n.bugId === 'b2'));
});

test('Business efficiency score increases when compliance items are checked and bugs resolved', () => {
  const clients = [makeClient()];
  const sitesWithBug: TrackedWebsite[] = [
    {
      id: 's1',
      name: 'Client Site',
      url: 'https://example.com',
      hostingProvider: 'Cloudflare',
      healthStatus: 'Warning',
      sslStatus: 'Valid',
      uptimePercent: 99.5,
      lastCheckedAt: '2026-12-12T10:00:00Z',
      launchDate: '2026-11-01',
      notes: '',
      bugs: [{ id: 'b1', title: 'Broken form', description: '', severity: 'Critical', status: 'Open', reportedAt: '2026-12-12' }],
    },
  ];
  const sitesClean: TrackedWebsite[] = [
    { ...sitesWithBug[0], healthStatus: 'Healthy', bugs: [{ ...sitesWithBug[0].bugs[0], status: 'Resolved' }] },
  ];
  const complianceOpen: ComplianceItem[] = [
    { id: 'c1', category: 'Oregon Formation', title: 'LLC', guidance: '', completed: false, requiredForLaunch: true, note: '' },
    { id: 'c2', category: 'Banking & Taxes', title: 'Bank', guidance: '', completed: false, requiredForLaunch: true, note: '' },
  ];
  const complianceDone = complianceOpen.map((c) => ({ ...c, completed: true }));

  const before = calculateBusinessEfficiency(clients, sitesWithBug, [], complianceOpen, '2026-12-12');
  const after = calculateBusinessEfficiency(clients, sitesClean, [], complianceDone, '2026-12-12');
  assert.ok(after.overallScore > before.overallScore);
  assert.equal(before.openBugCount, 1);
  assert.equal(after.openBugCount, 0);
  assert.equal(after.completedComplianceCount, 2);
});

