import { omit } from "solid-js";
import { dynamic, type JSX } from "@solidjs/web";

import { type BaseProps, cx, mergeStyle } from "../../utils/style";
import { resolveTextColor, type TextColor } from "../Text/Text";

export type TitleOrder = 1 | 2 | 3 | 4 | 5 | 6;

export interface TitleProps
  extends Omit<JSX.HTMLAttributes<HTMLHeadingElement>, "class" | "style">, BaseProps {
  children?: JSX.Element;
  /** Heading level: renders <h1>–<h6>. Default 1. */
  order?: TitleOrder;
  /** Looks like this level while keeping `order` for the document outline. */
  size?: TitleOrder;
  /** A token name (dimmed, primary, danger, success, warning) or any CSS color. */
  c?: TextColor;
  align?: "left" | "center" | "right" | "start" | "end";
}

export function Title(props: TitleProps) {
  const others = omit(props, "children", "class", "style", "order", "size", "c", "align");
  const order = () => props.order ?? 1;

  // Made once: a stable component that swaps the element when the prop changes.
  const Heading = dynamic(() => `h${order()}`);

  return (
    <Heading
      {...others}
      class={cx("bx-Title", props.class)}
      data-order={props.size ?? order()}
      style={mergeStyle(props.style, {
        color: resolveTextColor(props.c),
        "text-align": props.align
      })}
    >
      {props.children}
    </Heading>
  );
}
