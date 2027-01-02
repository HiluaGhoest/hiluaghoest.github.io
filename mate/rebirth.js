// The Phoenix burns down to ash and rises again. It plays once over the coach's own drawing and puts the drawing back after.
const T = 6400, START = .2, END = .96;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Map();                 // coach svg -> the play in progress
let made = 0;

const ramp = (p, a, b, c, d) => (p < a || p > d ? 0 : p < b ? (p - a) / (b - a) : p > c ? (d - p) / (d - c) : 1);
const f1 = v => v.toFixed(1);

// one sheet of fire: tall and short tongues take turns, each with an S-shaped side and a hooked point
function blaze(x0, x1, height, count, sec, off) {
  if (height < 12) return '';
  const base = 91, w = (x1 - x0) / count;
  let d = `M${f1(x0)} ${base}`, from = x0, low = base;
  for (let i = 0; i < count; i++) {
    const h = height * (1 - Math.abs((i + .5) / count - .5) * .7) * (i % 2 ? .62 : 1) * (.8 + .2 * Math.sin(sec * 12 + i * 2.3 + off));
    const sway = Math.sin(sec * 8 + i * 1.7 + off) * w * .6;
    const to = x0 + w * (i + 1), tip = from + w * .5 + (from + w * .5 - 56) * .5 + sway, next = i === count - 1 ? base : base - h * .24;
    d += `C${f1(from + w * .2 - sway)} ${f1(low - h * .3)} ${f1(tip - w * .9)} ${f1(base - h * .6)} ${f1(tip)} ${f1(base - h)}`
      + `C${f1(tip - w * .15)} ${f1(base - h * .6)} ${f1(to + w * .15 + sway * .6)} ${f1(next - h * .34)} ${f1(to)} ${f1(next)}`;
    from = to; low = next;
  }
  return d + `Q${f1((x0 + x1) / 2)} ${base + 5} ${f1(x0)} ${base}Z`;
}
const BACK = [['#d8323f', 28, 84, 108, 7], ['#ff8a1f', 33, 79, 82, 5], ['#ffe36b', 41, 71, 54, 3]];
const FRONT = [['#d8323f', 31, 81, 66, 5], ['#ff8a1f', 37, 75, 46, 3], ['#ffe36b', 45, 67, 27, 3]];

const group = (html = '') => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = html; return g; };

export function stop(host) {
  for (const [svg, play] of live) if (!host || host.contains(svg)) play.end();
}

