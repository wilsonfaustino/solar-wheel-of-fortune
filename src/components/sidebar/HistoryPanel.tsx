import { Download, Trash2 } from 'lucide-react';
import { memo, useCallback, useMemo, useState } from 'react';
import { selectActiveHistory, useNameStore } from '../../stores/useNameStore';
import type { SelectionRecord } from '../../types/name';
import { UncontrolledConfirmDialog } from '../shared';
import { Button } from '../ui/button';
import { ExportModal } from './ExportModal';
import { HistoryItem } from './HistoryItem';

const DISPLAY_LIMIT = 20;

function HistoryPanelComponent() {
  const history = useNameStore(selectActiveHistory);
  const deleteHistoryItem = useNameStore((state) => state.deleteHistoryItem);
  const clearHistory = useNameStore((state) => state.clearHistory);
  const [showExportModal, setShowExportModal] = useState(false);

  const stats = useMemo(() => {
    const total = history.length;
    const uniqueNames = new Set(history.map((r) => r.nameId)).size;
    const lastSelection = history.at(-1)?.timestamp ?? null;
    return {
      total,
      unique: uniqueNames,
      lastSelection,
    };
  }, [history]);

  const handleDeleteItem = useCallback(
    (recordId: string) => {
      deleteHistoryItem(recordId);
    },
    [deleteHistoryItem]
  );

  const handleOpenExport = useCallback(() => {
    setShowExportModal(true);
  }, []);

  const handleCloseExport = useCallback(() => {
    setShowExportModal(false);
  }, []);

  const displayedHistory = useMemo(() => history.slice(-DISPLAY_LIMIT).reverse(), [history]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-b-(--color-border-light)">
        <h2 className="font-mono text-sm font-semibold text-text">History</h2>
        <p className="text-xs mt-1 text-text/50">
          {stats.total === 0
            ? 'No selections yet'
            : `${stats.total} total • ${stats.unique} unique`}
        </p>
      </div>

      {history.length === 0 ? (
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <p className="text-sm text-center text-text/40">
            Spin the wheel to record selections here
          </p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto scrollbar-themed">
            {displayedHistory.map((record: SelectionRecord) => (
              <HistoryItem key={record.id} record={record} onDelete={handleDeleteItem} />
            ))}
          </div>

          <div className="px-4 py-3 flex gap-2 border-t border-t-(--color-border-light)">
            <Button
              type="button"
              onClick={handleOpenExport}
              variant="tech-outline"
              size="tech-sm"
              className="flex-1 text-sm text-accent hover:bg-accent-20"
              aria-label="Export selection history"
            >
              <Download className="size-4" />
              Export
            </Button>
            <UncontrolledConfirmDialog
              title="Clear List History?"
              description="This will permanently delete the selection history of the active list. Other lists keep their history. This action cannot be undone."
              confirmLabel="Clear History"
              onConfirm={clearHistory}
              variant="danger"
            >
              <Button
                type="button"
                variant="tech-destructive"
                size="tech-sm"
                className="flex-1 text-sm"
                aria-label="Clear list history"
              >
                <Trash2 className="size-4" />
                Clear
              </Button>
            </UncontrolledConfirmDialog>
          </div>
        </>
      )}

      {showExportModal && <ExportModal records={history} onClose={handleCloseExport} />}
    </div>
  );
}

export const HistoryPanel = memo(HistoryPanelComponent);
