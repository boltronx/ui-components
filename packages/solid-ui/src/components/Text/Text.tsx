import { omit } from "solid-js";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";

import { type BaseProps, cx, mergeStyle, type Size } from "../../utils/style";

export type TextColor = "dimmed" | "primary" | "danger" | "success" | "warning" | (string & {});

const COLOR_TOKENS: Record<string, string> = {
  dimmed: "var(--bx-text-dimmed)",
  primary: "var(--bx-primary)",
  danger: "var(--bx-danger)",
  success: "var(--bx-success)",
  warning: "var(--bx-warning)"
};

/** A token name (dimmed, primary, danger, success, warning) or any CSS color. */
export function resolveTextColor(color: TextColor | undefined): string | undefined {
  return color === undefined ? undefined : (COLOR_TOKENS[color] ?? color);
}

export interface TextProps
  extends Omit<JSX.HTMLAttributes<HTMLElement>, "class" | "style">, BaseProps {
  children?: JSX.Element;
  /** Element to render. Default "p"; use "span" for inline text. */
  component?: ValidComponent;
  size?: Size;
  /** A token name (dimmed, primary, danger, success, warning) or any CSS color. */
  c?: TextColor;
  /** Font weight. */
  fw?: number | "normal" | "bold";
  align?: "left" | "center" | "right" | "start" | "end";
  /** Cuts overflowing text to one line with an ellipsis. */
  truncate?: boolean;
}

export function Text(props: TextProps) {
  const others = omit(
    props,
    "children",
    "component",
    "class",
    "style",
    "size",
    "c",
    "fw",
    "align",
    "truncate"
  );

  // Made once: a stable component that swaps the element when the prop changes.
  const Root = dynamic(() => props.component ?? "p");

  return (
    <Root
      {...others}
      class={cx("bx-Text", props.class)}
      data-size={props.size}
      data-truncate={props.truncate ? "" : undefined}
      style={mergeStyle(props.style, {
        color: resolveTextColor(props.c),
        "font-weight": props.fw === undefined ? undefined : String(props.fw),
        "text-align": props.align
      })}
    >
      {props.children}
    </Root>
  );
}
