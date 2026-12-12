import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Upload } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { cn } from '@/lib/utils';
import { MAX_NAME_LENGTH } from '../../constants/defaults';
import { filterValidNames } from '../../utils/name';
import { Modal } from '../shared/Modal';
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
    <div className="px-4 py-4 border-b border-b-border-light">
      {/* Add Name Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setError('');
            }}
            placeholder="Enter name..."
            className="w-full px-3 py-3 h-11 font-mono text-sm text-text bg-black/50 border border-border-light shadow-none focus:shadow-xs focus:shadow-accent focus:outline-none placeholder:text-white/30 "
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
          className="text-sm"
          aria-label="Add name"
        >
          <Plus className="size-4" />
        </Button>
      </form>

      {/* Bulk Import Link */}
      <Button
        type="button"
        onClick={() => setShowBulkImport(true)}
        variant="tech-ghost"
        size="sm"
        className="mt-3 text-xs"
      >
        <Upload className="size-3" />
        BULK IMPORT
      </Button>

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <Modal
          wide
          title="BULK IMPORT"
          description="Paste names, one per line."
          onClose={() => {
            setShowBulkImport(false);
            setBulkText('');
            setError('');
          }}
        >
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Paste names (one per line)"
            className="w-full h-64 px-3 py-2 font-mono text-sm text-text border border-border-light bg-black/50 shadow-none focus:shadow-xs focus:shadow-accent focus:outline-none placeholder:text-white/30 resize-none"
          />
          <div className="flex gap-2 mt-4">
            <Button
              type="button"
              onClick={handleBulkImport}
              disabled={bulkText.trim().length === 0}
              variant="tech"
              size="tech-default"
              className="flex-1 text-sm"
            >
              IMPORT
            </Button>
            <Dialog.Close asChild>
              <Button type="button" variant="tech-outline" size="tech-default" className="text-sm">
                CANCEL
              </Button>
            </Dialog.Close>
          </div>
        </Modal>
      )}
    </div>
  );
}

export const AddNameForm = memo(AddNameFormComponent);
