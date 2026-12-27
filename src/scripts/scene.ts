import { SECTIONS, IMAGE_ASPECT, ART_TOP, BOTTOM_CROP, pageTitle, type SectionId } from '../data/sections';
import {
  stageSize,
  homeTransform,
  zoomTransform,
  windowBox,
  zoomScale,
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
// Closing is the opening played backwards: the text fades out, the shrink runs 50ms to 600ms
// with the window fading away over 500ms to 640ms as it lands (Window.astro), and then the
// camera pulls back over ZOOM_MS. The window is hidden when its fade ends; this is a fallback.
const CLOSE_MS = 800;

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
  // Green dot: the open window fills the viewport. Reset whenever another window opens.
  let zoomed = false;
  // The open window came back from the dock, so the camera never moved to its screen.
  let inPlace = false;
  // The zoomed window survives a refresh: this tab remembers which one it was.
  const ZOOM_KEY = 'zoomed-window';
  const rememberZoom = () => {
    try {
      if (zoomed && current) sessionStorage.setItem(ZOOM_KEY, current);
      else sessionStorage.removeItem(ZOOM_KEY);
    } catch {
      // Storage can be blocked; the zoom then just does not outlast a refresh.
    }
  };
  const zoomedBeforeRefresh = (): string | null => {
    try {
      return sessionStorage.getItem(ZOOM_KEY);
    } catch {
      return null;
    }
  };
  // Yellow dot: minimized windows, with what to restore when they open again.
  const docked = new Map<SectionId, { scroll: number }>();
  const dock = document.createElement('div');
  dock.id = 'dock';
  dock.hidden = true;
  dock.setAttribute('role', 'group');
  dock.setAttribute('aria-label', 'Minimized windows');
  document.body.append(dock);

  const viewport = (): Size => ({ w: window.innerWidth, h: window.innerHeight });
  const portrait = () => isPortraitLayout(viewport());
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Project clips download once the page has finished loading, so they never hold up the
  // first view, then play only while on screen. Reduced motion keeps the still frame.
  const clips = [...document.querySelectorAll<HTMLVideoElement>('.shot video')];
  if (clips.length) {
    // load() stops a clip that is already playing, so a clip on screen starts again once it has loaded.
    const onScreen = new Set<HTMLVideoElement>();
    const fetchClips = () =>
      clips.forEach((v) => {
        v.preload = 'auto';
        v.load();
        if (onScreen.has(v) && !reduced()) v.play().catch(() => {});
      });
    const later = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn) : setTimeout(fn, 200));
    if (document.readyState === 'complete') later(fetchClips);
    else window.addEventListener('load', () => later(fetchClips), { once: true });
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) onScreen.add(v);
        else onScreen.delete(v);
        if (e.isIntersecting && !reduced()) v.play().catch(() => {});
        else v.pause();
      }
    });
    clips.forEach((v) => seen.observe(v));
  }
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

  const boxOf = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  };

  /** Where a window starts growing from and shrinks back into. */
  function originBox(id: SectionId): Box {
    const z = stageFor(id).screenBox;
    if (z) return z;
    const r = document.querySelector(`a.hot[data-section="${id}"]`)!.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function hideWindow(el: HTMLElement) {
    el.classList.remove('open', 'opening', 'max', 'closing');
    el.querySelector<HTMLElement>('.content')?.style.removeProperty('zoom');
    el.querySelector<HTMLElement>('.content')?.style.removeProperty('max-width');
    el.removeAttribute('style');
    el.removeAttribute('role');
    el.removeAttribute('aria-modal');
  }

  /** Background and modal state that follows `current` immediately. */
  function syncChrome() {
    const open = current !== null;
    // The tab title follows the open window, as it does when the page is loaded at that address.
    document.title = pageTitle(current);
    root.classList.toggle('zoomed', open);
    hero.inert = open;
    // On phones the window covers the nav; on wider screens the nav stays usable to switch windows.
    nav.inert = open && windowBox(viewport(), current ?? undefined, zoomed).top === 0;
    document.body.style.overflow = open ? 'hidden' : '';
    for (const a of document.querySelectorAll<HTMLElement>('nav a[data-section]')) {
      if (a.dataset.section === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  /** Marks the window and its dots with the zoom state. */
  function showZoom(el: HTMLElement) {
    el.classList.toggle('max', zoomed);
    // The contents scale a little with the window, and keep the width they have in the usual
    // window, centered, so the layout looks the same instead of stretching across the screen.
    const content = el.querySelector<HTMLElement>('.content');
    const body = el.querySelector<HTMLElement>('.body');
    if (content && body) {
      content.style.zoom = zoomed ? String(zoomScale(viewport(), el.id)) : '';
      const pad = parseFloat(getComputedStyle(body).paddingLeft) || 0;
      content.style.maxWidth = zoomed ? `${windowBox(viewport(), el.id).width - 2 * pad}px` : '';
    }
    el.querySelector('.zoom')?.setAttribute('aria-label', zoomed ? 'Restore window size' : 'Zoom window');
    // As in Mac full screen, a zoomed window cannot be minimized until it is restored.
    const min = el.querySelector<HTMLButtonElement>('.min');
    if (min) min.disabled = zoomed;
  }

  function showFinal(el: HTMLElement, scroll = 0) {
    el.classList.remove('closing');
    el.classList.add('opening', 'open');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    showZoom(el);
    setRect(el, windowBox(viewport(), el.id, zoomed));
    const body = el.querySelector<HTMLElement>('.body')!;
    body.scrollTop = scroll;
    // Text reflows while the window grows and the browser shifts the scroll to follow it, so
    // a restored position is set again once the window has its final size.
    if (scroll) {
      const gen = generation;
      window.setTimeout(() => {
        if (gen === generation) body.scrollTop = scroll;
      }, SHRINK_MS);
    }
    body.tabIndex = body.scrollHeight > body.clientHeight ? 0 : -1;
    el.querySelector<HTMLElement>('.back')!.focus({ preventScroll: true });
  }

  /** The dock tab for a minimized window, made if it does not exist yet. */
  function addTab(id: SectionId): HTMLButtonElement {
    let tab = dock.querySelector<HTMLButtonElement>(`button[data-section="${id}"]`);
    if (!tab) {
      tab = document.createElement('button');
      tab.type = 'button';
      tab.dataset.section = id;
      tab.setAttribute('aria-label', `Restore the ${byId.get(id)!.label} window`);
      tab.append(document.createElement('i'), `~/${id}`);
      dock.append(tab);
    }
    dock.hidden = false;
    return tab;
  }

  function removeTab(id: SectionId) {
    dock.querySelector(`button[data-section="${id}"]`)?.remove();
    dock.hidden = !dock.children.length;
  }

  function navigate(path: string) {
    if (location.pathname !== path) history.pushState(null, '', path);
  }

  function open(
    id: SectionId,
    opts: { push: boolean; animate: boolean; from?: HTMLElement | null; restoreZoom?: boolean },
  ) {
    if (opts.from !== undefined) trigger = opts.from;
    if (opts.push) navigate(`/${id}`);
    if (current === id) return;
    const gen = ++generation;
    clearTimeout(timer);
    root.classList.remove('win-closing', 'cam-out');
    current = id;
    // A minimized window comes back at the same scroll position. It cannot have been zoomed,
    // since a zoomed window cannot be minimized.
    const saved = docked.get(id);
    // As on a Mac, a minimized window grows back out of its dock tab and the camera stays put.
    const tabEl = dock.querySelector(`button[data-section="${id}"]`);
    const fromTab = saved && tabEl ? boxOf(tabEl) : null;
    inPlace = !!fromTab;
    docked.delete(id);
    removeTab(id);
    zoomed = !!opts.restoreZoom && zoomedBeforeRefresh() === id;
    rememberZoom();
    const scroll = saved?.scroll ?? 0;
    for (const s of SECTIONS) if (s.id !== id) hideWindow(win(s.id));
    syncChrome();
    const el = win(id);
    const { t } = stageFor(id);

    if (!opts.animate || reduced()) {
      instantly(() => {
        if (!inPlace) setStage(t);
        showFinal(el, scroll);
      });
      return;
    }

    const grow = () => {
      if (gen !== generation) return;
      instantly(() => {
        el.classList.add('opening');
        setRect(el, fromTab ?? originBox(id));
      });
      showFinal(el, scroll);
    };
    if (t && !fromTab) {
      setStage(t);
      timer = window.setTimeout(grow, ZOOM_MS);
    } else {
      grow();
    }
  }

  /**
   * `into` is where the window shrinks to (its screen in the scene by default), and `focus`
   * is where focus goes afterwards (by default what opened it).
   */
  function close(opts: { push: boolean; animate: boolean; into?: () => Box; focus?: HTMLElement }) {
    if (opts.push) navigate('/');
    if (current === null) return;
    const gen = ++generation;
    clearTimeout(timer);
    const id = current;
    zoomed = false;
    rememberZoom();
    current = null;
    // A window restored from the dock shrinks into its screen where the screen sits now.
    const stayed = inPlace;
    inPlace = false;
    syncChrome();
    const el = win(id);
    el.removeAttribute('role');
    el.removeAttribute('aria-modal');
    const back = trigger;
    trigger = null;
    const target = opts.focus
      ? opts.focus
      : back && back.isConnected && back.checkVisibility()
        ? back
        : portrait() && menuButton.checkVisibility()
          ? menuButton
          : document.querySelector<HTMLElement>(`a.hot[data-section="${id}"]`);
    target?.focus({ preventScroll: true });

    const finish = () => {
      if (gen !== generation) return;
      root.classList.remove('win-closing');
      hideWindow(el);
      setStage(stageFor(null).t);
    };
    // Animated, the camera then pulls back as the opening zoom reversed (cam-out in Site.astro).
    const finishAnimated = () => {
      if (gen !== generation) return;
      root.classList.add('cam-out');
      finish();
      window.setTimeout(() => {
        if (gen === generation) root.classList.remove('cam-out');
      }, ZOOM_MS);
    };
    if (!opts.animate || reduced() || !el.classList.contains('open')) {
      instantly(finish);
      return;
    }
    el.classList.remove('open');
    el.classList.add('closing');
    root.classList.add('win-closing');
    const hot = document.querySelector(`a.hot[data-section="${id}"]`);
    setRect(el, opts.into ? opts.into() : stayed && hot ? boxOf(hot) : originBox(id));
    // Hidden once the fade has really finished, so it never vanishes while still showing.
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      el.removeEventListener('transitionend', onFaded);
      finishAnimated();
    };
    // Two frames later, so the fully clear window is drawn before it is hidden.
    const onFaded = (e: TransitionEvent) => {
      if (e.target === el && e.propertyName === 'opacity')
        requestAnimationFrame(() => requestAnimationFrame(end));
    };
    el.addEventListener('transitionend', onFaded);
    timer = window.setTimeout(end, CLOSE_MS);
  }

  /** Yellow dot: shrinks the window into a dock tab that brings it back where it was left. */
  function minimize() {
    if (current === null || zoomed) return;
    const id = current;
    const body = win(id).querySelector<HTMLElement>('.body')!;
    docked.set(id, { scroll: body.scrollTop });
    const tab = addTab(id);
    const into = (): Box => boxOf(tab);
    close({ push: true, animate: true, into, focus: tab });
  }

  /** Green dot: the window fills the viewport, or goes back to its usual size. */
  function toggleZoom() {
    if (current === null) return;
    zoomed = !zoomed;
    rememberZoom();
    const el = win(current);
    showZoom(el);
    setRect(el, windowBox(viewport(), current, zoomed));
    syncChrome();
  }

  function syncToLocation(animate: boolean) {
    const id = location.pathname.replace(/^\/+|\/+$/g, '');
    if (isSection(id)) open(id, { push: false, animate, from: null });
    else close({ push: false, animate });
  }

  let menuCloseTimer = 0;
  function setMenu(openMenu: boolean) {
    clearTimeout(menuCloseTimer);
    menu.querySelector('a.tapped')?.classList.remove('tapped');
    menu.classList.toggle('open', openMenu);
    menuButton.setAttribute('aria-expanded', String(openMenu));
  }

  function onResize() {
    instantly(() => {
      setStage(stageFor(inPlace ? null : current).t);
      if (current && win(current).classList.contains('open')) {
        setRect(win(current), windowBox(viewport(), current, zoomed));
        showZoom(win(current));
      }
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
    if (t.closest('.win .min')) return minimize();
    if (t.closest('.win .zoom')) return toggleZoom();
    // A dock tab reopens its window, even over another open one.
    const tab = t.closest<HTMLButtonElement>('#dock button');
    if (tab) {
      const id = tab.dataset.section;
      if (isSection(id)) open(id, { push: true, animate: true, from: null });
      return;
    }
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
    if (menu.classList.contains('open') && menu.contains(link)) {
      // On the phone menu the tapped link glows for a moment before the menu closes, the
      // way hovering lights it up on the wide menu. The window opens behind it meanwhile.
      setMenu(true);
      link.classList.add('tapped');
      menuCloseTimer = window.setTimeout(() => setMenu(false), 260);
    } else setMenu(false);
    const id = link.dataset.section;
    if (isSection(id)) open(id, { push: true, animate: true, from: link });
    else close({ push: true, animate: true });
  });

  // Focus rings only for keyboard users: Tab turns them on, a click or tap turns them off.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') root.classList.add('kbd');
  });
  document.addEventListener('pointerdown', () => root.classList.remove('kbd'));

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
    open(initial, { push: false, animate: false, from: null, restoreZoom: true });
  }
  // Tells the fallback check in Base.astro that the scripted layout is live.
  root.dataset.scene = 'ready';
}
