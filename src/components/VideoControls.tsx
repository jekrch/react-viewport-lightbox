import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import type { ViewerIcons } from "../types";
import { cx } from "./cx";
import { formatTime } from "./formatTime";
import { playVideo } from "./VideoLayer";

/** How long the controls stay up over a playing video with nothing going on. */
const IDLE_MS = 2500;
/** How far one arrow key moves the focused timeline, in seconds. */
const SEEK_STEP = 5;

/** What the viewer calls on: the video slide's keys, clicks and taps. */
export interface VideoActions {
  toggle: () => void;
  seekBy: (seconds: number) => void;
  toggleMuted: () => void;
  /** A tap on a touch screen: bring the controls up, or put them away. */
  tap: () => void;
}

interface VideoControlsProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Swipe-to-close fades this with the bars. */
  rootRef: RefObject<HTMLDivElement | null>;
  /** The element whose pointer movement brings the controls up. */
  areaRef: RefObject<HTMLElement | null>;
  actionsRef: RefObject<VideoActions | null>;
  icons: Pick<ViewerIcons, "play" | "pause" | "mute" | "unmute">;
  /** Whether there's sound to mute. */
  sound: boolean;
  /** The viewer is open and settled; the controls are off until then. */
  enabled: boolean;
  isZoomed: boolean;
  className?: string;
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/**
 * Play/pause, time and a timeline, along the video's bottom edge. They stay the
 * same size and drop to the bottom of the screen while the video is zoomed.
 * The timeline's fill is written straight to the DOM on each frame; React only
 * renders for a new second or a change of state.
 */
