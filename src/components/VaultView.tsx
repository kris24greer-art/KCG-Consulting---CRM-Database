import { useState } from 'react';
import { ExternalLink, Copy, Pencil, Plus, Trash2, X, Check } from 'lucide-react';
import type { VaultLink } from '../types/crm';

interface VaultViewProps {
  links: VaultLink[];
  onUpdateLink: (id: string, updates: Partial<VaultLink>) => void;
  onAddLink: (link: Omit<VaultLink, 'id'>) => void;
  onDeleteLink: (id: string) => void;
  onNotify: (text: string) => void;
}

const CATEGORIES: VaultLink['category'][] = [
  'Website & Demos',
  'Google Drive',
  'Operations & Billing',
];

export function VaultView({
  links,
  onUpdateLink,
  onAddLink,
  onDeleteLink,
  onNotify,
}: VaultViewProps) {
  const [editingLink, setEditingLink] = useState<VaultLink | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VaultLink['category']>('Google Drive');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openEdit = (link: VaultLink) => {
    setCreatingNew(false);
    setEditingLink(link);
    setTitle(link.title);
    setCategory(link.category);
    setDescription(link.description);
    setUrl(link.url);
    setError('');
  };

  const openNew = () => {
    setEditingLink(null);
    setCreatingNew(true);
    setTitle('');
    setCategory('Google Drive');
    setDescription('');
    setUrl('https://');
    setError('');
  };

  const closeModal = () => {
    setEditingLink(null);
    setCreatingNew(false);
    setError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Link title is required.');
      return;
    }
    if (!url.trim() || !/^https?:\/\//i.test(url.trim())) {
      setError('Enter a valid URL starting with https:// or http://');
      return;
    }

    if (editingLink) {
      onUpdateLink(editingLink.id, {
        title: title.trim(),
        category,
        description: description.trim(),
        url: url.trim(),
      });
      onNotify(`Updated link: ${title.trim()}`);
    } else {
      onAddLink({
        title: title.trim(),
        category,
        description: description.trim(),
        url: url.trim(),
      });
      onNotify(`Added link: ${title.trim()}`);
    }
    closeModal();
  };

  const handleCopy = async (link: VaultLink) => {
    try {
      await navigator.clipboard.writeText(link.url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = link.url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(link.id);
    onNotify(`Copied URL for ${link.title}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const modalOpen = Boolean(editingLink || creatingNew);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Forms, Demos & Quick Links Vault
          </h1>
          <p className="mt-1 text-sm text-muted">
            One-tap launcher for live demos, Google Drive folders, GoHighLevel, and Stripe billing — edit any URL to save locally
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Quick Link</span>
        </button>
      </div>

      {CATEGORIES.map((cat) => {
        const items = links.filter((l) => l.category === cat);
        if (items.length === 0) return null;

        return (
          <section key={cat} className="space-y-3">
            <h2 className="font-display text-sm font-bold text-accent-hi">
              {cat}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {items.map((link) => (
                <article
                  key={link.id}
                  className="rounded-xl border border-hairline bg-surface p-5 flex flex-col justify-between gap-4 hover:border-hairline-hover transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-ink leading-snug">
                        {link.title}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(link)}
                          aria-label={`Edit URL for ${link.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteLink(link.id);
                            onNotify(`Removed ${link.title}`);
                          }}
                          aria-label={`Delete ${link.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-status-rose/15 hover:text-status-rose transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-muted leading-relaxed">
                      {link.description}
                    </p>
                    <div className="mt-2.5 text-[11px] text-muted/80 truncate font-mono">
                      {link.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-hairline">
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent/15 border border-accent/40 px-3 py-2 min-h-[42px] text-xs font-semibold text-accent-hi hover:bg-accent hover:text-accent-ink transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Link</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(link)}
                      aria-label={`Copy URL for ${link.title}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-2 min-h-[42px] text-xs font-semibold text-ink hover:border-accent/50 transition-colors"
                    >
                      {copiedId === link.id ? (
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
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {/* Edit / Add Link Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-hairline bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
              <h2 id="vault-modal-title" className="font-display text-lg font-bold text-ink">
                {editingLink ? 'Edit Quick Link' : 'Add Quick Link'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close link editor"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-status-rose/40 bg-status-rose/10 px-4 py-3 text-sm text-status-rose"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="vault-title" className="block text-xs font-medium text-muted mb-1.5">
                  Card Title *
                </label>
                <input
                  id="vault-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vault-category" className="block text-xs font-medium text-muted mb-1.5">
                  Category
                </label>
                <select
                  id="vault-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VaultLink['category'])}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="vault-url" className="block text-xs font-medium text-muted mb-1.5">
                  Destination URL *
                </label>
                <input
                  id="vault-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="vault-desc" className="block text-xs font-medium text-muted mb-1.5">
                  Short Description
                </label>
                <textarea
                  id="vault-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-hairline px-4 py-2.5 min-h-[44px] text-sm font-medium text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-accent px-5 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi"
                >
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
