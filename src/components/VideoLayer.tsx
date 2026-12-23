import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ViewerVideo } from "../types";
import { prefersReducedMotion } from "../hooks/useSharedElementZoom";
import { cx } from "./cx";

interface VideoLayerProps {
  video: ViewerVideo;
  layerRef: RefObject<HTMLDivElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  /** The page's own copy of this video, read once on mount and written on close. */
  findOrigin: () => HTMLVideoElement | null;
  /** The slide the viewer opened on: it picks up where the page's copy is. */
  opening: boolean;
  /** The open has settled, so playback can start. */
  ready: boolean;
  closing: boolean;
  /** Keep out of sight (the still under it isn't ready to be seen either). */
  hidden: boolean;
  className?: string;
}

/** Play, falling back to muted when the browser won't start sound by itself. */
export function playVideo(video: HTMLVideoElement) {
  // jsdom and very old browsers return undefined.
  video.play()?.catch((err: unknown) => {
    if (video.muted || (err as DOMException)?.name !== "NotAllowedError") return;
    video.muted = true;
    video.play()?.catch(() => {});
  });
}

/**
 * The playing video, laid exactly over the slide's still. The still keeps doing
 * everything an image slide does (sizing, the zoom out of the thumbnail, zoom
 * and pan); this follows it, sized by the --rvl-media-* properties and moved
 * by the same animations.
 *
 * Until the video has a frame of its own up, a copy of the frame the page was
 * showing covers for it, so the picture never jumps back to the still.
 */
export function VideoLayer({
  video,
  layerRef,
  videoRef,
  findOrigin,
  opening,
  ready,
  closing,
  hidden,
  className,
}: VideoLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [framed, setFramed] = useState(false);
  // Where to start, and what the page's copy was doing.
  const startRef = useRef({ time: 0, paused: false, playing: false });

  useLayoutEffect(() => {
    const origin = opening ? findOrigin() : null;
    if (!origin) return;
    startRef.current = {
      time: origin.ended ? 0 : origin.currentTime,
      paused: origin.paused && !origin.ended && origin.currentTime > 0,
      playing: !origin.paused,
    };
    const canvas = canvasRef.current;
    if (!canvas || origin.readyState < 2 || !origin.videoWidth) return;
    canvas.width = origin.videoWidth;
    canvas.height = origin.videoHeight;
    canvas.getContext("2d")?.drawImage(origin, 0, 0);
    // Mount only: the frame showing as the viewer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const seekToStart = () => {
      if (startRef.current.time > 0) el.currentTime = startRef.current.time;
    };
    const reveal = () => {
      // Still on its way to the start position: `seeked` brings us back.
      if (el.seeking || el.readyState < 2 || timer) return;
      const show = () => setFramed(true);
      el.requestVideoFrameCallback?.(show);
      // A paused video may have presented its frame already, and never calls back.
      timer = setTimeout(show, 150);
    };
    if (el.readyState >= 1) seekToStart();
    else el.addEventListener("loadedmetadata", seekToStart, { once: true });
    const events = ["loadeddata", "seeked", "playing"];
    events.forEach((e) => el.addEventListener(e, reveal));
    return () => {
      clearTimeout(timer);
      el.removeEventListener("loadedmetadata", seekToStart);
      events.forEach((e) => el.removeEventListener(e, reveal));
    };
  }, [videoRef]);

  const autoPlay = video.autoPlay !== false;
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !ready || closing) return;
    const { paused, playing } = startRef.current;
    // Under reduced motion, only a video that was already playing carries on.
    if (autoPlay && !paused && (playing || !prefersReducedMotion())) playVideo(el);
    // Once, as the open settles: from there the visitor decides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Hold the frame for the flight back, and move the page's copy to it so the
  // picture carries on there.
  useLayoutEffect(() => {
    const el = videoRef.current;
    if (!closing || !el) return;
    el.pause();
    const origin = findOrigin();
    if (origin && origin.readyState >= 1 && framed) origin.currentTime = el.currentTime;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  return (
    <div
      ref={layerRef}
      className={cx("rvl-video", className)}
      style={hidden ? { visibility: "hidden" } : undefined}
    >
      <canvas ref={canvasRef} width={0} height={0} aria-hidden="true" />
      <video
        ref={videoRef}
        src={video.src}
        muted={!video.sound}
        loop={video.loop}
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        style={framed ? undefined : { opacity: 0 }}
      />
    </div>
  );
}
