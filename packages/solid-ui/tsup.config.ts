import { readFile } from "node:fs/promises";

import { transform } from "@solidjs/compiler";

import { defineConfig, type Options } from "tsup";

/**
 * Compiles Solid's JSX with Solid 2's compiler, which keeps TypeScript as it is; esbuild then
 * strips the types. Hydratable in both modes, so the browser build can take over server HTML and
 * still render on its own.
 */
function solid(generate: "dom" | "ssr"): NonNullable<Options["esbuildPlugins"]>[number] {
  return {
    name: `solid-${generate}`,
    setup(build) {
      build.onLoad({ filter: /\.tsx$/ }, async args => {
        const source = await readFile(args.path, "utf8");
        const { code } = transform(source, { filename: args.path, generate, hydratable: true });
        return { contents: code, loader: "ts" };
      });
    }
  };
}

// tsup's declaration build sets `baseUrl`, which TypeScript 6 deprecates; the option is harmless here.
const dts = { compilerOptions: { ignoreDeprecations: "6.0" } };

// Shared by every library build. `clean` is off because the configs build in parallel; the build
// script clears dist first. solid-js and @solidjs/web stay external, as peer dependencies.
const library = {
  outDir: "dist",
  format: ["esm"],
  target: "esnext",
  platform: "neutral",
  treeshake: true,
  clean: false
} satisfies Options;

export default defineConfig(
  () =>
    [
      // The browser build, for the browser condition and the default.
      { ...library, entry: { index: "src/index.tsx" }, esbuildPlugins: [solid("dom")], dts },
      // dist/server.js, compiled for SSR, for the node, deno and worker conditions.
      { ...library, entry: { server: "src/index.tsx" }, esbuildPlugins: [solid("ssr")] },
      // The source with JSX kept, for the "solid" condition: an app's own Solid compiler builds it
      // for whatever it targets (DOM, SSR, hydratable or not).
      {
        ...library,
        entry: { index: "src/index.tsx", server: "src/index.tsx" },
        outExtension: () => ({ js: ".jsx" }),
        // One file per entry, as the export map names them, with no shared chunk.
        splitting: false,
        esbuildOptions(options) {
          options.jsx = "preserve";
        }
      },
      // The Vite plugin runs in Node inside the user's vite.config, so it is built without Solid.
      {
        entry: { vite: "src/vite.ts" },
        outDir: "dist",
        format: ["esm"],
        platform: "node",
        target: "node24",
        dts,
        clean: false
      }
    ] as Options[]
);
