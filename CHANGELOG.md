# Changelog

Each entry mirrors its [GitHub Release](https://github.com/jekrch/react-viewport-lightbox/releases).

## v1.1.0

- **Video slides** — set `item.video`; the video zooms out of its tile, swipes, pans and pinch-zooms while it plays.
- **Video controls** — play/pause, a timeline with hover times, mute for `sound: true`; `Space` `J` `K` `L` `M` keys.
- **Shared playback** — opening from a `<video>` starts at its frame, and closing leaves it where the viewer was.
- **Theming** — `--rvl-timeline-color`, `video` / `videoControls` class slots, `play` / `pause` / `mute` / `unmute` icons.
- **Bundle** — budget raised about 3 KB gzip for video.

## v1.0.2

- **Reopened viewer** — neighbors decode again on every open, so slides no longer blink in on iOS.
- **`prefetchItem`** — shares a request only briefly after it lands, then decodes again.
- **Bundle** — budget raised for re-warming neighbors on each open.

## v1.0.1

- **Slide hand-off** — the image no longer blinks blank as a slide lands (iOS, fast paging).
- **Bundle** — budget raised for the slide hand-off.

## v1.0.0

- **`wheel`** (breaking) — trackpad pinch zooms, scroll pans when zoomed; `wheel="zoom"` restores zoom-on-scroll.
- **`ViewerItem.data`** (breaking) — required once you name `TData`; `ViewerItem<T | undefined>` keeps it optional.
- **`ctx.setContentShift`** (breaking) — removed; use `stageShift`, which now snaps back when cleared mid-slide.
- **`useLightbox`** — the whole lightbox in one hook: spread `triggerProps(i)` on tiles, render `viewer` once.
- **`/lazy` entry** — `LazyImageViewer` and `preloadViewer()` keep the viewer out of your main bundle.
- **`prefetchItem`** — fetch and decode an item's image ahead of the open.
- **Sharp zoom** — zooming past 1.5× swaps in a bigger `srcSet` candidate, or new `item.zoomSrc`.
- **Pan momentum** — a flicked pan coasts to a stop; `grabbing` cursor while dragging.
- **`goTo`** — slides like a step and fires `onNavigate`, as do `Home` and `End`.
- **`tapToToggleChrome`** — opt-in: a tap hides the bars; `ctx.chromeHidden` reports it.
- **Load errors** — "Couldn't load image" with Retry; replace via `renderError`, style via `classNames.error`.
- **`ctx.close(then)`** — navigate from `then`, after the viewer leaves its `history` entry.
- **`history.paging`** — `"push"` makes back step through viewed photos.
- **`accent`** — new prop that sets `--rvl-accent` on the viewer.
- **`preloadCount`** — neighbors to warm each side (default `1`; `0` under Save-Data).
- **`closeOnBackdropClick`** — the nav row's empty ends now count as backdrop; tune with `--rvl-nav-hit-slop`.
- **`renderImageOverlay`** — fades with the bars and on each new slide; new `imageOverlay` class slot.
- **`ViewerItem.kind`** — reserved for future slide types; leave unset.
- **Faster open and close** — on large pages with a classic scrollbar.
- **iOS Safari** — status-bar and toolbar colors come back after close.
- **`history`** — back no longer skips a deep-linked open; sandboxed iframes no longer crash.
- **Slow swipes** — a late image decode no longer pulls the viewer back a slide.
- **CommonJS types** — `require` gets `.d.cts` declarations; `package.json` is exported.
- **Icons** — Lucide's license notice now ships in `THIRD_PARTY_NOTICES.md`.
- **Docs** — long how-tos moved to [`docs/guides/`](docs/guides/README.md).
- **Bundle** — budget raised for `useLightbox`, load errors, `history.paging`, the scroll-lock speedup, trackpad wheel, pan momentum, `tapToToggleChrome`, and sharp zoom.

## v0.10.1

- **No page shift with `scrollbar-gutter: stable`** — on a scrolled page, opening the viewer no longer narrows the page by a scrollbar's width (and the overlay no longer widens at close). Chrome's root `clientWidth` grows under a reserved gutter once the scrollbar hides; the lock now measures the root's laid-out width instead.
- **Scroll position held while open** — the lock now holds the page's scroll range before pinning it, so a scrolled page no longer reads as scrolled to the top while the viewer is open. With `history` on, closing could leave you at the top of the page.
- **Faster open on large pages** — `--rvl-scrollbar-width` is only written when there's a scrollbar width to compensate for. Writing it at all restyled the whole page at open and close (tens of ms on a big gallery); it's now left unset on touch devices, overlay scrollbars, and stable gutters, where your `0px` fallback applies.

## v0.10.0

- **Swipe to close** — drag the image up or down to dismiss; opt out with `swipeToClose={false}`.
- **Keyboard** — `+` `-` `0` zoom, arrows pan while zoomed, `Home`/`End` jump to the ends.
- **Thumbnail-first open** — shows the tile's loaded image (or `item.thumbnail`) at once, then swaps in `src`.
- **`stageShift`** — new prop to push the image out of view for a drawer.
- **`history`** — new prop: back closes the viewer, optionally syncing a URL param; also `useViewerHistory`.
- **`onCloseStart`** / **`onOpenComplete`** — new callbacks at the start of a close and the end of an open.
- **`hint`** — new prop for a built-in gesture hint line.
- **`renderHeaderMeta`** — new slot for a small line under the top-right buttons.
- **`ViewerButton`** — the chrome button, exported for your slots; `active` sets `aria-pressed`.
- **`originFromAttribute`** — ready-made `getOrigin`; `getOrigin` now also receives the item.
- **Fewer re-renders** — slots no longer re-run on internal viewer updates; `ctx` actions are stable.
- **`closeOnBackdropClick`** — suspended while the stage is shifted.
- **Backdrop fade** — smoother in and out, tunable via `--rvl-backdrop-in`/`-out` (+ `-ease`); blur now opt-in.
- **No page shift on open/close** — with body margins, a centered body, or `overflow-y: scroll`.
- **`--rvl-scrollbar-width`** — set on `<html>` while locked, for your `position: fixed` elements to hold still too.
- **Keys in text fields** — no longer zoom, pan, or page the viewer.
- **Accessibility** — slide changes announced; reduced motion also cuts slides.
- **`classNames.header`** — new slot; `classNames.topBar` no longer also lands on the header.
- **Bundle** — minified, with a `"use client"` banner.

## v0.9.2

- **Zoom-from-thumbnail** — no longer stutters on iOS Safari when opened from a scrolled page.

## v0.9.1

- **Cropped-thumbnail zoom** — no longer flickers at the end of the open.

## v0.9.0

- **Cropped-thumbnail zoom** — a `getOrigin` element whose image is cropped with
  `object-fit: cover` no longer squashes during the flight, and honors
  `object-position`; picked up with no code change.
- **`thumbnailCrop`** — new prop to opt out of that handling (default `true`);
  `false` restores the pre-0.9 behavior of flying to the source element's own box.
- **Mobile open glitch fix** — opening the viewer from a scrolled-down gallery no
  longer resizes and re-centers the image a beat after the animation on iOS Safari.
- **Crop geometry helpers** — `coverRect`, `cropInsets`, `cropsAnything`,
  `cropFeather`, `cropMask`, `cropFadeProgress`, `parseObjectPosition`, and the
  `Insets` type are now exported for headless use.

## v0.8.0

- **iOS Safari 26 chrome tint** — the status-bar strip and home-indicator band
  stay overlay-dark again on Safari 26, which dropped `<meta name="theme-color">`;
  the viewer now renders fixed opaque edge strips that Safari samples for its
  chrome color, and still writes the legacy `theme-color` meta for iOS 15–18.
- **`--rvl-chrome-bleed`** — new CSS custom property setting how far the backdrop
  overdraws past the viewport edges, so a scrolled-open overlay never reveals the
  page behind the iOS chrome bands (default `6rem`).

## v0.7.0

- **`renderImageOverlay`** — new render slot whose content is pinned inside the
  active image's own box, so a badge, watermark, or corner caption tracks the
  letterboxed image's corners instead of floating in the surrounding dead space
  like `renderOverlay`; non-interactive by default.
- **Swipe-end blink fix** — the image now decodes synchronously on a navigation
  src-swap, so a committed swipe no longer flashes a blank hand-off frame before
  the new image paints.

## v0.6.0

- **`srcSet` / `sizes` on `ViewerItem`** — forwarded to `<img srcset>`/`<img sizes>`
  (and mirrored into neighbor preloads) so phones fetch a right-sized image; `src`
  stays the fallback.
- **Momentum-matched swipe** — a released swipe now finishes at the finger's pace
  (clamped) instead of a fixed-speed glide; button/keyboard nav keeps the fixed
  duration.
- **Rapid flick paging** — a flick landing mid-slide is queued and played when the
  next slide paints instead of being dropped, so fast flick-flick-flick paging no
  longer stalls.
- **Neighbor crossfade** — the incoming image now fades in as you drag instead of
  hard-sliding.
- **Warm decode** — neighbor preloads now decode as well as fetch, so a swipe's
  first frame no longer pays an image decode.
- **Lighter mobile compositing** — backdrop and button blurs are dropped on
  touch-primary devices, where they were invisible behind the overlay yet costly
  to composite; desktop keeps both.

## v0.5.0

- **`getOriginRect` → `getOrigin`** (breaking) — the shared-element zoom callback
  now returns the source **element** (typically your ref) instead of a
  pre-computed rect. The viewer reads the rect for you, and reads the thumbnail's
  corner radius too, so the image's corners now morph to match the thumbnail
  across the flight instead of snapping into shape at the end. Returning a bare
  `ViewerRect` is still supported (falls back to the image's own corner radius).
- **Neighbor preloading** — on every index change the viewer background-fetches
  the previous and next images, so a button/keyboard move or a fresh swipe draws
  the neighbor from the browser cache instead of hitting the network cold on its
  first frame. Fetches are dropped on navigation; any that complete stay cached.
- **iOS chrome tinting** — while open, the viewer overrides the document's
  `<meta name="theme-color">` so iOS Safari tints its status-bar and
  home-indicator bands to match the overlay instead of sampling the page behind
  it, and restores the previous tag on close. Themeable via the new
  `--rvl-theme-color` custom property (opaque; default `#000000`).
- **Smoother iOS close** — the backdrop now fades via `opacity` on a composited
  layer rather than animating `background-color`/`backdrop-filter`. Fixes the
  bottom safe-area band holding its color through the close and snapping off at
  unmount, and the blur stepping/flickering while the thumbnail-zoom collapse
  composites at the same time. The collapse also now targets the thumbnail's
  settled rect, so releasing the scroll lock mid-close no longer misaims it.
- **Slide re-measure on load** — a letterboxed neighbor that finishes loading
  mid-swipe is repositioned to emerge from the screen edge instead of poking into
  the margin.

## v0.4.0

- **Off-image swipe fix** — swipe and pan gestures now register across the whole
  stage instead of only the image box, so a swipe begun in the empty (letterbox)
  space around a differently-sized image navigates as expected rather than being
  read as a backdrop tap that closes the viewer. Backdrop tap-to-close still
  fires only for a stationary tap, never a swipe that happens to end over empty
  space.
- **Image-relative slide transition** — the swipe/commit slide now travels by the
  image width plus its near margin instead of a full viewport width, so a
  neighbor starts entering from the screen edge and both images move together
  at the same speed. Fixes the incoming image visibly lagging then rushing to
  center on letterboxed images (worst in landscape), and the far-edge blink of
  the outgoing image as a slide settled.
- **Smoother scroll-zoom** — each wheel tick now glides into the next with a
  short transition instead of snapping, so continuous scrolling reads as smooth
  zoom rather than discrete steps.
- **Pinch-to-pan** — sliding both fingers across the screen during a pinch now
  repositions the image, on top of the pinch scaling about the midpoint.
- **Overlay fade on close** — `renderOverlay` content now fades out in step with
  the rest of the chrome on close instead of popping out of existence the instant
  the viewer unmounts.
- **Reduced iOS flicker** — compositing-layer hints are now applied only while a
  zoom or swipe is actually in flight and released the moment it settles, instead
  of permanently pinning full-size image layers for the viewer's whole life,
  which iOS could flicker.

## v0.3.1

- **iOS ghost click/dblclick fix** — a tap that opens the viewer no longer lets
  Safari's late synthesized `click`/`dblclick` re-target onto the freshly
  mounted viewer, which previously closed it instantly or zoomed the image on
  open. Synthesized mouse events within 700ms of open are now ignored.
- **iOS tap-fallthrough fix** — closing the viewer with a backdrop/stage tap now
  happens on `touchend` with `preventDefault`, so the synthesized events don't
  fall through to a thumbnail on the page behind and leave it stuck in `:hover`.
- **iOS text-size fix** — set `-webkit-text-size-adjust: 100%` on the root so
  Safari stops auto-inflating text on rotation to landscape (and failing to
  restore it on rotation back to portrait).

## v0.3.0

- **`onEscape`** prop — called on Escape before the viewer closes; return `true`
  to mark the key handled and veto the default close (e.g. dismiss your own
  overlay first, closing the viewer only on a second press).
- **`showZoomControls`** prop — toggle the built-in zoom in/out/reset buttons
  independently of the `zoom` gestures, so a consumer overlay can own the chrome
  while zoom/pan stays live. Also auto-hidden while the image is shifted out of
  view via `setContentShift`.
- **`disableNavigation`** prop — suppress built-in arrow-key navigation and the
  swipe commit without tearing the viewer down, e.g. while an overlay does its
  own left/right handling.
- **`navSlotPlacement`** prop (`"edge"` | `"inline"`) — place the
  `renderNavStart` / `renderNavEnd` slots at the row edges (nav group stays
  optically centered) or flanking the arrows as one centered cluster.
- **Nav sizing props** — `navHeight`, `navInset`, and `counterFontSize` size the
  bottom nav controls and counter (number = px, string verbatim), each setting
  the matching `--rvl-nav-height` / `--rvl-nav-inset` / `--rvl-counter-font-size`
  custom property.
- **`closing`** on `ViewerContext` — `true` once the exit animation starts, so
  overlay content can fade out in step with the closing chrome instead of
  vanishing on unmount.
- **Touch-primary detection** — the zoom controls now hide only on touch-primary
  devices via `(hover: none) and (pointer: coarse)` instead of `maxTouchPoints`,
  so touchscreen laptops and mouse-driven 2-in-1s keep them.
- **Body scroll lock** — pin the page with `position: fixed` at its exact scroll
  offset (fixes the visible "skip" when opening while scrolled near the bottom),
  and skip the scrollbar-width padding when the root already reserves space with
  `scrollbar-gutter: stable`.

## v0.2.0

- **Zoom-from-thumbnail** shared-element open/close transition via `getOriginRect`
  (honors reduced-motion).
- **`zoomToCursor`** — anchor wheel/pinch zoom on the pointer (defaults to `true`;
  set `false` to zoom about center).
- **`closeOnBackdropClick`** prop.
- Open/close and slide **animations**.
- Playground showcase enhancements (incl. live code panel).
- Docs/README updates and Prettier formatting fixes.

## v0.1.0

- Initial release: headless interaction hooks (`useImageZoomPan`,
  `useSlideNavigation`, `useGestureHandler`, `useBarMeasure`, `useBodyScrollLock`,
  `useFocusTrap`) plus a batteries-included `<ImageViewer>` shell.
