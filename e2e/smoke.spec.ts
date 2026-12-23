import { expect, test, type Page } from "@playwright/test";

// Smoke tests in a real browser against the built playground. DOM state and
// URLs only. The playground has `history={{ param: "photo" }}` on by default,
// loops, and opens from tiles marked by useLightbox's triggerProps.

const tiles = (page: Page) => page.locator("[data-rvl-trigger]");
const dialog = (page: Page) => page.getByRole("dialog");
const activeImg = (page: Page) => page.locator(".rvl-img-wrapper img");
const photoParam = (page: Page) => new URL(page.url()).searchParams.get("photo");

async function altOf(page: Page, i: number) {
  return (await tiles(page).nth(i).locator("img").getAttribute("alt")) ?? "";
}

async function open(page: Page, i = 0) {
  await tiles(page).nth(i).click();
  await expect(dialog(page)).toBeVisible();
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, i));
}

test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await expect(tiles(page).first()).toBeVisible();
});

test("opens from a tile and closes with the close button", async ({ page }) => {
  await open(page, 0);
  expect(photoParam(page)).toBe("trees");
  await dialog(page).getByRole("button", { name: "Close" }).click();
  await expect(dialog(page)).toHaveCount(0);
  expect(photoParam(page)).toBeNull();
});

test("traps focus while open and restores it to the tile on close", async ({ page }) => {
  const tile = tiles(page).nth(1);
  await tile.focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  const focusInDialog = () =>
    page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  await expect.poll(focusInDialog).toBe(true);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await focusInDialog()).toBe(true);
  }
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusInDialog()).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(tile).toBeFocused();
});

test("arrow keys, Home and End navigate; the URL follows", async ({ page }) => {
  const count = await tiles(page).count();
  await open(page, 0);
  await page.keyboard.press("ArrowRight");
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, 1));
  expect(photoParam(page)).toBe("cat");
  await page.keyboard.press("End");
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, count - 1));
  await page.keyboard.press("Home");
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, 0));
  await page.keyboard.press("ArrowLeft"); // loops to the last
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, count - 1));
});

test("zoom keys zoom and reset; arrows pan while zoomed", async ({ page }) => {
  await open(page, 0);
  const reset = dialog(page).getByRole("button", { name: "Reset zoom" });
  await page.keyboard.press("+");
  await expect(reset).toHaveText("130%");
  const before = await activeImg(page).getAttribute("alt");
  await page.keyboard.press("ArrowRight"); // pans, doesn't navigate
  await expect(activeImg(page)).toHaveAttribute("alt", before ?? "");
  await page.keyboard.press("0");
  await expect(reset).toHaveCount(0);
});

