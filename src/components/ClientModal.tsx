import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { City, Client, ClientStatus, Industry, Tier } from '../types/crm';
import {
  CITIES,
  INDUSTRIES,
  createEmptyChecklist,
  formatCurrency,
  getMonthlyRate,
  getSetupFee,
} from '../utils/businessLogic';

interface ClientModalProps {
  isOpen: boolean;
  editingClient: Client | null;
  onClose: () => void;
  onSaveNew: (client: Omit<Client, 'id'>) => void;
  onSaveEdit: (id: string, updates: Partial<Client>) => void;
}

export function ClientModal({
  isOpen,
  editingClient,
  onClose,
  onSaveNew,
  onSaveEdit,
}: ClientModalProps) {
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState<City>('Central Point');
  const [industry, setIndustry] = useState<Industry>('Auto & Detailing');
  const [tier, setTier] = useState<Tier>('Tier 2');
  const [foundingPartner, setFoundingPartner] = useState(false);
  const [setupFeePaid, setSetupFeePaid] = useState(true);
  const [launchDate, setLaunchDate] = useState('');
  const [monthsPaid, setMonthsPaid] = useState(1);
  const [status, setStatus] = useState<ClientStatus>('Active');
  const [liveWebsiteUrl, setLiveWebsiteUrl] = useState('');
  const [domainRegistrar, setDomainRegistrar] = useState('');
  const [trackingSmsNumber, setTrackingSmsNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingClient) {
      setBusinessName(editingClient.businessName);
      setOwnerName(editingClient.ownerName);
      setPhone(editingClient.phone);
      setEmail(editingClient.email);
      setCity(editingClient.city);
      setIndustry(editingClient.industry);
      setTier(editingClient.tier);
      setFoundingPartner(editingClient.foundingPartner);
      setSetupFeePaid(editingClient.setupFeePaid);
      setLaunchDate(editingClient.launchDate);
      setMonthsPaid(editingClient.monthsPaid);
      setStatus(editingClient.status);
      setLiveWebsiteUrl(editingClient.liveWebsiteUrl);
      setDomainRegistrar(editingClient.domainRegistrar);
      setTrackingSmsNumber(editingClient.trackingSmsNumber);
      setNotes(editingClient.notes);
    } else {
      setBusinessName('');
      setOwnerName('');
      setPhone('');
      setEmail('');
      setCity('Central Point');
      setIndustry('Auto & Detailing');
      setTier('Tier 2');
      setFoundingPartner(false);
      setSetupFeePaid(true);
      setLaunchDate(new Date().toISOString().slice(0, 10));
      setMonthsPaid(1);
      setStatus('Active');
      setLiveWebsiteUrl('');
      setDomainRegistrar('');
      setTrackingSmsNumber('');
      setNotes('');
    }
  }, [isOpen, editingClient]);

  if (!isOpen) return null;

  const setupAmount = getSetupFee(tier, foundingPartner);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setError('Business Name is required.');
      return;
    }
    if (!ownerName.trim()) {
      setError('Owner Name is required.');
      return;
    }

    if (editingClient) {
      onSaveEdit(editingClient.id, {
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city,
        industry,
        tier,
        foundingPartner,
        setupFeeAmount: setupAmount,
        setupFeePaid,
        launchDate,
        monthsPaid: Math.max(0, monthsPaid),
        status,
        liveWebsiteUrl: liveWebsiteUrl.trim(),
        domainRegistrar: domainRegistrar.trim(),
        trackingSmsNumber: trackingSmsNumber.trim(),
        notes: notes.trim(),
      });
    } else {
      const checklist = createEmptyChecklist();
      checklist.setupFeePaid = setupFeePaid;
      onSaveNew({
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city,
        industry,
        tier,
        foundingPartner,
        setupFeeAmount: setupAmount,
        setupFeePaid,
        launchDate: launchDate || new Date().toISOString().slice(0, 10),
        monthsPaid: Math.max(0, monthsPaid),
        status,
        billingStatus: 'Paid',
        buyoutCompleted: false,
        checklist,
        monthlyEdits: [],
        missedCallsCaught: 0,
        googleReviewsRequested: 0,
        liveWebsiteUrl: liveWebsiteUrl.trim(),
        domainRegistrar: domainRegistrar.trim(),
        trackingSmsNumber: trackingSmsNumber.trim(),
        notes: notes.trim(),
      });
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-hairline bg-surface shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <h2 id="client-modal-title" className="font-display text-lg font-bold text-ink">
            {editingClient ? `Edit Client — ${editingClient.businessName}` : 'Add Active Client'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close client modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-status-rose/40 bg-status-rose/10 px-4 py-3 text-sm text-status-rose"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cli-business" className="block text-xs font-medium text-muted mb-1.5">
                Business Name *
              </label>
              <input
                id="cli-business"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cli-owner" className="block text-xs font-medium text-muted mb-1.5">
                Owner Name *
              </label>
              <input
                id="cli-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cli-phone" className="block text-xs font-medium text-muted mb-1.5">
                Phone
              </label>
              <input
                id="cli-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cli-email" className="block text-xs font-medium text-muted mb-1.5">
                Email
              </label>
              <input
                id="cli-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cli-city" className="block text-xs font-medium text-muted mb-1.5">
                City
              </label>
              <select
                id="cli-city"
                value={city}
                onChange={(e) => setCity(e.target.value as City)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cli-industry" className="block text-xs font-medium text-muted mb-1.5">
                Industry
              </label>
              <select
                id="cli-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value as Industry)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cli-tier" className="block text-xs font-medium text-muted mb-1.5">
                Service Tier
              </label>
              <select
                id="cli-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as Tier)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Tier 1">Tier 1 — Pro Website & Care ($149/mo)</option>
                <option value="Tier 2">Tier 2 — Website + 60-Sec Lead Engine ($349/mo)</option>
              </select>
            </div>

            <div>
              <label htmlFor="cli-status" className="block text-xs font-medium text-muted mb-1.5">
                Account Status
              </label>
              <select
                id="cli-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Paused">Paused</option>
                <option value="Churned">Churned</option>
              </select>
            </div>

            <div>
              <label htmlFor="cli-launch" className="block text-xs font-medium text-muted mb-1.5">
                Launch Date
              </label>
              <input
                id="cli-launch"
                type="date"
                value={launchDate}
                onChange={(e) => setLaunchDate(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cli-months" className="block text-xs font-medium text-muted mb-1.5">
                Consecutive Paid Months
              </label>
              <input
                id="cli-months"
                type="number"
                min={0}
                max={60}
                value={monthsPaid}
                onChange={(e) => setMonthsPaid(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-canvas p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
              <input
                type="checkbox"
                checked={foundingPartner}
                onChange={(e) => setFoundingPartner(e.target.checked)}
                className="h-5 w-5 rounded accent-accent"
              />
              <span>Founding Partner ($500 Off)</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-ink">
              <input
                type="checkbox"
                checked={setupFeePaid}
                onChange={(e) => setSetupFeePaid(e.target.checked)}
                className="h-5 w-5 rounded accent-status-emerald"
              />
              <span className="tabular-nums">
                Setup Fee Paid ({formatCurrency(setupAmount)} · {formatCurrency(getMonthlyRate(tier))}/mo)
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="cli-url" className="block text-xs font-medium text-muted mb-1.5">
                Live Website URL
              </label>
              <input
                id="cli-url"
                type="url"
                value={liveWebsiteUrl}
                onChange={(e) => setLiveWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-registrar" className="block text-xs font-medium text-muted mb-1.5">
                Domain Registrar
              </label>
              <input
                id="cli-registrar"
                type="text"
                value={domainRegistrar}
                onChange={(e) => setDomainRegistrar(e.target.value)}
                placeholder="Cloudflare, GoDaddy..."
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cli-sms" className="block text-xs font-medium text-muted mb-1.5">
                Dedicated (541) SMS #
              </label>
              <input
                id="cli-sms"
                type="text"
                value={trackingSmsNumber}
                onChange={(e) => setTrackingSmsNumber(e.target.value)}
                placeholder="(541) 555-0190"
                className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cli-notes" className="block text-xs font-medium text-muted mb-1.5">
              Internal Client Notes
            </label>
            <textarea
              id="cli-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-hairline px-4 py-2.5 min-h-[44px] text-sm font-medium text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              {editingClient ? 'Save Client' : 'Add Active Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
