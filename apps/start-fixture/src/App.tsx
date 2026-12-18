import "@boltronx/solid-ui/styles.css";

import { Loading } from "solid-js";
import { createRouter } from "@solidjs/router";

import Home from "./routes/index";

// One page, so a route tree written out instead of file-system routes.
const Router = createRouter({ routes: [{ path: "/", component: Home }] });

export default function App() {
  return <Router>{props => <Loading>{props.children}</Loading>}</Router>;
}
