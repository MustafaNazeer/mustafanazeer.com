import { SECTIONS, IMAGE_ASPECT, ART_TOP, BOTTOM_CROP, type SectionId } from '../data/sections';
import {
  stageSize,
  homeTransform,
  zoomTransform,
  windowBox,
  isPortraitLayout,
  type Box,
  type Size,
  type Transform,
} from '../lib/geometry';

// These must equal the CSS transitions: the stage transform in Scene.astro (0.85s)
// and the window box in Window.astro (0.55s). The window grows only after the zoom ends,
// and is hidden only after it has shrunk back into the screen.
const ZOOM_MS = 850;
const SHRINK_MS = 550;

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function initScene(): void {
  const root = document.documentElement;
  // Base.astro sets this inline before first paint; kept here so the script stands alone.
  root.classList.add('js');

  const stage = document.getElementById('stage') as HTMLElement;
  const hero = document.querySelector('.hero') as HTMLElement;
  const nav = document.querySelector('nav') as HTMLElement;
  const menu = document.getElementById('menu') as HTMLElement;
  const menuButton = document.getElementById('menu-button') as HTMLButtonElement;
  const byId = new Map(SECTIONS.map((s) => [s.id, s]));

  // Only these two values describe where we are; every deferred step checks generation.
  let current: SectionId | null = null;
  let generation = 0;
  let trigger: HTMLElement | null = null;
  let timer = 0;

  const viewport = (): Size => ({ w: window.innerWidth, h: window.innerHeight });
  const portrait = () => isPortraitLayout(viewport());
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const win = (id: SectionId) => document.getElementById(id) as HTMLElement;
  const isSection = (id: string | undefined | null): id is SectionId => !!id && byId.has(id as SectionId);

  /** Runs DOM changes with every CSS transition switched off, so they land in one frame. */
  function instantly(fn: () => void) {
    root.classList.add('no-anim');
    fn();
    void root.offsetWidth;
    root.classList.remove('no-anim');
  }

  function setStage(t: Transform | null) {
    stage.style.transform = t ? `translate(${t.tx}px, ${t.ty}px) scale(${t.k})` : '';
    // Zoomed out at home: the stage no longer covers the hero, so its edges fade out.
    root.classList.toggle('fit', !!t && t.k < 1 && current === null);
  }

  /** How far down the art must start so the nav menu does not cover it. */
  function navClear(): number {
    const r = document.querySelector('nav ul')?.getBoundingClientRect();
    return r && r.height ? r.bottom + 10 : 0;
  }

  function stageFor(id: SectionId | null): { t: Transform | null; screenBox: Box | null } {
    if (portrait()) return { t: null, screenBox: null };
    const v = viewport();
    const size = stageSize(v, IMAGE_ASPECT);
    if (!id) return { t: homeTransform(v, size, navClear(), ART_TOP, BOTTOM_CROP), screenBox: null };
    return zoomTransform(byId.get(id)!.screen, v, size);
  }

  function setRect(el: HTMLElement, r: Box) {
    el.style.left = `${r.left}px`;
    el.style.top = `${r.top}px`;
    el.style.width = `${r.width}px`;
    el.style.height = `${r.height}px`;
  }

  /** Where a window starts growing from and shrinks back into. */
  function originBox(id: SectionId): Box {
    const z = stageFor(id).screenBox;
    if (z) return z;
    const r = document.querySelector(`a.hot[data-section="${id}"]`)!.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function hideWindow(el: HTMLElement) {
    el.classList.remove('open', 'opening');
    el.removeAttribute('style');
    el.removeAttribute('role');
    el.removeAttribute('aria-modal');
  }

  /** Background and modal state that follows `current` immediately. */
  function syncChrome() {
    const open = current !== null;
    root.classList.toggle('zoomed', open);
    hero.inert = open;
    // On phones the window covers the nav; on wider screens the nav stays usable to switch windows.
    nav.inert = open && windowBox(viewport()).top === 0;
    document.body.style.overflow = open ? 'hidden' : '';
    for (const a of document.querySelectorAll<HTMLElement>('nav a[data-section]')) {
      if (a.dataset.section === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  function showFinal(el: HTMLElement) {
    el.classList.add('opening', 'open');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    setRect(el, windowBox(viewport(), el.id));
    const body = el.querySelector<HTMLElement>('.body')!;
    body.tabIndex = body.scrollHeight > body.clientHeight ? 0 : -1;
    el.querySelector<HTMLElement>('.back')!.focus({ preventScroll: true });
  }

  function navigate(path: string) {
    if (location.pathname !== path) history.pushState(null, '', path);
  }

  function open(id: SectionId, opts: { push: boolean; animate: boolean; from?: HTMLElement | null }) {
    if (opts.from !== undefined) trigger = opts.from;
    if (opts.push) navigate(`/${id}`);
    if (current === id) return;
    const gen = ++generation;
    clearTimeout(timer);
    current = id;
    for (const s of SECTIONS) if (s.id !== id) hideWindow(win(s.id));
    syncChrome();
    const el = win(id);
    const { t } = stageFor(id);

    if (!opts.animate || reduced()) {
      instantly(() => {
        setStage(t);
        showFinal(el);
      });
      return;
    }

    const grow = () => {
      if (gen !== generation) return;
      instantly(() => {
        el.classList.add('opening');
        setRect(el, originBox(id));
      });
      showFinal(el);
    };
    if (t) {
      setStage(t);
      timer = window.setTimeout(grow, ZOOM_MS);
    } else {
      grow();
    }
  }

  function close(opts: { push: boolean; animate: boolean }) {
    if (opts.push) navigate('/');
    if (current === null) return;
    const gen = ++generation;
    clearTimeout(timer);
    const id = current;
    current = null;
    syncChrome();
    const el = win(id);
    el.removeAttribute('role');
    el.removeAttribute('aria-modal');
    const back = trigger;
    trigger = null;
    const target =
      back && back.isConnected && back.checkVisibility()
        ? back
        : portrait() && menuButton.checkVisibility()
          ? menuButton
          : document.querySelector<HTMLElement>(`a.hot[data-section="${id}"]`);
    target?.focus({ preventScroll: true });

    const finish = () => {
      if (gen !== generation) return;
      hideWindow(el);
      setStage(stageFor(null).t);
    };
    if (!opts.animate || reduced() || !el.classList.contains('open')) {
      instantly(finish);
      return;
    }
    el.classList.remove('open');
    setRect(el, originBox(id));
    timer = window.setTimeout(finish, SHRINK_MS);
  }

  function syncToLocation(animate: boolean) {
    const id = location.pathname.replace(/^\/+|\/+$/g, '');
    if (isSection(id)) open(id, { push: false, animate, from: null });
    else close({ push: false, animate });
  }

  function setMenu(openMenu: boolean) {
    menu.classList.toggle('open', openMenu);
    menuButton.setAttribute('aria-expanded', String(openMenu));
  }

  function onResize() {
    instantly(() => {
      setStage(stageFor(current).t);
      if (current && win(current).classList.contains('open')) setRect(win(current), windowBox(viewport(), current));
      syncChrome();
    });
  }

  /** Keeps Tab inside the open window, cycling through its focusable elements. */
  function trapTab(e: KeyboardEvent) {
    const el = win(current!);
    const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (n) => n.tabIndex >= 0 && n.checkVisibility(),
    );
    if (!items.length) return;
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 || i < 0 ? 0 : i + 1;
    e.preventDefault();
    items[next].focus();
  }

  const copyTimers = new WeakMap<HTMLButtonElement, number>();

  function copyEmail(btn: HTMLButtonElement) {
    const email = btn.dataset.copy ?? '';
    // Remember the real label once, so a click while it reads "Copied" cannot overwrite it.
    btn.dataset.label ??= btn.textContent ?? '';
    const fallback = () => {
      const text = btn.parentElement?.querySelector('.email');
      if (!text) return;
      const range = document.createRange();
      range.selectNodeContents(text);
      const sel = window.getSelection()!;
      sel.removeAllRanges();
      sel.addRange(range);
    };
    const write = navigator.clipboard?.writeText(email);
    if (!write) return fallback();
    write.then(() => {
      btn.textContent = 'Copied';
      clearTimeout(copyTimers.get(btn));
      copyTimers.set(
        btn,
        window.setTimeout(() => (btn.textContent = btn.dataset.label!), 2000),
      );
    }, fallback);
  }

  // Where the last press began, so a text selection dragged out of a window does not close it.
  let pressedOutside = false;
  const outsideOpenWindow = (t: Element) =>
    current !== null && !win(current).contains(t) && !t.closest('nav, #menu-button');
  document.addEventListener('pointerdown', (e) => {
    pressedOutside = outsideOpenWindow(e.target as Element);
  });

  // Clicks on any in page section link, hotspot or Home.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target as Element;
    const copy = t.closest<HTMLButtonElement>('button.copy-email');
    if (copy) return copyEmail(copy);
    // The back button and the red dot both close the window.
    if (t.closest('.win .back, .win .close')) return close({ push: true, animate: true });
    if (t.closest('#menu-button')) return setMenu(!menu.classList.contains('open'));
    // A click anywhere outside the open window, other than the menu, closes it.
    if (pressedOutside && outsideOpenWindow(t)) {
      pressedOutside = false;
      e.preventDefault();
      return close({ push: true, animate: true });
    }
    const link = t.closest<HTMLAnchorElement>('a.hot[data-section], nav a[data-section], nav a[href="/"]');
    if (!link) return;
    e.preventDefault();
    setMenu(false);
    const id = link.dataset.section;
    if (isSection(id)) open(id, { push: true, animate: true, from: link });
    else close({ push: true, animate: true });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (menu.classList.contains('open')) {
        setMenu(false);
        menuButton.focus();
      } else close({ push: true, animate: true });
    } else if (e.key === 'Tab' && current) {
      trapTab(e);
    }
  });

  window.addEventListener('popstate', () => syncToLocation(false));
  window.addEventListener('resize', onResize);

  instantly(() => setStage(stageFor(null).t));
  const initial = root.dataset.initial;
  if (isSection(initial) && location.pathname.replace(/\/+$/, '') === `/${initial}`) {
    open(initial, { push: false, animate: false, from: null });
  }
  // Tells the fallback check in Base.astro that the scripted layout is live.
  root.dataset.scene = 'ready';
}
