import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { memo } from 'react';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

function MobileSidebarComponent({ isOpen, onClose, children }: Readonly<MobileSidebarProps>) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {/* Backdrop */}
        <Dialog.Overlay asChild>
          <m.div
            className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : undefined}
          />
        </Dialog.Overlay>

        {/* Drawer */}
        <Dialog.Content asChild>
          <m.div
            className="fixed inset-x-0 bottom-0 mx-auto h-[92dvh] max-w-xl z-40 rounded-t-2xl border flex flex-col overflow-hidden bg-background border-white/15 pb-[env(safe-area-inset-bottom)] focus:outline-none"
            initial={{ y: '100%' }}
            animate={{ y: isOpen ? 0 : '100%' }}
            exit={{ y: '100%' }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { type: 'spring', damping: 20, stiffness: 300 }
            }
          >
            {/* Drawer Header */}
            <div className="pl-5 pr-2 py-1 border-b flex items-center justify-between border-b-(--color-border-light)">
              <Dialog.Title className="font-mono text-sm tracking-widest font-light text-(--color-accent)">
                Manage wheel
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="grid size-[44px] place-items-center rounded transition-colors text-accent bg-transparent hover:bg-white/10"
                  aria-label="Close sidebar"
                >
                  <X className="size-5" />
                </button>
              </Dialog.Close>
            </div>

            <Dialog.Description className="sr-only">
              Navigation menu with name management and settings
            </Dialog.Description>

            {/* Drawer Content */}
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-themed">{children}</div>
          </m.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const MobileSidebar = memo(MobileSidebarComponent);
