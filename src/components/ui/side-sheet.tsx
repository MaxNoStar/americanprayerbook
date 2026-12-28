import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/components/ui/use-return-focus";

/**
 * A bottom sheet on phones and a panel sliding in from the right on desktop.
 * The dialog keeps focus inside while open, returns focus when it closes, and
 * closes on Escape or a press outside it.
 */
export function SideSheet({
  open,
  onClose,
  onOpenAutoFocus,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Where the focus goes on opening. The close button, if this is not given. */
  onOpenAutoFocus?: (e: Event) => void;
  children: ReactNode;
}) {
  const { remember, restore } = useReturnFocus();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] md:bg-ink/25 print:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            remember();
            onOpenAutoFocus?.(e);
          }}
          onCloseAutoFocus={restore}
          className="sheet fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] w-full flex-col rounded-t-[20px] border-t border-rule/50 bg-paper pb-[env(safe-area-inset-bottom,0px)] text-ink shadow-[var(--shadow-sheet-up)] md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:max-w-md md:rounded-none md:border-t-0 md:border-l md:bg-paper/94 md:pb-0 md:shadow-[var(--shadow-sheet)] md:backdrop-blur-md print:hidden"
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 mb-0.5 h-1 w-10 shrink-0 rounded-full bg-rule/65 md:hidden"
          />
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The sheet's title, its close button, and whatever else does not scroll. */
export function SideSheetHeader({
  title,
  closeLabel,
  children,
}: {
  /** One element, which becomes the dialog's name. */
  title: ReactNode;
  closeLabel: string;
  children?: ReactNode;
}) {
  return (
    <header className="shrink-0 border-b border-rule/40 px-5 py-4 md:px-6">
      <div className="flex items-center justify-between">
        <Dialog.Title asChild>{title}</Dialog.Title>
        <Dialog.Close asChild>
          <Button variant="ghost" size="icon" aria-label={closeLabel}>
            <X className="size-5" />
          </Button>
        </Dialog.Close>
      </div>
      {children}
    </header>
  );
}
