import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Edit2, Eye, EyeOff, Hand, MoreVertical, Trash2, UserCheck, UserX } from 'lucide-react';
import { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { MAX_NAME_LENGTH } from '../../constants/defaults';
import { getUnavailabilityIcon, type UnavailabilityIconId } from '../../constants/unavailability';
import type { Name } from '../../types/name';
import {
  countRangeDays,
  formatReturnDay,
  isUnavailableToday,
  toLocalISODay,
} from '../../utils/name';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

const MENU_ITEM_CLASS =
  'flex min-h-11 cursor-pointer items-center gap-3 px-4 text-text outline-none data-highlighted:bg-white/10';

const UnavailabilityDialog = lazy(() =>
  import('./UnavailabilityDialog').then((module) => ({ default: module.UnavailabilityDialog }))
);

export interface NameActions {
  onEdit: (nameId: string, newValue: string) => void;
  onDelete: (nameId: string) => void;
  onToggleExclude: (nameId: string) => void;
  onVolunteer: (nameId: string) => void;
  onSetUnavailability: (
    nameId: string,
    from: string,
    until: string,
    icon?: UnavailabilityIconId
  ) => void;
  onClearUnavailability: (nameId: string) => void;
}

interface NameListItemProps extends NameActions {
  name: Name;
  today?: string;
}

function ReturnDayLabel({ name, today }: Readonly<{ name: Name; today: string }>) {
  if (!name.unavailableFrom || !name.unavailableUntil || !isUnavailableToday(name, today)) {
    return null;
  }

  const endsToday = name.unavailableUntil === today;
  const totalDays = countRangeDays(name.unavailableFrom, name.unavailableUntil);
  const returnDay = endsToday ? 'TOMORROW' : formatReturnDay(name.unavailableUntil);
  const preset = getUnavailabilityIcon(name.unavailableIcon);
  const dayCountSuffix = totalDays > 1 ? ` · ${totalDays} DAYS` : '';
  return (
    <span className="flex items-center gap-1 font-mono text-[10px] tracking-wider text-text/70">
      {preset && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span role="img" aria-label={preset.text}>
              <preset.Icon className="size-3" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="px-2 py-1 text-xs tracking-wider text-text">
            {preset.text}
          </TooltipContent>
        </Tooltip>
      )}
      <span>{`BACK ${returnDay}${dayCountSuffix}`}</span>
    </span>
  );
}

function NameListItemComponent({
  name,
  today = toLocalISODay(new Date()),
  onEdit,
  onDelete,
  onToggleExclude,
  onVolunteer,
  onSetUnavailability,
  onClearUnavailability,
}: Readonly<NameListItemProps>) {
  const [isEditing, setIsEditing] = useState(false);
  const [isAvailabilityOpen, setIsAvailabilityOpen] = useState(false);
  const [editValue, setEditValue] = useState(name.value);
  const inputRef = useRef<HTMLInputElement>(null);
  const skipFocusRestoreRef = useRef(false);
  const isUnavailable = isUnavailableToday(name, today);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    setEditValue(name.value);
    setIsEditing(true);
  };

  const handleSave = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== name.value) {
      onEdit(name.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(name.value);
    setIsEditing(false);
  };

  return (
    <div
      data-testid={`name-item-${name.id}`}
      className={cn(
        'pl-4 pr-1 last:border-b-0 transition-colors bg-transparent border-b border-b-white/5 hover:bg-white/5',
        name.isExcluded || isUnavailable ? 'opacity-50' : 'opacity-100'
      )}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          aria-label={`Edit ${name.value}`}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave();
            if (e.key === 'Escape') handleCancel();
          }}
          className="w-full min-h-11 px-2 py-1 font-mono text-sm text-text bg-black/50 border border-accent shadow-none focus:outline-none focus:shadow-accent focus:shadow-xs"
          maxLength={MAX_NAME_LENGTH}
        />
      ) : (
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            onDoubleClick={startEditing}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                startEditing();
              }
            }}
            className="min-h-11 min-w-0 flex-1 text-left flex flex-col items-start justify-center gap-0.5"
          >
            <span className="flex flex-wrap items-center gap-x-2">
              <span
                className={cn(
                  'font-mono text-sm text-text break-words [overflow-wrap:anywhere]',
                  name.isExcluded && 'line-through'
                )}
              >
                {name.value}
              </span>
              {name.selectionCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-mono rounded text-accent bg-accent-20">
                  {name.selectionCount}x
                </span>
              )}
            </span>
            <ReturnDayLabel name={name} today={today} />
          </button>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button
                type="button"
                variant="tech-ghost"
                size="icon-sm"
                className="size-11 text-text/65 hover:text-accent"
                aria-label={`Actions for ${name.value}`}
              >
                <MoreVertical className="size-5" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                collisionPadding={8}
                onCloseAutoFocus={(event) => {
                  if (skipFocusRestoreRef.current) {
                    event.preventDefault();
                    skipFocusRestoreRef.current = false;
                  }
                }}
                className="z-50 min-w-48 backdrop-blur-sm bg-black/90 border border-border-light font-mono text-sm tracking-wider focus:outline-none"
              >
                {!name.isExcluded && !isUnavailable && (
                  <DropdownMenu.Item
                    onSelect={() => onVolunteer(name.id)}
                    className={MENU_ITEM_CLASS}
                  >
                    <Hand className="size-4" />
                    Volunteer
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Item
                  onSelect={() => {
                    skipFocusRestoreRef.current = true;
                    setIsAvailabilityOpen(true);
                  }}
                  className={MENU_ITEM_CLASS}
                >
                  {isUnavailable ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
                  Set availability
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => onToggleExclude(name.id)}
                  className={MENU_ITEM_CLASS}
                >
                  {name.isExcluded ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {name.isExcluded ? 'Include in spins' : 'Exclude from spins'}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => {
                    skipFocusRestoreRef.current = true;
                    startEditing();
                  }}
                  className={MENU_ITEM_CLASS}
                >
                  <Edit2 className="size-4" />
                  Edit
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  onSelect={() => onDelete(name.id)}
                  className={cn(MENU_ITEM_CLASS, 'text-red-400 data-highlighted:bg-red-500/20')}
                >
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      )}
      {isAvailabilityOpen && (
        <Suspense fallback={null}>
          <UnavailabilityDialog
            name={name}
            onSave={(from, until, icon) => onSetUnavailability(name.id, from, until, icon)}
            onClear={() => onClearUnavailability(name.id)}
            onClose={() => setIsAvailabilityOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

export const NameListItem = memo(NameListItemComponent);
