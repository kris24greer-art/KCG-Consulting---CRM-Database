import { useCallback, useMemo, useState } from 'react';
import type { NavModule, Prospect, ThemeId, TileDetailRequest } from './types/crm';
import { THEME_PRESETS } from './data/themes';
import { useCrmStore } from './hooks/useCrmStore';
import {
  buildActionQueue,
  buildNotifications,
  calculateBusinessEfficiency,
  classifyTasks,
} from './utils/businessLogic';
import { Layout } from './components/Layout';
import { PageTransition3D } from './components/Motion3D';
import { NotificationCenter } from './components/NotificationCenter';
import { TileDetailView } from './components/TileDetailView';
import { DashboardView } from './components/DashboardView';
import { GoalsView } from './components/GoalsView';
import { TasksView } from './components/TasksView';
import { WebsitesView } from './components/WebsitesView';
import { EfficiencyView } from './components/EfficiencyView';
import { PipelineView } from './components/PipelineView';
import { ProspectModal } from './components/ProspectModal';
import { ClientsView } from './components/ClientsView';
import { BillingView } from './components/BillingView';
import { VaultView } from './components/VaultView';
import { SettingsView } from './components/SettingsView';
import { PinLockOverlay } from './components/PinLockOverlay';
import { Toast, type ToastMessage } from './components/Toast';