export function VideoControls({
  videoRef,
  rootRef,
  areaRef,
  actionsRef,
  icons,
  sound,
  enabled,
  isZoomed,
  className,
}: VideoControlsProps) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(!sound);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(0);
  const [second, setSecond] = useState(0);
  const [awake, setAwake] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const [hover, setHover] = useState<{ x: number; time: number } | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const idleRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The drag in progress: where it wants the video, and whether to play on after.
  const scrubRef = useRef<{ time: number; resume: boolean } | null>(null);

  // Put the timeline at the video's position, or the drag's.
  const paint = useCallback(() => {
    const video = videoRef.current;
    const timeline = timelineRef.current;
    if (!video || !timeline) return;
    const total = video.duration || 0;
    const time = scrubRef.current?.time ?? video.currentTime;
    let loaded = 0;
    for (let i = 0; i < video.buffered.length; i++)
      if (video.buffered.start(i) <= time) loaded = Math.max(loaded, video.buffered.end(i));
    timeline.style.setProperty("--rvl-played", String(total ? time / total : 0));
    timeline.style.setProperty("--rvl-loaded", String(total ? loaded / total : 0));
    setSecond(Math.floor(time));
  }, [videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const sync = () => {
      setPlaying(!video.paused && !video.ended);
      setMuted(video.muted);
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      paint();
    };
    const onSeeked = () => {
      // The drag moved on while this seek ran: go to where it is now.
      const scrub = scrubRef.current;
      if (scrub && Math.abs(scrub.time - video.currentTime) > 0.05) video.currentTime = scrub.time;
      sync();
    };
    const onWaiting = () => setWaiting(true);
    const onGoing = () => setWaiting(false);
    const onError = () => setFailed(true);
    const listeners: [string, () => void][] = [
      ...["play", "pause", "ended", "loadedmetadata", "durationchange", "volumechange"].map(
        (e): [string, () => void] => [e, sync],
      ),
      ["timeupdate", paint],
      ["progress", paint],
      ["seeked", onSeeked],
      ["waiting", onWaiting],
      ["playing", onGoing],
      ["pause", onGoing],
      ["error", onError],
    ];
    for (const [event, fn] of listeners) video.addEventListener(event, fn);
    sync();
    return () => {
      for (const [event, fn] of listeners) video.removeEventListener(event, fn);
    };
  }, [videoRef, paint]);

  // timeupdate only comes a few times a second; glide between.
  useEffect(() => {
    if (!playing) return;
    let raf = requestAnimationFrame(function frame() {
      paint();
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, paint]);

  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(idleRef.current);
    idleRef.current = setTimeout(() => setAwake(false), IDLE_MS);
  }, []);
  useEffect(() => {
    if (enabled) wake();
  }, [enabled, playing, wake]);
  useEffect(() => () => clearTimeout(idleRef.current), []);
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "touch") wake();
    };
    area.addEventListener("pointermove", onMove);
    return () => area.removeEventListener("pointermove", onMove);
  }, [areaRef, wake]);

  const seek = (time: number) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const to = Math.min(duration, Math.max(0, time));
    if (scrubRef.current) scrubRef.current.time = to;
    // One seek at a time while dragging; `seeked` catches up with the rest.
    if (!scrubRef.current || !video.seeking) video.currentTime = to;
    paint();
    wake();
  };
  const toggle = () => {
    const video = videoRef.current;
    if (!video || !enabled || failed) return;
    if (video.paused || video.ended) playVideo(video);
    else video.pause();
    wake();
  };
  const toggleMuted = () => {
    const video = videoRef.current;
    if (video && sound) video.muted = !video.muted;
    wake();
  };

  const shown = enabled && !failed && (awake || !playing || scrubbing);

  useLayoutEffect(() => {
    actionsRef.current = {
      toggle,
      toggleMuted,
      seekBy: (s) => seek((videoRef.current?.currentTime ?? 0) + s),
      tap: () => {
        if (!awake) return wake();
        clearTimeout(idleRef.current);
        setAwake(false);
      },
    };
  });
  useLayoutEffect(
    () => () => {
      actionsRef.current = null;
    },
    [actionsRef],
  );

  const at = (e: PointerEvent) => {
    const box = timelineRef.current!.getBoundingClientRect();
    const x = Math.min(box.width, Math.max(0, e.clientX - box.left));
    return { x, time: box.width ? (x / box.width) * duration : 0 };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !duration || e.button) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const spot = at(e);
    scrubRef.current = { time: spot.time, resume: !video.paused && !video.ended };
    video.pause();
    setScrubbing(true);
    setHover(spot);
    seek(spot.time);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const spot = at(e);
    setHover(spot);
    if (scrubRef.current) seek(spot.time);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const scrub = scrubRef.current;
    const video = videoRef.current;
    if (!scrub || !video) return;
    scrubRef.current = null;
    setScrubbing(false);
    if (e.pointerType === "touch") setHover(null);
    video.currentTime = scrub.time;
    if (scrub.resume) playVideo(video);
    wake();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const now = videoRef.current?.currentTime ?? 0;
    const to: Record<string, number> = {
      ArrowLeft: now - SEEK_STEP,
      ArrowDown: now - SEEK_STEP,
      ArrowRight: now + SEEK_STEP,
      ArrowUp: now + SEEK_STEP,
      Home: 0,
      End: duration,
    };
    if (!(e.key in to)) return;
    // Not the viewer's arrows: those page or pan.
    e.preventDefault();
    e.stopPropagation();
    seek(to[e.key]);
  };

  return (
    <>
      {waiting && !failed && (
        <div className="rvl-spinner rvl-video-waiting" role="status" aria-label="Loading">
          <span className="rvl-spinner-ring" aria-hidden="true" />
        </div>
      )}
      <div
        ref={rootRef}
        className={cx(
          "rvl-video-controls",
          enabled && !failed && "rvl-video-controls-on",
          shown && "rvl-video-controls-shown",
          isZoomed && "rvl-video-controls-zoomed",
          className,
        )}
        // Presses here are the controls', not the stage's swipes, taps or
        // backdrop close.
        onPointerDown={stop}
        onTouchStart={stop}
        onTouchMove={stop}
        onTouchEnd={stop}
        onClick={stop}
        onDoubleClick={stop}
        onFocus={wake}
      >
        <div
          ref={timelineRef}
          className={cx("rvl-timeline", scrubbing && "rvl-timeline-active")}
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={second}
          aria-valuetext={`${formatTime(second)} of ${formatTime(duration)}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => !scrubRef.current && setHover(null)}
          onKeyDown={onKeyDown}
        >
          <div className="rvl-timeline-rail">
            <div className="rvl-timeline-loaded" />
            <div className="rvl-timeline-played" />
          </div>
          <div className="rvl-timeline-thumb" />
          {hover && duration > 0 && (
            <span className="rvl-timeline-tip" style={{ left: hover.x }} aria-hidden="true">
              {formatTime(hover.time)}
            </span>
          )}
        </div>
        <div className="rvl-video-row">
          <button
            type="button"
            className="rvl-video-btn"
            aria-label={playing ? "Pause" : "Play"}
            onClick={toggle}
          >
            {playing ? icons.pause : icons.play}
          </button>
          {sound && (
            <button
              type="button"
              className="rvl-video-btn"
              aria-label={muted ? "Unmute" : "Mute"}
              onClick={toggleMuted}
            >
              {muted ? icons.unmute : icons.mute}
            </button>
          )}
          <span className="rvl-video-time">
            {formatTime(second)} / {formatTime(duration)}
          </span>
        </div>
      </div>
    </>
  );
}
