import { useCallback, useEffect, useState } from 'react';
import type {
  BillingStatus,
  BugStatus,
  Client,
  ComplianceItem,
  CrmSettings,
  CrmState,
  FollowUpTask,
  GoalTargets,
  OnboardingChecklist,
  PipelineStage,
  Prospect,
  TrackedWebsite,
  VaultLink,
  WebsiteBug,
} from '../types/crm';
import {
  createSeedState,
  getDefaultComplianceItems,
  getDefaultGoalTargets,
  getDefaultSampleTasks,
  getDefaultSampleWebsites,
} from '../data/seedData';
import {
  convertProspectToClient,
  parseProspectsCsv,
  validateBackupJson,
} from '../utils/businessLogic';

const STORAGE_KEY = 'kcg_owner_hub_crm_v1';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function hydrateWithDefaults(rawObj: unknown): CrmState | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const candidate = rawObj as Partial<CrmState>;
  const validated = validateBackupJson(rawObj);
  if (!validated) return null;

  return {
    ...validated,
    websites: Array.isArray(candidate.websites)
      ? candidate.websites
      : getDefaultSampleWebsites(),
    tasks: Array.isArray(candidate.tasks) ? candidate.tasks : getDefaultSampleTasks(),
    complianceItems:
      Array.isArray(candidate.complianceItems) && candidate.complianceItems.length > 0
        ? candidate.complianceItems
        : getDefaultComplianceItems(),
    goalTargets: candidate.goalTargets
      ? { ...getDefaultGoalTargets(), ...candidate.goalTargets }
      : getDefaultGoalTargets(),
  };
}

function loadInitialState(): CrmState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const hydrated = hydrateWithDefaults(JSON.parse(raw));
    if (hydrated) {
      return hydrated;
    }
  } catch {
    // Fallback to seed data if storage is unreadable
  }
  return createSeedState();
}

