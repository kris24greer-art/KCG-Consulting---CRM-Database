import { useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  Lock,
  Trash2,
  RotateCcw,
  Check,
  Palette,
} from 'lucide-react';
import type { CrmSettings, ThemeId } from '../types/crm';
import { THEME_PRESETS } from '../data/themes';
import { parseProspectsCsv } from '../utils/businessLogic';

interface SettingsViewProps {
  settings: CrmSettings;
  sampleRecordCount: number;
  onUpdateSettings: (updates: Partial<CrmSettings>) => void;
  onExportBackup: () => string;
  onImportBackup: (jsonText: string) => { ok: boolean; error?: string };
  onImportCsv: (csvText: string) => { imported: number; skipped: number };
  onClearSampleData: () => void;
  onRestoreSampleData: () => void;
  onLockNow: () => void;
  onNotify: (text: string, tone?: 'success' | 'warning') => void;
}

export function SettingsView({
  settings,
  sampleRecordCount,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onImportCsv,
  onClearSampleData,
  onRestoreSampleData,
  onLockNow,
  onNotify,
}: SettingsViewProps) {
  const [overheadInput, setOverheadInput] = useState(String(settings.monthlyOverhead));
  const [goalInput, setGoalInput] = useState(String(settings.mrrGoal));
  const [pinInput, setPinInput] = useState(settings.pinCode);
  const [pinError, setPinError] = useState('');

  const [csvText, setCsvText] = useState('');
  const [importError, setImportError] = useState('');
  const [confirmClearSample, setConfirmClearSample] = useState(false);

  const jsonFileRef = useRef<HTMLInputElement | null>(null);
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  const activeTheme: ThemeId = settings.theme ?? 'glacial-navy';

  const csvPreview = csvText.trim()
    ? parseProspectsCsv(csvText, new Date().toISOString().slice(0, 10))
    : null;

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const overhead = Math.max(0, Number(overheadInput) || 0);
    const mrrGoal = Math.max(500, Number(goalInput) || 6000);
    onUpdateSettings({ monthlyOverhead: overhead, mrrGoal });
    onNotify('Saved overhead & full-time MRR target');
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('PIN must be exactly 4 numeric digits.');
      return;
    }
    setPinError('');
    onUpdateSettings({ pinCode: pinInput });
    onNotify('Updated 4-digit privacy PIN');
  };

  const handleDownloadJson = () => {
    const json = onExportBackup();
    const dateStr = new Date().toISOString().slice(0, 10);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kcg-crm-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Downloaded kcg-crm-backup-${dateStr}.json`);
  };

  const handleJsonFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = onImportBackup(content);
      if (result.ok) {
        onNotify('CRM backup restored cleanly');
      } else {
        setImportError(result.error || 'Failed to import backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunCsvImport = () => {
    if (!csvText.trim()) return;
    const result = onImportCsv(csvText);
    if (result.imported > 0) {
      setCsvText('');
      onNotify(
        `Imported ${result.imported} prospect${result.imported === 1 ? '' : 's'} into Sales Pipeline`
      );
    } else {
      onNotify('No valid prospect rows found in CSV', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Settings & Data Backup
        </h1>
        <p className="mt-1 text-sm text-muted">
          Choose your executive color palette, sync phone & laptop via JSON backup, bulk-import CSV prospects & configure PIN lock
        </p>
      </div>

      {/* Color Theme Switcher */}
      <section
        aria-label="Color Palette & Theme"
        className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-accent-hi">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Executive Color Palette
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Switch instantly between 10 curated dark, monochrome, crimson &amp; daylight palettes (saved automatically).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {THEME_PRESETS.map((preset) => {
            const isSelected = activeTheme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onUpdateSettings({ theme: preset.id });
                  onNotify(`Switched theme to ${preset.name}`);
                }}
                className={`text-left rounded-xl border p-4 transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-accent bg-surface-hover'
                    : 'border-hairline bg-canvas hover:border-hairline-hover'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {preset.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-5 w-5 rounded-full border border-hairline"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent-hi">
                      <Check className="h-3.5 w-3.5" />
                      Active
                    </span>
                  )}
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-ink">
                    {preset.name}
                  </div>
                  <div className="mt-0.5 text-xs text-muted leading-snug">
                    {preset.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 1: JSON Backup & CSV Prospect Importer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* JSON Backup / Restore */}
        <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              JSON Backup & Cross-Device Restore
            </h2>
            <p className="mt-1 text-xs text-muted leading-relaxed">
              Save dated <span className="text-ink font-mono">.json</span> snapshots straight to Google Drive (<span className="text-accent-hi">05 - Security & Account Backups</span>) to move seamlessly between phone and laptop.
            </p>
          </div>

          <div className="rounded-xl border border-hairline bg-canvas p-4 flex items-center justify-between text-xs">
            <span className="text-muted">Last Exported Backup</span>
            <span className="font-semibold text-ink tabular-nums">
              {settings.lastBackupDate
                ? new Date(settings.lastBackupDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'Not exported yet'}
            </span>
          </div>

          {importError && (
            <div
              role="alert"
              className="rounded-xl border border-status-rose/40 bg-status-rose/10 px-4 py-3 text-xs text-status-rose"
            >
              {importError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 min-h-[46px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export Backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => jsonFileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-3 min-h-[46px] text-sm font-semibold text-ink hover:border-accent/60 hover:text-accent-hi transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>Import / Restore (.json)</span>
            </button>
            <input
              ref={jsonFileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleJsonFileChange}
              className="hidden"
              aria-label="Upload JSON backup file"
            />
          </div>
        </section>

        {/* CSV Prospect Importer */}
        <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                CSV Prospect Bulk Importer
              </h2>
              <p className="mt-1 text-xs text-muted">
                Format: <span className="font-mono text-accent-hi">Business Name, Owner, Phone, Email, City, Industry</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => csvFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 py-2 min-h-[38px] text-xs font-semibold text-ink hover:border-accent/60 shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-accent" />
              <span>Upload CSV</span>
            </button>
            <input
              ref={csvFileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              className="hidden"
              aria-label="Upload CSV prospect file"
            />
          </div>

          <textarea
            aria-label="Paste CSV prospect rows"
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`Business Name, Owner, Phone, Email, City, Industry\nRogue Tire & Brake, Dave Larson, (541) 555-0191, dave@roguetire.com, Central Point, Auto & Detailing`}
            className="w-full rounded-xl border border-hairline bg-canvas p-3 text-xs font-mono text-ink placeholder-muted/50 focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted tabular-nums">
              {csvPreview
                ? `Ready to import ${csvPreview.prospects.length} prospect${
                    csvPreview.prospects.length === 1 ? '' : 's'
                  }`
                : 'Paste rows or upload a .csv spreadsheet'}
            </div>
            <button
              type="button"
              disabled={!csvPreview || csvPreview.prospects.length === 0}
              onClick={handleRunCsvImport}
              className="rounded-xl bg-accent px-4 py-2.5 min-h-[42px] text-xs font-bold text-accent-ink hover:bg-accent-hi disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Import Prospects to Pipeline
            </button>
          </div>
        </section>
      </div>

      {/* Row 2: Business Targets, PIN Lock & Sample Data */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Targets */}
        <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-ink">
            Overhead & Full-Time Goal
          </h2>
          <p className="mt-1 text-xs text-muted">
            Powers your Dashboard net profit and full-time progress bar.
          </p>

          <form onSubmit={handleSaveTargets} className="mt-4 space-y-4">
            <div>
              <label htmlFor="set-overhead" className="block text-xs font-medium text-muted mb-1.5">
                Monthly Software / SMS Overhead ($)
              </label>
              <input
                id="set-overhead"
                type="number"
                min={0}
                value={overheadInput}
                onChange={(e) => setOverheadInput(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-goal" className="block text-xs font-medium text-muted mb-1.5">
                Full-Time Monthly MRR Goal ($)
              </label>
              <input
                id="set-goal"
                type="number"
                min={500}
                step={100}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              Save Targets
            </button>
          </form>
        </section>

        {/* Field Privacy PIN Lock */}
        <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Field Privacy PIN Lock
              </h2>
              <p className="mt-1 text-xs text-muted">
                Protect revenue figures when opening the CRM around prospects (default PIN: <span className="font-mono text-accent-hi">2026</span>).
              </p>
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-canvas p-3.5 cursor-pointer">
            <span className="text-sm font-medium text-ink">
              Require PIN on App Launch
            </span>
            <input
              type="checkbox"
              checked={settings.pinEnabled}
              onChange={(e) => {
                onUpdateSettings({ pinEnabled: e.target.checked });
                onNotify(
                  e.target.checked
                    ? 'PIN lock on launch enabled'
                    : 'PIN lock on launch disabled'
                );
              }}
              className="h-5 w-5 rounded accent-accent"
            />
          </label>

          <form onSubmit={handleSavePin} className="space-y-3">
            <div>
              <label htmlFor="set-pin" className="block text-xs font-medium text-muted mb-1.5">
                Custom 4-Digit PIN
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="set-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm font-mono tracking-widest text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 min-h-[42px] text-xs font-semibold text-ink hover:border-accent whitespace-nowrap"
                >
                  Save PIN
                </button>
              </div>
              {pinError && <p className="mt-1 text-xs text-status-rose">{pinError}</p>}
            </div>
          </form>

          <button
            type="button"
            onClick={onLockNow}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-accent/50 bg-accent/10 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-accent-hi hover:bg-accent/20 transition-colors"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock Screen Now</span>
          </button>
        </section>

        {/* Sample Data Management */}
        <section className="rounded-xl border border-hairline bg-surface p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Sample Southern Oregon Data
            </h2>
            <p className="mt-1 text-xs text-muted leading-relaxed">
              Pre-loaded fictional clients and prospects let you test every dashboard chart and workflow. Clear them in one click when ready for live KCG operations — your own records stay untouched.
            </p>
            <div className="mt-4 rounded-xl border border-hairline bg-canvas p-3.5 flex items-center justify-between text-xs">
              <span className="text-muted">Sample Records Active</span>
              <span className="font-bold text-ink tabular-nums">
                {sampleRecordCount}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {confirmClearSample ? (
              <div className="rounded-xl border border-status-rose/40 bg-status-rose/10 p-3 space-y-2.5">
                <p className="text-xs text-ink font-medium">
                  Remove all {sampleRecordCount} sample records?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearSampleData();
                      setConfirmClearSample(false);
                      onNotify('Sample data cleared — ready for live KCG records');
                    }}
                    className="flex-1 rounded-lg bg-status-rose px-3 py-2 text-xs font-bold text-white"
                  >
                    Yes, Clear Sample Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearSample(false)}
                    className="rounded-lg border border-hairline px-3 py-2 text-xs text-muted"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={sampleRecordCount === 0}
                onClick={() => setConfirmClearSample(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-status-rose/40 bg-status-rose/10 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-status-rose hover:bg-status-rose/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Sample Data</span>
              </button>
            )}

            {sampleRecordCount === 0 && (
              <button
                type="button"
                onClick={() => {
                  onRestoreSampleData();
                  onNotify('Restored Southern Oregon sample records');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2.5 min-h-[44px] text-xs font-semibold text-muted hover:text-ink transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Sample Data</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
