// One vocabulary of vibrations for the whole app, so the same kind of thing always feels the same.
// Numbers are [buzz, pause, buzz, …] in milliseconds at the default length.
export const PATTERNS = {
  tick: [18],                        // a button or a square that does nothing
  select: [24],                      // picking up a piece
  move: [35],
  capture: [65],
  check: [45, 60, 45],
  hint: [25, 90, 25],
  good: [30, 60, 55],                // the right move
  wrong: [90, 70, 90],
  done: [40, 90, 40],                // a run is over
  win: [30, 60, 30, 60, 90],         // puzzle solved
  mate: [60, 50, 60, 50, 200],
  reward: [30, 50, 30, 50, 30, 50, 120],
};
// A new vibration cuts off the one playing, so a lighter one has to wait its turn.
const RANK = { tick: 0, select: 0, move: 1, capture: 1, check: 2, hint: 2, good: 2, done: 3, wrong: 3, win: 4, mate: 5, reward: 5 };
export const DEFAULT_MS = 35;

export function createHaptics(store, { vibrate, now }) {
  let until = 0, rank = 0;
  return kind => {
    if (!store.vibrate || (now() < until && RANK[kind] < rank)) return false;
    const scale = (store.vibrateMs || DEFAULT_MS) / DEFAULT_MS;
    // pauses keep their length, so a rhythm stays readable at any strength
    const pattern = PATTERNS[kind].map((ms, i) => (i % 2 ? ms : Math.round(ms * scale)));
    if (!vibrate(pattern)) return false;
    rank = RANK[kind]; until = now() + pattern.reduce((a, b) => a + b, 0);
    return true;
  };
}

let play = () => false;
export const buzz = kind => play(kind);
export function init(store) {
  play = createHaptics(store, {
    now: () => performance.now(),
    // browsers ignore it until the page has been touched
    vibrate: p => !!(navigator.userActivation?.hasBeenActive && navigator.vibrate?.(p)),
  });
}
