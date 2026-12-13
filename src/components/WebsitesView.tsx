import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  ExternalLink,
  Globe,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BugSeverity,
  BugStatus,
  Client,
  SiteHealthStatus,
  SslStatus,
  TileDetailRequest,
  TrackedWebsite,
  WebsiteBug,
} from '../types/crm';
import { ModalLayover3D, TiltCard3D } from './Motion3D';

interface WebsitesViewProps {
  websites: TrackedWebsite[];
  clients: Client[];
  highlightedWebsiteId?: string | null;
  onAddWebsite: (data: Omit<TrackedWebsite, 'id' | 'bugs' | 'lastCheckedAt'>) => void;
  onUpdateWebsite: (id: string, updates: Partial<TrackedWebsite>) => void;
  onDeleteWebsite: (id: string) => void;
  onRunCheck: (websiteId: string) => void;
  onAddBug: (
    websiteId: string,
    bugData: Omit<WebsiteBug, 'id' | 'reportedAt' | 'status'>
  ) => void;
  onUpdateBugStatus: (websiteId: string, bugId: string, status: BugStatus) => void;
  onDeleteBug: (websiteId: string, bugId: string) => void;
  onOpenNotifications: () => void;
  onOpenTileDetail: (detail: TileDetailRequest) => void;
  onNotify: (msg: string, tone?: 'success' | 'warning') => void;
}

