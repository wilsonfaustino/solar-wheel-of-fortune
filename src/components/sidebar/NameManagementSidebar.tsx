import { lazy, memo, Suspense, useState } from 'react';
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

function editName(id: string, value: string) {
  useNameStore.getState().updateName(id, { value: value.toUpperCase() });
}

function volunteer(id: string) {
  useNameStore.getState().selectName(id, 'volunteer');
}

function NamesPanel() {
  const lists = useNameStore((state) => state.lists);
  const activeListId = useNameStore((state) => state.activeListId);
  const activeList = selectActiveList({ lists, activeListId });
  const names = activeList?.names ?? [];
  const actions = useNameStore.getState();

  return (
    <>
      <ListSelector
        lists={lists}
        activeListId={activeListId}
        onSelectList={actions.setActiveList}
        onCreateList={actions.createList}
        onDeleteList={actions.deleteList}
        onRenameList={actions.updateListTitle}
      />
      <AddNameForm onAddName={actions.addName} onBulkImport={actions.bulkAddNames} />
      <NameListDisplay
        key={activeListId}
        names={names}
        onEdit={editName}
        onDelete={actions.deleteName}
        onToggleExclude={actions.toggleNameExclusion}
        onVolunteer={volunteer}
        onSetUnavailability={actions.setUnavailability}
        onClearUnavailability={actions.clearUnavailability}
      />
      <BulkActionsPanel
        hasNames={names.length > 0}
        hasSelections={names.some((name) => name.selectionCount > 0)}
        onClearSelections={actions.clearSelections}
        onResetList={actions.resetList}
      />
      <ShareListActions activeList={activeList} />
      <LiveRoomActions />
    </>
  );
}

const tabs = ['Names', 'History', 'Cycles', 'Settings'] as const;

interface NameManagementSidebarProps {
  className?: string;
  isMobile?: boolean;
}

function NameManagementSidebarComponent({
  className,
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
      <div
        className={cn('flex flex-col flex-1 min-h-0', activeTab === 'Cycles' && 'overflow-y-auto')}
      >
        <Suspense fallback={<output className="p-4 text-xs text-text">Loading…</output>}>
          {activeTab === 'Names' && <NamesPanel />}
          {activeTab === 'History' && <HistoryPanel />}
          {activeTab === 'Cycles' && (
            <>
              <CyclesPanel />
              <EventsPanel />
            </>
          )}
          {activeTab === 'Settings' && (
            <>
              <ThemeSwitcher />
              <SettingsPanel />
            </>
          )}
        </Suspense>
      </div>
    </div>
  );
}

export const NameManagementSidebar = memo(NameManagementSidebarComponent);
