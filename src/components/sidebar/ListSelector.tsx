import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown, Edit2, Plus, Trash2 } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { isSampleList, selectActiveList } from '../../stores/useNameStore';
import type { NameList } from '../../types/name';
import { ConfirmDialog } from '../shared';
import { Button } from '../ui/button';
import { CreateListDialog } from './CreateListDialog';

interface ListSelectorProps {
  lists: NameList[];
  activeListId: string | null;
  onSelectList: (listId: string) => void;
  onCreateList: (title: string) => void;
  onDeleteList: (listId: string) => void;
  onRenameList: (listId: string, newTitle: string) => void;
}

function formatNameCount(count: number) {
  return `${count} ${count === 1 ? 'name' : 'names'}`;
}

function ListBadge({ label, title }: Readonly<{ label: string; title: string }>) {
  return (
    <span
      title={title}
      className="ml-2 px-1 text-[10px] tracking-wider font-mono border border-accent/50 text-accent align-middle"
    >
      {label}
    </span>
  );
}

function LiveRoomBadge() {
  return (
    <ListBadge label="LIVE" title="Live room list: edits sync with everyone who has the link" />
  );
}

const menuItemClassName =
  'flex items-center min-h-11 transition-colors cursor-default hover:bg-white/5 focus:bg-white/10 focus:outline-none data-[disabled]:opacity-40';

