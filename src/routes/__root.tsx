import { createRootRoute, Outlet } from "@tanstack/react-router";
import { AppNav } from "@/components/app/AppNav";

/**
 * The document shell lives in `index.html`; this is the app chrome that every
 * route renders inside.
 */
export const Route = createRootRoute({
  component: () => (
    <div className="paper-bg min-h-dvh text-ink">
      <Outlet />
      <AppNav />
    </div>
  ),
});
