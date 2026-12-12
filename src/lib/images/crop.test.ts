import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { cropGarment, normalizePhoto } from "./crop";
import { boxAreaFraction, boxToPixelRect, isUsableBox } from "./crop-math";

const box = (ymin: number, xmin: number, ymax: number, xmax: number) => ({ ymin, xmin, ymax, xmax });

describe("boxToPixelRect", () => {
  it("maps x to width and y to height on a non-square image", () => {
    // 2000 wide x 1000 tall; box covers the right half horizontally, middle half vertically.
    expect(boxToPixelRect(box(250, 500, 750, 1000), 2000, 1000, 0)).toEqual({
      left: 1000,
      top: 250,
      width: 1000,
      height: 500,
    });
  });

  it("pads by 4% of the box size on each side", () => {
    // Box is 500 x 500 px, so padding is 20 px per side.
    expect(boxToPixelRect(box(250, 250, 750, 750), 1000, 1000)).toEqual({
      left: 230,
      top: 230,
      width: 540,
      height: 540,
    });
  });

  it("clamps padded boxes at the top-left corner", () => {
    expect(boxToPixelRect(box(0, 0, 500, 500), 1000, 800)).toEqual({ left: 0, top: 0, width: 520, height: 416 });
  });

  it("clamps padded boxes at the bottom-right corner", () => {
    const r = boxToPixelRect(box(500, 500, 1000, 1000), 1000, 800);
    expect(r.left + r.width).toBe(1000);
    expect(r.top + r.height).toBe(800);
  });

  it("clamps a full-photo box to exactly the image", () => {
    expect(boxToPixelRect(box(0, 0, 1000, 1000), 640, 480)).toEqual({ left: 0, top: 0, width: 640, height: 480 });
  });
});

describe("isUsableBox", () => {
  it("accepts a normal box", () => {
    expect(isUsableBox(box(100, 100, 600, 500))).toBe(true);
  });

  it("rejects boxes under 2% of the photo", () => {
    expect(boxAreaFraction(box(0, 0, 100, 100))).toBeCloseTo(0.01);
    expect(isUsableBox(box(0, 0, 100, 100))).toBe(false);
    expect(isUsableBox(box(0, 0, 200, 100))).toBe(true); // exactly 2%
  });

  it("rejects inverted, empty or out-of-range boxes", () => {
    expect(isUsableBox(box(600, 100, 100, 500))).toBe(false);
    expect(isUsableBox(box(100, 100, 100, 500))).toBe(false);
    expect(isUsableBox(box(-10, 0, 500, 500))).toBe(false);
    expect(isUsableBox(box(0, 0, 500, 1200))).toBe(false);
  });
});

/** White `width` x `height` JPEG with a red rectangle. */
async function photoWithRedBlock(width: number, height: number, red: { left: number; top: number; w: number; h: number }) {
  const block = await sharp({ create: { width: red.w, height: red.h, channels: 3, background: "#ff0000" } }).png().toBuffer();
  return sharp({ create: { width, height, channels: 3, background: "#ffffff" } })
    .composite([{ input: block, left: red.left, top: red.top }])
    .jpeg({ quality: 95 })
    .toBuffer();
}

async function centrePixel(webp: Buffer) {
  const { data, info } = await sharp(webp).raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels;
  return { r: data[i], g: data[i + 1], b: data[i + 2], width: info.width, height: info.height };
}

describe("cropGarment", () => {
  it("crops the garment the box points at, not its axis-swapped twin", async () => {
    // 400 wide x 200 tall; red block in the top-right corner (x 300-400, y 0-100).
    const jpeg = await photoWithRedBlock(400, 200, { left: 300, top: 0, w: 100, h: 100 });
    const photo = await normalizePhoto(jpeg);
    const { image } = await cropGarment(photo, box(0, 750, 500, 1000));
    const px = await centrePixel(image);
    expect(px.r).toBeGreaterThan(200);
    expect(px.g).toBeLessThan(60);
    expect(px.b).toBeLessThan(60);
  });

  it("applies EXIF orientation before cropping", async () => {
    // Stored 300 wide x 100 tall, but EXIF orientation 6 means it displays rotated 90° (100 x 300).
    const raw = await sharp({ create: { width: 300, height: 100, channels: 3, background: "#ffffff" } })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const photo = await normalizePhoto(raw);
    expect([photo.width, photo.height]).toEqual([100, 300]);
  });

  it("outputs an 800px webp and a 300px webp thumbnail, never upscaling", async () => {
    const big = await photoWithRedBlock(1600, 1200, { left: 0, top: 0, w: 10, h: 10 });
    const { image, thumb } = await cropGarment(await normalizePhoto(big), null);
    const [im, th] = await Promise.all([sharp(image).metadata(), sharp(thumb).metadata()]);
    expect(im.format).toBe("webp");
    expect([im.width, im.height]).toEqual([800, 600]);
    expect(th.format).toBe("webp");
    expect([th.width, th.height]).toEqual([300, 225]);

    const small = await photoWithRedBlock(200, 100, { left: 0, top: 0, w: 10, h: 10 });
    const out = await cropGarment(await normalizePhoto(small), null);
    expect((await sharp(out.image).metadata()).width).toBe(200);
  });
});
