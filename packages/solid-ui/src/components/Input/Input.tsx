import { createMemo, createUniqueId, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { isServer } from "@solidjs/web";

import { keepControlledOnReset } from "../../utils/form";
import { ariaBoolean, type BaseProps, type StyleProp } from "../../utils/style";
import { describedBy, Field, type FieldOwnProps } from "../Field/Field";
import { useReadOnly } from "../ReadOnly/ReadOnly";

/** Content beside the input. Pass `{ node, pointerEvents: "all" }` for something clickable. */
export type InputSection = JSX.Element | { pointerEvents: "none" | "all"; node: JSX.Element };

type NativeInputProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  | "class"
  | "style"
  | "id"
  | "required"
  | "value"
  | "defaultValue"
  | "ref"
  | "children"
  | "readOnly"
  | "readonly"
>;

export interface InputProps extends NativeInputProps, FieldOwnProps, BaseProps {
  id?: string;
  /** Controlled value. The parent owns it; a form reset leaves it in place. */
  value?: string | number;
  /** Uncontrolled starting value; a form reset restores it. */
  defaultValue?: string | number;
  readOnly?: boolean;
  autoFocus?: boolean;
  leftSection?: InputSection;
  rightSection?: InputSection;
  inputStyle?: StyleProp;
  inputClass?: string;
  ref?: (el: HTMLInputElement) => void;
}

function resolveSection(section: InputSection | undefined) {
  if (section && typeof section === "object" && !Array.isArray(section) && "node" in section) {
    return section as { pointerEvents: "none" | "all"; node: JSX.Element };
  }
  return { node: section as JSX.Element, pointerEvents: "none" as const };
}

export function Input(props: InputProps) {
  // label, description and error go to the Field, the rest of the native props to the <input>.
  const inputProps = omit(
    props,
    "class",
    "style",
    "id",
    "value",
    "defaultValue",
    "readOnly",
    "autoFocus",
    "leftSection",
    "rightSection",
    "inputStyle",
    "inputClass",
    "ref",
    "label",
    "description",
    "error"
  );

  const generatedId = createUniqueId();
  const inputId = () => props.id ?? `bx-input-${generatedId}`;
  // Read once per change: a section passed as JSX is created anew on every read, and creating it
  // more than once would also put the elements out of step with the server's while hydrating.
  const left = createMemo(() => resolveSection(props.leftSection));
  const right = createMemo(() => resolveSection(props.rightSection));
  const isReadOnly = useReadOnly(() => props.readOnly === true);
  let input: HTMLInputElement | undefined;
  // Spread only when there is a value: Solid 2 applies a spread again whole when any of it changes,
  // and a `value` of undefined would then clear what the user typed into an uncontrolled input.
  // Refs don't run on the server, so there the default is written as the value attribute, which is
  // what defaultValue is; the browser keeps it from the server's HTML.
  const valueProp = () => {
    const value = props.value ?? (isServer ? props.defaultValue : undefined);
    return value === undefined ? {} : { value };
  };

  keepControlledOnReset(
    () => input,
    () => props.value
  );

  return (
    <Field
      id={inputId()}
      label={props.label}
      description={props.description}
      error={props.error}
      required={inputProps.required}
      class={props.class}
      style={props.style}
    >
      <div
        class="bx-Input"
        data-with-left={left().node ? "" : undefined}
        data-with-right={right().node ? "" : undefined}
        data-disabled={inputProps.disabled ? "" : undefined}
      >
        {left().node ? (
          <span
            class="bx-Input-section"
            data-position="left"
            style={{ "pointer-events": left().pointerEvents }}
          >
            {left().node}
          </span>
        ) : null}
        <input
          type="text"
          {...inputProps}
          {...valueProp()}
          ref={el => {
            input = el;
            // Setting the default also sets the value of an untouched input, and is what reset restores.
            if (props.defaultValue !== undefined) el.defaultValue = String(props.defaultValue);
            if (props.autoFocus) queueMicrotask(() => el.focus());
            props.ref?.(el);
          }}
          id={inputId()}
          class={props.inputClass ? `bx-Input-control ${props.inputClass}` : "bx-Input-control"}
          style={props.inputStyle}
          // Omitted rather than false: the server writes any readonly attribute, even "false".
          readonly={isReadOnly() || undefined}
          data-readonly={isReadOnly() ? "" : undefined}
          aria-invalid={ariaBoolean(props.error ? true : undefined)}
          aria-describedby={describedBy(inputId(), props)}
        />
        {right().node ? (
          <span
            class="bx-Input-section"
            data-position="right"
            style={{ "pointer-events": right().pointerEvents }}
          >
            {right().node}
          </span>
        ) : null}
      </div>
    </Field>
  );
}
