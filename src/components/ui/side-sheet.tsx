import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/components/ui/use-return-focus";

/**
 * A panel that slides in from the right. The dialog keeps the focus inside it
 * while it is open, gives the focus back when it closes, and closes on Escape
 * or a press outside it.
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
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-ink/30 md:bg-ink/25 md:backdrop-blur-[2px] print:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            remember();
            onOpenAutoFocus?.(e);
          }}
          onCloseAutoFocus={restore}
          className="sheet fixed top-0 right-0 z-50 flex h-full w-full max-w-md flex-col bg-paper text-ink shadow-[var(--shadow-border)] md:border-l md:border-rule/50 md:bg-paper/94 md:shadow-[var(--shadow-sheet)] md:backdrop-blur-md print:hidden"
        >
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
    <header className="border-b border-rule px-5 py-4 md:border-rule/40 md:px-6 md:py-4">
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
