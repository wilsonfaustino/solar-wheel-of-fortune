import { Download } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { cn } from '@/lib/utils';
import type { SelectionRecord } from '../../types/name';
import { type ExportFormat, exportToCSV, exportToJSON } from '../../utils/export';
import { Modal } from '../shared/Modal';
import { Button } from '../ui/button';

interface ExportModalProps {
  records: SelectionRecord[];
  onClose: () => void;
}

function ExportModalComponent({ records, onClose }: Readonly<ExportModalProps>) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [filename, setFilename] = useState('');

  const getDefaultFilename = useCallback((): string => {
    const timestamp = new Date().toISOString().split('T')[0];
    const extension = format === 'csv' ? 'csv' : 'json';
    return `selections_${timestamp}.${extension}`;
  }, [format]);

  const handleExport = useCallback(() => {
    const finalFilename = filename.trim() || getDefaultFilename();

    if (format === 'csv') {
      exportToCSV(records, finalFilename);
    } else {
      exportToJSON(records, finalFilename);
    }

    onClose();
  }, [records, format, filename, getDefaultFilename, onClose]);

  return (
    <Modal
      wide
      showClose
      title="EXPORT HISTORY"
      description="Export your selection history as CSV or JSON format"
      onClose={onClose}
    >
      {/* Format Selection */}
      <div className="mb-4">
        <span className="block font-mono text-xs uppercase tracking-wide mb-2 text-text/70">
          Format
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            onClick={() => setFormat('csv')}
            variant="tech-toggle"
            size="tech-sm"
            className={cn(
              'flex-1 text-sm',
              format === 'csv'
                ? 'border-accent bg-accent-20 text-accent'
                : 'border-white/20 text-text/70 hover:border-white/40 hover:text-text'
            )}
          >
            CSV
          </Button>
          <Button
            type="button"
            onClick={() => setFormat('json')}
            variant="tech-toggle"
            size="tech-sm"
            className={cn(
              'flex-1 text-sm',
              format === 'json'
                ? 'border-accent bg-accent-20 text-accent'
                : 'border-white/20 text-text/70 hover:border-white/40 hover:text-text'
            )}
          >
            JSON
          </Button>
        </div>
      </div>

      {/* Filename Input */}
      <div className="mb-6">
        <label
          htmlFor="filename"
          className="block font-mono text-xs uppercase tracking-wide mb-2 text-text/70"
        >
          Filename (optional)
        </label>
        <input
          type="text"
          id="filename"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          placeholder={getDefaultFilename()}
          className={cn(
            'w-full px-3 py-2 font-mono text-sm focus:outline-none placeholder:text-white/30 bg-black/50 border border-border-light text-text shadow-none',
            'focus:shadow-accent focus:shadow-xs'
          )}
        />
        <p className="text-xs font-mono mt-1 text-text/40">
          {`${records.length} record${records.length !== 1 ? 's' : ''} to export`}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={handleExport}
          variant="tech"
          size="tech-sm"
          className="flex-1 text-sm"
        >
          <Download className="size-4" />
          DOWNLOAD
        </Button>
        <Button
          type="button"
          onClick={onClose}
          variant="tech-outline"
          size="tech-sm"
          className="text-sm"
        >
          CANCEL
        </Button>
      </div>
    </Modal>
  );
}

export const ExportModal = memo(ExportModalComponent);
