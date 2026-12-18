import solid from "@solidjs/vite-plugin";

import { defineConfig } from "vite";

// Start mode, which replaces SolidStart: the plugin owns the entries, dev serving and the build.
// ssr streams the page from the server; serverFunctions serves the "use server" form action.
export default defineConfig({
  plugins: [solid({ start: true, ssr: true, serverFunctions: true })]
});
