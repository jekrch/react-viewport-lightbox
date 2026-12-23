import { useLayoutEffect, type RefObject } from "react";

/**
 * Keeps `--rvl-media-w` / `--rvl-media-h` (the resting image's box) and
 * `--rvl-stage-h` on the track, so a video and its controls can line up with
 * the still they belong to. Written straight to the DOM: it follows a resize in
 * the same frame, without a render.
 */
export function useMediaBox(
  trackRef: RefObject<HTMLElement | null>,
  imgRef: RefObject<HTMLImageElement | null>,
  enabled: boolean,
  /** Changes when the `<img>` is replaced. */
  imgKey: unknown,
) {
  useLayoutEffect(() => {
    const track = trackRef.current;
    const img = imgRef.current;
    if (!enabled || !track || !img) return;
    const measure = () => {
      // The computed size is the layout box, fractions included and whatever
      // the zoom or an animation is doing to it on screen.
      const { width, height } = getComputedStyle(img);
      track.style.setProperty("--rvl-media-w", width);
      track.style.setProperty("--rvl-media-h", height);
      track.style.setProperty("--rvl-stage-h", `${track.clientHeight}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(img);
    ro.observe(track);
    return () => ro.disconnect();
  }, [trackRef, imgRef, enabled, imgKey]);
}
