import { createEffect, createMemo, createUniqueId, omit, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";

import { afterFormReset, onFormReset } from "../../utils/form";
import { ariaBoolean, type BaseProps, cx } from "../../utils/style";
import { describedBy, fieldIds } from "../Field/Field";
import { useReadOnly } from "../ReadOnly/ReadOnly";

/** What Checkbox and Switch share: both are an <input type="checkbox"> with a label. */
export interface CheckboxBaseProps extends BaseProps {
  id?: string;
  name?: string;
  /** Submitted when checked. Default "on", like a native checkbox. */
  value?: string;
  /** Controlled state. The parent owns it; clicks only report through `onChange`. */
  checked?: boolean;
  /** Uncontrolled starting state; a form reset restores it. */
  defaultChecked?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  label?: JSX.Element;
  description?: JSX.Element;
  /** Shown under the label; the box is then marked `aria-invalid`. */
  error?: JSX.Element;
  /** Names a box without a visible `label`, e.g. the select box of a table row. */
  "aria-label"?: string;
  /** Id of an element that names the box, for a label that lives elsewhere. */
  "aria-labelledby"?: string;
  /** Which side of the control the label goes on. Default "right". */
  labelPosition?: "left" | "right";
  ref?: (el: HTMLInputElement) => void;
  onChange?: JSX.EventHandler<HTMLInputElement, Event>;
}

export interface CheckboxProps extends CheckboxBaseProps {
  /**
   * Shows a dash for "some but not all", e.g. a select-all box over a partly picked list. It is
   * only a look: `checked` still decides what submits, and a click clears it, so update it from
   * `onChange`. Screen readers announce it as "mixed".
   */
  indeterminate?: boolean;
}

interface CheckboxControlProps extends CheckboxBaseProps {
  variant: "checkbox" | "switch";
  indeterminate?: boolean;
  /** Extra attributes for the row, e.g. a switch's size. */
  rootProps?: Record<`data-${string}`, string | undefined>;
  /** Draws around the input, e.g. a switch's track and thumb. */
  renderControl?: (input: JSX.Element) => JSX.Element;
}

const ROW_CLICK_EXCLUDED =
  'input, label, a[href], button, select, textarea, summary, [role="button"], [role="link"], [tabindex]';

/**
 * The checkbox behind Checkbox and Switch. Both are an <input type="checkbox">, so they submit,
 * reset and validate alike; a switch adds role="switch" and draws its own track around the input.
 */
export function CheckboxControl(props: CheckboxControlProps) {
  const rest = omit(
    props,
    "class",
    "style",
    "id",
    "label",
    "description",
    "error",
    "variant",
    "readOnly",
    "defaultChecked",
    "indeterminate",
    "labelPosition",
    "rootProps",
    "renderControl",
    "ref"
  );

  const generatedId = createUniqueId();
  const inputId = () => props.id ?? `bx-${props.variant}-${generatedId}`;
  const isReadOnly = useReadOnly(() => props.readOnly === true);
  // Props the event handlers read, as memos: a handler has no reactive owner, and reading a prop
  // written as a condition (`indeterminate={some() && !all()}`) there would make Solid create a
  // computation that is never disposed.
  const indeterminate = createMemo(() => props.indeterminate === true);
  const checked = createMemo(() => rest.checked);
  const disabled = createMemo(() => rest.disabled === true);
  let input: HTMLInputElement | undefined;

  // `indeterminate` is a DOM property with no HTML attribute, so it is set on the element.
  createEffect(indeterminate, value => {
    if (input) input.indeterminate = value;
  });

  // A controlled box shows the parent's state, so a click or a reset is undone once it finishes.
  // A click has toggled the box before its events, so a microtask is late enough for it; a reset
  // restores the box after its event, so that waits for afterFormReset. The state is read then, not
  // now: a parent's write in onChange is only committed in a microtask queued ahead of this one.
  const restore = (schedule = queueMicrotask) => {
    schedule(() => {
      const state = untrack(checked);
      if (input && state !== undefined) input.checked = state;
    });
  };
  onFormReset(
    () => input,
    () => restore(afterFormReset)
  );

  const control = (
    <input
      type="checkbox"
      ref={el => {
        input = el;
        if (props.defaultChecked !== undefined) el.defaultChecked = props.defaultChecked;
        props.ref?.(el);
      }}
      id={inputId()}
      class={props.variant === "switch" ? "bx-Switch-input" : "bx-Checkbox-input"}
      name={rest.name}
      value={rest.value ?? "on"}
      // Solid assigns `checked` after the ref, so uncontrolled boxes start from defaultChecked here.
      checked={rest.checked ?? props.defaultChecked}
      disabled={rest.disabled}
      required={rest.required}
      role={props.variant === "switch" ? "switch" : undefined}
      aria-label={rest["aria-label"]}
      aria-labelledby={rest["aria-labelledby"]}
      aria-readonly={ariaBoolean(isReadOnly() || undefined)}
      aria-invalid={ariaBoolean(props.error ? true : undefined)}
      aria-describedby={describedBy(inputId(), props)}
      onClick={event => {
        if (isReadOnly()) event.preventDefault();
      }}
      onChange={event => {
        // The click has cleared `indeterminate`; like `checked`, it stays what the parent says.
        if (indeterminate()) event.currentTarget.indeterminate = true;
        rest.onChange?.(event);
        // After onChange, so a parent that updates right away keeps the new state.
        restore();
      }}
    />
  );

  return (
    <div
      {...props.rootProps}
      class={cx("bx-Checkbox", props.variant === "switch" && "bx-Switch", props.class)}
      style={props.style}
      data-readonly={isReadOnly() ? "" : undefined}
      data-disabled={rest.disabled ? "" : undefined}
      data-align-start={props.description ? "" : undefined}
      data-label-position={props.labelPosition === "left" ? "left" : undefined}
      onClick={event => {
        // The whole row toggles, not just the box and its label, except for a click that is a
        // control's own, e.g. a link to the terms in the description.
        // Only controls within this row count: a Modal's own section[tabindex] isn't one.
        const control = (event.target as HTMLElement).closest(ROW_CLICK_EXCLUDED);
        if (control && event.currentTarget.contains(control)) return;
        // A label around the row clicks the input itself.
        if (event.currentTarget.parentElement?.closest("label")) return;
        if (disabled() || isReadOnly()) return;
        input?.click();
      }}
    >
      {props.renderControl ? props.renderControl(control) : control}
      {props.label || props.description || props.error ? (
        <div class="bx-Checkbox-body">
          {props.label ? (
            <label class="bx-Checkbox-label" for={inputId()}>
              {props.label}
            </label>
          ) : null}
          {props.description ? (
            <p id={fieldIds(inputId()).description} class="bx-Checkbox-description">
              {props.description}
            </p>
          ) : null}
          {/* Always there while the body is, so its live region speaks when an error appears. */}
          <p id={fieldIds(inputId()).error} class="bx-Checkbox-error" aria-live="polite">
            {props.error}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** A box to tick: submits `value` (default "on") under `name` when checked. */
export function Checkbox(props: CheckboxProps) {
  return <CheckboxControl {...props} variant="checkbox" />;
}
