import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  City,
  Industry,
  PipelineStage,
  Prospect,
  Tier,
  WebsiteStatus,
} from '../types/crm';
import {
  CITIES,
  INDUSTRIES,
  PIPELINE_STAGES,
  formatCurrency,
  getMonthlyRate,
  getSetupFee,
} from '../utils/businessLogic';

interface ProspectModalProps {
  isOpen: boolean;
  editingProspect: Prospect | null;
  onClose: () => void;
  onSave: (data: Omit<Prospect, 'id' | 'createdAt'>, existingId?: string) => void;
}

const WEBSITE_STATUSES: WebsiteStatus[] = [
  'No Website',
  'Outdated / Not Mobile',
  'Has Site — Needs Lead Engine',
];

export function ProspectModal({
  isOpen,
  editingProspect,
  onClose,
  onSave,
}: ProspectModalProps) {
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState<City>('Central Point');
  const [industry, setIndustry] = useState<Industry>('Auto & Detailing');
  const [websiteStatus, setWebsiteStatus] = useState<WebsiteStatus>('Outdated / Not Mobile');
  const [targetTier, setTargetTier] = useState<Tier>('Tier 2');
  const [foundingPartnerCandidate, setFoundingPartnerCandidate] = useState(true);
  const [stage, setStage] = useState<PipelineStage>('New Prospect');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingProspect) {
      setBusinessName(editingProspect.businessName);
      setOwnerName(editingProspect.ownerName);
      setPhone(editingProspect.phone);
      setEmail(editingProspect.email);
      setCity(editingProspect.city);
      setIndustry(editingProspect.industry);
      setWebsiteStatus(editingProspect.websiteStatus);
      setTargetTier(editingProspect.targetTier);
      setFoundingPartnerCandidate(editingProspect.foundingPartnerCandidate);
      setStage(editingProspect.stage);
      setNextFollowUpDate(editingProspect.nextFollowUpDate);
      setNotes(editingProspect.notes);
    } else {
      const twoDaysOut = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
      setBusinessName('');
      setOwnerName('');
      setPhone('');
      setEmail('');
      setCity('Central Point');
      setIndustry('Auto & Detailing');
      setWebsiteStatus('Outdated / Not Mobile');
      setTargetTier('Tier 2');
      setFoundingPartnerCandidate(true);
      setStage('New Prospect');
      setNextFollowUpDate(twoDaysOut);
      setNotes('');
    }
  }, [isOpen, editingProspect]);

  if (!isOpen) return null;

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
    onSave(
      {
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city,
        industry,
        websiteStatus,
        targetTier,
        foundingPartnerCandidate,
        stage,
        nextFollowUpDate,
        notes: notes.trim(),
      },
      editingProspect?.id
    );
    onClose();
  };

  const quotedSetup = getSetupFee(targetTier, foundingPartnerCandidate);
  const quotedMonthly = getMonthlyRate(targetTier);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prospect-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-hairline bg-surface shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <h2 id="prospect-modal-title" className="font-display text-lg font-bold text-ink">
            {editingProspect ? 'Edit Prospect' : 'Add New Prospect'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prospect modal"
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
              <label htmlFor="pros-business" className="block text-xs font-medium text-muted mb-1.5">
                Business Name *
              </label>
              <input
                id="pros-business"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Rogue Valley Detail Co."
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pros-owner" className="block text-xs font-medium text-muted mb-1.5">
                Owner Name *
              </label>
              <input
                id="pros-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Mike Reynolds"
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pros-phone" className="block text-xs font-medium text-muted mb-1.5">
                Phone
              </label>
              <input
                id="pros-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(541) 555-0199"
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pros-email" className="block text-xs font-medium text-muted mb-1.5">
                Email
              </label>
              <input
                id="pros-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@business.com"
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pros-city" className="block text-xs font-medium text-muted mb-1.5">
                City
              </label>
              <select
                id="pros-city"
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
              <label htmlFor="pros-industry" className="block text-xs font-medium text-muted mb-1.5">
                Industry
              </label>
              <select
                id="pros-industry"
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
              <label htmlFor="pros-website-status" className="block text-xs font-medium text-muted mb-1.5">
                Current Website Status
              </label>
              <select
                id="pros-website-status"
                value={websiteStatus}
                onChange={(e) => setWebsiteStatus(e.target.value as WebsiteStatus)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {WEBSITE_STATUSES.map((ws) => (
                  <option key={ws} value={ws}>
                    {ws}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pros-stage" className="block text-xs font-medium text-muted mb-1.5">
                Pipeline Stage
              </label>
              <select
                id="pros-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as PipelineStage)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {PIPELINE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pros-tier" className="block text-xs font-medium text-muted mb-1.5">
                Target Tier
              </label>
              <select
                id="pros-tier"
                value={targetTier}
                onChange={(e) => setTargetTier(e.target.value as Tier)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="Tier 1">Tier 1 — Pro Website & Care ($149/mo)</option>
                <option value="Tier 2">Tier 2 — Website + 60-Sec Lead Engine ($349/mo)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pros-followup" className="block text-xs font-medium text-muted mb-1.5">
                Next Follow-Up Date
              </label>
              <input
                id="pros-followup"
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-hairline bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={foundingPartnerCandidate}
                onChange={(e) => setFoundingPartnerCandidate(e.target.checked)}
                className="h-5 w-5 rounded border-hairline bg-surface accent-accent"
              />
              <div>
                <div className="text-sm font-semibold text-ink">
                  Founding Partner Candidate ($500 Off Setup)
                </div>
                <div className="text-xs text-muted">
                  Applies $500 setup discount toward your 5 local Founding Partner spots
                </div>
              </div>
            </label>
            <div className="text-right tabular-nums shrink-0">
              <div className="text-xs text-muted">Quoted Terms</div>
              <div className="text-sm font-bold text-accent-hi">
                {formatCurrency(quotedSetup)} setup + {formatCurrency(quotedMonthly)}/mo
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="pros-notes" className="block text-xs font-medium text-muted mb-1.5">
              Activity Notes
            </label>
            <textarea
              id="pros-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Walk-in context, missed-call demo reactions, decision maker notes..."
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-hairline px-4 py-2.5 min-h-[44px] text-sm font-medium text-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              {editingProspect ? 'Save Changes' : 'Create Prospect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
