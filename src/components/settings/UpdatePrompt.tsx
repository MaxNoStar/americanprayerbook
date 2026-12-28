import * as Dialog from "@radix-ui/react-dialog";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useReturnFocus } from "@/components/ui/use-return-focus";
import { readyWords } from "@/lib/office/update-prompt";
import type { useOffline } from "@/lib/office/use-offline";
import { useUiStore } from "@/lib/ui-store";

/**
 * Says that a new version has been found, when the book found it by itself,
 * and offers to load it. Put off, it waits in Settings, and is not offered
 * again. It does not interrupt Settings or the reader, and waits for them to
 * close. Escape, or a press outside it, puts it off.
 */
export function UpdatePrompt({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { offer, update, later } = offline;
  const busy = useUiStore((s) => s.settingsOpen || s.rsvpTarget !== null);
  const { remember, restore } = useReturnFocus();
  const [shown, setShown] = useState(offer);
  if (offer && offer !== shown) setShown(offer);

  return (
    <Dialog.Root
      open={!!offer && !busy}
      onOpenChange={(next) => {
        if (!next) later();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] md:bg-ink/25 print:hidden" />
        <Dialog.Content
          onOpenAutoFocus={remember}
          onCloseAutoFocus={restore}
          className="prayer-modal z-50 w-[calc(100%-2.5rem)] max-w-sm rounded-[var(--radius-lg)] border border-rule/50 bg-paper p-6 text-ink shadow-[var(--shadow-float)] md:bg-paper/95 md:backdrop-blur-md print:hidden"
        >
          <Dialog.Title className="font-display text-xl font-medium tracking-tight">
            A new version is ready
          </Dialog.Title>
          <Dialog.Description className="mt-3 font-ui text-sm leading-relaxed">
            {readyWords(offer ?? shown)} The settings, the prayer lists and everything saved for
            offline use are kept.
          </Dialog.Description>
          <Button variant="rubric" className="mt-5 w-full rounded-full" onClick={update}>
            <RefreshCw className="size-4" aria-hidden />
            Reload with the new version
          </Button>
          <Dialog.Close asChild>
            <Button variant="outline" className="mt-3 w-full rounded-full">
              Later
            </Button>
          </Dialog.Close>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            If it is left for later, it waits in Settings, under Updates.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
