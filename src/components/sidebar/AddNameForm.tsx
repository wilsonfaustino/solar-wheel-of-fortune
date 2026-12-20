import * as Dialog from '@radix-ui/react-dialog';
import { ClipboardPaste, Plus } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { cn } from '@/lib/utils';
import { MAX_NAME_LENGTH } from '../../constants/defaults';
import { filterValidNames } from '../../utils/name';
import { Button } from '../ui/button';

interface AddNameFormProps {
  onAddName: (name: string) => void;
  onBulkImport: (names: string[]) => void;
}

function AddNameFormComponent({ onAddName, onBulkImport }: Readonly<AddNameFormProps>) {
  const [inputValue, setInputValue] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = inputValue.trim();

      if (trimmed.length === 0) {
        setError('Name cannot be empty');
        return;
      }
      if (trimmed.length > MAX_NAME_LENGTH) {
        setError(`Name must be ${MAX_NAME_LENGTH} characters or less`);
        return;
      }

      onAddName(trimmed);
      setInputValue('');
      setError('');
    },
    [inputValue, onAddName]
  );

  const handleBulkImport = useCallback(() => {
    const names = filterValidNames(bulkText.split('\n'));

    if (names.length === 0) {
      setError('No valid names to import');
      return;
    }

    onBulkImport(names);
    setBulkText('');
    setShowBulkImport(false);
    setError('');
  }, [bulkText, onBulkImport]);

  const charCount = inputValue.length;
  const showCharCount = charCount > 80;

  return (
    <div className="flex shrink-0 items-start gap-2 px-4 py-2 border-b border-b-white/10">
      <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 gap-2">
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setError('');
            }}
            placeholder="Enter name..."
            aria-label="Name to add"
            className="w-full px-3 h-11 font-mono text-sm text-text bg-black/50 border border-white/20 focus:border-accent focus:outline-none placeholder:text-text/40"
            maxLength={MAX_NAME_LENGTH}
          />
          {showCharCount && (
            <div
              className={cn(
                'text-xs font-mono mt-1',
                charCount >= MAX_NAME_LENGTH ? 'text-red-400' : 'text-white/50'
              )}
            >
              {charCount}/{MAX_NAME_LENGTH}
            </div>
          )}
          {error && <div className="text-xs text-red-400 font-mono mt-1">{error}</div>}
        </div>
        <Button
          type="submit"
          variant="tech"
          size="tech-default"
          className="w-11 px-0"
          aria-label="Add name"
        >
          <Plus className="size-4" />
        </Button>
      </form>

      <Button
        type="button"
        onClick={() => setShowBulkImport(true)}
        variant="tech-ghost"
        aria-label="Paste names"
        title="Paste names"
        className="px-1 gap-1 text-xs tracking-normal text-text/80"
      >
        <ClipboardPaste className="size-4" />
        Paste
      </Button>

      {showBulkImport && (
        <Dialog.Root
          open
          onOpenChange={() => {
            setShowBulkImport(false);
            setBulkText('');
            setError('');
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-6 max-h-[95dvh] overflow-y-auto max-w-lg w-[calc(100%-2rem)] bg-zinc-950 border border-border-light z-50 focus:outline-none">
              <Dialog.Title className="font-mono text-lg mb-2 text-accent">
                Paste names
              </Dialog.Title>
              <Dialog.Description className="font-mono text-sm mb-4 text-text/60">
                One name per line. Blank lines are skipped.
              </Dialog.Description>
              <textarea
                value={bulkText}
                onChange={(e) => {
                  setBulkText(e.target.value);
                  setError('');
                }}
                aria-label="Paste names"
                placeholder={'Alex\nJordan\nCasey'}
                className="w-full h-[min(16rem,35dvh)] px-3 py-2 font-mono text-sm text-text border border-white/20 bg-black/50 focus:border-accent focus:outline-none placeholder:text-text/40 resize-none"
              />
              {error && <p className="text-xs text-red-400 font-mono mt-2">{error}</p>}
              <div className="flex gap-2 mt-4">
                <Button
                  type="button"
                  onClick={handleBulkImport}
                  disabled={bulkText.trim().length === 0}
                  variant="tech"
                  size="tech-default"
                  className="flex-1 text-sm"
                >
                  Add names
                </Button>
                <Dialog.Close asChild>
                  <Button
                    type="button"
                    variant="tech-outline"
                    size="tech-default"
                    className="text-sm"
                  >
                    Cancel
                  </Button>
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </div>
  );
}

export const AddNameForm = memo(AddNameFormComponent);
