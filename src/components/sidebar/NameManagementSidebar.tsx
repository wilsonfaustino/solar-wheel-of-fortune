import { ChevronDown } from 'lucide-react';
import { lazy, memo, Suspense, useState } from 'react';
import { cn } from '@/lib/utils';
import { selectActiveList, useNameStore } from '../../stores/useNameStore';
import { Footer } from '../Footer';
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
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  return (
    <>
      <div className="px-4 py-2 shrink-0 border-b border-b-white/10">
        <ListSelector
          lists={lists}
          activeListId={activeListId}
          onSelectList={actions.setActiveList}
          onCreateList={actions.createList}
          onDeleteList={actions.deleteList}
          onRenameList={actions.updateListTitle}
        />
      </div>
      <div className={isOptionsOpen ? 'hidden' : 'contents'}>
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
      </div>
      <div
        className={cn(
          'border-t border-t-white/10',
          isOptionsOpen ? 'flex flex-col flex-1 min-h-0' : 'shrink-0'
        )}
      >
        <button
          type="button"
          aria-expanded={isOptionsOpen}
          aria-controls={isOptionsOpen ? 'list-options' : undefined}
          onClick={() => setIsOptionsOpen((open) => !open)}
          className="flex w-full shrink-0 min-h-11 items-center justify-between px-4 font-mono text-sm text-text/80 hover:bg-white/5 hover:text-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent/50 transition-colors"
        >
          List options
          <ChevronDown
            className={cn('size-4 transition-transform', isOptionsOpen && 'rotate-180')}
          />
        </button>
        {isOptionsOpen && (
          <div id="list-options" className="min-h-0 overflow-y-auto scrollbar-themed">
            <BulkActionsPanel
              hasNames={names.length > 0}
              hasSelections={names.some((name) => name.selectionCount > 0)}
              onClearSelections={actions.clearSelections}
              onResetList={actions.resetList}
            />
            <ShareListActions activeList={activeList} />
            <LiveRoomActions />
          </div>
        )}
      </div>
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
        'flex flex-col bg-zinc-950 text-text',
        isMobile ? 'w-full h-full' : 'w-80 h-screen border-r border-r-white/10',
        className
      )}
    >
      <div className="flex shrink-0 border-b border-b-white/10">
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
        className={cn('flex flex-col flex-1 min-h-0', activeTab !== 'History' && 'overflow-y-auto')}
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
              <div className="mt-auto shrink-0">
                <Footer />
              </div>
            </>
          )}
        </Suspense>
      </div>
    </div>
  );
}

export const NameManagementSidebar = memo(NameManagementSidebarComponent);
