import { memo, useState } from 'react';
import { cn } from '@/lib/utils';
import { UNAVAILABILITY_ICONS, type UnavailabilityIconId } from '../../constants/unavailability';
import { useLocalDay } from '../../hooks/useLocalDay';
import type { Name } from '../../types/name';
import { validateUnavailabilityRange } from '../../utils/name';
import { Modal } from '../shared/Modal';
import { Button } from '../ui/button';
import { DatePicker } from '../ui/date-picker';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

const LABEL_CLASS =
  'flex items-center justify-between gap-3 font-mono text-xs tracking-wider text-white/60';

interface UnavailabilityDialogProps {
  name: Name;
  onSave: (from: string, until: string, icon?: UnavailabilityIconId) => void;
  onClear: () => void;
  onClose: () => void;
}

function UnavailabilityDialogComponent({
  name,
  onSave,
  onClear,
  onClose,
}: Readonly<UnavailabilityDialogProps>) {
  const today = useLocalDay();
  // An ended range has no effect, so the form starts fresh instead of prefilling it
  const { unavailableFrom, unavailableUntil } = name;
  const hasCurrentRange = !!unavailableFrom && !!unavailableUntil && unavailableUntil >= today;
  const [from, setFrom] = useState(hasCurrentRange ? unavailableFrom : today);
  const [until, setUntil] = useState(hasCurrentRange ? unavailableUntil : today);
  const [icon, setIcon] = useState<UnavailabilityIconId | undefined>(
    hasCurrentRange ? name.unavailableIcon : undefined
  );
  const validationError = validateUnavailabilityRange(from, until, today);

  const saveAndClose = (rangeFrom: string, rangeUntil: string) => {
    onSave(rangeFrom, rangeUntil, icon);
    onClose();
  };

  const clearAndClose = () => {
    onClear();
    onClose();
  };

  return (
    <Modal
      showClose
      title={`${name.value} AVAILABILITY`}
      description={`Mark ${name.value} unavailable for today or for a date range`}
      onClose={onClose}
    >
      <p className={cn(LABEL_CLASS, 'mb-2')}>ICON (OPTIONAL)</p>
      <TooltipProvider delayDuration={200}>
        <div className="grid grid-cols-4 gap-2 mb-4">
          {UNAVAILABILITY_ICONS.map(({ id, Icon, text }) => {
            const isSelected = icon === id;
            return (
              <Tooltip key={id}>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="tech-toggle"
                    size="icon-sm"
                    className={cn(
                      'w-full',
                      isSelected
                        ? 'border-accent bg-accent-20 text-accent'
                        : 'border-white/20 text-text/70'
                    )}
                    aria-label={text}
                    aria-pressed={isSelected}
                    onClick={() => setIcon(isSelected ? undefined : id)}
                  >
                    <Icon className="size-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="px-2 py-1 text-xs tracking-wider text-text">
                  {text}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>

      <Button
        type="button"
        onClick={() => saveAndClose(today, today)}
        variant="tech-outline"
        size="tech-sm"
        className="w-full mb-4 text-sm"
      >
        TODAY ONLY
      </Button>

      <div className="flex flex-col gap-2 mb-2">
        <label className={LABEL_CLASS}>
          <span>FROM</span>
          <DatePicker value={from} onChange={setFrom} aria-label="Unavailable from" />
        </label>
        <label className={LABEL_CLASS}>
          <span>TO</span>
          <DatePicker
            value={until}
            min={from > today ? from : today}
            onChange={setUntil}
            aria-label="Unavailable until"
          />
        </label>
      </div>

      <p className="min-h-5 mb-4 font-mono text-xs tracking-wider text-red-400">
        {validationError}
      </p>

      <div className="flex gap-2">
        <Button
          type="button"
          onClick={() => saveAndClose(from, until)}
          disabled={validationError !== null}
          variant="tech"
          size="tech-sm"
          className="flex-1 text-sm"
        >
          SAVE
        </Button>
        {hasCurrentRange && (
          <Button
            type="button"
            onClick={clearAndClose}
            variant="tech-outline"
            size="tech-sm"
            className="text-sm"
          >
            MARK AVAILABLE
          </Button>
        )}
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

export const UnavailabilityDialog = memo(UnavailabilityDialogComponent);
