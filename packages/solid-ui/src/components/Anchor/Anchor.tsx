import { omit } from "solid-js";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";

import { type BaseProps, cx } from "../../utils/style";

export interface AnchorProps
  extends Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "class" | "style">, BaseProps {
  children?: JSX.Element;
  /** Element or component to render, e.g. a router's `A`. Default "a". */
  component?: ValidComponent;
  /** Default "hover". */
  underline?: "hover" | "always" | "never";
}

/** A styled link. Pass `component={A}` to keep client-side routing. */
export function Anchor(props: AnchorProps) {
  const others = omit(props, "children", "component", "class", "underline");

  // Made once: a stable component that swaps the element when the prop changes.
  const Root = dynamic(() => props.component ?? "a");

  return (
    <Root
      {...others}
      class={cx("bx-Anchor", props.class)}
      data-underline={props.underline ?? "hover"}
    >
      {props.children}
    </Root>
  );
}
