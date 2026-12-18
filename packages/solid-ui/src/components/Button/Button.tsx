import { createMemo, omit } from "solid-js";
import { type JSX } from "@solidjs/web";

import { ariaBoolean, type BaseProps, cx } from "../../utils/style";
import { Loader } from "../Loader/Loader";

export type ButtonVariant = "default" | "primary" | "danger" | "light" | "subtle";

type NativeButtonProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "class" | "style" | "ref" | "children"
>;

export interface ButtonProps extends NativeButtonProps, BaseProps {
  children?: JSX.Element;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  /** Shows a spinner and blocks clicks, keeping the button's look. */
  loading?: boolean;
  leftSection?: JSX.Element;
  rightSection?: JSX.Element;
  autoFocus?: boolean;
  ref?: (el: HTMLButtonElement) => void;
}

export function Button(props: ButtonProps) {
  // Anything not declared above (aria-*, data-*, form, name, value, ...) goes to the <button>.
  const others = omit(
    props,
    "children",
    "class",
    "style",
    "variant",
    "fullWidth",
    "loading",
    "leftSection",
    "rightSection",
    "autoFocus",
    "disabled",
    "type",
    "ref",
    "onClick"
  );
  const variant = () => props.variant ?? "default";
  // Read by the click handler, as a memo: event handlers have no reactive owner, and reading a prop written as a
  // condition there would make Solid create a computation that is never disposed.
  const loading = createMemo(() => props.loading === true);

  // A loading button stays enabled, so it keeps focus (a disabled one would drop a keyboard user
  // to <body>); its clicks, and the form submits they would start, are blocked here instead.
  const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = event => {
    if (loading()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const handler = props.onClick;
    if (typeof handler === "function") handler(event);
    else handler?.[0](handler[1], event);
  };

  return (
    <button
      {...others}
      ref={el => {
        if (props.autoFocus) queueMicrotask(() => el.focus());
        props.ref?.(el);
      }}
      // "button", not the native "submit", so a button in a form never submits by accident.
      type={props.type ?? "button"}
      class={cx("bx-Button", props.class)}
      style={props.style}
      data-variant={variant()}
      data-loading={props.loading ? "" : undefined}
      data-full-width={props.fullWidth ? "" : undefined}
      data-with-left={props.loading || props.leftSection ? "" : undefined}
      data-with-right={props.rightSection ? "" : undefined}
      disabled={props.disabled}
      aria-disabled={ariaBoolean(props.loading && !props.disabled ? true : undefined)}
      aria-busy={ariaBoolean(props.loading || undefined)}
      onClick={handleClick}
    >
      {props.loading ? (
        <span class="bx-Button-section">
          <Loader size="xs" color="currentColor" />
        </span>
      ) : props.leftSection ? (
        <span class="bx-Button-section">{props.leftSection}</span>
      ) : null}
      <span class="bx-Button-label">{props.children}</span>
      {props.rightSection ? <span class="bx-Button-section">{props.rightSection}</span> : null}
    </button>
  );
}
