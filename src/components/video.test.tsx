import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ImageViewer } from "./ImageViewer";
import { originVideo, videoOf } from "../hooks/originVideo";
import type { ViewerItem } from "../types";

const items: ViewerItem[] = [
  { id: "v", src: "/v.jpg", alt: "Clip", video: "/v.mp4" },
  { id: "b", src: "/b.jpg", alt: "Bravo" },
];

// jsdom has no playback: a small stand-in for the parts the viewer drives.
let paused: WeakMap<HTMLMediaElement, boolean>;
let reduceMotion = false;
beforeEach(() => {
  vi.useFakeTimers();
  paused = new WeakMap();
  reduceMotion = false;
  window.matchMedia = vi.fn((query: string) => ({
    matches: reduceMotion && query.includes("reduced-motion"),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  const proto = HTMLMediaElement.prototype;
  vi.spyOn(proto, "paused", "get").mockImplementation(function (this: HTMLMediaElement) {
    return paused.get(this) ?? true;
  });
  vi.spyOn(proto, "duration", "get").mockReturnValue(40);
  vi.spyOn(proto, "play").mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, false);
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(proto, "pause").mockImplementation(function (this: HTMLMediaElement) {
    paused.set(this, true);
    this.dispatchEvent(new Event("pause"));
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const video = () => document.querySelector<HTMLVideoElement>(".rvl-video video")!;
const wrapper = () => document.querySelector(".rvl-img-wrapper")!;

function setup(extra: Partial<React.ComponentProps<typeof ImageViewer>> = {}) {
  const props = { items, index: 0, onIndexChange: vi.fn(), onClose: vi.fn(), ...extra };
  const view = render(<ImageViewer {...props} />);
  act(() => {
    vi.advanceTimersByTime(800); // past the fade-in and the ghost-click window
  });
  return { ...props, ...view };
}

describe("video slides", () => {
  it("shows a video and its controls only on a video slide", () => {
    const { rerender, onIndexChange, onClose } = setup();
    expect(video()).toHaveAttribute("src", "/v.mp4");
    expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute(
      "aria-valuetext",
      "0:00 of 0:40",
    );
    rerender(
      <ImageViewer items={items} index={1} onIndexChange={onIndexChange} onClose={onClose} />,
    );
    expect(video()).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("plays once open, and pauses and plays from the button, a click and the keys", () => {
    setup();
    expect(video().paused).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(video().paused).toBe(true);
    fireEvent.click(wrapper());
    expect(video().paused).toBe(false);
    fireEvent.keyDown(window, { key: " " });
    expect(video().paused).toBe(true);
    fireEvent.keyDown(window, { key: "k" });
    expect(video().paused).toBe(false);
  });

  it("waits to be played under reduced motion, or with autoPlay off", () => {
    reduceMotion = true;
    setup();
    expect(video().paused).toBe(true);
    cleanup();
    reduceMotion = false;
    setup({ items: [{ ...items[0], video: { src: "/v.mp4", autoPlay: false } }] });
    expect(video().paused).toBe(true);
  });

  it("keeps the same video playing through a zoom", () => {
    setup();
    const before = video();
    fireEvent.keyDown(window, { key: "+" });
    expect(screen.getByRole("button", { name: "Reset zoom" })).toBeInTheDocument();
    expect(video()).toBe(before);
    expect(video().paused).toBe(false);
  });

  it("seeks from the keyboard without paging", () => {
    const { onIndexChange } = setup();
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(video().currentTime).toBe(5);
    fireEvent.keyDown(slider, { key: "End" });
    expect(video().currentTime).toBe(40);
    fireEvent.keyDown(window, { key: "j" });
    expect(video().currentTime).toBe(30);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("pauses for a drag along the timeline, then plays on", () => {
    setup();
    const slider = screen.getByRole("slider");
    slider.getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect;
    // jsdom's PointerEvent support varies; a MouseEvent carries clientX.
    const send = (type: string, clientX: number) =>
      fireEvent(slider, new MouseEvent(type, { bubbles: true, clientX }));
    send("pointerdown", 100);
    expect(video().paused).toBe(true);
    expect(video().currentTime).toBe(10);
    send("pointermove", 200);
    send("pointerup", 200);
    expect(video().currentTime).toBe(20);
    expect(video().paused).toBe(false);
  });

  it("offers mute only for a video with sound", () => {
    setup();
    expect(video().muted).toBe(true);
    expect(screen.queryByRole("button", { name: /mute/i })).toBeNull();
    cleanup();
    setup({ items: [{ ...items[0], video: { src: "/v.mp4", sound: true } }] });
    expect(video().muted).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(video().muted).toBe(true);
  });

  it("puts the controls away while playing, and a tap brings them back", () => {
    setup();
    const controls = document.querySelector(".rvl-video-controls")!;
    expect(controls).toHaveClass("rvl-video-controls-shown");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(controls).not.toHaveClass("rvl-video-controls-shown");
    const touch = { clientX: 5, clientY: 5, identifier: 0, target: wrapper() };
    fireEvent.touchStart(wrapper(), { touches: [touch], changedTouches: [touch] });
    fireEvent.touchEnd(wrapper(), { touches: [], changedTouches: [touch] });
    expect(controls).toHaveClass("rvl-video-controls-shown");
    expect(video().paused).toBe(false);
  });
});

describe("opening from a video on the page", () => {
  const pageVideo = (src: string, time: number) => {
    const el = document.createElement("video");
    el.src = src;
    el.currentTime = time;
    vi.spyOn(el, "readyState", "get").mockReturnValue(4);
    return el;
  };

  it("matches the page's video by file", () => {
    const el = pageVideo("/v.mp4", 0);
    const tile = document.createElement("button");
    tile.append(el);
    expect(originVideo(el, items[0])).toBe(el);
    expect(originVideo(tile, items[0])).toBe(el);
    expect(originVideo(pageVideo("/other.mp4", 0), items[0])).toBeNull();
    expect(originVideo(tile, items[1])).toBeNull();
    expect(originVideo({ top: 0, left: 0, width: 1, height: 1 }, items[0])).toBeNull();
    expect(videoOf(items[1])).toBeNull();
  });

  it("starts at its position and hands the position back on close", () => {
    const el = pageVideo("/v.mp4", 12);
    paused.set(el, false);
    setup({ getOrigin: () => el });
    fireEvent(video(), new Event("loadedmetadata"));
    expect(video().currentTime).toBe(12);
    vi.spyOn(video(), "readyState", "get").mockReturnValue(4);
    fireEvent(video(), new Event("seeked"));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    video().currentTime = 21;
    fireEvent.click(screen.getByLabelText("Close"));
    expect(el.currentTime).toBe(21);
  });
});
