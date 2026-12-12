import { memo, type ReactElement } from 'react';
import { AlertDialog } from '../ui/alert-dialog';

type ConfirmDialogProps = (
  | { open: boolean; onOpenChange: (open: boolean) => void; children?: never }
  | { children: ReactElement; open?: never; onOpenChange?: never }
) & {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  variant?: 'danger' | 'warning' | 'info';
};

function ConfirmDialogComponent({
  children,
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  variant = 'danger',
}: Readonly<ConfirmDialogProps>) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      {children && <AlertDialog.Trigger asChild>{children}</AlertDialog.Trigger>}
      <AlertDialog.Content>
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Description>{description}</AlertDialog.Description>
        <AlertDialog.Footer
          onConfirm={onConfirm}
          confirmLabel={confirmLabel}
          variant={variant}
          cancelLabel={cancelLabel}
        />
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

export const ConfirmDialog = memo(ConfirmDialogComponent);
