import { useState } from 'react';
import { X, Copy, Check, Phone } from 'lucide-react';
import type { Prospect } from '../types/crm';
import { generatePersonalizedPitch } from '../utils/businessLogic';

interface PitchDrawerProps {
  prospect: Prospect | null;
  onClose: () => void;
  onCopied: (label: string) => void;
}

type PitchTab = 'walkin' | 'cold' | 'postdemo' | 'objections';

export function PitchDrawer({ prospect, onClose, onCopied }: PitchDrawerProps) {
  const [activeTab, setActiveTab] = useState<PitchTab>('walkin');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!prospect) return null;

  const pitch = generatePersonalizedPitch(prospect);

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    onCopied(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pitch-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-surface border-l border-hairline h-full flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
          <div className="min-w-0">
            <h2 id="pitch-drawer-title" className="font-display text-lg font-bold text-ink truncate">
              Personalized Pitch — {prospect.businessName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{prospect.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>{prospect.city}</span>
              <span aria-hidden="true">·</span>
              <span>{prospect.targetTier}</span>
              {prospect.phone && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`tel:${prospect.phone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1 text-accent-hi hover:underline"
                  >
                    <Phone className="h-3 w-3" />
                    {prospect.phone}
                  </a>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close personalized pitch drawer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Template Tabs */}
        <div className="px-6 pt-4 pb-2 border-b border-hairline flex flex-wrap gap-1.5">
          {[
            { id: 'walkin' as const, label: '1. Walk-In / Call' },
            { id: 'cold' as const, label: '2. Cold Text / Email' },
            { id: 'postdemo' as const, label: '3. Post-Demo Text' },
            { id: 'objections' as const, label: '4. Objections' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-2 min-h-[40px] text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-accent text-accent-ink'
                  : 'bg-canvas text-muted border border-hairline hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Script Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'walkin' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Walk-In / Cold Call Opener
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Auto-filled for {prospect.ownerName} at {prospect.businessName}.
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-canvas p-4 text-sm leading-relaxed text-ink whitespace-pre-line">
                {pitch.walkInOpener}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(pitch.walkInOpener, 'walkin', 'Walk-In / Cold Call Opener')
                }
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
              >
                {copiedKey === 'walkin' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied to Clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Walk-In Opener</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeTab === 'cold' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Cold Text / Email ($500 Off Founding Partner Hook)
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Ready to paste into SMS, Gmail, or Instagram DM.
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-canvas p-4 text-sm leading-relaxed text-ink whitespace-pre-line">
                {pitch.coldTextEmail}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(pitch.coldTextEmail, 'cold', 'Cold Text / Email Pitch')
                }
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
              >
                {copiedKey === 'cold' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied to Clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Cold Text / Email</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeTab === 'postdemo' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Post-Demo Follow-Up Text
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Send 24–48 hours after sharing the live 60-second missed-call demo.
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-canvas p-4 text-sm leading-relaxed text-ink whitespace-pre-line">
                {pitch.postDemoFollowUp}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(pitch.postDemoFollowUp, 'postdemo', 'Post-Demo Follow-Up Text')
                }
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
              >
                {copiedKey === 'postdemo' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied to Clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Post-Demo Follow-Up</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeTab === 'objections' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Objection Quick-Reference
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Tap any reply to copy or read verbatim during a call.
                </p>
              </div>
              {pitch.objections.map((obj, idx) => {
                const key = `obj-${idx}`;
                return (
                  <div
                    key={obj.question}
                    className="rounded-xl border border-hairline bg-canvas p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-accent-hi">
                        {obj.question}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(obj.answer, key, `Objection reply: ${obj.question}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent/50 transition-colors shrink-0"
                      >
                        {copiedKey === key ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-status-emerald" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-muted" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-sm leading-relaxed text-ink">
                      {obj.answer}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
