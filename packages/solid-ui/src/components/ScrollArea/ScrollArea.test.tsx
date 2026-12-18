import { createSignal, flush } from "solid-js";
import { fireEvent, render } from "@solidjs/testing-library";

import { describe, expect, it, vi } from "vitest";

import { ScrollArea } from "./ScrollArea";

describe("ScrollArea", () => {
  it("shows the thumbs of the axes it is switched to", () => {
    const [axes, setAxes] = createSignal<"x" | "y">("y");
    const { container } = render(() => (
      <ScrollArea height={100} type="always" scrollbars={axes()}>
        content
      </ScrollArea>
    ));
    // Content larger than the viewport both ways; the size itself stays the same below.
    const viewport = container.querySelector<HTMLElement>(".bx-ScrollArea-viewport")!;
    for (const [key, value] of Object.entries({
      scrollHeight: 500,
      clientHeight: 100,
      scrollWidth: 500,
      clientWidth: 100
    })) {
      Object.defineProperty(viewport, key, { configurable: true, value });
    }
    const opacity = (orientation: string) =>
      container.querySelector<HTMLElement>(
        `.bx-ScrollArea-scrollbar[data-orientation="${orientation}"]`
      )!.style.opacity;

    setAxes("x");
    flush();
    expect(opacity("horizontal")).toBe("1");
    expect(opacity("vertical")).toBe("0");
  });

  it("removes its drag listeners when unmounted mid-drag", () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const { container, unmount } = render(() => <ScrollArea height={100}>content</ScrollArea>);
    fireEvent.mouseDown(container.querySelector(".bx-ScrollArea-thumb")!);
    unmount();
    const removed = remove.mock.calls.map(([type]) => type);
    expect(removed).toContain("mousemove");
    expect(removed).toContain("mouseup");
    remove.mockRestore();
  });
});
