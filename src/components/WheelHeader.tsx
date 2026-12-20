import { CalendarDays, Maximize, Minimize, Sun } from 'lucide-react';
import { useLocalDay } from '../hooks/useLocalDay';
import { selectActiveList, useNameStore } from '../stores/useNameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { getCycleStatus } from '../utils/cycle';
import { getEventCountdown } from '../utils/event';
import { MobileHeader } from './MobileHeader';
import { GlitchText } from './ui/GlitchText';

interface WheelHeaderProps {
  mobile: boolean;
  presenting: boolean;
  showSchedule: boolean;
  onManage: () => void;
  togglePresentation: () => void;
  toggleSchedule: () => void;
}

export function WheelHeader({
  mobile,
  presenting,
  showSchedule,
  onManage,
  togglePresentation,
  toggleSchedule,
}: Readonly<WheelHeaderProps>) {
  const currentTheme = useSettingsStore((state) => state.currentTheme);
  const list = useNameStore(selectActiveList);
  const today = useLocalDay();
  const hasSchedule =
    presenting &&
    (getCycleStatus(list?.cycles ?? [], today) || getEventCountdown(list?.events ?? [], today));
  return (
    <header className="flex w-full shrink-0 items-center gap-2 px-3 py-2 font-mono sm:gap-4 sm:px-6">
      {!mobile || presenting ? (
        <>
          <h1 className="flex shrink-0 items-center gap-2 text-xs tracking-[0.16em] text-accent">
            <Sun size={18} />
            {currentTheme === 'matrix' ? <GlitchText>SOLAR WHEEL</GlitchText> : 'SOLAR WHEEL'}
          </h1>
          <span className="min-w-0 flex-1 truncate border-l border-white/20 pl-3 text-sm text-text/70">
            {list?.title}
          </span>
        </>
      ) : (
        <MobileHeader onToggleSidebar={onManage} />
      )}
      {hasSchedule && (
        <button
          type="button"
          className="stage-tool"
          aria-label="Show schedule"
          aria-pressed={showSchedule}
          onClick={toggleSchedule}
        >
          <CalendarDays size={18} />
        </button>
      )}
      <button
        type="button"
        className="stage-tool"
        aria-label={presenting ? 'Exit presentation mode' : 'Enter presentation mode'}
        title={presenting ? 'Exit presentation mode (Esc)' : 'Enter presentation mode'}
        onClick={(event) => {
          togglePresentation();
          if (event.detail > 0) event.currentTarget.blur();
        }}
      >
        {presenting ? <Minimize size={17} /> : <Maximize size={17} />}
        <span className="hidden sm:inline">{presenting ? 'Exit · Esc' : 'Present'}</span>
      </button>
    </header>
  );
}
