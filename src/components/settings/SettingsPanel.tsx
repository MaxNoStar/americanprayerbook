import { SideSheet, SideSheetHeader } from "@/components/ui/side-sheet";
import { useOffline } from "@/lib/office/use-offline";
import { useUiStore } from "@/lib/ui-store";
import { AdditionsSettings } from "./AdditionsSettings";
import { DisplaySettings } from "./DisplaySettings";
import { Notices } from "./Notices";
import { OfflineSection } from "./OfflineSection";
import { PrayerBookSection } from "./PrayerBookSection";
import { PrayerListsSection } from "./PrayerListsSection";
import { RosarySettings } from "./RosarySettings";
import { ScriptureSettings } from "./ScriptureSettings";
import { UpdatePrompt } from "./UpdatePrompt";
import { UpdatesSection } from "./UpdatesSection";

/** Every preference. Mounted once, at the root, and opened by a `SettingsButton`. */
export function SettingsPanel() {
  const open = useUiStore((s) => s.settingsOpen);
  const close = useUiStore((s) => s.closeSettings);
  // Here, and not in the section, so that a download goes on being followed
  // while the panel is shut, and a new version found by the daily look is
  // offered while it is shut.
  const offline = useOffline();

  return (
    <>
      <UpdatePrompt offline={offline} />
      <SideSheet open={open} onClose={close}>
        <SideSheetHeader
          title={
            <h2 className="font-display text-xl text-ink md:font-medium md:tracking-tight">
              Settings
            </h2>
          }
          closeLabel="Close settings"
        />
        <div className="folio-scroll flex-1 overflow-y-auto px-5 pb-10 md:px-6">
          <PrayerBookSection />
          <ScriptureSettings />
          <AdditionsSettings />
          <PrayerListsSection />
          <DisplaySettings />
          <RosarySettings />
          <OfflineSection offline={offline} />
          <UpdatesSection offline={offline} />
          <Notices onNavigate={close} />
        </div>
      </SideSheet>
    </>
  );
}
