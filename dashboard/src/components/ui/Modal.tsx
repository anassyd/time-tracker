import type { ReactNode } from 'react';
import { useT } from '../../i18n/I18nProvider';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/shadcn/dialog';

interface ModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Glass dialog on the shadcn Dialog (Radix: focus trap, Escape, scroll lock). */
export function Modal({ isOpen, title, subtitle, onClose, children, footer }: ModalProps): React.JSX.Element {
  const t = useT();
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        closeLabel={t('common.close')}
        className="max-h-[85vh] grid-rows-[auto_1fr_auto] p-0"
        {...(subtitle ? {} : { 'aria-describedby': undefined })}
      >
        <DialogHeader className="border-b border-white/70 px-6 py-4 pe-12 dark:border-white/10">
          <DialogTitle>{title}</DialogTitle>
          {subtitle ? <DialogDescription>{subtitle}</DialogDescription> : null}
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? (
          <DialogFooter className="rounded-b-2xl border-t border-white/70 bg-white/40 px-6 py-4 dark:border-white/10 dark:bg-white/5">
            {footer}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
