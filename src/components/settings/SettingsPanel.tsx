import { Link } from "@tanstack/react-router";
import { SideSheet, SideSheetHeader } from "@/components/ui/side-sheet";
import { useOffline } from "@/lib/office/use-offline";
import { useUiStore } from "@/lib/ui-store";
import { AppearanceSettings } from "./AppearanceSettings";
import { LessonSettings } from "./LessonSettings";
import { Notices } from "./Notices";
import { OfficeSettings } from "./OfficeSettings";
import { OfflineSection } from "./OfflineSection";
import { RosarySettings } from "./RosarySettings";
import { RubricPresets } from "./RubricPresets";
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
          title={<h2 className="font-display text-xl text-ink">Settings</h2>}
          closeLabel="Close settings"
        />
        <div className="flex-1 overflow-y-auto px-5 pb-10">
          <RubricPresets />
          <LessonSettings />
          <OfficeSettings />
          <AppearanceSettings />
          <RosarySettings />
          <Notices />
          <OfflineSection offline={offline} />
          <UpdatesSection offline={offline} />
          <Link
            to="/guide"
            onClick={close}
            className="mt-6 min-h-11 w-full rounded-[var(--radius-md)] bg-paper-deep px-3 font-ui text-sm text-ink flex items-center justify-center"
          >
            Open the first-time guide
          </Link>
        </div>
      </SideSheet>
    </>
  );
}
