import { ChevronDown, Menu } from 'lucide-react';
import { isSampleList, useNameStore } from '../stores/useNameStore';

export function MobileHeader({ onToggleSidebar }: Readonly<{ onToggleSidebar: () => void }>) {
  const lists = useNameStore((state) => state.lists);
  const activeListId = useNameStore((state) => state.activeListId);
  const setActiveList = useNameStore((state) => state.setActiveList);
  return (
    <>
      <button
        type="button"
        className="grid size-[44px] shrink-0 place-items-center rounded text-accent hover:bg-white/10"
        aria-label="Toggle sidebar menu"
        aria-haspopup="dialog"
        onClick={onToggleSidebar}
      >
        <Menu size={21} />
      </button>
      <h1 className="sr-only">SOLAR WHEEL</h1>
      <label className="relative min-w-0 flex-1">
        <select
          aria-label="Active list"
          value={activeListId ?? ''}
          onChange={(e) => setActiveList(e.target.value)}
          className="h-[44px] w-full truncate appearance-none bg-background pl-2 pr-7 text-base font-mono text-text"
        >
          {lists.map((list) => (
            <option key={list.id} value={list.id}>
              {list.title}
              {isSampleList(list) ? ' (sample)' : ''}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-text/65"
        />
      </label>
    </>
  );
}
