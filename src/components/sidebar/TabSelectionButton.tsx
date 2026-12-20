import { type ComponentProps, memo } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';

interface TabSelectionButtonProps extends ComponentProps<'button'> {
  isActiveTab: boolean;
  onSelectTab: () => void;
}

function TabSelectionButtonComponent({
  isActiveTab,
  onSelectTab,
  children,
  ...props
}: Readonly<TabSelectionButtonProps>) {
  return (
    <Button
      type="button"
      onClick={onSelectTab}
      variant="tech-ghost"
      size="tech-default"
      aria-pressed={isActiveTab}
      className={cn(
        'flex-1 min-w-0 px-1 text-xs tracking-normal border-b-2',
        isActiveTab ? 'text-accent border-accent' : 'text-text/60 border-transparent'
      )}
      {...props}
    >
      {children}
    </Button>
  );
}

export const TabSelectionButton = memo(TabSelectionButtonComponent);
