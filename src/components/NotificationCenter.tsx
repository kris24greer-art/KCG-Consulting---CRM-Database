import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bug,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavModule, NotificationItem } from '../types/crm';

interface NotificationCenterProps {
  isOpen: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onResolveBug: (websiteId: string, bugId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onNavigate: (module: NavModule, entityId?: string) => void;
}

type FilterTab = 'all' | 'websites' | 'tasks' | 'compliance';

export function NotificationCenter({
  isOpen,
  notifications,
  onClose,
  onResolveBug,
  onCompleteTask,
  onNavigate,
}: NotificationCenterProps) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const counts = useMemo(() => {
    const websites = notifications.filter(
      (n) => n.category === 'website_bug' || n.category === 'site_health'
    ).length;
    const tasks = notifications.filter((n) => n.category === 'task_due').length;
    const compliance = notifications.filter((n) => n.category === 'compliance').length;
    return { all: notifications.length, websites, tasks, compliance };
  }, [notifications]);

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'websites') {
      return notifications.filter(
        (n) => n.category === 'website_bug' || n.category === 'site_health'
      );
    }
    if (filter === 'tasks') return notifications.filter((n) => n.category === 'task_due');
    return notifications.filter((n) => n.category === 'compliance');
  }, [notifications, filter]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end scene-3d"
          role="dialog"
          aria-modal="true"
          aria-label="Notifications and Website Bug Alerts"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-canvas/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%', rotateY: -10, opacity: 0.6 }}
            animate={{ x: 0, rotateY: 0, opacity: 1 }}
            exit={{ x: '100%', rotateY: -8, opacity: 0.4 }}
            transition={{ type: 'spring', stiffness: 330, damping: 32 }}
            style={{ transformOrigin: '100% 50%' }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline glass-layover"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 border border-accent/35 text-accent-hi">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-ink truncate">
                    Alert &amp; Bug Center
                  </h2>
                  <p className="text-xs text-muted truncate">
                    Live website bugs, SSL warnings &amp; urgent tasks
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-muted hover:text-ink hover:border-hairline-hover transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter tabs */}
            <div className="flex items-center gap-1.5 border-b border-hairline px-5 py-3 overflow-x-auto">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'websites', label: `Websites (${counts.websites})` },
                  { id: 'tasks', label: `Tasks (${counts.tasks})` },
                  { id: 'compliance', label: `Legal (${counts.compliance})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    filter === tab.id
                      ? 'bg-accent text-accent-ink'
                      : 'bg-canvas/70 text-muted hover:text-ink border border-hairline'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Alerts List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filtered.length === 0 ? (
                <div className="py-16 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-status-emerald" />
                  <p className="mt-3 font-display text-sm font-bold text-ink">
                    Zero alerts in this view
                  </p>
                  <p className="mt-1 text-xs text-muted max-w-xs mx-auto">
                    All tracked websites, SSL certificates, and urgent follow-ups are clear.
                  </p>
                </div>
              ) : (
                filtered.map((item) => {
                  const Icon =
                    item.category === 'website_bug'
                      ? Bug
                      : item.category === 'site_health'
                      ? Globe
                      : item.category === 'task_due'
                      ? ClipboardCheck
                      : ShieldCheck;

                  const severityAccent =
                    item.severity === 'critical'
                      ? 'text-status-rose border-status-rose/35 bg-status-rose/10'
                      : item.severity === 'warning'
                      ? 'text-status-amber border-status-amber/35 bg-status-amber/10'
                      : 'text-accent-hi border-accent/35 bg-accent/15';

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${severityAccent}`}
                        >
                          {item.severity === 'critical' ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              {item.category === 'website_bug'
                                ? 'Website Bug'
                                : item.category === 'site_health'
                                ? 'Site Health'
                                : item.category === 'task_due'
                                ? 'Follow-Up Task'
                                : 'Oregon Legal'}
                            </span>
                            <span className="text-[11px] text-muted tabular-nums">
                              {item.timestamp}
                            </span>
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold text-ink leading-snug">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-muted leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-hairline/70">
                        {item.websiteId && item.bugId && (
                          <button
                            type="button"
                            onClick={() => onResolveBug(item.websiteId!, item.bugId!)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-status-emerald/40 bg-status-emerald/15 px-3 py-1.5 text-xs font-semibold text-status-emerald hover:bg-status-emerald/25 transition-colors"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Bug Resolved</span>
                          </button>
                        )}
                        {item.taskId && (
                          <button
                            type="button"
                            onClick={() => onCompleteTask(item.taskId!)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-status-emerald/40 bg-status-emerald/15 px-3 py-1.5 text-xs font-semibold text-status-emerald hover:bg-status-emerald/25 transition-colors"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Complete Task</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onNavigate(item.targetModule, item.websiteId ?? item.taskId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent-hi transition-colors"
                        >
                          <span>Open</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
