import { Edit2, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { cn } from '@/lib/utils';
import { formatShortDay } from '../../utils/cycle';
import { Button } from '../ui/button';
import { DatePicker } from '../ui/date-picker';

const INPUT_CLASS =
  'w-full px-3 py-2 h-10 font-mono text-sm text-text bg-black/50 border border-border-light focus:shadow-xs focus:shadow-accent focus:outline-none placeholder:text-white/30';
export const NUMBER_CLASS = cn(INPUT_CLASS, 'w-20 shrink-0');
export const LABEL_CLASS =
  'flex items-center justify-between gap-3 whitespace-nowrap font-mono text-xs tracking-wider text-white/60';

interface ScheduleItem {
  id: string;
  name: string;
  start: string;
  end: string;
}

interface ScheduleEditorProps<T extends ScheduleItem, Fields> {
  label: 'Cycle' | 'Event';
  items: T[];
  initial: Fields;
  edit: (item: T) => Fields;
  children: (fields: Fields, update: (fields: Fields) => void) => ReactNode;
  save: (name: string, start: string, fields: Fields) => Omit<T, 'id'> | string;
  add: (values: Omit<T, 'id'>) => void;
  update: (id: string, values: Omit<T, 'id'>) => void;
  remove: (id: string) => void;
  details?: (item: T) => ReactNode;
}

export function ScheduleEditor<T extends ScheduleItem, Fields>({
  label,
  items,
  initial,
  edit,
  children,
  save,
  add,
  update,
  remove,
  details,
}: Readonly<ScheduleEditorProps<T, Fields>>) {
  const [editingId, setEditingId] = useState<string>();
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [fields, setFields] = useState(initial);
  const [error, setError] = useState('');
  const isCycle = label === 'Cycle';
  const title = label.toUpperCase();

  function load(item?: T) {
    setEditingId(item?.id);
    setName(item?.name ?? '');
    setStart(item?.start ?? '');
    setFields(item ? edit(item) : initial);
    setError('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = save(name.trim() || `${label} ${items.length + 1}`, start, fields);
    if (typeof result === 'string') {
      setError(result);
      return;
    }
    if (editingId) update(editingId, result);
    else add(result);
    load();
  }

  function deleteItem(id: string) {
    remove(id);
    if (id === editingId) load();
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
          placeholder={`${label} name...`}
          className={INPUT_CLASS}
          maxLength={50}
          aria-label={`${label} name`}
        />
        <label className={LABEL_CLASS}>
          <span>FROM</span>
          <DatePicker value={start} onChange={setStart} aria-label={`${label} start date`} />
        </label>
        {children(fields, setFields)}
        {error && <div className="text-xs text-red-400 font-mono">{error}</div>}
        <div className="flex gap-2">
          <Button type="submit" variant="tech" size="tech-default" className="flex-1 text-sm">
            {editingId ? (
              `SAVE ${title}`
            ) : (
              <>
                <Plus className="size-4" />
                ADD {title}
              </>
            )}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="tech-outline"
              size="tech-default"
              className="text-sm"
              onClick={() => load()}
            >
              CANCEL
            </Button>
          )}
        </div>
      </form>
      <div className={cn('px-4 space-y-2', isCycle ? 'flex-1 overflow-y-auto py-3' : 'pb-3')}>
        {items.length === 0 && (
          <p className="font-mono text-xs text-white/40 tracking-wider">NO {title}S YET</p>
        )}
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'flex items-start justify-between gap-2 border px-3 py-2',
              isCycle ? 'border-border-light' : 'border-dashed border-accent/40',
              item.id === editingId && 'border-accent'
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
                onClick={() => load(item)}
              >
                <Edit2 className="size-4" />
              </Button>
              <Button
                variant="tech-ghost"
                size="icon-sm"
                aria-label={`Delete ${item.name}`}
                onClick={() => deleteItem(item.id)}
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
