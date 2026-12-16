/**
 * Scales a [data-fit] block down (CSS zoom) just enough that its scrolling window body
 * never needs to scroll. Runs whenever the body changes size: opening, closing, resizing.
 *
 * With data-fit-until="<selector>", it only shrinks until that element inside the block is
 * fully in view, and the rest stays below the fold. With data-fit-wide, it only applies on
 * screens wider than a phone (701px and up), and data-fit-min sets the smallest zoom it will
 * use, so text never gets too small to read.
 *
 * With data-fit-width, it narrows the block's width instead of zooming it. That suits a block
 * whose height follows its width, such as an image sized as a percentage of the window,
 * which CSS zoom would leave at full size.
 */
export function initFit(): void {
  const wide = window.matchMedia('(min-width: 701px)');
  for (const el of document.querySelectorAll<HTMLElement>('[data-fit]')) {
    const body = el.closest<HTMLElement>('.body');
    if (!body) continue;
    const until = el.dataset.fitUntil;

    // How tall the visible body is, and how tall the content that must fit is.
    const measure = (): [number, number] => {
      if (!until) return [body.clientHeight, body.scrollHeight];
      const target = el.querySelector<HTMLElement>(until);
      if (!target) return [1, 1];
      const pad = parseFloat(getComputedStyle(body).paddingBottom) || 0;
      const top = body.getBoundingClientRect().top - body.scrollTop;
      return [body.clientHeight - pad, target.getBoundingClientRect().bottom - top];
    };

    const floor = Number(el.dataset.fitMin) || 0;

    const byWidth = el.hasAttribute('data-fit-width');

    // Narrows the block so the part of it below its own top shrinks in proportion.
    const fitWidth = () => {
      const full = el.getBoundingClientRect().width;
      for (let i = 0; i < 4; i++) {
        const [avail, need] = measure();
        if (need <= avail) break;
        const top = el.getBoundingClientRect().top - (body.getBoundingClientRect().top - body.scrollTop);
        const width = el.getBoundingClientRect().width;
        const next = Math.max(full * floor, (width * (avail - top)) / (need - top));
        el.style.maxWidth = `${Math.floor(next)}px`;
        if (next <= full * floor) break;
      }
    };

    const fit = () => {
      el.style.zoom = '';
      el.style.maxWidth = '';
      if (!body.clientHeight) return;
      if (el.hasAttribute('data-fit-wide') && !wide.matches) return;
      if (byWidth) return fitWidth();
      // Text rewraps as it shrinks, so settle in a few steps; each step only shrinks.
      for (let i = 0; i < 8; i++) {
        const [avail, need] = measure();
        if (need <= avail) break;
        const z = (parseFloat(el.style.zoom) || 1) * (avail / need) * 0.98;
        el.style.zoom = String(Math.max(floor, z));
        if (z <= floor) break;
      }
    };

    new ResizeObserver(fit).observe(body);
    document.fonts?.ready.then(fit);
  }
}
