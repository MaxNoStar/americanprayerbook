import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import { useOfficeStore } from "./lib/office/settings";
import { applyTheme } from "./lib/office/use-theme";
import { registerOffline } from "./lib/office/offline";
import "./styles.css";

const el = document.getElementById("root");
if (!el) throw new Error("#root is missing from index.html");

/**
 * Rehydrate once, here, before the first render. The store is localStorage
 * backed and therefore synchronous, so this resolves immediately — but doing
 * it in one place means no view has to gate its first paint on it, and no
 * route sees half-loaded preferences.
 */
void Promise.resolve(useOfficeStore.persist.rehydrate()).finally(() => {
  applyTheme(useOfficeStore.getState().theme);

  // Registering here rather than from a view means the shell is cached on the
  // first visit, not the second. The bulk content download stays opt-in.
  void registerOffline();

  createRoot(el).render(
    <StrictMode>
      <RouterProvider router={getRouter()} />
    </StrictMode>,
  );
});
