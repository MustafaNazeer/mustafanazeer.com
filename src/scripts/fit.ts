/**
 * Scales a [data-fit] block down (CSS zoom) just enough that its scrolling window body
 * never needs to scroll. Runs whenever the body changes size: opening, closing, resizing.
 */
export function initFit(): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-fit]')) {
    const body = el.closest<HTMLElement>('.body');
    if (!body) continue;

    const fit = () => {
      el.style.zoom = '';
      if (!body.clientHeight) return;
      // Text rewraps as it shrinks, so settle in a few steps; each step only shrinks.
      for (let i = 0; i < 8 && body.scrollHeight > body.clientHeight; i++) {
        const z = (parseFloat(el.style.zoom) || 1) * (body.clientHeight / body.scrollHeight) * 0.98;
        el.style.zoom = String(z);
      }
    };

    new ResizeObserver(fit).observe(body);
    document.fonts?.ready.then(fit);
  }
}
