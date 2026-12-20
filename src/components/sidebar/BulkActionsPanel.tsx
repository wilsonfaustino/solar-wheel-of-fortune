import { Eraser, RotateCcw } from 'lucide-react';
import { memo } from 'react';
import { ConfirmDialog } from '../shared';
import { ActionButtons } from './names-list/ActionButtons';

interface BulkActionsPanelProps {
  hasNames: boolean;
  hasSelections: boolean;
  onClearSelections: () => void;
  onResetList: () => void;
}

function BulkActionsPanelComponent({
  hasNames,
  hasSelections,
  onClearSelections,
  onResetList,
}: Readonly<BulkActionsPanelProps>) {
  return (
    <section aria-labelledby="round-actions-heading" className="px-4 py-3 space-y-2">
      <h3 id="round-actions-heading" className="font-mono text-xs text-text/50">
        Round
      </h3>
      <div className="grid grid-cols-2 gap-2">
        <ActionButtons
          hasTargetContent={hasSelections}
          onClick={onClearSelections}
          title={hasSelections ? 'Set every pick count to zero' : 'No pick counts to clear'}
        >
          <Eraser className="size-4" />
          Clear counts
        </ActionButtons>

        <ConfirmDialog
          title="Reset round?"
          description="This clears pick counts, exclusions and availability dates for every name. Names and history stay."
          confirmLabel="Reset round"
          onConfirm={onResetList}
          variant="danger"
        >
          <ActionButtons
            hasTargetContent={hasNames}
            title={hasNames ? 'Clear counts, exclusions and availability' : 'No names to reset'}
          >
            <RotateCcw className="size-4" />
            Reset round
          </ActionButtons>
        </ConfirmDialog>
      </div>
      <p className="font-mono text-xs text-text/50">
        Clear counts keeps exclusions. Reset round also clears exclusions and availability.
      </p>
    </section>
  );
}

export const BulkActionsPanel = memo(BulkActionsPanelComponent);
