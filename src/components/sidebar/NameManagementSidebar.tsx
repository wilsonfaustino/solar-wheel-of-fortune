import { lazy, memo, Suspense, useCallback, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { selectActiveList, useNameStore } from '../../stores/useNameStore';
import { AddNameForm } from './AddNameForm';
import { BulkActionsPanel } from './BulkActionsPanel';
import { ListSelector } from './ListSelector';
import { LiveRoomActions } from './LiveRoomActions';
import { NameListDisplay } from './NameListDisplay';
import { ShareListActions } from './ShareListActions';
import { TabSelectionButton } from './TabSelectionButton';

const CyclesPanel = lazy(() => import('./CyclesPanel').then((m) => ({ default: m.CyclesPanel })));
const EventsPanel = lazy(() => import('./EventsPanel').then((m) => ({ default: m.EventsPanel })));
const HistoryPanel = lazy(() =>
  import('./HistoryPanel').then((m) => ({ default: m.HistoryPanel }))
);
const SettingsPanel = lazy(() =>
  import('./SettingsPanel').then((m) => ({ default: m.SettingsPanel }))
);
const ThemeSwitcher = lazy(() =>
  import('./ThemeSwitcher').then((m) => ({ default: m.ThemeSwitcher }))
);

const tabs = ['Names', 'History', 'Cycles', 'Settings'] as const;

interface NameManagementSidebarProps {
  className?: string;
  isMobile?: boolean;
}

function NamesPanel() {
  const lists = useNameStore((state) => state.lists);
  const activeListId = useNameStore((state) => state.activeListId);
  const {
    addName,
    updateName,
    deleteName,
    toggleNameExclusion,
    setActiveList,
    createList,
    deleteList,
    updateListTitle,
    clearSelections,
    resetList,
    bulkAddNames,
    selectName,
    setUnavailability,
    clearUnavailability,
  } = useNameStore.getState();

  const activeList = selectActiveList({ lists, activeListId });
  const names = activeList?.names;
  const hasSelections = useMemo(
    () => names?.some((name) => name.selectionCount > 0) ?? false,
    [names]
  );

  const handleEditName = useCallback(
    (nameId: string, newValue: string) => {
      updateName(nameId, { value: newValue.toUpperCase() });
    },
    [updateName]
  );

  const handleVolunteer = useCallback(
    (nameId: string) => {
      selectName(nameId, 'volunteer');
    },
    [selectName]
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* List Selector */}
      <ListSelector
        lists={lists}
        activeListId={activeListId}
        onSelectList={setActiveList}
        onCreateList={createList}
        onDeleteList={deleteList}
        onRenameList={updateListTitle}
      />

      {/* Add Name Form */}
      <AddNameForm onAddName={addName} onBulkImport={bulkAddNames} />

      {/* Name List Display */}
      <NameListDisplay
        names={names ?? []}
        onEdit={handleEditName}
        onDelete={deleteName}
        onToggleExclude={toggleNameExclusion}
        onVolunteer={handleVolunteer}
        onSetUnavailability={setUnavailability}
        onClearUnavailability={clearUnavailability}
      />

      {/* Bulk Actions */}
      <BulkActionsPanel
        hasNames={!!activeList && activeList.names.length > 0}
        hasSelections={hasSelections}
        onClearSelections={clearSelections}
        onResetList={resetList}
      />

      <ShareListActions activeList={activeList} />

      <LiveRoomActions />
    </div>
  );
}

function NameManagementSidebarComponent({
  className = '',
  isMobile = false,
}: Readonly<NameManagementSidebarProps>) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('Names');

  return (
    <div
      className={cn(
        'w-80 border-r flex flex-col bg-black/90 border-r-border-light',
        isMobile ? 'h-full' : 'h-screen',
        className
      )}
    >
      {/* Tab Navigation */}
      <div className="flex border-b border-b-border-light">
        {tabs.map((tab) => (
          <TabSelectionButton
            key={tab}
            aria-label={`${tab} tab`}
            isActiveTab={activeTab === tab}
            onSelectTab={() => setActiveTab(tab)}
          >
            {tab}
          </TabSelectionButton>
        ))}
      </div>

      {/* Names Tab Content */}
      {activeTab === 'Names' && <NamesPanel />}

      <Suspense fallback={<output>Loading…</output>}>
        {activeTab === 'History' && (
          <div className="flex flex-col flex-1 min-h-0">
            <HistoryPanel />
          </div>
        )}

        {/* Cycles Tab Content */}
        {activeTab === 'Cycles' && (
          <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
            <CyclesPanel />
            <EventsPanel />
          </div>
        )}

        {/* Settings Tab Content */}
        {activeTab === 'Settings' && (
          <div className="flex flex-col flex-1 min-h-0">
            <ThemeSwitcher />
            <SettingsPanel />
          </div>
        )}
      </Suspense>
    </div>
  );
}

export const NameManagementSidebar = memo(NameManagementSidebarComponent);
