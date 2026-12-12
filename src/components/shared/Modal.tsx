import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '../ui/button';

interface ModalProps {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  showClose?: boolean;
  showDescription?: boolean;
}

export function Modal({
  title,
  description,
  children,
  onClose,
  wide,
  showClose,
  showDescription,
}: Readonly<ModalProps>) {
  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50" />
        <Dialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-6 w-full bg-black border border-border-light z-50 focus:outline-none',
            wide ? 'max-w-lg' : 'max-w-sm'
          )}
        >
          <div
            className={cn('flex items-center justify-between', showDescription ? 'mb-2' : 'mb-4')}
          >
            <Dialog.Title className="font-mono text-lg tracking-wider text-accent">
              {title}
            </Dialog.Title>
            {showClose && (
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="tech-ghost"
                  size="icon-sm"
                  className="text-accent/50 hover:text-accent"
                  aria-label="Close modal"
                >
                  <X className="size-5" />
                </Button>
              </Dialog.Close>
            )}
          </div>
          <Dialog.Description
            className={showDescription ? 'font-mono text-xs mb-4 text-text/50' : 'sr-only'}
          >
            {description}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
