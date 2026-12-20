import { Link, Radio } from 'lucide-react';
import { memo, useState } from 'react';
import { isRoomSyncConfigured, loadRoomSync } from '../../lib/roomSyncLoader';
import { useNameStore } from '../../stores/useNameStore';
import { useRoomStore } from '../../stores/useRoomStore';
import { ConfirmDialog } from '../shared';
import { ActionButtons } from './names-list/ActionButtons';

type LiveRoomStatus = 'idle' | 'sharing' | 'copied' | 'share-failed' | 'copy-failed';

// Long enough to read the confirmation, short enough to copy again soon
const COPIED_FEEDBACK_MS = 2000;

const ERROR_MESSAGES: Partial<Record<LiveRoomStatus, string>> = {
  'share-failed': 'Could not start the live room',
  'copy-failed': 'Could not copy the link. Copy it from the address bar.',
};

function LiveRoomActionsComponent() {
  const activeRoomId = useRoomStore((state) => state.activeRoomId);
  // Cached room lists cover the moment before the lazy roomSync chunk joins
  const cachedRoomId = useNameStore((state) => state.lists.find((list) => list.roomId)?.roomId);
  const roomId = activeRoomId ?? cachedRoomId;
  const [status, setStatus] = useState<LiveRoomStatus>('idle');

  const copyRoomLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}#${id}`
      );
      setStatus('copied');
      setTimeout(() => setStatus('idle'), COPIED_FEEDBACK_MS);
    } catch {
      setStatus('copy-failed');
    }
  };

  const handleShare = async () => {
    setStatus('sharing');
    let sharedRoomId: string;
    try {
      const { shareRoom } = await loadRoomSync();
      sharedRoomId = await shareRoom();
    } catch {
      setStatus('share-failed');
      return;
    }
    await copyRoomLink(sharedRoomId);
  };

  if (!isRoomSyncConfigured) return null;

  return (
    <section
      aria-labelledby="live-room-heading"
      className="px-4 py-3 space-y-2 border-t border-t-white/10"
    >
      <h3 id="live-room-heading" className="font-mono text-xs text-text/50">
        Live room
      </h3>
      {roomId ? (
        <>
          <p className="text-xs font-mono text-accent">
            Live room on. Edits sync with everyone who has the link.
          </p>
          <ActionButtons
            hasTargetContent
            onClick={() => copyRoomLink(roomId)}
            title="Copy the live room link"
            className="w-full"
          >
            <Link className="size-4" />
            {status === 'copied' ? 'Copied' : 'Copy link'}
          </ActionButtons>
        </>
      ) : (
        <ConfirmDialog
          title="Create live room?"
          description="All lists on this device move into one live room, not only the active list. Anyone with the link can view and edit them. The link copies to your clipboard."
          confirmLabel="Share all lists"
          onConfirm={handleShare}
          variant="warning"
        >
          <ActionButtons
            hasTargetContent={status !== 'sharing'}
            title="Share every list in a live room. Anyone with the link can edit."
            className="w-full"
          >
            <Radio className="size-4" />
            Create live room
          </ActionButtons>
        </ConfirmDialog>
      )}

      {ERROR_MESSAGES[status] && (
        <p className="text-xs font-mono text-red-400">{ERROR_MESSAGES[status]}</p>
      )}
    </section>
  );
}

export const LiveRoomActions = memo(LiveRoomActionsComponent);