function ListSelectorComponent({
  lists,
  activeListId,
  onSelectList,
  onCreateList,
  onDeleteList,
  onRenameList,
}: Readonly<ListSelectorProps>) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    listId: string;
    title: string;
    nameCount: number;
  } | null>(null);
  const [createDefaultTitle, setCreateDefaultTitle] = useState<string | null>(null);

  const activeList = selectActiveList({ lists, activeListId });
  const isSample = isSampleList(activeList);

  useEffect(() => {
    if (editingId) renameInputRef.current?.focus();
  }, [editingId]);

  const handleDeleteClick = (listId: string) => {
    const list = lists.find((l) => l.id === listId);
    if (!list) return;

    if (lists.length === 1) {
      setDeleteConfirm({
        listId: 'error',
        title: 'Cannot delete the only list',
        nameCount: 0,
      });
      return;
    }

    // Only confirm when the delete would lose names; an empty list costs nothing to recreate
    if (list.names.length > 0) {
      setDeleteConfirm({
        listId: list.id,
        title: list.title,
        nameCount: list.names.length,
      });
    } else {
      onDeleteList(listId);
    }
  };

  // The menu unmounts the rename input without a blur, so save the draft before it closes
  const savePendingRename = () => {
    if (!editingId || !renameInputRef.current) return;
    onRenameList(editingId, renameInputRef.current.value);
    setEditingId(null);
  };

  // Radix handles Escape before the input does, so leave edit mode on every close
  const handleMenuOpenChange = (open: boolean) => {
    if (!open) setEditingId(null);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm && deleteConfirm.listId !== 'error') {
      onDeleteList(deleteConfirm.listId);
    }
    setDeleteConfirm(null);
  };

  return (
    <DropdownMenu.Root onOpenChange={handleMenuOpenChange}>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="tech-outline"
          className="group w-full h-auto min-h-11 py-2 justify-between tracking-normal bg-white/[0.03] data-[state=open]:bg-white/5"
        >
          <div className="flex-1 min-w-0 text-left">
            <div className="text-xs mb-0.5 font-mono text-text/50">Active list</div>
            <div className="font-mono text-base text-accent truncate">
              {activeList?.title ?? 'No List'}
              {isSample && <ListBadge label="SAMPLE" title="Sample names to try the wheel" />}
              {activeList?.roomId && <LiveRoomBadge />}
            </div>
          </div>
          <ChevronDown className="size-5 text-accent/60 transition-transform group-data-[state=open]:rotate-180" />
        </Button>
      </DropdownMenu.Trigger>

      {isSample && (
        <div className="mt-2 space-y-2">
          <p className="font-mono text-xs text-text/60">Try a spin with these sample names.</p>
          <Button
            type="button"
            variant="tech"
            className="w-full text-sm tracking-normal"
            onClick={() => setCreateDefaultTitle('')}
          >
            <Plus className="size-4" />
            Create your own wheel
          </Button>
        </div>
      )}

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="w-(--radix-dropdown-menu-trigger-width) min-w-64 backdrop-blur-sm z-50 max-h-80 overflow-y-auto scrollbar-themed bg-zinc-950/95 border border-border-light focus:outline-none"
          align="start"
          sideOffset={8}
          onInteractOutside={savePendingRename}
        >
          {lists.map((list) => {
            const isActive = list.id === activeListId;
            return (
              <div
                key={list.id}
                className={cn(
                  'flex items-stretch border-b border-b-white/5 last:border-b-0',
                  isActive && 'bg-accent-10'
                )}
              >
                {editingId === list.id ? (
                  <div className="flex-1 px-3 py-2">
                    <input
                      ref={renameInputRef}
                      type="text"
                      defaultValue={list.title}
                      aria-label={`Rename ${list.title}`}
                      className="w-full px-2 h-11 font-mono text-sm focus:outline-none bg-black/50 border border-accent text-text"
                      onBlur={(e) => {
                        onRenameList(list.id, e.target.value);
                        setEditingId(null);
                      }}
                      onKeyDown={(e) => {
                        // Keep the menu typeahead from moving focus while typing a title
                        if (e.key !== 'Escape') e.stopPropagation();
                        if (e.key === 'Enter') {
                          onRenameList(list.id, e.currentTarget.value);
                          setEditingId(null);
                        } else if (e.key === 'Escape') {
                          setEditingId(null);
                        }
                      }}
                    />
                  </div>
                ) : (
                  <>
                    <DropdownMenu.Item
                      className={cn(menuItemClassName, 'flex-1 min-w-0 px-4 py-2')}
                      aria-current={isActive ? 'true' : undefined}
                      onSelect={(e) => {
                        e.preventDefault();
                        onSelectList(list.id);
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-sm text-text truncate">
                          {list.title}
                          {list.roomId && <LiveRoomBadge />}
                        </div>
                        <div className="text-xs font-mono text-text/50">
                          {formatNameCount(list.names.length)}
                        </div>
                      </div>
                    </DropdownMenu.Item>

                    {!isActive && (
                      <>
                        <DropdownMenu.Item
                          className={cn(menuItemClassName, 'justify-center w-11 text-accent/80')}
                          aria-label={`Edit ${list.title}`}
                          onSelect={(e) => {
                            e.preventDefault();
                            setEditingId(list.id);
                          }}
                        >
                          <Edit2 className="size-4" />
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          className={cn(
                            menuItemClassName,
                            'justify-center w-11 text-red-400 hover:bg-red-500/10 focus:bg-red-500/15'
                          )}
                          aria-label={`Delete ${list.title}`}
                          disabled={lists.length === 1}
                          onSelect={(e) => {
                            e.preventDefault();
                            handleDeleteClick(list.id);
                          }}
                        >
                          <Trash2 className="size-4" />
                        </DropdownMenu.Item>
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}

          <DropdownMenu.Separator className="h-px bg-border-light my-0" />
          <DropdownMenu.Item
            className={cn(menuItemClassName, 'w-full px-4 gap-2 bg-accent-05 text-accent')}
            onSelect={() => setCreateDefaultTitle('New List')}
          >
            <Plus className="size-5" />
            <span className="font-mono text-sm">Create new list</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>

      {createDefaultTitle !== null && (
        <CreateListDialog
          defaultTitle={createDefaultTitle}
          onCreateList={onCreateList}
          onClose={() => setCreateDefaultTitle(null)}
        />
      )}

      <ConfirmDialog
        open={deleteConfirm !== null}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
        title={deleteConfirm?.listId === 'error' ? 'Cannot Delete List' : 'Delete List?'}
        description={
          deleteConfirm?.listId === 'error'
            ? 'You must have at least one list. Create another list before deleting this one.'
            : `Delete "${deleteConfirm?.title}" and its ${formatNameCount(deleteConfirm?.nameCount ?? 0)}? This action cannot be undone.`
        }
        confirmLabel={deleteConfirm?.listId === 'error' ? undefined : 'Delete'}
        onConfirm={handleConfirmDelete}
        variant={deleteConfirm?.listId === 'error' ? 'info' : 'danger'}
      />
    </DropdownMenu.Root>
  );
}

export const ListSelector = memo(ListSelectorComponent);
