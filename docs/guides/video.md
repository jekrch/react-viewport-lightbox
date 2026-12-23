# Video

[← README](../../README.md) · [All guides](README.md)

Give an item a `video` and it becomes a video slide. `src` is then the video's
still: its first frame, at the video's proportions.

```tsx
const items: ViewerItem[] = [
  { id: "1", src: "/photos/1.jpg", alt: "First" },
  { id: "2", src: "/clips/2-poster.jpg", video: "/clips/2.mp4", alt: "A short clip" },
  { id: "3", src: "/clips/3-poster.jpg", video: { src: "/clips/3.mp4", loop: true } },
];
```

It behaves like an image: it zooms out of its thumbnail, swipes, and pinch,
wheel and double-click zoom work while it plays. The controls (play/pause, time,
a timeline) sit along its bottom edge, fade while it plays undisturbed, and move
to the bottom of the screen while it's zoomed.

The still sizes the slide, so give it at least the resolution you want the video
shown at (or a `srcSet` with `sizes`). Neighbors preload their stills, not their
videos.

## Options

| `ViewerVideo` | Default  |                                                                                 |
| ------------- | -------- | ------------------------------------------------------------------------------- |
| `src`         | required | A file the browser can play. Seeking needs a server that answers range requests |
| `loop`        | `false`  | Start over at the end                                                           |
| `autoPlay`    | `true`   | Play once the viewer has opened. Reduced motion turns it off                    |
| `sound`       | `false`  | Play the sound and show a mute button. Without it the video is muted            |

## Opening from a playing video

When `getOrigin` returns a `<video>` (or an element holding one) with the same
file, the viewer opens on the exact frame it's showing and plays on from there.
On close it seeks that `<video>` to where the viewer was. One the visitor had
paused partway opens paused. `useLightbox` triggers get this too:

```tsx
<button {...lightbox.triggerProps(1)}>
  <video src="/clips/2.mp4" poster="/clips/2-poster.jpg" autoPlay muted loop playsInline />
</button>
```

Pause the page's copy while the viewer is open if it's long or heavy; the
viewer doesn't do it for you.

## Theming

`--rvl-timeline-color` colors the played part of the timeline (white by
default). `classNames.video` and `classNames.videoControls` reach the two parts,
and `icons` takes `play`, `pause`, `mute` and `unmute`.