// `host` holds a coach; nothing happens unless it is the Phoenix
export function rise(host) {
  const svg = host?.querySelector('svg.mascot[data-skin="phoenix"]');
  if (!svg || still.matches || live.has(svg)) return;
  const inner = svg.querySelector('.m-body > g');
  const base = inner && [...inner.children].find(e => (e.getAttribute('d') || '').startsWith('M32 90'));
  if (!base) return;
  const before = svg.innerHTML, n = ++made, anims = [];
  const play = (el, frames, easing = 'linear') => anims.push(el.animate(frames.map(([offset, f]) => ({ offset, easing, ...f })), { duration: T, fill: 'both' }));
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const bird = group();
  [...inner.children].filter(e => e !== base && e.tagName !== 'defs').forEach(e => bird.append(e));
  inner.insertBefore(bird, base);
  const copy = bird.cloneNode(true);
  copy.querySelector('.m-sweep')?.parentNode.parentNode.remove();

  // the knight cut into uneven pieces, so it can char and crumble; a row chars together, which keeps it light on a phone
  const xs = [-12, 34, 54, 74, 132], ys = [-22, 26, 46, 66, 93];
  const pts = ys.map((y, j) => xs.map((x, i) => [x + (i && i < 4 ? rnd() * 12 - 6 : 0), y + (j && j < 4 ? rnd() * 12 - 6 : 0)]));
  const pieces = group();
  inner.insertBefore(pieces, base);
  for (let j = 0; j < 4; j++) {
    const row = group(), char = .27 + (3 - j) * .055, top = .50 + j * .025;   // fire climbs from the bottom, the top gives way first
    pieces.append(row);
    play(row, [[0, { opacity: 0, filter: 'none' }], [.219, { opacity: 0 }], [.22, { opacity: 1 }], [char - .045, { filter: 'none' }],
      [char, { filter: 'sepia(1) saturate(7) brightness(1.15)' }], [Math.min(char + .06, top - .005), { filter: 'brightness(.28) saturate(.5)' }], [1, { opacity: 1, filter: 'brightness(.28) saturate(.5)' }]]);
    for (let i = 0; i < 4; i++) {
      const q = [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]];
      const cx = q.reduce((s, v) => s + v[0], 0) / 4, cy = q.reduce((s, v) => s + v[1], 0) / 4;
      const points = q.map(([x, y]) => `${f1(cx + (x - cx) * 1.04)},${f1(cy + (y - cy) * 1.04)}`).join(' ');
      const piece = group(`<clipPath id="pc${n}-${i}-${j}"><polygon points="${points}"/></clipPath><g clip-path="url(#pc${n}-${i}-${j})"></g>`);
      piece.lastElementChild.append(copy.cloneNode(true));
      piece.style.transformOrigin = `${cx}px ${cy}px`;
      row.append(piece);
      const drop = top + rnd() * .025, land = drop + .09;
      const dx = 56 + (cx - 56) * .16 + rnd() * 6 - 3 - cx, dy = 87 - cy + rnd() * 3, turn = rnd() * 150 - 75;
      const down = s => `translate(${dx}px,${dy}px) rotate(${turn}deg) scale(${s})`;
      play(piece, [[0, { transform: 'none', opacity: 1 }], [drop, { transform: 'none' }], [land, { transform: down(.3), opacity: 1 }], [land + .03, { transform: down(.2), opacity: 0 }], [1, { opacity: 0 }]]);
    }
  }

  // the whole knight before the fire, then again as it rises out of its ash
  const well = group(`<clipPath id="well${n}"><rect x="-40" y="-60" width="200" height="153"/></clipPath>`), held = group();
  held.setAttribute('clip-path', `url(#well${n})`);
  inner.insertBefore(well, base); inner.insertBefore(held, base); held.append(bird);
  const hot = b => `sepia(1) saturate(6) brightness(${b})`, rest = { transform: 'none', filter: 'none' };
  play(bird, [[0, { opacity: 1, ...rest }], [.219, { opacity: 1, ...rest }], [.22, { opacity: 0, ...rest }],
    [.70, { opacity: 0, transform: 'translateY(100px)', filter: hot(2.6) }], [.701, { opacity: 1 }], [.82, { transform: 'translateY(-6px)', filter: hot(2.2) }],
    [.87, { transform: 'translateY(1px)' }], [.95, rest], [1, { opacity: 1 }]]);
  const mane = bird.querySelector('.m-flame');
  if (mane) {
    const wrap = group();
    mane.before(wrap); wrap.append(mane); wrap.style.transformOrigin = '62px 62px';
    play(wrap, [[0, { transform: 'scale(1)' }], [.5, { transform: 'scale(1)' }], [.70, { transform: 'scale(.1)' }], [.80, { transform: 'scale(.1)' }], [.87, { transform: 'scale(1.18)' }], [.93, { transform: 'scale(1)' }], [1, { transform: 'scale(1)' }]]);
  }

  const ash = group(`<path d="M37 91Q43 89 47 85Q51 86 56 81Q61 86 66 84Q70 89 75 91Z" fill="#5a1830"/><path d="M45 91Q50 87 56 86Q62 88 66 91Z" fill="#8a2238"/>${[[49, 89, 1.4], [56, 86, 1.8], [63, 89, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb02e"/>`).join('')}`);
  ash.style.transformOrigin = '56px 92px';
  inner.insertBefore(ash, base);
  play(ash, [[0, { transform: 'scale(.4,0)', opacity: 0 }], [.55, { transform: 'scale(.4,0)', opacity: 0 }], [.64, { transform: 'scale(1)', opacity: 1 }], [.72, { transform: 'scale(1,1.1)' }], [.82, { transform: 'scale(1,0)', opacity: 0 }], [1, { opacity: 0 }]]);

  const sheet = (fill, at) => { const q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); q.setAttribute('fill', fill); inner.insertBefore(q, at); return q; };
  const back = BACK.map(([fill]) => sheet(fill, pieces)), front = FRONT.map(([fill]) => sheet(fill, base));

  const sparks = group([[-42, -34], [-22, -62], [2, -78], [26, -60], [44, -38], [50, -8], [-50, -6], [-12, -44], [16, -40]].map(([x, y], i) => `<circle cx="56" cy="88" r="${i % 2 ? 1.8 : 2.8}" fill="${i % 3 ? '#ffd23f' : '#ff7a1f'}" data-x="${x}" data-y="${y}"/>`).join(''));
  inner.append(sparks);
  for (const c of sparks.children) play(c, [[0, { transform: 'none', opacity: 0 }], [.699, { opacity: 0 }], [.70, { opacity: 1, transform: 'none' }], [.88, { opacity: 0, transform: `translate(${c.dataset.x}px,${c.dataset.y}px)` }], [1, { opacity: 0 }]], 'ease-out');

  const overflow = svg.style.overflow;
  svg.style.overflow = 'visible';
  anims.forEach(a => (a.currentTime = START * T));

  let frame = 0;
  const end = () => {
    cancelAnimationFrame(frame);
    live.delete(svg);
    anims.forEach(a => a.cancel());
    svg.innerHTML = before; svg.style.overflow = overflow;
  };
  const tick = () => {
    const now = Number(anims[0].currentTime), p = now / T, sec = now / 1000;
    if (p >= END || !svg.isConnected) return end();
    const big = ramp(p, .22, .42, .52, .64), up = ramp(p, .67, .72, .80, .92);
    BACK.forEach(([, a, b, h, count], i) => back[i].setAttribute('d', blaze(a, b, h * (big + .42 * up), count, sec, i * 2)));
    FRONT.forEach(([, a, b, h, count], i) => front[i].setAttribute('d', blaze(a, b, h * (big + .45 * up), count, sec * 1.15, i * 3 + 1)));
    frame = requestAnimationFrame(tick);
  };
  live.set(svg, { end });
  frame = requestAnimationFrame(tick);
}

// on a screen where the coach is the main thing: once on arriving, then now and then
export function linger(host, every = 30000) {
  let last = 0;
  setInterval(() => {
    const seen = !document.hidden && host.getClientRects().length > 0;
    if (!seen) { last = 0; stop(host); return; }
    if (!last) { last = Date.now() - every + 900; return; }
    if (Date.now() - last >= every) { last = Date.now(); rise(host); }
  }, 500);
}
