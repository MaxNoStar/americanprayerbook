import { createRootRoute, Outlet } from "@tanstack/react-router";
import { AppNav } from "@/components/app/AppNav";
import { useTheme } from "@/lib/office/use-theme";

/**
 * The document shell lives in `index.html`; this is the app chrome that every
 * route renders inside.
 */
export const Route = createRootRoute({ component: Shell });

function Shell() {
  useTheme();
  return (
    <div className="paper-bg min-h-dvh text-ink md:pl-56">
      <Outlet />
      <AppNav />
    </div>
  );
}
