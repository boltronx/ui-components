import { omit } from "solid-js";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";

import {
  type AlignItems,
  type BaseProps,
  cx,
  type JustifyContent,
  mergeStyle,
  resolveSize,
  type SizeProp
} from "../../utils/style";

export type FlexDirection = "row" | "column" | "row-reverse" | "column-reverse";

/** Min-width breakpoints: sm 36rem, md 48rem, lg 62rem, xl 75rem (576, 768, 992, 1200px). */
export type FlexBreakpoint = "sm" | "md" | "lg" | "xl";

/**
 * A direction, or one per screen width from narrowest up, e.g. `{ base: "column", md: "row" }`:
 * a column on phones, a row from 48rem.
 */
export type ResponsiveDirection =
  | FlexDirection
  | ({ base?: FlexDirection } & {
      [breakpoint in FlexBreakpoint]?: FlexDirection;
    });

const BREAKPOINTS: FlexBreakpoint[] = ["sm", "md", "lg", "xl"];

export interface FlexProps
  extends Omit<JSX.HTMLAttributes<HTMLElement>, "class" | "style">, BaseProps {
  children?: JSX.Element;
  /** Element to render, e.g. "ul" or "nav". Default "div". */
  component?: ValidComponent;
  /** Default "row". */
  direction?: ResponsiveDirection;
  wrap?: "nowrap" | "wrap" | "wrap-reverse";
  justify?: JustifyContent;
  align?: AlignItems;
  /** A spacing token (xs–xl), a number of px, or any CSS length. Default none. */
  gap?: SizeProp;
  /** Overrides `gap` between rows. */
  rowGap?: SizeProp;
  /** Overrides `gap` between columns. */
  columnGap?: SizeProp;
  /** Sits in a line of text, as inline-flex. */
  inline?: boolean;
}

/**
 * The general flexbox container, for what Stack (a column) and Group (a row) don't cover:
 * reversed or responsive directions, wrapping and separate row and column gaps. Responsive
 * directions need no JavaScript, so a server render already has the right layout.
 */
export function Flex(props: FlexProps) {
  const others = omit(
    props,
    "children",
    "component",
    "class",
    "style",
    "direction",
    "wrap",
    "justify",
    "align",
    "gap",
    "rowGap",
    "columnGap",
    "inline"
  );
  const directions = (): Exclude<ResponsiveDirection, FlexDirection> =>
    typeof props.direction === "object" ? props.direction : { base: props.direction };
  // Each breakpoint's direction goes in a variable the stylesheet's media queries read, so the
  // layout changes with the screen without JavaScript.
  const breakpointVars = () =>
    Object.fromEntries(
      BREAKPOINTS.map(breakpoint => [`--bx-flex-direction-${breakpoint}`, directions()[breakpoint]])
    );
  const breakpointFlags = () =>
    Object.fromEntries(
      BREAKPOINTS.map(breakpoint => [
        `data-direction-${breakpoint}`,
        directions()[breakpoint] === undefined ? undefined : ""
      ])
    );

  // Made once: a stable component that swaps the element when the prop changes.
  const Root = dynamic(() => props.component ?? "div");

  return (
    <Root
      {...others}
      {...breakpointFlags()}
      class={cx("bx-Flex", props.class)}
      data-inline={props.inline ? "" : undefined}
      style={mergeStyle(props.style, {
        // Always set: custom properties inherit, so an unset one would take a parent Flex's.
        "--bx-flex-direction": directions().base ?? "row",
        ...breakpointVars(),
        "flex-wrap": props.wrap,
        "justify-content": props.justify,
        "align-items": props.align,
        gap: resolveSize(props.gap),
        "row-gap": resolveSize(props.rowGap),
        "column-gap": resolveSize(props.columnGap)
      })}
    >
      {props.children}
    </Root>
  );
}
