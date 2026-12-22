import { createSignal, flush, omit, onSettled } from "solid-js";
import { type JSX } from "@solidjs/web";

import { EyeIcon, EyeOffIcon } from "../../icons";
import { Input, type InputProps } from "../Input/Input";

export interface InputPasswordProps extends Omit<
  InputProps,
  "type" | "rightSection" | "inputmode"
> {
  /** Replaces the eye on the toggle button; `visible` is true while the password is shown. */
  visibilityToggleIcon?: (props: { visible: boolean }) => JSX.Element;
}

export function InputPassword(props: InputPasswordProps) {
  const inputProps = omit(props, "visibilityToggleIcon", "ref");
  const [visible, setVisible] = createSignal(false);
  let input: HTMLInputElement | undefined;

  // Submitted while shown, the field is a text input, and browsers may keep a text input's value
  // in their autofill history. Hiding it on submit sends it as a password.
  onSettled(() => {
    const form = input?.form;
    if (!form) return;
    // Committed right away: the browser reads the fields as soon as the submit event is done.
    const hide = () => {
      setVisible(false);
      flush();
    };
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  });

  return (
    <Input
      {...inputProps}
      ref={element => {
        input = element;
        props.ref?.(element);
      }}
      inputClass={
        inputProps.inputClass ? `bx-InputPassword ${inputProps.inputClass}` : "bx-InputPassword"
      }
      type={visible() ? "text" : "password"}
      rightSection={{
        pointerEvents: "all",
        node: (
          <button
            type="button"
            class="bx-Input-sectionButton"
            // The label says the state; aria-pressed too would read "Hide password, pressed".
            aria-label={visible() ? "Hide password" : "Show password"}
            disabled={inputProps.disabled}
            onClick={() => setVisible(value => !value)}
          >
            {props.visibilityToggleIcon?.({ visible: visible() }) ??
              (visible() ? <EyeOffIcon /> : <EyeIcon />)}
          </button>
        )
      }}
    />
  );
}
