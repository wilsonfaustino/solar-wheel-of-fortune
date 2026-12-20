import { useEffect } from 'react';

interface KeyboardShortcutsOptions {
  onSpinTrigger?: () => void;
  onEscapePress?: () => void;
}

export function useKeyboardShortcuts({ onSpinTrigger, onEscapePress }: KeyboardShortcutsOptions) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      // Only claim the page shortcut. Focused controls handle Space themselves.
      const pageFocus =
        event.target === document ||
        event.target === document.body ||
        event.target === document.documentElement ||
        event.target === window;
      if (
        event.code === 'Space' &&
        pageFocus &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        onSpinTrigger?.();
      }

      // Escape: Close modals/dropdowns (works everywhere)
      if (event.key === 'Escape') {
        onEscapePress?.();
      }
    };

    globalThis.addEventListener('keydown', handleKeyDown);
    return () => globalThis.removeEventListener('keydown', handleKeyDown);
  }, [onSpinTrigger, onEscapePress]);
}
