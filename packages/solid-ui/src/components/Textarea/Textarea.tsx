import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  omit,
  onSettled,
  untrack
} from "solid-js";
import type { JSX } from "@solidjs/web";

import {
  afterFormReset,
  isCompositionKey,
  keepControlledOnReset,
  onFormReset,
  submitImplicitly
} from "../../utils/form";
import { ariaBoolean, type BaseProps } from "../../utils/style";
import { describedBy, Field, type FieldOwnProps } from "../Field/Field";
import { useReadOnly } from "../ReadOnly/ReadOnly";

type NativeTextareaProps = Omit<
  JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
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

export interface TextareaProps extends NativeTextareaProps, FieldOwnProps, BaseProps {
  id?: string;
  /** Controlled value. The parent owns it; a form reset leaves it in place. */
  value?: string;
  /** Uncontrolled starting value; a form reset restores it. */
  defaultValue?: string;
  readOnly?: boolean;
  autoFocus?: boolean;
  resize?: "none" | "both" | "horizontal" | "vertical";
  showCount?: boolean;
  /** Grows and shrinks with its content, starting at one row unless `rows` is given. */
  autoSize?: boolean;
  /** With `autoSize`, stops growing at this many rows and scrolls past it. */
  maxRows?: number;
  /** Enter submits the enclosing form, as in an input; Shift+Enter still adds a new line. */
  submitOnEnter?: boolean;
  ref?: (el: HTMLTextAreaElement) => void;
}

export function Textarea(props: TextareaProps) {
  // label, description and error go to the Field, the rest of the native props to the <textarea>.
  const rest = omit(
    props,
    "class",
    "style",
    "id",
    "value",
    "defaultValue",
    "readOnly",
    "autoFocus",
    "resize",
    "showCount",
    "autoSize",
    "maxRows",
    "submitOnEnter",
    "ref",
    "label",
    "description",
    "error"
  );

  const generatedId = createUniqueId();
  const textareaId = () => props.id ?? `bx-textarea-${generatedId}`;
  const isReadOnly = useReadOnly(() => props.readOnly === true);
  const [characterCount, setCharacterCount] = createSignal(
    untrack(() => String(props.value ?? props.defaultValue ?? "").length)
  );
  /** "N characters left" once within a tenth of maxlength (at least 10), else nothing. */
  const remainingAnnouncement = () => {
    if (rest.maxlength === undefined) return "";
    const max = Number(rest.maxlength);
    const left = Math.max(0, max - characterCount());
    if (left > Math.max(10, max / 10)) return "";
    return `${left} ${left === 1 ? "character" : "characters"} left`;
  };
  // Read once: the text is only the starting point, so later changes to it (or every keystroke
  // of a controlled value) would rewrite the DOM and move what a reset restores.
  const initialText = untrack(() => props.value ?? props.defaultValue);
  let textarea: HTMLTextAreaElement | undefined;
  // What the native listeners and the resize observer read, as memos: they have no reactive owner,
  // and reading a prop written as a condition (`maxRows={a() ? 4 : 8}`) there would make Solid
  // create a computation that is never disposed.
  const autoSize = createMemo(() => props.autoSize === true);
  const maxRows = createMemo(() => props.maxRows);
  const submitOnEnter = createMemo(() => props.submitOnEnter === true);
  // Only on mount, as a native autofocus attribute would.
  const autoFocus = untrack(() => props.autoFocus === true);

  /**
   * Sizes the box to its content, borders included since the box is border-box. Called from an
   * effect and a resize observer, so its reads are untracked: they decide nothing about reruns.
   */
  const fit = () => untrack(fitNow);
  function fitNow() {
    const el = textarea;
    if (!el || !autoSize()) return;
    el.style.height = "auto";
    let height = el.scrollHeight + el.offsetHeight - el.clientHeight;
    let overflow = false;
    if (maxRows()) {
      // With height auto the box is exactly `rows` tall, so borrowing maxRows measures the cap in
      // the box's own font and padding.
      const rows = el.rows;
      el.rows = maxRows()!;
      const max = el.offsetHeight;
      el.rows = rows;
      overflow = height > max;
      if (overflow) height = max;
    }
    el.style.overflowY = overflow ? "auto" : "hidden";
    el.style.height = `${height}px`;
  }

  // Refits when the controlled text or the sizing props change. Tracked here, applied in the
  // second function, which may write the count.
  createEffect(
    () => [props.value, autoSize(), maxRows()] as const,
    ([value]) => {
      if (value !== undefined) setCharacterCount(value.length);
      fit();
    }
  );

  // Wrapping follows the width, which is unknown until the box is laid out and can change with its
  // container, so an auto-sized box refits whenever its width changes. Set up once it is mounted:
  // a ref callback can't register cleanup in Solid 2.
  onSettled(() => {
    const el = textarea;
    if (!el || !untrack(autoSize)) return;
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  keepControlledOnReset(
    () => textarea,
    () => props.value
  );
  onFormReset(
    () => textarea,
    () =>
      afterFormReset(() => {
        setCharacterCount(textarea?.value.length ?? 0);
        fit();
      })
  );

  return (
    <Field
      id={textareaId()}
      label={props.label}
      description={props.description}
      error={props.error}
      required={rest.required}
      class={props.class}
      style={props.style}
    >
      <textarea
        {...rest}
        // Spread only when controlled: Solid 2 applies a spread again whole when any of it changes,
        // and a `value` of undefined would then clear what the user typed.
        {...(props.value === undefined ? {} : { value: props.value })}
        ref={el => {
          textarea = el;
          el.addEventListener("input", () => {
            setCharacterCount(el.value.length);
            fit();
          });
          el.addEventListener("keydown", event => {
            // Enter that confirms an IME composition is not a submit.
            if (!submitOnEnter() || event.key !== "Enter" || event.shiftKey) return;
            if (isCompositionKey(event)) return;
            event.preventDefault();
            if (el.form) submitImplicitly(el.form);
          });
          if (autoFocus) queueMicrotask(() => el.focus());
          props.ref?.(el);
        }}
        id={textareaId()}
        class="bx-Input-control bx-Textarea"
        // Omitted rather than false: the server writes any readonly attribute, even "false".
        readonly={isReadOnly() || undefined}
        data-readonly={isReadOnly() ? "" : undefined}
        aria-invalid={ariaBoolean(props.error ? true : undefined)}
        aria-describedby={describedBy(textareaId(), props)}
        rows={rest.rows ?? (props.autoSize ? 1 : undefined)}
        style={{ resize: props.resize ?? "none" }}
      >
        {/*
          A textarea's text is its default: it fills an untouched box, is what a reset restores,
          and, unlike a ref, is in the server's HTML.
        */}
        {initialText}
      </textarea>
      {props.showCount ? (
        <>
          {/* Read out only near the limit, not as "12 slash 200" on every keystroke. */}
          <div class="bx-Textarea-count" aria-hidden="true">
            {characterCount()}
            {rest.maxlength !== undefined ? `/${rest.maxlength}` : null}
          </div>
          <span class="bx-visually-hidden" aria-live="polite">
            {remainingAnnouncement()}
          </span>
        </>
      ) : null}
    </Field>
  );
}
