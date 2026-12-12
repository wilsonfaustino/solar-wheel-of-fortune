import { Edit2, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { cn } from '@/lib/utils';
import type { Cycle, SpecialEvent } from '../../types/name';
import { formatShortDay } from '../../utils/date';
import { Button } from '../ui/button';
import { DatePicker } from '../ui/date-picker';

export const INPUT_CLASS =
  'w-full px-3 py-2 h-10 font-mono text-sm text-text bg-black/50 border border-border-light focus:shadow-xs focus:shadow-accent focus:outline-none placeholder:text-white/30';

interface ScheduleEditorProps<T> {
  kind: 'Cycle' | 'Event';
  items: T[];
  children: ReactNode;
  onEdit: (item?: T) => void;
  onDelete: (id: string) => void;
  onSave: (name: string, start: string, id?: string) => string | undefined;
  details?: (item: T) => ReactNode;
}

export function ScheduleEditor<T extends Cycle | SpecialEvent>({
  kind,
  items,
  children,
  onEdit,
  onDelete,
  onSave,
  details,
}: Readonly<ScheduleEditorProps<T>>) {
  const [editingId, setEditingId] = useState<string>();
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [error, setError] = useState('');
  const isCycle = kind === 'Cycle';
  const label = kind.toUpperCase();

  function edit(item?: T) {
    setEditingId(item?.id);
    setName(item?.name ?? '');
    setStart(item?.start ?? '');
    setError('');
    onEdit(item);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const message = onSave(name.trim() || `${kind} ${items.length + 1}`, start, editingId);
    if (message) setError(message);
    else edit();
  }

  function remove(id: string) {
    onDelete(id);
    if (editingId === id) edit();
  }

  return (
    <>
      <form
        onSubmit={submit}
        className={cn('px-4 space-y-2', isCycle ? 'py-4 border-b border-b-border-light' : 'py-3')}
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`${kind} name...`}
          className={INPUT_CLASS}
          maxLength={50}
          aria-label={`${kind} name`}
        />
        <label className="flex items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60">
          <span>FROM</span>
          <DatePicker value={start} onChange={setStart} aria-label={`${kind} start date`} />
        </label>
        {children}
        {error && <div className="text-xs text-red-400 font-mono">{error}</div>}
        <div className="flex gap-2">
          <Button type="submit" variant="tech" size="tech-default" className="flex-1 text-sm">
            {editingId ? (
              `SAVE ${label}`
            ) : (
              <>
                <Plus className="size-4" />
                {`ADD ${label}`}
              </>
            )}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="tech-outline"
              size="tech-default"
              className="text-sm"
              onClick={() => edit()}
            >
              CANCEL
            </Button>
          )}
        </div>
      </form>
      <div className={cn('px-4 space-y-2', isCycle ? 'flex-1 overflow-y-auto py-3' : 'pb-3')}>
        {items.length === 0 && (
          <p className="font-mono text-xs text-white/40 tracking-wider">NO {label}S YET</p>
        )}
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'flex items-start justify-between gap-2 border px-3 py-2',
              isCycle ? 'border-border-light' : 'border-dashed border-accent/40',
              editingId === item.id && 'border-accent'
            )}
          >
            <div className="font-mono text-xs text-text/80">
              <div className={cn('tracking-wider', isCycle ? 'text-text' : 'text-accent')}>
                {item.name}
              </div>
              <div className="text-white/50">
                {formatShortDay(item.start)}
                {(isCycle || item.start !== item.end) && ` → ${formatShortDay(item.end)}`}
              </div>
              {details?.(item)}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="tech-ghost"
                size="icon-sm"
                aria-label={`Edit ${item.name}`}
                onClick={() => edit(item)}
              >
                <Edit2 className="size-4" />
              </Button>
              <Button
                variant="tech-ghost"
                size="icon-sm"
                aria-label={`Delete ${item.name}`}
                onClick={() => remove(item.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
