import { useEffect } from "react";
import { createRootRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AppNav } from "@/components/app/AppNav";
import { RsvpOverlay } from "@/components/rsvp/RsvpReader";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { useTheme } from "@/lib/office/use-theme";
import { useUiStore } from "@/lib/ui-store";

/**
 * The document shell lives in `index.html`; this is the app chrome that every
 * route renders inside.
 */
export const Route = createRootRoute({ component: Shell });

function Shell() {
  useTheme();
  useCloseOnLeaving();
  return (
    <div className="paper-bg min-h-dvh text-ink md:pl-56 print:pl-0 print:min-h-0">
      <Outlet />
      <AppNav />
      <SettingsPanel />
      <RsvpOverlay />
    </div>
  );
}

/**
 * Settings and the reader belong to the view they were opened from, and go when
 * it goes (with the browser's Back button, say). A new date or chapter within
 * the view is not a departure.
 */
function useCloseOnLeaving() {
  const routeId = useRouterState({ select: (s) => s.matches.at(-1)?.routeId });
  const closeSettings = useUiStore((s) => s.closeSettings);
  const closeRsvp = useUiStore((s) => s.closeRsvp);
  useEffect(
    () => () => {
      closeSettings();
      closeRsvp();
    },
    [routeId, closeSettings, closeRsvp],
  );
}
