import { createRootRoute, Outlet } from "@tanstack/react-router";

/**
 * The document shell lives in `index.html` now — this is a plain React root.
 */
export const Route = createRootRoute({
  component: () => <Outlet />,
});
