// On the wide menu, one tinted block sits behind the link under the pointer and glides to the
// next link as the pointer moves along the bar. The block is the list's ::after, placed through
// the --hl-x, --hl-w and --hl-o custom properties set here.

/** Where the block goes for a link: its left edge and width inside the list, in px. */
export function slideBox(link: DOMRect, list: DOMRect, border = 0): { x: number; w: number } {
  return { x: link.left - list.left - border, w: link.width };
}

export function initSlide(): void {
  const list = document.querySelector<HTMLUListElement>('nav ul');
  if (!list) return;
  const wide = window.matchMedia('(min-width: 701px)');

  const show = (a: HTMLElement) => {
    if (!wide.matches) return;
    const hidden = list.style.getPropertyValue('--hl-o') !== '1';
    // Coming in from nothing, the block appears under the link instead of sliding in from
    // wherever it last was.
    list.classList.toggle('hl-jump', hidden);
    const { x, w } = slideBox(a.getBoundingClientRect(), list.getBoundingClientRect(), list.clientLeft);
    list.style.setProperty('--hl-x', `${x}px`);
    list.style.setProperty('--hl-w', `${w}px`);
    if (hidden) void list.offsetWidth;
    list.classList.remove('hl-jump');
    list.style.setProperty('--hl-o', '1');
  };
  const hide = () => list.style.setProperty('--hl-o', '0');

  for (const a of list.querySelectorAll<HTMLAnchorElement>('a')) {
    a.addEventListener('mouseenter', () => show(a));
    a.addEventListener('focus', () => {
      if (a.matches(':focus-visible')) show(a);
    });
    a.addEventListener('blur', () => {
      if (!list.matches(':hover')) hide();
    });
  }
  list.addEventListener('mouseleave', hide);
  wide.addEventListener('change', hide);
}
