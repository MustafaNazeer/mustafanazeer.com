/**
 * Scales a [data-fit] block down (CSS zoom) just enough that its scrolling window body
 * never needs to scroll. Runs whenever the body changes size: opening, closing, resizing.
 *
 * With data-fit-until="<selector>", it only shrinks until that element inside the block is
 * fully in view, and the rest stays below the fold. With data-fit-wide, it only applies on
 * screens wider than a phone (701px and up). With data-fit-shrink="<selector>", those
 * elements (pictures, say) get shorter first, down to data-fit-min pixels (default 140),
 * and text only zooms out if that is still not enough.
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

    const shrink = el.dataset.fitShrink;
    const min = Number(el.dataset.fitMin) || 140;

    const fit = () => {
      el.style.zoom = '';
      el.style.removeProperty('--fit-h');
      if (!body.clientHeight) return;
      if (el.hasAttribute('data-fit-wide') && !wide.matches) return;
      const tall = shrink ? el.querySelector<HTMLElement>(shrink) : null;
      if (tall) {
        const [avail, need] = measure();
        const h = tall.getBoundingClientRect().height;
        if (need > avail) el.style.setProperty('--fit-h', `${Math.max(min, h - (need - avail))}px`);
      }
      // Text rewraps as it shrinks, so settle in a few steps; each step only shrinks.
      for (let i = 0; i < 8; i++) {
        const [avail, need] = measure();
        if (need <= avail) break;
        el.style.zoom = String((parseFloat(el.style.zoom) || 1) * (avail / need) * 0.98);
      }
    };

    new ResizeObserver(fit).observe(body);
    document.fonts?.ready.then(fit);
  }
}
