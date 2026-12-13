import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Client,
  FollowUpTask,
  Prospect,
  TaskCategory,
  TaskPriority,
  TrackedWebsite,
} from '../types/crm';
import { classifyTasks } from '../utils/businessLogic';
import { ModalLayover3D, TiltCard3D } from './Motion3D';

interface TasksViewProps {
  tasks: FollowUpTask[];
  prospects: Prospect[];
  clients: Client[];
  websites: TrackedWebsite[];
  onAddTask: (data: Omit<FollowUpTask, 'id'>) => void;
  onUpdateTask: (id: string, updates: Partial<FollowUpTask>) => void;
  onToggleComplete: (id: string) => void;
  onSnoozeTomorrow: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onNotify: (msg: string) => void;
}

type BucketTab = 'today_all' | 'overdue' | 'today' | 'upcoming' | 'completed';

const CATEGORIES: TaskCategory[] = [
  'Call',
  'Text / SMS',
  'Walk-In',
  'Demo Follow-Up',
  'Website Fix',
  'Admin / Legal',
];

const PRIORITIES: TaskPriority[] = ['High', 'Medium', 'Low'];

export function TasksView({
  tasks,
  prospects,
  clients,
  websites,
  onAddTask,
  onUpdateTask,
  onToggleComplete,
  onSnoozeTomorrow,
  onDeleteTask,
  onNotify,
}: TasksViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const buckets = useMemo(() => classifyTasks(tasks, todayIso), [tasks, todayIso]);

  const [activeTab, setActiveTab] = useState<BucketTab>('today_all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'All'>('All');

  // Quick-add bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('Call');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('High');

  // Full task modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<FollowUpTask | null>(null);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState('10:00');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [category, setCategory] = useState<TaskCategory>('Call');
  const [linkedValue, setLinkedValue] = useState('');
  const [notes, setNotes] = useState('');

  const linkOptions = useMemo(() => {
    return [
      ...prospects.map((p) => ({
        value: `prospect:${p.id}`,
        label: `Prospect · ${p.businessName} (${p.ownerName})`,
        type: 'prospect' as const,
        id: p.id,
        name: p.businessName,
        phone: p.phone,
      })),
      ...clients.map((c) => ({
        value: `client:${c.id}`,
        label: `Client · ${c.businessName} (${c.ownerName})`,
        type: 'client' as const,
        id: c.id,
        name: c.businessName,
        phone: c.phone,
      })),
      ...websites.map((w) => ({
        value: `website:${w.id}`,
        label: `Website · ${w.name}`,
        type: 'website' as const,
        id: w.id,
        name: w.name,
        phone: '',
      })),
    ];
  }, [prospects, clients, websites]);

  const visibleTasks = useMemo(() => {
    let base: FollowUpTask[] = [];
    if (activeTab === 'today_all') {
      base = [...buckets.overdue, ...buckets.today];
    } else if (activeTab === 'overdue') {
      base = buckets.overdue;
    } else if (activeTab === 'today') {
      base = buckets.today;
    } else if (activeTab === 'upcoming') {
      base = buckets.upcoming;
    } else {
      base = buckets.completed;
    }

    return base.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.title} ${t.linkedName ?? ''} ${t.notes} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, buckets, categoryFilter, searchQuery]);

  const handleQuickAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAddTask({
      title: quickTitle.trim(),
      dueDate: todayIso,
      priority: quickPriority,
      category: quickCategory,
      completed: false,
      notes: '',
    });
    setQuickTitle('');
    onNotify('Added daily follow-up task');
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDueDate(todayIso);
    setDueTime('10:00');
    setPriority('High');
    setCategory('Call');
    setLinkedValue('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (task: FollowUpTask) => {
    setEditingTask(task);
    setTitle(task.title);
    setDueDate(task.dueDate);
    setDueTime(task.dueTime || '');
    setPriority(task.priority);
    setCategory(task.category);
    setLinkedValue(
      task.linkedType && task.linkedId ? `${task.linkedType}:${task.linkedId}` : ''
    );
    setNotes(task.notes);
    setModalOpen(true);
  };

  const handleSaveModal = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const match = linkOptions.find((o) => o.value === linkedValue);
    const payload: Omit<FollowUpTask, 'id'> = {
      title: title.trim(),
      dueDate: dueDate || todayIso,
      dueTime: dueTime || undefined,
      priority,
      category,
      completed: editingTask ? editingTask.completed : false,
      completedAt: editingTask?.completedAt,
      linkedType: match?.type,
      linkedId: match?.id,
      linkedName: match?.name,
      linkedPhone: match?.phone || undefined,
      notes: notes.trim(),
    };

    if (editingTask) {
      onUpdateTask(editingTask.id, payload);
      onNotify('Updated follow-up task');
    } else {
      onAddTask(payload);
      onNotify('Created follow-up task');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Daily Follow-Ups &amp; Tasks
          </h1>
          <p className="mt-1 text-sm text-muted">
            Your daily execution queue — calls, walk-ins, demos, and website fixes in one place
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 min-h-[44px] text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* 4 Daily Execution Summary Cards — Clickable Bucket Filters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <TiltCard3D
          onClick={() => setActiveTab('overdue')}
          ariaLabel="View overdue tasks"
          className={`rounded-xl border bg-surface p-4 ${
            activeTab === 'overdue' ? 'border-accent ring-1 ring-accent/40' : 'border-hairline'
          }`}
        >
          <div className="text-xs font-medium text-muted">Overdue</div>
          <div
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
              buckets.overdue.length > 0 ? 'text-status-rose' : 'text-ink'
            }`}
          >
            {buckets.overdue.length}
          </div>
          <div className="mt-1 text-[11px] text-muted">Click to view overdue</div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => setActiveTab('today')}
          ariaLabel="View tasks due today"
          className={`rounded-xl border bg-surface p-4 ${
            activeTab === 'today' ? 'border-accent ring-1 ring-accent/40' : 'border-hairline'
          }`}
        >
          <div className="text-xs font-medium text-muted">Due Today</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-accent-hi tabular-nums">
            {buckets.today.length}
          </div>
          <div className="mt-1 text-[11px] text-muted">Scheduled for {todayIso}</div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => setActiveTab('upcoming')}
          ariaLabel="View upcoming tasks"
          className={`rounded-xl border bg-surface p-4 ${
            activeTab === 'upcoming' ? 'border-accent ring-1 ring-accent/40' : 'border-hairline'
          }`}
        >
          <div className="text-xs font-medium text-muted">Upcoming</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-ink tabular-nums">
            {buckets.upcoming.length}
          </div>
          <div className="mt-1 text-[11px] text-muted">Click to view upcoming</div>
        </TiltCard3D>
        <TiltCard3D
          onClick={() => setActiveTab('completed')}
          ariaLabel="View completed tasks"
          className={`rounded-xl border bg-surface p-4 ${
            activeTab === 'completed' ? 'border-accent ring-1 ring-accent/40' : 'border-hairline'
          }`}
        >
          <div className="text-xs font-medium text-muted">Completed</div>
          <div className="mt-1.5 font-display text-2xl font-bold text-status-emerald tabular-nums">
            {buckets.completed.length}
          </div>
          <div className="mt-1 text-[11px] text-muted">Click to view completed</div>
        </TiltCard3D>
      </div>

      {/* Quick-Add Bar for Today */}
      <form
        onSubmit={handleQuickAdd}
        className="rounded-2xl border border-hairline bg-surface p-3.5 sm:p-4 flex flex-col md:flex-row gap-2.5"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick add a task for today (e.g., Call Central Point Tire Shop at 2pm)..."
          className="flex-1 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <select
            aria-label="Quick task category"
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
            className="rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Quick task priority"
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
            className="rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 min-h-[42px] text-xs font-semibold text-accent-ink hover:bg-accent-hi transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add for Today</span>
          </button>
        </div>
      </form>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              {
                id: 'today_all',
                label: `Today's Focus (${buckets.overdue.length + buckets.today.length})`,
              },
              { id: 'overdue', label: `Overdue (${buckets.overdue.length})` },
              { id: 'today', label: `Today (${buckets.today.length})` },
              { id: 'upcoming', label: `Upcoming (${buckets.upcoming.length})` },
              { id: 'completed', label: `Completed (${buckets.completed.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-accent text-accent-ink'
                  : 'border border-hairline bg-surface text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="w-full rounded-xl border border-hairline bg-surface pl-8 pr-3 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by task category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'All')}
            className="rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {visibleTasks.length === 0 ? (
          <div className="rounded-2xl border border-hairline bg-surface py-12 px-4 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-status-emerald" />
            <p className="mt-3 font-display text-sm font-bold text-ink">
              Nothing pending in this view
            </p>
            <p className="mt-1 text-xs text-muted">
              Use the quick-add bar above to line up your next calls, walk-ins, or site updates.
            </p>
          </div>
        ) : (
          visibleTasks.map((task) => {
            const isOverdue = !task.completed && task.dueDate < todayIso;
            const priorityClass =
              task.priority === 'High'
                ? 'border-status-rose/35 bg-status-rose/10 text-status-rose'
                : task.priority === 'Medium'
                ? 'border-status-amber/35 bg-status-amber/10 text-status-amber'
                : 'border-hairline bg-canvas text-muted';

            return (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-xl border p-4 transition-colors ${
                  task.completed
                    ? 'border-hairline/70 bg-surface/60 opacity-75'
                    : isOverdue
                    ? 'border-status-rose/35 bg-surface'
                    : 'border-hairline bg-surface hover:border-hairline-hover'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleComplete(task.id);
                      onNotify(
                        task.completed ? 'Moved task back to active' : `Completed: ${task.title}`
                      );
                    }}
                    aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:text-status-emerald transition-colors"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-status-emerald" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          task.completed ? 'line-through text-muted' : 'text-ink'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${priorityClass}`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isOverdue ? 'text-status-rose font-semibold' : ''
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        {task.dueDate}
                        {task.dueTime ? ` · ${task.dueTime}` : ''}
                      </span>
                      <span>· {task.category}</span>
                      {task.linkedName && (
                        <span className="text-accent-hi font-medium">
                          · {task.linkedName}
                        </span>
                      )}
                    </div>

                    {task.notes && (
                      <p className="mt-2 text-xs text-muted leading-relaxed">
                        {task.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                    {task.linkedPhone && !task.completed && (
                      <a
                        href={`tel:${task.linkedPhone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-accent/35 bg-accent/15 px-2.5 py-1.5 text-xs font-semibold text-accent-hi hover:bg-accent/25 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Call</span>
                      </a>
                    )}
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => {
                          onSnoozeTomorrow(task.id);
                          onNotify('Snoozed task to tomorrow');
                        }}
                        title="Snooze to tomorrow"
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink hover:border-hairline-hover transition-colors"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>+1d</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label="Edit task"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink transition-colors"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTask(task.id);
                        onNotify('Deleted task');
                      }}
                      aria-label="Delete task"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-status-rose transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Add / Edit Task 3D Modal */}
      <ModalLayover3D
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        ariaLabel={editingTask ? 'Edit Follow-Up Task' : 'New Follow-Up Task'}
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-hairline">
          <h2 className="font-display text-lg font-bold text-ink">
            {editingTask ? 'Edit Follow-Up Task' : 'Schedule Follow-Up Task'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-canvas text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveModal} className="mt-4 space-y-4">
          <label className="block text-xs">
            <span className="font-medium text-muted">Task / Action *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Walk in with QR demo card at Rogue Valley Tire"
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Due Date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Time (Optional)</span>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-medium text-muted">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="font-medium text-muted">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-muted">Link to Prospect, Client, or Website</span>
            <select
              value={linkedValue}
              onChange={(e) => setLinkedValue(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              <option value="">None (General KCG Task)</option>
              {linkOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-muted">Notes / Next Step</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Talking points, pricing context, or follow-up reminder..."
              className="mt-1.5 w-full rounded-xl border border-hairline bg-canvas px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hi transition-colors"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalLayover3D>
    </div>
  );
}
