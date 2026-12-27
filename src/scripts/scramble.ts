// Hovering a menu link shuffles its letters through random characters and then settles them
// back into the word, left to right, like a terminal decoding it. The link keeps its real
// name as aria-label, so screen readers never hear the shuffled letters.

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz#%&*+=<>/';
const DURATION = 500;

/** The text shown at progress t (0 to 1): the first part is the word, the rest random glyphs. */
export function scrambleFrame(word: string, t: number, rand: () => number = Math.random): string {
  if (t >= 1) return word;
  const shown = Math.floor(word.length * Math.max(0, t));
  let out = word.slice(0, shown);
  for (let i = shown; i < word.length; i++) {
    out += word[i] === ' ' ? ' ' : GLYPHS[Math.floor(rand() * GLYPHS.length) % GLYPHS.length];
  }
  return out;
}

export function initScramble(): void {
  // Only on the wide menu, where the font is monospaced so the word never changes width,
  // only where a pointer can hover, and never with reduced motion.
  const ok = window.matchMedia('(hover: hover) and (min-width: 701px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const a of document.querySelectorAll<HTMLAnchorElement>('nav ul a[data-section]')) {
    const word = a.textContent ?? '';
    a.setAttribute('aria-label', word);
    let frame = 0;

    const run = () => {
      if (!ok.matches || calm.matches) return;
      cancelAnimationFrame(frame);
      const start = performance.now();
      const tick = (now: number) => {
        const t = (now - start) / DURATION;
        a.textContent = scrambleFrame(word, t);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    a.addEventListener('mouseenter', run);
    a.addEventListener('focus', () => {
      if (a.matches(':focus-visible')) run();
    });
  }
}
