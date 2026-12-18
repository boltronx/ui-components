import { HydrationScript, type JSX } from "@solidjs/web";

import { colorSchemeScript } from "@boltronx/solid-ui";

// The page around the app, streamed by the server; the plugin adds the client entry and the
// stylesheet to <head>. The color scheme script runs before the page paints, so a saved dark mode
// never flashes light.
export default function Document(props: { children?: JSX.Element }) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>solid-ui start mode fixture</title>
        {/* Our own script, which escapes anything that could close the tag. */}
        {/* eslint-disable-next-line solid/no-innerhtml */}
        <script innerHTML={colorSchemeScript()} />
        <HydrationScript />
      </head>
      <body>
        <div id="app">{props.children}</div>
      </body>
    </html>
  );
}
