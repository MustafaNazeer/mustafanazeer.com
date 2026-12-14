/**
 * Plays the looping desk animation over the still scene.
 * The still stays underneath: it is what shows without scripting, with reduced motion,
 * on data saver, while the video loads, and while a window is zoomed in (it is sharper).
 */
export function initLoop(): void {
  const video = document.querySelector<HTMLVideoElement>('#stage video.loop');
  if (!video) return;
  const root = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (motion.matches || saveData) return;

  let loaded = false;
  const wanted = () => !motion.matches && !root.classList.contains('zoomed') && document.visibilityState === 'visible';

  function update() {
    if (wanted()) {
      if (!loaded) {
        for (const s of video!.querySelectorAll<HTMLSourceElement>('source[data-src]')) s.src = s.dataset.src!;
        video!.load();
        loaded = true;
      }
      video!.play().catch(() => {});
    } else {
      video!.pause();
    }
    video!.classList.toggle('hidden', !wanted());
  }

  video.addEventListener('playing', () => video.classList.add('playing'));
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);
  update();
}