export default function App() {
  const store = useCrmStore();
  const [activeModule, setActiveModule] = useState<NavModule>('dashboard');
  const [tileDetail, setTileDetail] = useState<TileDetailRequest | null>(null);
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [editingProspect, setEditingProspect] = useState<Prospect | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'warning' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const activeTheme: ThemeId = store.state.settings.theme ?? 'glacial-navy';

  const handleCycleTheme = useCallback(() => {
    const idx = THEME_PRESETS.findIndex((t) => t.id === activeTheme);
    const nextIdx = (idx + 1) % THEME_PRESETS.length;
    const next = THEME_PRESETS[nextIdx];
    store.updateSettings({ theme: next.id });
    notify(`Theme (${nextIdx + 1}/${THEME_PRESETS.length}): ${next.name}`);
  }, [activeTheme, store, notify]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const actionQueueCount = useMemo(
    () =>
      buildActionQueue(
        store.state.prospects,
        store.state.clients,
        store.state.settings,
        todayIso
      ).length,
    [store.state.prospects, store.state.clients, store.state.settings, todayIso]
  );

  const notifications = useMemo(
    () =>
      buildNotifications(
        store.state.websites,
        store.state.tasks,
        store.state.complianceItems,
        todayIso
      ),
    [store.state.websites, store.state.tasks, store.state.complianceItems, todayIso]
  );

  const hasCriticalAlert = useMemo(
    () => notifications.some((n) => n.severity === 'critical'),
    [notifications]
  );

  const efficiencyReport = useMemo(
    () =>
      calculateBusinessEfficiency(
        store.state.clients,
        store.state.websites,
        store.state.tasks,
        store.state.complianceItems,
        todayIso
      ),
    [
      store.state.clients,
      store.state.websites,
      store.state.tasks,
      store.state.complianceItems,
      todayIso,
    ]
  );

  const dueTasksCount = useMemo(() => {
    const buckets = classifyTasks(store.state.tasks, todayIso);
    return buckets.overdue.length + buckets.today.length;
  }, [store.state.tasks, todayIso]);

  const activeClientsCount = useMemo(
    () => store.state.clients.filter((c) => c.status === 'Active').length,
    [store.state.clients]
  );

  const sampleRecordCount = useMemo(
    () =>
      store.state.prospects.filter((p) => p.isSample).length +
      store.state.clients.filter((c) => c.isSample).length +
      store.state.websites.filter((w) => w.isSample).length +
      store.state.tasks.filter((t) => t.isSample).length,
    [store.state.prospects, store.state.clients, store.state.websites, store.state.tasks]
  );

  const handleNavigate = useCallback((module: NavModule, entityId?: string) => {
    setTileDetail(null);
    setActiveModule(module);
    setFocusedEntityId(entityId ?? null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenTileDetail = useCallback((detail: TileDetailRequest) => {
    setTileDetail(detail);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenNewProspect = useCallback(() => {
    setEditingProspect(null);
    setProspectModalOpen(true);
  }, []);

  const handleEditProspect = useCallback((prospect: Prospect) => {
    setEditingProspect(prospect);
    setProspectModalOpen(true);
  }, []);

  const handleSaveProspect = useCallback(
    (data: Omit<Prospect, 'id' | 'createdAt'>, existingId?: string) => {
      if (existingId) {
        store.updateProspect(existingId, data);
        notify(`Updated ${data.businessName}`);
      } else {
        store.addProspect(data);
        notify(`Added ${data.businessName} to Sales Pipeline`);
      }
    },
    [store, notify]
  );

  const handleConvertProspect = useCallback(
    (prospectId: string) => {
      const target = store.state.prospects.find((p) => p.id === prospectId);
      const created = store.convertProspect(prospectId);
      if (created) {
        setTileDetail(null);
        setActiveModule('clients');
        setFocusedEntityId(created.id);
        notify(`Converted ${target?.businessName ?? 'prospect'} to Active Client`);
      }
    },
    [store, notify]
  );

  if (store.isLocked) {
    return (
      <PinLockOverlay
        expectedPin={store.state.settings.pinCode}
        onUnlock={() => store.setIsLocked(false)}
      />
    );
  }

  const transitionKey = tileDetail
    ? `detail-${tileDetail.kind}-${'milestoneId' in tileDetail ? tileDetail.milestoneId : 'websiteId' in tileDetail ? tileDetail.websiteId : 'tier' in tileDetail ? tileDetail.tier : 'main'}`
    : activeModule;

  return (
    <>
      <Layout
        activeModule={activeModule}
        onSelectModule={(mod) => {
          setTileDetail(null);
          setActiveModule(mod);
          setFocusedEntityId(null);
        }}
        actionQueueCount={actionQueueCount}
        activeClientsCount={activeClientsCount}
        openBugCount={efficiencyReport.openBugCount}
        dueTasksCount={dueTasksCount}
        notificationCount={notifications.length}
        hasCriticalAlert={hasCriticalAlert}
        efficiencyScore={efficiencyReport.overallScore}
        onOpenNotifications={() => setNotificationsOpen(true)}
        pinEnabled={store.state.settings.pinEnabled}
        onLockNow={() => store.setIsLocked(true)}
        activeTheme={activeTheme}
        onCycleTheme={handleCycleTheme}
      >
        <PageTransition3D pageKey={transitionKey}>
          {tileDetail ? (
            <TileDetailView
              detail={tileDetail}
              originModule={activeModule}
              prospects={store.state.prospects}
              clients={store.state.clients}
              websites={store.state.websites}
              tasks={store.state.tasks}
              complianceItems={store.state.complianceItems}
              goalTargets={store.state.goalTargets}
              settings={store.state.settings}
              onBack={() => setTileDetail(null)}
              onNavigate={handleNavigate}
              onSetBillingStatus={store.setClientBillingStatus}
              onRunWebsiteCheck={store.runWebsiteCheck}
              onUpdateBugStatus={store.updateBugStatus}
              onUpdateGoalTargets={store.updateGoalTargets}
              onToggleCompliance={store.toggleComplianceItem}
              onNotify={(msg) => notify(msg)}
            />
          ) : (
            <>
              {activeModule === 'dashboard' && (
                <DashboardView
                  prospects={store.state.prospects}
                  clients={store.state.clients}
                  websites={store.state.websites}
                  tasks={store.state.tasks}
                  complianceItems={store.state.complianceItems}
                  goalTargets={store.state.goalTargets}
                  settings={store.state.settings}
                  onNavigate={handleNavigate}
                  onOpenTileDetail={handleOpenTileDetail}
                  onOpenNewProspect={handleOpenNewProspect}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                />
              )}

              {activeModule === 'goals' && (
                <GoalsView
                  clients={store.state.clients}
                  goalTargets={store.state.goalTargets}
                  onUpdateGoalTargets={store.updateGoalTargets}
                  onNavigate={(mod) => handleNavigate(mod)}
                  onOpenTileDetail={handleOpenTileDetail}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'tasks' && (
                <TasksView
                  tasks={store.state.tasks}
                  prospects={store.state.prospects}
                  clients={store.state.clients}
                  websites={store.state.websites}
                  onAddTask={store.addTask}
                  onUpdateTask={store.updateTask}
                  onToggleComplete={store.toggleTaskComplete}
                  onSnoozeTomorrow={store.snoozeTaskTomorrow}
                  onDeleteTask={store.deleteTask}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'websites' && (
                <WebsitesView
                  websites={store.state.websites}
                  clients={store.state.clients}
                  highlightedWebsiteId={focusedEntityId}
                  onAddWebsite={store.addWebsite}
                  onUpdateWebsite={store.updateWebsite}
                  onDeleteWebsite={store.deleteWebsite}
                  onRunCheck={store.runWebsiteCheck}
                  onAddBug={store.addWebsiteBug}
                  onUpdateBugStatus={store.updateBugStatus}
                  onDeleteBug={store.deleteWebsiteBug}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onOpenTileDetail={handleOpenTileDetail}
                  onNotify={notify}
                />
              )}

              {activeModule === 'efficiency' && (
                <EfficiencyView
                  clients={store.state.clients}
                  websites={store.state.websites}
                  tasks={store.state.tasks}
                  complianceItems={store.state.complianceItems}
                  onToggleCompliance={store.toggleComplianceItem}
                  onUpdateComplianceNote={store.updateComplianceNote}
                  onAddComplianceItem={store.addComplianceItem}
                  onDeleteComplianceItem={store.deleteComplianceItem}
                  onNavigate={(mod) => handleNavigate(mod)}
                  onOpenTileDetail={handleOpenTileDetail}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'pipeline' && (
                <PipelineView
                  prospects={store.state.prospects}
                  highlightedProspectId={focusedEntityId}
                  onOpenNewProspect={handleOpenNewProspect}
                  onEditProspect={handleEditProspect}
                  onMoveStage={(id, stage) => {
                    store.moveProspectStage(id, stage);
                    notify(`Moved prospect to ${stage}`);
                  }}
                  onDeleteProspect={(id) => {
                    const target = store.state.prospects.find((p) => p.id === id);
                    store.deleteProspect(id);
                    notify(`Removed ${target?.businessName ?? 'prospect'}`);
                  }}
                  onConvertProspect={handleConvertProspect}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'clients' && (
                <ClientsView
                  clients={store.state.clients}
                  initialSelectedClientId={focusedEntityId}
                  onAddClient={store.addClient}
                  onUpdateClient={store.updateClient}
                  onDeleteClient={store.deleteClient}
                  onToggleChecklist={store.toggleChecklistItem}
                  onLogEdit={store.logClientEdit}
                  onRemoveEdit={store.removeClientEdit}
                  onResetAllMonthlyEdits={store.resetAllMonthlyEdits}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'billing' && (
                <BillingView
                  clients={store.state.clients}
                  settings={store.state.settings}
                  onSetBillingStatus={store.setClientBillingStatus}
                  onOpenTileDetail={handleOpenTileDetail}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'vault' && (
                <VaultView
                  links={store.state.vaultLinks}
                  onUpdateLink={store.updateVaultLink}
                  onAddLink={store.addVaultLink}
                  onDeleteLink={store.deleteVaultLink}
                  onNotify={(msg) => notify(msg)}
                />
              )}

              {activeModule === 'settings' && (
                <SettingsView
                  settings={store.state.settings}
                  sampleRecordCount={sampleRecordCount}
                  onUpdateSettings={store.updateSettings}
                  onExportBackup={store.exportBackupJson}
                  onImportBackup={store.importBackupJson}
                  onImportCsv={store.importProspectsFromCsv}
                  onClearSampleData={store.clearSampleData}
                  onRestoreSampleData={store.restoreSampleData}
                  onLockNow={() => store.setIsLocked(true)}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </PageTransition3D>
      </Layout>

      <NotificationCenter
        isOpen={notificationsOpen}
        notifications={notifications}
        onClose={() => setNotificationsOpen(false)}
        onResolveBug={(websiteId, bugId) => {
          store.updateBugStatus(websiteId, bugId, 'Resolved');
          notify('Marked website bug resolved');
        }}
        onCompleteTask={(taskId) => {
          store.toggleTaskComplete(taskId);
          notify('Completed follow-up task');
        }}
        onNavigate={handleNavigate}
      />

      <ProspectModal
        isOpen={prospectModalOpen}
        editingProspect={editingProspect}
        onClose={() => setProspectModalOpen(false)}
        onSave={handleSaveProspect}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
