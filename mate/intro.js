// How the pieces move, by doing it: tap the piece, then the star. For people who have never played.
// No imports from the game: app.js hands in how to draw a piece and make a sound.
import { tr } from './i18n.js';

const SIZE = 5;
const line = [-4, -3, -2, -1, 1, 2, 3, 4];
const slide = dirs => (r, c) => dirs.flatMap(([dr, dc]) => [1, 2, 3, 4].map(n => [r + dr * n, c + dc * n]));
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], SLANT = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const REACH = {
  r: slide(STRAIGHT), b: slide(SLANT), q: slide([...STRAIGHT, ...SLANT]),
  n: (r, c) => [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => [r + a, c + b]),
  k: (r, c) => [...STRAIGHT, ...SLANT].map(([a, b]) => [r + a, c + b]),
};
const STEPS = [
  { p: 'r', at: [4, 0], to: [0, 0], text: tr('The rook moves in straight lines.') },
  { p: 'b', at: [4, 0], to: [1, 3], text: tr('The bishop moves diagonally.') },
  { p: 'q', at: [4, 2], to: [1, 2], text: tr('The queen moves both ways. She is your strongest piece.') },
  { p: 'n', at: [3, 1], to: [1, 2], text: tr('The knight jumps in an L, even over other pieces.'), walls: [[2, 1], [2, 2]] },
  { p: 'k', at: [3, 2], to: [2, 3], text: tr('The king takes one step. Lose him and the game is over.') },
  { p: 'p', at: [3, 2], to: [2, 3], take: 'p', text: tr('A pawn walks forward, but captures diagonally.'), reach: [[2, 2], [2, 3]] },
  { p: 'q', at: [1, 4], to: [1, 2], text: tr('Last one: checkmate. Their king is attacked and cannot get away.'), enemy: [0, 2], friend: [2, 2] },
];
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

export function show({ img, sfx, buzz }, then = () => {}) {
  const box = document.createElement('dialog');
  box.id = 'intro';
  document.body.append(box);
  let i = 0, picked = false, moving = false;
  const finish = () => { box.close(); box.remove(); then(); };
  const draw = () => {
    const s = STEPS[i], extra = [s.enemy && ['b', 'k', s.enemy], s.friend && ['w', 'k', s.friend], s.take && ['b', s.take, s.to], ...(s.walls || []).map(w => ['w', 'p', w])].filter(Boolean);
    const reach = s.reach || REACH[s.p](...s.at);
    let squares = '';
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const here = [r, c], mine = same(here, s.at), other = extra.find(e => same(e[2], here)), goal = same(here, s.to);
      const dot = picked && !mine && !other && reach.some(x => same(x, here));
      squares += `<button type="button" class="isq${(r + c) % 2 ? ' d' : ''}${mine ? ' me' : ''}${picked && mine ? ' sel' : ''}${goal && picked ? ' target' : ''}" data-r="${r}" data-c="${c}">${
        mine ? img('w', s.p) : other ? img(other[0], other[1]) : ''}${goal && !other ? '<i class="star">★</i>' : ''}${dot && !goal ? '<i class="idot"></i>' : ''}</button>`;
    }
    box.innerHTML = `<div class="iwrap"><p class="istep">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</p>
      <h2>${s.text}</h2><p class="ihint" role="status">${picked ? tr('Now tap the star.') : tr('Tap your glowing piece.')}</p>
      <div class="iboard">${squares}</div><button type="button" class="btn ghost" data-skip>${tr('I know this')}</button></div>`;
    if (s.take && picked) box.querySelector(`[data-r="${s.to[0]}"][data-c="${s.to[1]}"]`).classList.add('target');
  };
  box.addEventListener('cancel', e => { e.preventDefault(); finish(); });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-skip]')) return finish();
    const el = e.target.closest('.isq');
    if (!el || moving) return;
    const s = STEPS[i], here = [+el.dataset.r, +el.dataset.c];
    if (same(here, s.at)) { picked = true; buzz('select'); return draw(); }
    if (!picked || !same(here, s.to)) {
      el.classList.add('no'); buzz('tick');
      setTimeout(() => el.classList.remove('no'), 350);
      return;
    }
    moving = true;
    const from = box.querySelector('.me'), piece = from.querySelector('img');
    el.querySelector('.star, img')?.remove();
    piece.style.translate = `${el.offsetLeft - from.offsetLeft}px ${el.offsetTop - from.offsetTop}px`;
    sfx();
    box.querySelector('.ihint').textContent = i === STEPS.length - 1 ? tr('Checkmate! You are ready.') : tr('Nice!');
    setTimeout(() => { moving = false; picked = false; if (++i === STEPS.length) finish(); else draw(); }, i === STEPS.length - 1 ? 1600 : 900);
  });
  draw();
  box.showModal();
}
