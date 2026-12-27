// Keeps each clip's corner badge in step with its video: the badge shows the state whose
// start time the clip has most recently passed, and follows the clip as it loops.

export type ClipState = { at: number; text: string; color: string };

/** The state showing at time t seconds into the clip. */
export function stateAt(states: ClipState[], t: number): ClipState {
  let current = states[0];
  for (const s of states) if (t >= s.at) current = s;
  return current;
}

export function initClipBadges(): void {
  for (const badge of document.querySelectorAll<HTMLElement>('.clip-badge[data-states]')) {
    const video = badge.parentElement?.querySelector('video');
    const text = badge.querySelector<HTMLElement>('.cb-state');
    if (!video || !text) continue;
    const states = JSON.parse(badge.dataset.states!) as ClipState[];
    let shown = states[0];
    let frame = 0;

    const sync = () => {
      const s = stateAt(states, video.currentTime);
      if (s !== shown) {
        shown = s;
        text.textContent = s.text;
        badge.style.setProperty('--c', s.color);
      }
    };
    const loop = () => {
      sync();
      frame = requestAnimationFrame(loop);
    };

    video.addEventListener('playing', () => {
      cancelAnimationFrame(frame);
      loop();
    });
    video.addEventListener('pause', () => cancelAnimationFrame(frame));
    video.addEventListener('seeked', sync);
    video.addEventListener('emptied', sync);
  }
}
