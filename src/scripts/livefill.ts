import { IMAGE_W, IMAGE_H } from '../data/sections';

/** Hover tint, as in the CSS for .fill: rgba(200, 232, 250, 0.16). */
const TINT = [200, 232, 250, Math.round(0.16 * 255)];
/** Canvas pixels per image pixel. */
const SCALE = 0.5;

/** The pale ice blue screen, as opposed to hair, skin, shirt or code text. */
export function isScreenPixel(r: number, g: number, b: number): boolean {
  return r > 190 && g > 210 && b > 220 && b - r > 12 && g - r > 8;
}

/**
 * Brightens a screen that has the person in front of it. While its hotspot is hovered,
 * each frame reads the picture underneath (the loop, or the still) and tints only the
 * screen's own pixels inside the fill shape, so the tint never lands on the person.
 */
export function initLiveFill(): void {
  const img = document.querySelector<HTMLImageElement>('#stage img');
  const video = document.querySelector<HTMLVideoElement>('#stage video.loop');
  // The still decoded at its true pixel size; naturalWidth is scaled by srcset and would
  // not match the coordinates drawImage uses.
  let still: ImageBitmap | null = null;
  const decode = () => {
    if (img?.complete && img.naturalWidth) createImageBitmap(img).then((bm) => (still = bm), () => {});
  };
  img?.addEventListener('load', decode);
  decode();
  for (const hot of document.querySelectorAll<HTMLAnchorElement>('a.hot[data-live-fill]')) {
    const canvas = hot.querySelector<HTMLCanvasElement>('canvas.live-fill');
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!img || !canvas || !ctx) continue;
    const [x0, y0, x1, y1] = hot.dataset.box!.split(',').map(Number);
    const clip = JSON.parse(hot.dataset.clip!) as [number, number][];
    const w = Math.round((x1 - x0) * SCALE);
    const h = Math.round((y1 - y0) * SCALE);
    canvas.width = w;
    canvas.height = h;

    // Which canvas pixels lie inside the fill shape; computed once.
    ctx.beginPath();
    clip.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((x - x0) * SCALE, (y - y0) * SCALE));
    ctx.closePath();
    ctx.fill();
    const shape = ctx.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, w, h);

    let raf = 0;
    const frame = () => {
      if (!hot.matches(':hover, :focus-visible')) {
        raf = 0;
        return;
      }
      const live = !!video && video.classList.contains('playing') && !video.classList.contains('hidden') && video.readyState >= 2;
      const src: HTMLVideoElement | ImageBitmap | null = live ? video! : still;
      if (!src) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const kx = (live ? video!.videoWidth : still!.width) / IMAGE_W;
      const ky = (live ? video!.videoHeight : still!.height) / IMAGE_H;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(src, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, 0, 0, w, h);
      const out = ctx.getImageData(0, 0, w, h);
      const p = out.data;
      for (let i = 0; i < p.length; i += 4) {
        const on = shape[i + 3] > 127 && isScreenPixel(p[i], p[i + 1], p[i + 2]);
        p[i] = TINT[0];
        p[i + 1] = TINT[1];
        p[i + 2] = TINT[2];
        p[i + 3] = on ? TINT[3] : 0;
      }
      ctx.putImageData(out, 0, 0);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    hot.addEventListener('pointerover', start);
    hot.addEventListener('focus', start);
  }
}