export function useCrmStore() {
  const [state, setState] = useState<CrmState>(loadInitialState);
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const initial = loadInitialState();
    return initial.settings.pinEnabled;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const activeTheme = state.settings.theme ?? 'glacial-navy';
    document.documentElement.dataset.theme = activeTheme;
  }, [state.settings.theme]);

  // --- Prospects ---
  const addProspect = useCallback(
    (data: Omit<Prospect, 'id' | 'createdAt'>): Prospect => {
      const created: Prospect = {
        ...data,
        id: generateId('pros'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        prospects: [created, ...prev.prospects],
      }));
      return created;
    },
    []
  );

  const updateProspect = useCallback((id: string, updates: Partial<Prospect>) => {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
  }, []);

  const moveProspectStage = useCallback((id: string, stage: PipelineStage) => {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => (p.id === id ? { ...p, stage } : p)),
    }));
  }, []);

  const deleteProspect = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.filter((p) => p.id !== id),
    }));
  }, []);

  const convertProspect = useCallback((prospectId: string): Client | null => {
    let createdClient: Client | null = null;
    setState((prev) => {
      const target = prev.prospects.find((p) => p.id === prospectId);
      if (!target) return prev;
      const newClient = convertProspectToClient(
        target,
        new Date().toISOString(),
        generateId('cli')
      );
      createdClient = newClient;
      return {
        ...prev,
        prospects: prev.prospects.filter((p) => p.id !== prospectId),
        clients: [newClient, ...prev.clients],
      };
    });
    return createdClient;
  }, []);

  // --- Clients ---
  const addClient = useCallback((clientData: Omit<Client, 'id'>): Client => {
    const created: Client = {
      ...clientData,
      id: generateId('cli'),
    };
    setState((prev) => ({
      ...prev,
      clients: [created, ...prev.clients],
    }));
    return created;
  }, []);

  const updateClient = useCallback((id: string, updates: Partial<Client>) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...updates };
        if (typeof updates.setupFeePaid === 'boolean') {
          next.checklist = { ...next.checklist, setupFeePaid: updates.setupFeePaid };
        }
        return next;
      }),
    }));
  }, []);

  const deleteClient = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
  }, []);

  const toggleChecklistItem = useCallback(
    (clientId: string, key: keyof OnboardingChecklist) => {
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => {
          if (c.id !== clientId) return c;
          const nextVal = !c.checklist[key];
          return {
            ...c,
            setupFeePaid: key === 'setupFeePaid' ? nextVal : c.setupFeePaid,
            checklist: {
              ...c.checklist,
              [key]: nextVal,
            },
          };
        }),
      }));
    },
    []
  );

  const logClientEdit = useCallback((clientId: string, note: string, date?: string) => {
    const entry = {
      id: generateId('edit'),
      date: date || new Date().toISOString().slice(0, 10),
      note: note.trim(),
    };
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? { ...c, monthlyEdits: [entry, ...c.monthlyEdits] }
          : c
      ),
    }));
  }, []);

  const removeClientEdit = useCallback((clientId: string, editId: string) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? { ...c, monthlyEdits: c.monthlyEdits.filter((e) => e.id !== editId) }
          : c
      ),
    }));
  }, []);

  const resetAllMonthlyEdits = useCallback(() => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => ({ ...c, monthlyEdits: [] })),
    }));
  }, []);

  const setClientBillingStatus = useCallback(
    (clientId: string, billingStatus: BillingStatus) => {
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) =>
          c.id === clientId ? { ...c, billingStatus } : c
        ),
      }));
    },
    []
  );

  // --- Live Websites & Bug Tracking ---
  const addWebsite = useCallback(
    (data: Omit<TrackedWebsite, 'id' | 'bugs' | 'lastCheckedAt'>): TrackedWebsite => {
      const created: TrackedWebsite = {
        ...data,
        id: generateId('site'),
        lastCheckedAt: new Date().toISOString(),
        bugs: [],
      };
      setState((prev) => ({
        ...prev,
        websites: [created, ...prev.websites],
      }));
      return created;
    },
    []
  );

  const updateWebsite = useCallback((id: string, updates: Partial<TrackedWebsite>) => {
    setState((prev) => ({
      ...prev,
      websites: prev.websites.map((w) => (w.id === id ? { ...w, ...updates } : w)),
    }));
  }, []);

  const deleteWebsite = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      websites: prev.websites.filter((w) => w.id !== id),
    }));
  }, []);

  const runWebsiteCheck = useCallback((websiteId: string) => {
    setState((prev) => ({
      ...prev,
      websites: prev.websites.map((w) => {
        if (w.id !== websiteId) return w;
        const openBugs = w.bugs.filter((b) => b.status !== 'Resolved');
        const hasCritical = openBugs.some((b) => b.severity === 'Critical');
        const nextHealth =
          hasCritical
            ? 'Warning'
            : openBugs.length > 0
            ? 'Warning'
            : w.sslStatus === 'Error'
            ? 'Down'
            : 'Healthy';
        return {
          ...w,
          healthStatus: nextHealth,
          lastCheckedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const addWebsiteBug = useCallback(
    (websiteId: string, bugData: Omit<WebsiteBug, 'id' | 'reportedAt' | 'status'>) => {
      const created: WebsiteBug = {
        ...bugData,
        id: generateId('bug'),
        status: 'Open',
        reportedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({
        ...prev,
        websites: prev.websites.map((w) => {
          if (w.id !== websiteId) return w;
          const nextHealth =
            bugData.severity === 'Critical' && w.healthStatus === 'Healthy'
              ? 'Warning'
              : w.healthStatus === 'Healthy'
              ? 'Warning'
              : w.healthStatus;
          return {
            ...w,
            healthStatus: nextHealth,
            bugs: [created, ...w.bugs],
          };
        }),
      }));
      return created;
    },
    []
  );

  const updateBugStatus = useCallback(
    (websiteId: string, bugId: string, status: BugStatus) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => ({
        ...prev,
        websites: prev.websites.map((w) => {
          if (w.id !== websiteId) return w;
          const updatedBugs = w.bugs.map((b) =>
            b.id === bugId
              ? {
                  ...b,
                  status,
                  resolvedAt: status === 'Resolved' ? today : undefined,
                }
              : b
          );
          const hasOpenBugs = updatedBugs.some((b) => b.status !== 'Resolved');
          const nextHealth =
            !hasOpenBugs && w.healthStatus === 'Warning' && w.sslStatus === 'Valid'
              ? 'Healthy'
              : w.healthStatus;
          return {
            ...w,
            healthStatus: nextHealth,
            bugs: updatedBugs,
          };
        }),
      }));
    },
    []
  );

  const deleteWebsiteBug = useCallback((websiteId: string, bugId: string) => {
    setState((prev) => ({
      ...prev,
      websites: prev.websites.map((w) =>
        w.id === websiteId
          ? { ...w, bugs: w.bugs.filter((b) => b.id !== bugId) }
          : w
      ),
    }));
  }, []);

  // --- Salesforce-Style Daily Follow-Up Tasks ---
  const addTask = useCallback((taskData: Omit<FollowUpTask, 'id'>): FollowUpTask => {
    const created: FollowUpTask = {
      ...taskData,
      id: generateId('task'),
    };
    setState((prev) => ({
      ...prev,
      tasks: [created, ...prev.tasks],
    }));
    return created;
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<FollowUpTask>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  }, []);

  const toggleTaskComplete = useCallback((id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? today : undefined,
            }
          : t
      ),
    }));
  }, []);

  const snoozeTaskTomorrow = useCallback((id: string) => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, dueDate: tomorrow, completed: false } : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  // --- Oregon Business Compliance & Efficiency ---
  const toggleComplianceItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      complianceItems: prev.complianceItems.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  }, []);

  const updateComplianceNote = useCallback((id: string, note: string) => {
    setState((prev) => ({
      ...prev,
      complianceItems: prev.complianceItems.map((item) =>
        item.id === id ? { ...item, note } : item
      ),
    }));
  }, []);

  const addComplianceItem = useCallback((item: Omit<ComplianceItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      complianceItems: [...prev.complianceItems, { ...item, id: generateId('comp') }],
    }));
  }, []);

  const deleteComplianceItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      complianceItems: prev.complianceItems.filter((item) => item.id !== id),
    }));
  }, []);

  // --- Goal Targets ---
  const updateGoalTargets = useCallback((updates: Partial<GoalTargets>) => {
    setState((prev) => ({
      ...prev,
      goalTargets: { ...prev.goalTargets, ...updates },
      settings:
        typeof updates.phase1Mrr === 'number'
          ? { ...prev.settings, mrrGoal: updates.phase1Mrr }
          : prev.settings,
    }));
  }, []);

  // --- Vault ---
  const updateVaultLink = useCallback((id: string, updates: Partial<VaultLink>) => {
    setState((prev) => ({
      ...prev,
      vaultLinks: prev.vaultLinks.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    }));
  }, []);

  const addVaultLink = useCallback((link: Omit<VaultLink, 'id'>) => {
    setState((prev) => ({
      ...prev,
      vaultLinks: [...prev.vaultLinks, { ...link, id: generateId('vault') }],
    }));
  }, []);

  const deleteVaultLink = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      vaultLinks: prev.vaultLinks.filter((l) => l.id !== id),
    }));
  }, []);

  // --- Settings & Backup ---
  const updateSettings = useCallback((updates: Partial<CrmSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    const nowIso = new Date().toISOString();
    const updatedState: CrmState = {
      ...state,
      settings: {
        ...state.settings,
        lastBackupDate: nowIso,
      },
    };
    setState(updatedState);
    return JSON.stringify(updatedState, null, 2);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const hydrated = hydrateWithDefaults(JSON.parse(jsonText));
      if (!hydrated) {
        return {
          ok: false,
          error: 'Invalid backup format. Please select a valid KCG CRM .json export file.',
        };
      }
      setState(hydrated);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Could not parse JSON file. Check that the file is not corrupted.',
      };
    }
  }, []);

  const importProspectsFromCsv = useCallback(
    (csvText: string): { imported: number; skipped: number } => {
      const defaultFollowUp = new Date(Date.now() + 2 * 86400000)
        .toISOString()
        .slice(0, 10);
      const { prospects, skippedRows } = parseProspectsCsv(csvText, defaultFollowUp);
      if (prospects.length > 0) {
        const nowIso = new Date().toISOString();
        const created: Prospect[] = prospects.map((p, idx) => ({
          ...p,
          id: `${generateId('csv')}-${idx}`,
          createdAt: nowIso,
        }));
        setState((prev) => ({
          ...prev,
          prospects: [...created, ...prev.prospects],
        }));
      }
      return { imported: prospects.length, skipped: skippedRows };
    },
    []
  );

  const clearSampleData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.filter((p) => !p.isSample),
      clients: prev.clients.filter((c) => !c.isSample),
      websites: prev.websites.filter((w) => !w.isSample),
      tasks: prev.tasks.filter((t) => !t.isSample),
    }));
  }, []);

  const restoreSampleData = useCallback(() => {
    const seed = createSeedState();
    setState((prev) => {
      const existingProspectIds = new Set(prev.prospects.map((p) => p.id));
      const existingClientIds = new Set(prev.clients.map((c) => c.id));
      const existingWebsiteIds = new Set(prev.websites.map((w) => w.id));
      const existingTaskIds = new Set(prev.tasks.map((t) => t.id));
      return {
        ...prev,
        prospects: [
          ...prev.prospects,
          ...seed.prospects.filter((p) => !existingProspectIds.has(p.id)),
        ],
        clients: [
          ...prev.clients,
          ...seed.clients.filter((c) => !existingClientIds.has(c.id)),
        ],
        websites: [
          ...prev.websites,
          ...seed.websites.filter((w) => !existingWebsiteIds.has(w.id)),
        ],
        tasks: [
          ...prev.tasks,
          ...seed.tasks.filter((t) => !existingTaskIds.has(t.id)),
        ],
      };
    });
  }, []);

  return {
    state,
    isLocked,
    setIsLocked,
    addProspect,
    updateProspect,
    moveProspectStage,
    deleteProspect,
    convertProspect,
    addClient,
    updateClient,
    deleteClient,
    toggleChecklistItem,
    logClientEdit,
    removeClientEdit,
    resetAllMonthlyEdits,
    setClientBillingStatus,
    addWebsite,
    updateWebsite,
    deleteWebsite,
    runWebsiteCheck,
    addWebsiteBug,
    updateBugStatus,
    deleteWebsiteBug,
    addTask,
    updateTask,
    toggleTaskComplete,
    snoozeTaskTomorrow,
    deleteTask,
    toggleComplianceItem,
    updateComplianceNote,
    addComplianceItem,
    deleteComplianceItem,
    updateGoalTargets,
    updateVaultLink,
    addVaultLink,
    deleteVaultLink,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    importProspectsFromCsv,
    clearSampleData,
    restoreSampleData,
  };
}
