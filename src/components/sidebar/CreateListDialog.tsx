import * as Dialog from '@radix-ui/react-dialog';
import { useState } from 'react';
import { Button } from '../ui/button';

interface CreateListDialogProps {
  defaultTitle: string;
  onCreateList: (title: string) => void;
  onClose: () => void;
}

export function CreateListDialog({
  defaultTitle,
  onCreateList,
  onClose,
}: Readonly<CreateListDialogProps>) {
  const [title, setTitle] = useState(defaultTitle);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    onCreateList(trimmed);
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-6 max-w-sm w-[calc(100%-2rem)] bg-zinc-950 border border-border-light z-50 focus:outline-none">
          <Dialog.Title className="font-mono text-lg mb-2 text-accent">
            Create new list
          </Dialog.Title>
          <Dialog.Description className="font-mono text-sm mb-4 text-text/60">
            Name your wheel. It starts empty, so you can add your own names.
          </Dialog.Description>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="List name"
              aria-label="List name"
              maxLength={100}
              className="w-full px-3 h-11 font-mono text-sm text-text bg-black/50 border border-white/20 focus:border-accent focus:outline-none placeholder:text-text/40"
            />
            <div className="flex gap-2 mt-4">
              <Button
                type="submit"
                disabled={title.trim().length === 0}
                variant="tech"
                className="flex-1 text-sm"
              >
                Create
              </Button>
              <Dialog.Close asChild>
                <Button type="button" variant="tech-outline" className="text-sm">
                  Cancel
                </Button>
              </Dialog.Close>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
