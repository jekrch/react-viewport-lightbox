import type { ViewerItem, ViewerRect, ViewerVideo } from "../types";

/** The item's video in its long form, or null for an image. */
export function videoOf(item: Pick<ViewerItem, "video"> | undefined): ViewerVideo | null {
  const video = item?.video;
  if (!video) return null;
  return typeof video === "string" ? { src: video } : video;
}

export function sameUrl(a: string, b: string): boolean {
  if (a === b) return true;
  try {
    return new URL(a, document.baseURI).href === new URL(b, document.baseURI).href;
  } catch {
    return false;
  }
}

/** The `<video>` a `getOrigin` result is, or contains. */
export function videoIn(origin: HTMLElement | ViewerRect | null | undefined) {
  if (!origin || typeof (origin as HTMLElement).querySelector !== "function") return null;
  const el = origin as HTMLElement;
  return el instanceof HTMLVideoElement ? el : el.querySelector("video");
}

/**
 * The page's own `<video>` for this item, when the origin is (or contains) one
 * playing the same file. The viewer then picks up at its frame, and hands its
 * position back on close.
 */
export function originVideo(
  origin: HTMLElement | ViewerRect | null | undefined,
  item: Pick<ViewerItem, "video"> | undefined,
): HTMLVideoElement | null {
  const video = videoOf(item);
  const el = video && videoIn(origin);
  const src = el && (el.currentSrc || el.src);
  return src && sameUrl(src, video.src) ? el : null;
}