export function WebsitesView({
  websites,
  clients,
  highlightedWebsiteId,
  onAddWebsite,
  onUpdateWebsite,
  onDeleteWebsite,
  onRunCheck,
  onAddBug,
  onUpdateBugStatus,
  onDeleteBug,
  onOpenNotifications,
  onOpenTileDetail,
  onNotify,
}: WebsitesViewProps) {
  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<TrackedWebsite | null>(null);

  // Site form fields
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [clientId, setClientId] = useState('');
  const [hostingProvider, setHostingProvider] = useState('Cloudflare Pages');
  const [healthStatus, setHealthStatus] = useState<SiteHealthStatus>('Healthy');
  const [sslStatus, setSslStatus] = useState<SslStatus>('Valid');
  const [uptimePercent, setUptimePercent] = useState(99.9);
  const [launchDate, setLaunchDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  // Bug modal state
  const [bugModalSiteId, setBugModalSiteId] = useState<string | null>(null);
  const [bugTitle, setBugTitle] = useState('');
  const [bugDescription, setBugDescription] = useState('');
  const [bugSeverity, setBugSeverity] = useState<BugSeverity>('Medium');

  const stats = useMemo(() => {
    const healthy = websites.filter((w) => w.healthStatus === 'Healthy').length;
    const openBugs = websites.flatMap((w) => w.bugs.filter((b) => b.status !== 'Resolved'));
    const criticalBugs = openBugs.filter((b) => b.severity === 'Critical').length;
    const sslWarnings = websites.filter((w) => w.sslStatus !== 'Valid').length;
    return { total: websites.length, healthy, openBugs: openBugs.length, criticalBugs, sslWarnings };
  }, [websites]);

  const openAddSiteModal = () => {
    setEditingSite(null);
    setName('');
    setUrl('https://');
    setClientId('');
    setHostingProvider('Cloudflare Pages');
    setHealthStatus('Healthy');
    setSslStatus('Valid');
    setUptimePercent(99.9);
    setLaunchDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setSiteModalOpen(true);
  };

  const openEditSiteModal = (site: TrackedWebsite) => {
    setEditingSite(site);
    setName(site.name);
    setUrl(site.url);
    setClientId(site.clientId || '');
    setHostingProvider(site.hostingProvider);
    setHealthStatus(site.healthStatus);
    setSslStatus(site.sslStatus);
    setUptimePercent(site.uptimePercent);
    setLaunchDate(site.launchDate);
    setNotes(site.notes);
    setSiteModalOpen(true);
  };

  const handleSaveSite = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    const normalizedUrl = /^https?:\/\//i.test(url.trim())
      ? url.trim()
      : `https://${url.trim()}`;

    const payload = {
      name: name.trim(),
      url: normalizedUrl,
      clientId: clientId || undefined,
      hostingProvider: hostingProvider.trim() || 'Cloudflare Pages',
      healthStatus,
      sslStatus,
      uptimePercent: Math.min(100, Math.max(0, Number(uptimePercent) || 99.9)),
      launchDate: launchDate || new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
    };

    if (editingSite) {
      onUpdateWebsite(editingSite.id, payload);
      onNotify(`Updated ${payload.name}`);
    } else {
      onAddWebsite(payload);
      onNotify(`Added ${payload.name} to Live Websites monitor`);
    }
    setSiteModalOpen(false);
  };

  const handleCreateBug = (e: FormEvent) => {
    e.preventDefault();
    if (!bugModalSiteId || !bugTitle.trim()) return;
    onAddBug(bugModalSiteId, {
      title: bugTitle.trim(),
      description: bugDescription.trim() || 'Issue logged for follow-up.',
      severity: bugSeverity,
    });
    const siteName = websites.find((w) => w.id === bugModalSiteId)?.name ?? 'website';
    setBugModalSiteId(null);
    setBugTitle('');
    setBugDescription('');
    setBugSeverity('Medium');
    onNotify(`Alert pushed to Notification Center for ${siteName}`, 'warning');
  };

  const activeBugSite = websites.find((w) => w.id === bugModalSiteId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Live Websites &amp; Bug Monitor
          </h1>
          <p className="mt-1 text-sm text-muted">
            Click any status tile or website card to expand full diagnostics and issue history
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {stats.openBugs > 0 && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-2 rounded-xl border border-status-rose/40 bg-status-rose/10 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-status-rose hover:bg-status-rose/20 transition-colors"
            >
              <AlertTriangle className="h-4 w-4" />
              <span className="tabular-nums">{stats.openBugs} Open Bug Alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddSiteModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Track Website</span>
          </button>
        </div>
      </div>

      {/* Top Health Strip — All 4 Tiles Clickable */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'websites_overview' })}
          ariaLabel="Expand Tracked Live Sites portfolio"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="text-xs font-medium text-muted">Tracked Live Sites</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-[11px] text-muted">{stats.healthy} running healthy</div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'websites_bugs' })}
          ariaLabel="Expand Open Website Bugs queue"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="text-xs font-medium text-muted">Open Website Bugs</div>
          <div
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
              stats.openBugs > 0 ? 'text-status-rose' : 'text-status-emerald'
            }`}
          >
            {stats.openBugs}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {stats.criticalBugs} critical priority
          </div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'websites_ssl' })}
          ariaLabel="Expand SSL Certificate Security Audit"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="text-xs font-medium text-muted">SSL Certificate Status</div>
          <div
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
              stats.sslWarnings > 0 ? 'text-status-amber' : 'text-status-emerald'
            }`}
          >
            {stats.sslWarnings === 0 ? 'All Valid' : `${stats.sslWarnings} Warning`}
          </div>
          <div className="mt-1 text-[11px] text-muted">HTTPS &amp; auto-renewal</div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => onOpenTileDetail({ kind: 'websites_uptime' })}
          ariaLabel="Expand Average Portfolio Uptime ranking"
          className="rounded-xl border border-hairline bg-surface p-4"
        >
          <div className="text-xs font-medium text-muted">Avg Portfolio Uptime</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
            {websites.length > 0
              ? `${(
                  websites.reduce((sum, w) => sum + w.uptimePercent, 0) / websites.length
                ).toFixed(2)}%`
              : '—'}
          </div>
          <div className="mt-1 text-[11px] text-muted">Across active hosts</div>
        </TiltCard3D>
      </div>

      {/* Websites Portfolio Grid */}
      {websites.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-surface py-14 px-4 text-center">
          <Globe className="mx-auto h-10 w-10 text-accent" />
          <p className="mt-3 font-display text-base font-bold text-ink">
            No live websites tracked yet
          </p>
          <p className="mt-1 text-xs text-muted max-w-sm mx-auto">
            Add kcgconsultingor.com or any client site you launch to monitor health, SSL, and log bugs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {websites.map((site) => {
            const openBugs = site.bugs.filter((b) => b.status !== 'Resolved');
            const resolvedBugs = site.bugs.filter((b) => b.status === 'Resolved');
            const isHighlighted = highlightedWebsiteId === site.id;

            const healthBadge =
              site.healthStatus === 'Healthy'
                ? 'border-status-emerald/35 bg-status-emerald/15 text-status-emerald'
                : site.healthStatus === 'Warning'
                ? 'border-status-amber/35 bg-status-amber/15 text-status-amber'
                : 'border-status-rose/40 bg-status-rose/15 text-status-rose';

            return (
              <TiltCard3D
                key={site.id}
                maxTilt={3}
                onClick={() => onOpenTileDetail({ kind: 'website_single', websiteId: site.id })}
                ariaLabel={`Expand ${site.name} live website details`}
                className={`rounded-2xl border p-5 ${
                  isHighlighted
                    ? 'border-accent bg-surface ring-1 ring-accent/40'
                    : openBugs.length > 0
                    ? 'border-status-amber/40 bg-surface'
                    : 'border-hairline bg-surface'
                }`}
              >
                {/* Site Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-base font-bold text-ink truncate">
                        {site.name}
                      </h2>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${healthBadge}`}
                      >
                        {site.healthStatus}
                      </span>
                    </div>
                    <a
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1 inline-flex items-center gap-1 text-xs text-accent-hi hover:underline truncate max-w-full"
                    >
                      <span className="truncate">{site.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        onRunCheck(site.id);
                        onNotify(`Checked ${site.name} status`);
                      }}
                      title="Run status check"
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent/50 transition-colors"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-accent" />
                      <span className="hidden sm:inline">Check</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSiteModal(site)}
                      className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteWebsite(site.id);
                        onNotify(`Removed ${site.name}`);
                      }}
                      aria-label={`Remove ${site.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-status-rose transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Tech Metadata Strip */}
                <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted tabular-nums border-y border-hairline/70 py-2.5">
                  <span>Host: <strong className="text-ink">{site.hostingProvider}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        site.sslStatus === 'Valid'
                          ? 'text-status-emerald'
                          : site.sslStatus === 'Expiring Soon'
                          ? 'text-status-amber'
                          : 'text-status-rose'
                      }`}
                    />
                    SSL: <strong className="text-ink">{site.sslStatus}</strong>
                  </span>
                  <span>Uptime: <strong className="text-ink">{site.uptimePercent}%</strong></span>
                  <span>Launched: {site.launchDate}</span>
                </div>

                {site.notes && (
                  <p className="mt-3 text-xs text-muted leading-relaxed">{site.notes}</p>
                )}

                {/* Bugs & Issues Section */}
                <div className="mt-4 pt-3 border-t border-hairline/70 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Bug
                        className={`h-3.5 w-3.5 ${
                          openBugs.length > 0 ? 'text-status-rose' : 'text-status-emerald'
                        }`}
                      />
                      <span>
                        Bugs &amp; Issues ({openBugs.length} open
                        {resolvedBugs.length > 0 ? ` · ${resolvedBugs.length} resolved` : ''})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBugModalSiteId(site.id);
                        setBugTitle('');
                        setBugDescription('');
                        setBugSeverity('Medium');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-status-rose/35 bg-status-rose/10 px-2.5 py-1 text-xs font-semibold text-status-rose hover:bg-status-rose/20 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Log Bug</span>
                    </button>
                  </div>

                  {openBugs.length === 0 ? (
                    <div className="rounded-xl border border-hairline/70 bg-canvas/70 px-3.5 py-3 flex items-center gap-2 text-xs text-muted">
                      <CheckCircle2 className="h-4 w-4 text-status-emerald shrink-0" />
                      <span>Zero open bugs reported on this website.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {openBugs.map((bug) => {
                        const sevBadge =
                          bug.severity === 'Critical'
                            ? 'border-status-rose/40 bg-status-rose/15 text-status-rose'
                            : bug.severity === 'Medium'
                            ? 'border-status-amber/40 bg-status-amber/15 text-status-amber'
                            : 'border-accent/35 bg-accent/15 text-accent-hi';

                        return (
                          <div
                            key={bug.id}
                            className="rounded-xl border border-hairline bg-canvas p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase border ${sevBadge}`}
                                  >
                                    {bug.severity}
                                  </span>
                                  <span className="text-xs font-semibold text-ink">
                                    {bug.title}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-muted leading-relaxed">
                                  {bug.description}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-hairline/60">
                              <span className="text-[11px] text-muted tabular-nums">
                                Reported {bug.reportedAt} · {bug.status}
                              </span>
                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {bug.status === 'Open' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateBugStatus(site.id, bug.id, 'Investigating');
                                      onNotify('Marked bug as Investigating');
                                    }}
                                    className="rounded-md border border-hairline bg-surface px-2 py-1 text-[11px] font-semibold text-muted hover:text-ink"
                                  >
                                    Investigate
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateBugStatus(site.id, bug.id, 'Resolved');
                                    onNotify(`Resolved bug on ${site.name}`);
                                  }}
                                  className="rounded-md border border-status-emerald/40 bg-status-emerald/15 px-2.5 py-1 text-[11px] font-semibold text-status-emerald hover:bg-status-emerald/25"
                                >
                                  Resolve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteBug(site.id, bug.id)}
                                  aria-label="Delete bug"
                                  className="rounded-md border border-hairline bg-surface p-1 text-muted hover:text-status-rose"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </TiltCard3D>
            );
          })}
        </div>
      )}

      {/* Add / Edit Website 3D Modal */}
      <ModalLayover3D
        isOpen={siteModalOpen}
        onClose={() => setSiteModalOpen(false)}
        ariaLabel={editingSite ? 'Edit Tracked Website' : 'Add Live Website'}
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
          <h2 className="font-display text-lg font-bold text-ink">
            {editingSite ? 'Edit Live Website' : 'Track New Live Website'}
          </h2>
          <button
            type="button"
            onClick={() => setSiteModalOpen(false)}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveSite} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Website Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rogue Valley Roofing"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Live URL *</span>
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Linked Client (Optional)</span>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="">Agency / Own Site</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.businessName}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Hosting Provider</span>
              <input
                type="text"
                value={hostingProvider}
                onChange={(e) => setHostingProvider(e.target.value)}
                placeholder="Cloudflare Pages / Vercel / Netlify"
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Health</span>
              <select
                value={healthStatus}
                onChange={(e) => setHealthStatus(e.target.value as SiteHealthStatus)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Healthy">Healthy</option>
                <option value="Warning">Warning</option>
                <option value="Down">Down</option>
              </select>
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">SSL Status</span>
              <select
                value={sslStatus}
                onChange={(e) => setSslStatus(e.target.value as SslStatus)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Valid">Valid</option>
                <option value="Expiring Soon">Expiring Soon</option>
                <option value="Error">Error</option>
              </select>
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Uptime %</span>
              <input
                type="number"
                step="0.01"
                min={0}
                max={100}
                value={uptimePercent}
                onChange={(e) => setUptimePercent(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-muted">Launch Date</span>
            <input
              type="date"
              value={launchDate}
              onChange={(e) => setLaunchDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="DNS setup, form webhooks, or stack notes..."
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setSiteModalOpen(false)}
              className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              {editingSite ? 'Save Changes' : 'Add Website'}
            </button>
          </div>
        </form>
      </ModalLayover3D>

      {/* Log Bug 3D Modal */}
      <ModalLayover3D
        isOpen={bugModalSiteId !== null}
        onClose={() => setBugModalSiteId(null)}
        ariaLabel="Log Website Bug or Problem"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Log Website Bug / Problem
            </h2>
            <p className="text-xs text-muted">
              {activeBugSite ? activeBugSite.name : 'Selected site'} — instantly adds an alert to your Notification Center
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBugModalSiteId(null)}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreateBug} className="mt-4 space-y-4">
          <label className="block text-xs">
            <span className="font-medium text-muted">Bug / Problem Summary *</span>
            <input
              type="text"
              required
              value={bugTitle}
              onChange={(e) => setBugTitle(e.target.value)}
              placeholder="e.g., Contact form submit button not firing on mobile"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Severity</span>
            <select
              value={bugSeverity}
              onChange={(e) => setBugSeverity(e.target.value as BugSeverity)}
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="Critical">Critical (Down / Broken Leads)</option>
              <option value="Medium">Medium (Feature / Speed Issue)</option>
              <option value="Low">Low (Minor Visual Tweak)</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Details &amp; Steps to Fix</span>
            <textarea
              rows={3}
              value={bugDescription}
              onChange={(e) => setBugDescription(e.target.value)}
              placeholder="Which page/device is affected and what needs fixing..."
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setBugModalSiteId(null)}
              className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-status-rose px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              Log Bug &amp; Notify
            </button>
          </div>
        </form>
      </ModalLayover3D>
    </div>
  );
}
