import { createEffect, createSignal, createUniqueId, omit, Show } from "solid-js";
import { type JSX } from "@solidjs/web";

import { type BaseProps, cx } from "../../utils/style";
import { FloatingPanel } from "../FloatingPanel/FloatingPanel";

type NativeButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "ref" | "children"
>;

export interface IconButtonProps extends NativeButtonProps, BaseProps {
  children?: JSX.Element;
  color?: "default" | "primary" | "danger";
  bordered?: boolean;
  /** Shown above the button on hover and keyboard focus; also its accessible name. */
  tooltip?: string;
  autoFocus?: boolean;
  ref?: (el: HTMLButtonElement) => void;
}

export function IconButton(props: IconButtonProps) {
  const others = omit(
    props,
    "children",
    "class",
    "style",
    "color",
    "bordered",
    "tooltip",
    "autoFocus",
    "type",
    "ref"
  );
  const tooltipId = `bx-tooltip-${createUniqueId()}`;
  const [hovered, setHovered] = createSignal(false);
  const [focused, setFocused] = createSignal(false);
  const [dismissed, setDismissed] = createSignal(false);

  // Escape hides a showing tooltip until the pointer leaves or focus moves (WCAG 1.4.13). It is
  // handled in the capture phase, so the same Escape does not also close a modal or menu behind
  // the button, whose document listeners may have been added first.
  // Shown on mouse hover (not a tap) and on keyboard focus, until Escape dismisses it.
  const showTooltip = () => !!props.tooltip && !dismissed() && (hovered() || focused());

  createEffect(showTooltip, showing => {
    if (!showing) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setDismissed(true);
    };
    document.addEventListener("keydown", dismissOnEscape, true);
    return () => document.removeEventListener("keydown", dismissOnEscape, true);
  });

  // Takes the other state as it is: a write is only read back once Solid commits it, so the one
  // just made here would still read as before.
  const resetIfLeft = (stillHere: boolean) => {
    if (!stillHere) setDismissed(false);
  };
  let buttonRef: HTMLButtonElement | undefined;

  const button = () => (
    <button
      {...others}
      ref={el => {
        buttonRef = el;
        if (props.autoFocus) queueMicrotask(() => el.focus());
        props.ref?.(el);
      }}
      type={props.type ?? "button"}
      class={cx("bx-IconButton", props.class)}
      style={props.style}
      data-color={props.color ?? "default"}
      data-bordered={props.bordered ? "" : undefined}
      aria-label={others["aria-label"] ?? props.tooltip}
      // The tooltip already names the button; it only describes it when aria-label names it, and
      // then joins any description the caller gave.
      aria-describedby={
        cx(
          others["aria-describedby"],
          props.tooltip && others["aria-label"] ? tooltipId : undefined
        ) || undefined
      }
    >
      {props.children}
    </button>
  );

  return (
    <Show when={props.tooltip} fallback={button()}>
      <span
        class="bx-IconButton-wrapper"
        data-tooltip-dismissed={dismissed() ? "" : undefined}
        onPointerEnter={event => event.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => {
          setHovered(false);
          resetIfLeft(focused());
        }}
        onFocusIn={event => setFocused((event.target as HTMLElement).matches(":focus-visible"))}
        onFocusOut={() => {
          setFocused(false);
          resetIfLeft(hovered());
        }}
      >
        {button()}
        {/* What screen readers read; it stays next to the button so aria-describedby can point at it. */}
        <span id={tooltipId} role="tooltip" class="bx-visually-hidden">
          {props.tooltip}
        </span>
        {/*
          What is seen, portaled to <body>: a Card, Table or ScrollArea that clips its overflow
          can't cut it off, and it flips below the button when there's no room above.
        */}
        <FloatingPanel
          open={showTooltip()}
          target={() => buttonRef}
          position="top"
          gap={6}
          exitDuration={140}
          class="bx-IconButton-tooltip"
        >
          <span aria-hidden="true">{props.tooltip}</span>
        </FloatingPanel>
      </span>
    </Show>
  );
}
