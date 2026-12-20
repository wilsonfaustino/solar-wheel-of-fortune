import { type ComponentProps, memo } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '../../ui/button';

interface ActionButtonsProps extends ComponentProps<'button'> {
  hasTargetContent: boolean;
}

function ActionButtonsComponent({
  hasTargetContent,
  children,
  className,
  ...props
}: Readonly<ActionButtonsProps>) {
  return (
    <Button
      type="button"
      disabled={!hasTargetContent}
      variant="tech-ghost"
      size="tech-default"
      className={cn(
        'flex-1 min-w-0 gap-1 px-1 text-xs tracking-normal text-text/80',
        hasTargetContent && 'border border-white/15 bg-white/[0.04] hover:border-accent/50',
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
}

export const ActionButtons = memo(ActionButtonsComponent);