test("wheel: a plain wheel is left to the browser, Ctrl+wheel zooms, then the wheel pans", async ({
  page,
}) => {
  await open(page, 0);
  const wrapper = page.locator(".rvl-img-wrapper");
  const box = (await activeImg(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  // Unzoomed: not prevented (trackpad swipe-back), no zoom.
  const prevented = await wrapper.evaluate((el) => {
    const e = new WheelEvent("wheel", { deltaY: 40, deltaX: -40, cancelable: true });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(wrapper).not.toHaveAttribute("style", /scale/);

  await page.keyboard.down("Control");
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -50);
  await page.keyboard.up("Control");
  await expect(dialog(page).getByRole("button", { name: "Reset zoom" })).toBeVisible();

  const transform = () => wrapper.evaluate((el) => el.style.transform);
  const zoomed = await transform();
  await page.mouse.wheel(0, 60);
  await expect.poll(transform).not.toBe(zoomed);
  await expect.poll(transform).toMatch(/^scale\(/);
});

test("the back button closes the viewer and restores the URL", async ({ page }) => {
  await open(page, 2);
  expect(photoParam(page)).toBeTruthy();
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  expect(photoParam(page)).toBeNull();
  // Still on the playground: back left the page's own entry alone.
  await expect(tiles(page).first()).toBeVisible();
});

test("Escape and back close the drawer before the viewer", async ({ page }) => {
  await open(page, 0);
  const stage = page.locator(".rvl-stage");
  const details = dialog(page).getByRole("button", { name: "Show details" });

  await details.click();
  await expect(stage).toHaveAttribute("style", /-100vh/);
  await page.keyboard.press("Escape");
  await expect(stage).not.toHaveAttribute("style", /-100vh/);
  await expect(dialog(page)).toBeVisible();

  await details.click();
  await expect(stage).toHaveAttribute("style", /-100vh/);
  await page.goBack();
  await expect(stage).not.toHaveAttribute("style", /-100vh/);
  await expect(dialog(page)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
});

test("a deep link opens on its photo, and closing drops the parameter", async ({ page }) => {
  await page.goto("./?photo=cat");
  await expect(dialog(page)).toBeVisible();
  await expect(activeImg(page)).toHaveAttribute("alt", await altOf(page, 1));
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  expect(photoParam(page)).toBeNull();
});

test.describe("video slide", () => {
  const tile = (page: Page) => page.locator("[data-rvl-trigger]:has(video)");
  const video = (page: Page) => page.locator(".rvl-video video");
  const time = (page: Page) => video(page).evaluate((v: HTMLVideoElement) => v.currentTime);

  async function openVideo(page: Page) {
    const source = tile(page).locator("video");
    await tile(page).scrollIntoViewIfNeeded();
    await expect
      .poll(() => source.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.5);
    await tile(page).click();
    await expect(video(page)).toHaveCSS("opacity", "1");
  }

  test("flies out of its tile in step with the still, from the tile's own frame", async ({
    page,
  }) => {
    await tile(page).scrollIntoViewIfNeeded();
    const source = tile(page).locator("video");
    await expect
      .poll(() => source.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.5);
    const frames = await tile(page).evaluate(async (el) => {
      const from = el.querySelector("video")!.currentTime;
      (el as HTMLElement).click();
      const seen: { layer: number; still: number; covered: boolean }[] = [];
      const start = performance.now();
      while (performance.now() - start < 700) {
        await new Promise(requestAnimationFrame);
        const layer = document.querySelector(".rvl-video");
        const still = document.querySelector(".rvl-img-wrapper img");
        if (!layer || !still || getComputedStyle(still).opacity === "0") continue;
        const canvas = layer.querySelector("canvas")!;
        seen.push({
          layer: layer.getBoundingClientRect().width,
          still: still.getBoundingClientRect().width,
          covered: canvas.width > 0,
        });
      }
      return { from, seen };
    });
    expect(frames.seen.length).toBeGreaterThan(5);
    for (const f of frames.seen) {
      expect(Math.abs(f.layer - f.still)).toBeLessThan(1.5);
      expect(f.covered).toBe(true);
    }
    // It grew: the flight was seen, not just where it landed.
    expect(frames.seen[0].still).toBeLessThan(frames.seen[frames.seen.length - 1].still * 0.9);
    await expect.poll(() => time(page)).toBeGreaterThan(frames.from);
  });

  test("keeps playing, in place, through a zoom", async ({ page }) => {
    await openVideo(page);
    await page.keyboard.press("+");
    await page.keyboard.press("+");
    await expect(dialog(page).getByRole("button", { name: "Reset zoom" })).toHaveText("169%");
    const before = await time(page);
    await expect.poll(() => time(page)).not.toBe(before);
    await expect
      .poll(async () => {
        const [v, still] = [await video(page).boundingBox(), await activeImg(page).boundingBox()];
        return Math.abs(v!.width - still!.width) + Math.abs(v!.x - still!.x);
      })
      .toBeLessThan(2);
    // The controls stay on screen, at their own size.
    const controls = (await page.locator(".rvl-video-controls").boundingBox())!;
    expect(controls.y + controls.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  });

  test("clicks play and pause; the timeline seeks without paging", async ({ page }) => {
    await openVideo(page);
    await page.waitForTimeout(750); // past the ghost-click guard
    const paused = () => video(page).evaluate((v: HTMLVideoElement) => v.paused);
    const box = (await activeImg(page).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
    expect(await paused()).toBe(true);
    const line = (await page.getByRole("slider", { name: "Seek" }).boundingBox())!;
    await page.mouse.click(line.x + line.width * 0.75, line.y + line.height / 2);
    await expect.poll(() => time(page)).toBeCloseTo(6, 0);
    expect(await paused()).toBe(true);
    expect(photoParam(page)).toBe("drift");
  });

  test("closing leaves the tile at the frame the viewer closed on", async ({ page }) => {
    await openVideo(page);
    await page.keyboard.press("k");
    await page.getByRole("slider", { name: "Seek" }).press("End");
    await page.keyboard.press("j");
    await page.getByRole("slider", { name: "Seek" }).press("ArrowRight");
    const source = tile(page).locator("video");
    await source.evaluate((v: HTMLVideoElement) => v.pause());
    await expect.poll(() => time(page)).toBeCloseTo(5, 1);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    expect(await source.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeCloseTo(5, 1);
  });
});
