import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installSpotlight } from "../../src/effects/spotlight";

function pointerMove(target: Element, clientX: number, clientY: number, pointerType = "mouse") {
  const event = new MouseEvent("pointermove", { bubbles: true, clientX, clientY });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  target.dispatchEvent(event);
}

describe("installSpotlight", () => {
  let uninstall: () => void = () => undefined;
  let frames: FrameRequestCallback[] = [];

  // Os quadros só rodam quando o teste chama runFrames().
  function runFrames() {
    const queued = frames;
    frames = [];
    queued.forEach((callback) => callback(0));
  }

  beforeEach(() => {
    frames = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
  });

  afterEach(() => {
    uninstall();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  function setup() {
    document.body.innerHTML =
      '<div class="io-card"><span id="inner">texto</span></div><p id="outside"></p>';
    const card = document.querySelector<HTMLElement>(".io-card")!;
    card.getBoundingClientRect = () =>
      ({ left: 100, top: 50, width: 200, height: 100 }) as DOMRect;
    uninstall = installSpotlight(document);
    return card;
  }

  it("should store the cursor position relative to the card", () => {
    const card = setup();

    pointerMove(document.getElementById("inner")!, 160, 80);
    expect(card.style.getPropertyValue("--mx")).toBe("");

    runFrames();

    expect(card.style.getPropertyValue("--mx")).toBe("60px");
    expect(card.style.getPropertyValue("--my")).toBe("30px");
  });

  it("should ignore touch and elements outside a card", () => {
    const card = setup();

    pointerMove(document.getElementById("inner")!, 160, 80, "touch");
    pointerMove(document.getElementById("outside")!, 10, 10);
    runFrames();

    expect(card.style.getPropertyValue("--mx")).toBe("");
  });

  it("should update at most once per frame, with the last position", () => {
    const card = setup();
    const inner = document.getElementById("inner")!;

    pointerMove(inner, 120, 60);
    pointerMove(inner, 140, 70);
    pointerMove(inner, 180, 90);

    expect(frames).toHaveLength(1);
    runFrames();

    expect(card.style.getPropertyValue("--mx")).toBe("80px");
    expect(card.style.getPropertyValue("--my")).toBe("40px");
  });

  it("should cancel a pending frame when uninstalled", () => {
    setup();

    pointerMove(document.getElementById("inner")!, 160, 80);
    uninstall();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
  });

  it("should stop listening when uninstalled", () => {
    const card = setup();

    uninstall();
    pointerMove(document.getElementById("inner")!, 160, 80);
    runFrames();

    expect(card.style.getPropertyValue("--mx")).toBe("");
  });
});
