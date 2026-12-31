/** Build an animated GIF from a list of image files, entirely in the browser.
 * Uses gifenc (lazy-loaded) for encoding and a canvas for rasterising each
 * frame to a shared size. No upload. */

export interface GifOptions {
  /** Output width in px; height follows the first image's aspect ratio. 0/undefined = first image's width. */
  width?: number;
  /** Delay between frames, in milliseconds. */
  delayMs: number;
  /** Loop forever (true) or play once (false). */
  loop: boolean;
  /** Background fill for letter-boxed areas when frames have different sizes. */
  background: string;
}

export interface GifResult {
  bytes: Uint8Array;
  width: number;
  height: number;
  frames: number;
}

const MAX_DIM = 1200;

export async function makeGif(files: File[], opts: GifOptions): Promise<GifResult> {
  if (!files.length) throw new Error('Add at least one image.');
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');

  const bitmaps = await Promise.all(files.map((f) => createImageBitmap(f)));
  try {
    const first = bitmaps[0];
    let W = opts.width && opts.width > 0 ? Math.round(opts.width) : first.width;
    W = Math.max(1, Math.min(W, MAX_DIM));
    const H = Math.max(1, Math.min(Math.round((first.height / first.width) * W), MAX_DIM));

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is not available in this browser.');

    const gif = GIFEncoder();
    for (const bmp of bitmaps) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = opts.background;
      ctx.fillRect(0, 0, W, H);
      // Contain-fit each frame, centred.
      const s = Math.min(W / bmp.width, H / bmp.height);
      const dw = bmp.width * s;
      const dh = bmp.height * s;
      ctx.drawImage(bmp, (W - dw) / 2, (H - dh) / 2, dw, dh);

      const { data } = ctx.getImageData(0, 0, W, H);
      const palette = quantize(data, 256);
      const index = applyPalette(data, palette);
      gif.writeFrame(index, W, H, { palette, delay: Math.max(0, Math.round(opts.delayMs)), repeat: opts.loop ? 0 : -1 });
    }
    gif.finish();
    return { bytes: gif.bytes(), width: W, height: H, frames: bitmaps.length };
  } finally {
    for (const b of bitmaps) b.close?.();
  }
}
