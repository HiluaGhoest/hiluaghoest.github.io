// Each coach has one short act. It plays over the coach's own drawing and puts the drawing back after.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const live = new Map();                 // coach svg -> the act in progress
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

const NS = 'http://www.w3.org/2000/svg';
const group = (html = '') => { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; return g; };
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const stroke = (d, color, width, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const star = (x, y, r, fill) => path(`M${x} ${y - r}Q${x + r * .15} ${y - r * .15} ${x + r} ${y}Q${x + r * .15} ${y + r * .15} ${x} ${y + r}Q${x - r * .15} ${y + r * .15} ${x - r} ${y}Q${x - r * .15} ${y - r * .15} ${x} ${y - r}Z`, fill);
const move = (x, y, k = 1, turn = 0) => `translate(${x}px,${y}px) rotate(${turn}deg) scale(${k})`;
const SKULL = [[46, 8], [60, 22], [84, 44], [84, 68], [78, 90], [34, 90], [52, 62], [26, 70], [13, 61], [16, 50], [40, 28]];
const NONE = { transform: 'none', filter: 'none' };

// `ring` that spreads from a point
function shock(s, at, color, from, cx = 56, cy = 91, rx = 54, ry = 14) {
  const r = s.add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${color}" stroke-width="3.5"/>`, at);
  r.style.transformOrigin = `${cx}px ${cy}px`;
  s.play(r, [[0, { transform: 'scale(.15)', opacity: 0 }], [from, { transform: 'scale(.15)', opacity: 0 }], [from + .01, { opacity: 1 }], [Math.min(from + .16, .99), { transform: 'scale(1.25)', opacity: 0 }], [1, { opacity: 0 }]], 'ease-out');
}
// small things thrown out from a point
function burst(s, at, from, cx, cy, spots, draw) {
  spots.forEach(([x, y], i) => {
    const bit = s.add(draw(cx, cy, i), at);
    s.play(bit, [[0, { transform: 'none', opacity: 0 }], [from, { transform: 'none', opacity: 0 }], [from + .005, { opacity: 1 }], [Math.min(from + .24, .99), { transform: `translate(${x}px,${y}px)`, opacity: 0 }], [1, { opacity: 0 }]], 'ease-out');
  });
}
// the drawing cut into the given shapes; returns one group per shape, each holding its own slice
function cut(s, shapes, before) {
  const copy = s.bird.cloneNode(true);
  copy.querySelector('.m-sweep')?.parentNode.parentNode.remove();
  return shapes.map((q, i) => {
    const cx = q.reduce((a, v) => a + v[0], 0) / q.length, cy = q.reduce((a, v) => a + v[1], 0) / q.length;
    const points = q.map(([x, y]) => `${f1(cx + (x - cx) * 1.04)},${f1(cy + (y - cy) * 1.04)}`).join(' ');
    const g = group(`<clipPath id="pc${s.n}-${i}"><polygon points="${points}"/></clipPath><g clip-path="url(#pc${s.n}-${i})"></g>`);
    g.lastElementChild.append(copy.cloneNode(true));
    g.style.transformOrigin = `${cx}px ${cy}px`;
    s.inner.insertBefore(g, before);
    return { g, cx, cy, points };
  });
}

// a dark halo behind the coach, so light and sparks stand out against any screen
function dusk(s, color, from, to) {
  const g = s.add(`<radialGradient id="dk${s.n}"><stop offset=".35" stop-color="${color}" stop-opacity=".85"/><stop offset=".7" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><circle cx="56" cy="55" r="80" fill="url(#dk${s.n})"/>`, s.inner.firstChild);
  g.style.transformOrigin = '56px 55px';
  s.play(g, [[0, { transform: 'scale(0)', opacity: 0 }], [from, { transform: 'scale(0)', opacity: 0 }], [from + .1, { transform: 'scale(1)', opacity: 1 }], [to - .1, { transform: 'scale(1)', opacity: 1 }], [to, { transform: 'scale(1.2)', opacity: 0 }], [1, { opacity: 0 }]], 'ease-out');
  return g;
}
// turning beams behind the coach
function rays(s, color, from, to, cy = 55) {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, b = a + .22, r = i % 2 ? 74 : 92;
    d += `M56 ${cy}L${f1(56 + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}L${f1(56 + Math.cos(b) * r)} ${f1(cy + Math.sin(b) * r)}Z`;
  }
  const g = s.add(path(d, color, 'opacity=".75"'), s.inner.firstElementChild.tagName === 'defs' ? s.inner.children[1] : s.inner.firstChild);
  g.style.transformOrigin = `56px ${cy}px`;
  s.play(g, [[0, { transform: 'scale(0) rotate(0deg)', opacity: 0 }], [from, { transform: 'scale(0) rotate(0deg)', opacity: 0 }], [from + .07, { transform: 'scale(1.1) rotate(14deg)', opacity: 1 }], [to, { transform: 'scale(1) rotate(70deg)', opacity: 0 }], [1, { opacity: 0 }]]);
}
// a hit: white bloom and the whole coach jolts
function boom(s, at, color = '#fff', power = 6, cx = 56, cy = 55) {
  const g = s.add(`<circle cx="${cx}" cy="${cy}" r="44" fill="${color}"/>`, null);
  g.style.transformOrigin = `${cx}px ${cy}px`;
  s.play(g, [[0, { transform: 'scale(0)', opacity: 0 }], [at, { transform: 'scale(.2)', opacity: 0 }], [at + .005, { opacity: .95 }], [at + .09, { transform: 'scale(1.6)', opacity: 0 }], [1, { opacity: 0 }]], 'ease-out');
  s.jolts.push([at, power]);
}

function phoenix(s) {
  const { inner, base, bird, play, n } = s;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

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
  const hot = b => `sepia(1) saturate(6) brightness(${b})`, rest = NONE;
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

  return (p, sec) => {
    const big = ramp(p, .22, .42, .52, .64), up = ramp(p, .67, .72, .80, .92);
    BACK.forEach(([, a, b, h, count], i) => back[i].setAttribute('d', blaze(a, b, h * (big + .42 * up), count, sec, i * 2)));
    FRONT.forEach(([, a, b, h, count], i) => front[i].setAttribute('d', blaze(a, b, h * (big + .45 * up), count, sec * 1.15, i * 3 + 1)));
  };
}

// breaks like glass, hangs in the air and snaps back together
function crystal(s) {
  const { base, bird, play, add, rnd } = s;
  const c = [52, 50];
  const rim = [[-14, -24], [34, -24], [62, -24], [134, -24], [134, 30], [134, 64], [134, 93], [78, 93], [44, 93], [-14, 93], [-14, 60], [-14, 24]];
  const mid = rim.map(([x, y]) => [c[0] + (x - c[0]) * (.3 + rnd() * .14), c[1] + (y - c[1]) * (.3 + rnd() * .14)]);
  const shapes = rim.flatMap((a, i) => { const j = (i + 1) % rim.length; return [[c, mid[i], mid[j]], [mid[i], a, rim[j], mid[j]]]; });
  const shards = cut(s, shapes, base);
  add(`<clipPath id="gl${s.n}"><path d="M${SKULL.map(v => v.join(' ')).join('L')}Z"/></clipPath>`, base);
  shards.forEach(({ g, cx, cy, points }) => {
    g.lastElementChild.append(group(`<g clip-path="url(#gl${s.n})"><polygon points="${points}" fill="none" stroke="#fff" stroke-width="2.4" opacity=".85"/></g>`));
    const dx = (cx - c[0]) * (.6 + rnd() * .5), dy = Math.min((cy - c[1]) * (.6 + rnd() * .4), (90 - cy) * .6) - 8, turn = rnd() * 140 - 70;
    play(g, [[0, { opacity: 0, transform: 'none' }], [.179, { opacity: 0 }], [.18, { opacity: 1, transform: 'none' }], [.36, { transform: move(dx, dy, .92, turn), easing: 'ease-in-out' }],
      [.66, { transform: move(dx * 1.14, dy * 1.14 - 3, .92, turn * 1.8), easing: 'cubic-bezier(.7,0,.9,.5)' }], [.80, { opacity: 1, transform: 'none' }], [.801, { opacity: 0 }], [1, { opacity: 0 }]], 'cubic-bezier(.1,.8,.3,1)');
  });
  play(bird, [[0, { opacity: 1, ...NONE }], [.05, { transform: 'translateX(-1.5px)' }], [.08, { transform: 'translateX(1.5px)' }], [.11, { transform: 'translateX(-2px)' }], [.14, { transform: 'translateX(2px)', filter: 'brightness(1.3)' }],
    [.179, { opacity: 1, ...NONE }], [.18, { opacity: 0, ...NONE }], [.80, { opacity: 0, ...NONE }], [.801, { opacity: 1, filter: 'brightness(2.6)' }], [.94, { filter: 'none' }], [1, { opacity: 1 }]]);
  ['M46 8L52 30L44 40L56 54', 'M84 56L66 52L56 54L62 72L52 90', 'M13 60L30 50L44 40', 'M56 54L34 66'].forEach((d, i) => {
    const line = add(stroke(d, '#fff', 2.6, 'pathLength="1" stroke-dasharray="1 1"'), null);
    play(line, [[0, { strokeDashoffset: 1, opacity: 1 }], [.02 + i * .03, { strokeDashoffset: 1 }], [.08 + i * .03, { strokeDashoffset: 0 }], [.179, { opacity: 1 }], [.18, { opacity: 0 }], [1, { opacity: 0 }]]);
  });
  dusk(s, '#0b2a5c', .04, .96);
  rays(s, '#a8ecff', .80, 1);
  boom(s, .18, '#fff', 5);
  boom(s, .80, '#e6fbff', 8);
  [[2, 34, -22], [16, 52, -10], [96, 56, 12], [110, 36, 24], [-8, 20, -34], [120, 20, 34]].forEach(([x, h, lean], i) => {
    const spike = add(path(`M${x - 7} 110L${x + lean * .4} ${110 - h}L${x + 7} 110Z`, '#7fd4ff') + path(`M${x} 110L${x + lean * .4} ${110 - h}L${x + 7} 110Z`, '#e6fbff'), null), at = .19 + (i % 3) * .03;
    spike.style.transformOrigin = `${x}px 110px`;
    play(spike, [[0, { transform: 'scale(1,0)' }], [at, { transform: 'scale(1,0)' }], [at + .05, { transform: 'scale(1,1.2)' }], [at + .09, { transform: 'scale(1)' }], [.76, { transform: 'scale(1)', opacity: 1 }], [.84, { transform: 'scale(1.6,0)', opacity: 0 }], [1, { opacity: 0 }]]);
  });
  shock(s, null, '#a8ecff', .80, 56, 52, 70, 64);
  shock(s, null, '#fff', .84, 56, 106, 70, 16);
  burst(s, null, .80, 52, 50, [[-46, -30], [-20, -52], [30, -46], [52, -10], [40, 30], [-48, 20]], (x, y, i) => star(x, y, i % 2 ? 4 : 6.5, i % 3 ? '#fff' : '#59b7ff'));
}

// turns to night while its own constellation is drawn, then goes nova
function cosmic(s) {
  const { bird, base, play, add } = s;
  play(bird, [[0, NONE], [.16, { filter: 'brightness(.35) saturate(1.5)', opacity: 1 }], [.32, { filter: 'brightness(.3) saturate(1.5)', opacity: .35 }], [.68, { filter: 'brightness(.3) saturate(1.5)', opacity: .35, transform: 'none' }],
    [.74, { filter: 'brightness(4) saturate(.4)', opacity: 1, transform: 'scale(1.08)' }], [.92, NONE], [1, { opacity: 1 }]]);
  bird.style.transformOrigin = '56px 55px';
  const d = `M${SKULL.map(v => v.join(' ')).join('L')}Z`;
  [['#59d9ff', 4.5, .45], ['#fff', 1.6, 1]].forEach(([color, width, alpha]) => {
    const line = add(stroke(d, color, width, 'pathLength="1" stroke-dasharray="1 1"'), null);
    play(line, [[0, { strokeDashoffset: 1, opacity: 0 }], [.18, { strokeDashoffset: 1, opacity: 0 }], [.19, { opacity: alpha }], [.60, { strokeDashoffset: 0, opacity: alpha }], [.74, { opacity: alpha }], [.84, { opacity: 0 }], [1, { opacity: 0 }]]);
  });
  SKULL.forEach(([x, y], i) => {
    const dot = add(star(x, y, i % 3 ? 5 : 7.5, i % 3 ? '#fff' : '#ffe36b'), null), at = .18 + i * .037;
    dot.style.transformOrigin = `${x}px ${y}px`;
    play(dot, [[0, { transform: 'scale(0)' }], [at, { transform: 'scale(0)' }], [at + .03, { transform: 'scale(1.7) rotate(45deg)' }], [at + .08, { transform: 'scale(1)' }], [.74, { transform: 'scale(1.5)' }], [.86, { transform: 'scale(0)' }], [1, { transform: 'scale(0)' }]]);
  });
  const planet = '<circle r="6" fill="#ffc53d"/><ellipse rx="11" ry="3" fill="none" stroke="#c7baff" stroke-width="1.6" transform="rotate(-18)"/>';
  const behind = add(planet, bird), front = add(planet, null);
  burst(s, null, .74, 56, 52, [[-76, -46], [-38, -76], [32, -80], [78, -42], [82, 30], [-80, 34], [0, -90], [50, 60], [-52, 58]], (x, y, i) => star(x, y, i % 2 ? 5 : 10, i % 3 ? '#c7baff' : '#59d9ff'));
  dusk(s, '#0d0824', .08, .96);
  rays(s, '#8a3fb0', .73, 1);
  [[110, -14, .24], [128, 22, .38], [86, -30, .50], [132, 0, .60]].forEach(([x, y, at]) => {
    const m = add(`<path d="M${x} ${y}l22-13" stroke="#c7baff" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3.4" fill="#fff"/>`, bird);
    play(m, [[0, { transform: 'none', opacity: 0 }], [at, { transform: 'none', opacity: 0 }], [at + .01, { opacity: 1 }], [at + .14, { transform: 'translate(-150px,90px)', opacity: 0 }], [1, { opacity: 0 }]]);
  });
  boom(s, .73, '#fff', 9);
  shock(s, null, '#59d9ff', .78, 56, 52, 78, 70);
  shock(s, null, '#c7baff', .72, 56, 52, 60, 54);
  return p => {
    const a = p * 11, x = 56 + 58 * Math.cos(a), y = 50 + 16 * Math.sin(a) + 12 * Math.cos(a), on = ramp(p, .16, .24, .66, .74);
    for (const [el, near] of [[behind, false], [front, true]]) {
      el.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`);
      el.style.opacity = (Math.sin(a) > 0) === near ? on : 0;
    }
  };
}

// runs like hot wax into a pool, then a column of molten gold throws it back up, crowned
function gilded(s) {
  const { bird, base, play, add, inner, rnd } = s;
  play(bird, [[0, { opacity: 1, filter: 'none' }], [.14, { filter: 'brightness(1.7) saturate(1.2)' }], [.159, { opacity: 1 }], [.16, { opacity: 0 }], [.839, { opacity: 0 }], [.84, { opacity: 1, filter: 'brightness(2.6)' }], [.94, { filter: 'none' }], [1, { opacity: 1 }]]);
  // narrow upright strips, each sliding down at its own speed
  const edges = [-16, 16, 24, 32, 40, 47, 54, 61, 68, 75, 82, 90, 136];
  const ground = add(`<clipPath id="gr${s.n}"><rect x="-40" y="-60" width="200" height="152"/></clipPath>`, base);
  const held = add('', base);
  held.setAttribute('clip-path', `url(#gr${s.n})`);
  const strips = cut(s, edges.slice(1).map((x, i) => [[edges[i], -24], [x, -24], [x, 93], [edges[i], 93]]), base);
  strips.forEach(({ g }, i) => {
    held.append(g);
    const start = .18 + rnd() * .12, back = .56 + Math.abs(i - 5.5) * .012;
    play(g, [[0, { opacity: 0, transform: 'none' }], [.159, { opacity: 0 }], [.16, { opacity: 1 }], [start, { transform: 'none', easing: 'cubic-bezier(.55,0,.9,.55)' }], [start + .24, { transform: 'translateY(104px) scaleY(1.25)' }],
      [back, { transform: 'translateY(104px) scaleY(1.4)', easing: 'cubic-bezier(.15,.85,.3,1)' }], [back + .13, { transform: 'translateY(-16px) scaleY(1.12)', easing: 'ease-in-out' }], [back + .19, { transform: 'none' }], [.839, { opacity: 1 }], [.84, { opacity: 0 }], [1, { opacity: 0 }]]);
  });
  ground.style.display = '';
  const pool = add('<path fill="#b97700"/><path fill="#ffc53d"/><path fill="#fff6b0"/>', null);
  const drips = add('<path fill="#ffc53d"/><path fill="#ffc53d"/><path fill="#e9a81c"/><path fill="#ffc53d"/>', null);
  const column = add('<path fill="#e9a81c"/><path fill="#ffc53d"/><path fill="#fff6b0"/>', held);
  const crown = add(path('M30 2L34-22 44-8 55-28 66-8 76-22 80 2Z', '#ffc53d', 'stroke="#7a4a00" stroke-width="2.5" stroke-linejoin="round"') + path('M30 2H80V10H30Z', '#b97700')
    + '<circle cx="55" cy="-28" r="4" fill="#ff5a45"/><circle cx="34" cy="-22" r="3" fill="#59b7ff"/><circle cx="76" cy="-22" r="3" fill="#59b7ff"/>', null);
  crown.style.transformOrigin = '55px 0px';
  play(crown, [[0, { transform: 'translateY(-90px) scale(1.2)', opacity: 0 }], [.80, { transform: 'translateY(-90px) scale(1.2)', opacity: 0 }], [.81, { opacity: 1, easing: 'cubic-bezier(.6,0,1,.6)' }], [.88, { transform: 'translateY(6px) scale(1.15,.8)' }],
    [.91, { transform: 'translateY(-8px) rotate(-9deg)' }], [.94, { transform: 'translateY(2px) rotate(3deg)', opacity: 1 }], [.99, { transform: 'translateY(-26px) scale(.6)', opacity: 0 }], [1, { opacity: 0 }]]);
  dusk(s, '#4a2a00', .10, .97);
  rays(s, '#ffc53d', .76, 1);
  boom(s, .72, '#fff6b0', 7, 56, 80);
  boom(s, .88, '#fff', 8, 56, 30);
  burst(s, null, .74, 56, 60, [[-74, -10], [-60, -46], [-28, -72], [20, -78], [58, -54], [76, -16], [-70, 30], [72, 32], [-42, -30], [44, -28]], (x, y, i) => `<ellipse cx="${x}" cy="${y}" rx="${i % 2 ? 4 : 6}" ry="6" fill="#ffc53d" stroke="#8a5a00" stroke-width="1.6"/>`);
  shock(s, base, '#ffe27a', .72, 56, 106, 78, 18);
  shock(s, null, '#fff', .88, 56, 55, 70, 64);
  return (p, sec) => {
    const full = ramp(p, .22, .46, .64, .82), w = 14 + 24 * Math.min(1, full * 1.4);
    [[w, 20, 0], [w * .84, 15, 1.6], [w * .42, 8, 3]].forEach(([half, h, off], i) => {
      const wave = a => h * full * (.7 + .3 * Math.sin(sec * 10 + a + off));
      pool.children[i].setAttribute('d', full < .03 ? '' : `M${f1(56 - half)} 93C${f1(56 - half * .7)} ${f1(91 - wave(0))} ${f1(56 - half * .25)} ${f1(91 - wave(2))} 56 ${f1(91 - wave(4) * .8)}C${f1(56 + half * .3)} ${f1(91 - wave(1))} ${f1(56 + half * .7)} ${f1(91 - wave(3))} ${f1(56 + half)} 93Z`);
    });
    [[25, 30, .34], [87, 24, .42], [40, 16, .50], [72, 19, .38]].forEach(([x, len, from], i) => {
      const l = len * ramp(p, from, from + .18, .66, .78), r = 4 - i * .3;
      drips.children[i].setAttribute('d', l < 2 ? '' : `M${x - r * .6} 91Q${x - r * .3} ${f1(91 + l * .5)} ${x - r} ${f1(91 + l)}A${r} ${r} 0 1 0 ${x + r} ${f1(91 + l)}Q${x + r * .3} ${f1(91 + l * .5)} ${x + r * .6} 91Z`);
    });
    const up = ramp(p, .52, .62, .74, .86);
    [[26, 118], [17, 104], [7, 86]].forEach(([half, h], i) => {
      const top = 91 - h * up, k = half * (.85 + .15 * Math.sin(sec * 16 + i * 2));
      column.children[i].setAttribute('d', up < .03 ? '' : `M${f1(56 - k)} 93C${f1(56 - k * .4)} ${f1(91 - h * up * .45)} ${f1(56 - k * 1.3)} ${f1(top + 16)} 56 ${f1(top)}C${f1(56 + k * 1.3)} ${f1(top + 16)} ${f1(56 + k * .4)} ${f1(91 - h * up * .45)} ${f1(56 + k)} 93Z`);
    });
  };
}

// rears back and slams down while two blades clash behind
function warlord(s) {
  const { bird, base, play, add } = s;
  bird.style.transformOrigin = '68px 90px';
  play(bird, [[0, NONE], [.18, { transform: 'rotate(24deg) translateY(-12px) scale(1.05)' }], [.27, { transform: 'rotate(30deg) translateY(-16px) scale(1.08)', easing: 'cubic-bezier(.8,0,1,.4)' }], [.34, { transform: 'rotate(-20deg) scale(1.16,.88)', filter: 'brightness(1.5)' }],
    [.42, { transform: 'rotate(-8deg) scale(1.02,.98)' }], [.70, { transform: 'rotate(-9deg)', filter: 'none' }], [.86, NONE], [1, NONE]]);
  const blade = path('M-3 0L-4-58 0-68 4-58 3 0Z', '#e9e8f8', 'stroke="#242149" stroke-width="2"') + stroke('M0-6V-56', '#8f88c9', 1.6)
    + path('M-11 0H11V5H-11Z', '#ffad1f', 'stroke="#242149" stroke-width="1.5"') + path('M-3 5H3V16H-3Z', '#d84232') + '<circle cy="19" r="4" fill="#ffad1f" stroke="#242149" stroke-width="1.5"/>';
  [[18, 1], [94, -1]].forEach(([x, side]) => {
    const g = add(`<g transform="translate(${x} 76) scale(1.25)"><g>${blade}</g></g>`, bird), sword = g.firstElementChild.firstElementChild;
    play(sword, [[0, { transform: `rotate(${-70 * side}deg) scale(0)`, opacity: 0 }], [.12, { transform: `rotate(${-70 * side}deg) scale(1.1)`, opacity: 1, easing: 'cubic-bezier(.8,0,1,.5)' }], [.34, { transform: `rotate(${40 * side}deg) scale(1.15)` }],
      [.40, { transform: `rotate(${32 * side}deg) scale(1.15)` }], [.72, { transform: `rotate(${34 * side}deg) scale(1.15)`, opacity: 1 }], [.88, { transform: `rotate(${-50 * side}deg) scale(.4)`, opacity: 0 }], [1, { opacity: 0 }]]);
  });
  burst(s, null, .34, 56, 22, [[-30, -18], [-16, -28], [0, -32], [18, -28], [32, -16], [-34, 6], [34, 6]], (x, y, i) => star(x, y, i % 2 ? 4 : 7, i % 2 ? '#fff6b0' : '#ffad1f'));
  const cracks = add(stroke('M44 108L28 114 22 111 6 119M62 108L60 116 68 121M78 108L92 113 98 110 116 117', '#d84232', 2.8, 'pathLength="1" stroke-dasharray="1 1"'), null);
  play(cracks.firstElementChild, [[0, { strokeDashoffset: 1, opacity: 0 }], [.339, { opacity: 0 }], [.34, { strokeDashoffset: 1, opacity: 1 }], [.44, { strokeDashoffset: 0 }], [.74, { opacity: 1 }], [.9, { opacity: 0 }], [1, { opacity: 0 }]]);
  burst(s, null, .34, 56, 104, [[-52, -6], [-36, -16], [38, -16], [54, -6]], (x, y, i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 5 : 8}" fill="#c9c4e8"/>`);
  dusk(s, '#5c0d0d', .04, .92);
  rays(s, '#ff5a45', .34, .80, 70);
  boom(s, .34, '#fff0c2', 10, 56, 90);
  [['M8-34L22 8 12 10 30 48 20 50 34 88', .16], ['M108-30L92 12 104 14 84 50 94 52 74 90', .24], ['M60-40L50-6 62-4 46 30', .34]].forEach(([d, at]) => {
    const bolt = add(stroke(d, '#ffad1f', 7) + stroke(d, '#fff', 2.5), s.inner.children[1]);
    play(bolt, [[0, { opacity: 0 }], [at, { opacity: 0 }], [at + .005, { opacity: 1 }], [at + .04, { opacity: .15 }], [at + .06, { opacity: 1 }], [at + .11, { opacity: 0 }], [1, { opacity: 0 }]]);
  });
  burst(s, null, .34, 56, 106, [[-70, -40], [-48, -58], [-24, -34], [28, -38], [52, -56], [72, -36]], (x, y, i) => path(`M${x - 7} ${y}l5-7 8 2 2 8-9 4Z`, i % 2 ? '#242149' : '#8f88c9'));
  shock(s, null, '#ff5a45', .34, 56, 106, 82, 20);
  shock(s, null, '#ffad1f', .40, 56, 106, 68, 16);
  shock(s, null, '#fff', .46, 56, 106, 58, 13);
}

// its spirit climbs out, circles the body and dives back in
function revenant(s) {
  const { bird, base, play, add, inner } = s;
  const soul = bird.cloneNode(true), holder = group();
  holder.append(soul);
  inner.insertBefore(holder, null);
  soul.style.transformOrigin = '56px 55px';
  play(bird, [[0, { opacity: 1, filter: 'none' }], [.16, { opacity: .3, filter: 'brightness(.6) saturate(0)' }], [.68, { opacity: .3, filter: 'brightness(.6) saturate(0)' }], [.74, { opacity: 1, filter: 'brightness(2.4) saturate(1.6)' }], [.90, { filter: 'none' }], [1, { opacity: 1 }]]);
  const ghost = 'sepia(1) saturate(5) hue-rotate(215deg) brightness(1.15) drop-shadow(0 0 4px #9c86ff)';
  play(soul, [[0, { opacity: 0, transform: 'none', filter: ghost }], [.14, { opacity: 0, transform: 'none' }], [.30, { opacity: .9, transform: move(-6, -24, 1.2, -12) }], [.44, { transform: move(26, -34, 1.35, 14) }], [.56, { transform: move(-20, -38, 1.45, -14) }],
    [.64, { opacity: .85, transform: move(0, -40, 1.6, 0), easing: 'cubic-bezier(.8,0,1,.5)' }], [.73, { opacity: .9, transform: move(0, 0, .96, 0) }], [.76, { opacity: 0 }], [1, { opacity: 0, filter: ghost }]], 'ease-in-out');
  const flame = 'M0-9C2-4 6-2 6 2A6 6 0 01-6 2C-6-2-2-3-2-5-1-3 0-2 0-1-1-5-1-7 0-9Z';
  const wisp = i => add(`${path(flame, i % 2 ? '#9c86ff' : '#c7baff')}<circle r="2" cy="2" fill="#fff"/>`, null);
  const wisps = [0, 1, 2, 3, 4].map(wisp);
  const mist = add([0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${14 + i * 17}" cy="${108 + (i % 2) * 4}" rx="17" ry="${7 + (i % 3)}" fill="${i % 2 ? '#9c86ff' : '#c7baff'}" opacity=".55"/>`).join(''), null);
  dusk(s, '#160d33', .04, .96);
  rays(s, '#6a4cf0', .73, 1, 70);
  boom(s, .73, '#d9ccff', 9);
  const pillar = add(path('M26 108C34 60 30 10 44-46Q56-20 68-46C82 10 78 60 86 108Z', '#9c86ff', 'opacity=".8"') + path('M42 108C48 60 46 20 56-30C66 20 64 60 70 108Z', '#fff', 'opacity=".85"'), s.inner.children[1]);
  pillar.style.transformOrigin = '56px 108px';
  play(pillar, [[0, { transform: 'scale(0,0)', opacity: 0 }], [.72, { transform: 'scale(.3,0)', opacity: 0 }], [.76, { transform: 'scale(1.15,1.1)', opacity: 1 }], [.92, { transform: 'scale(.1,1.25)', opacity: 0 }], [1, { opacity: 0 }]]);
  burst(s, null, .74, 56, 60, [[-70, -20], [-52, -52], [-14, -70], [30, -68], [62, -44], [74, -4], [-66, 30], [66, 34]], (x, y, i) => path(`M${x - 7} ${y - 2}a3 3 0 113-3l8 5a3 3 0 113 4 3 3 0 11-4 1l-8-5a3 3 0 11-2-2Z`, '#f0e2b8', 'stroke="#242149" stroke-width="1"'));
  shock(s, base, '#9c86ff', .74, 56, 55, 72, 66);
  burst(s, null, .74, 56, 55, [[-46, -28], [-18, -50], [26, -48], [50, -18], [-52, 14], [48, 20]], (x, y, i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.4 : 3.6}" fill="#c7baff"/>`);
  return (p, sec) => {
    const on = ramp(p, .14, .26, .64, .73), pull = 1 - ramp(p, .62, .73, 1, 1);
    wisps.forEach((w, i) => {
      const a = sec * 4 + i * 1.257, r = 20 + 40 * pull;
      w.setAttribute('transform', `translate(${f1(56 + r * Math.cos(a))} ${f1(56 + r * .5 * Math.sin(a) - 12 * on + 6 * Math.sin(a * 2))}) scale(${f1(on * (.8 + .25 * Math.sin(a)) * 1.2)})`);
    });
    [...mist.children].forEach((m, i) => m.setAttribute('transform', `translate(${f1(Math.sin(sec * 2 + i) * 7)} ${f1((1 - ramp(p, .06, .3, .74, .94)) * 16)})`));
    mist.style.opacity = ramp(p, .06, .3, .74, .94);
  };
}

// slides apart in layers to show its gears, then clanks shut
function engine(s) {
  const { bird, base, play, add } = s;
  const cuts = [-24, 24, 40, 55, 72, 93];
  const slices = cut(s, cuts.slice(1).map((y, i) => [[-16, cuts[i]], [136, cuts[i]], [136, y], [-16, y]]), base);
  slices.forEach(({ g }, i) => {
    const out = (i % 2 ? 1 : -1) * (38 + (i % 3) * 8), lock = .68 + i * .03;
    play(g, [[0, { opacity: 0, transform: 'none' }], [.139, { opacity: 0 }], [.14, { opacity: 1, transform: 'none' }], [.20 + i * .015, { transform: 'translateX(0)' }], [.30 + i * .015, { transform: `translateX(${out}px)` }],
      [lock - .07, { transform: `translateX(${out * 1.08}px)`, easing: 'cubic-bezier(.8,0,1,.6)' }], [lock, { transform: `translateX(${-out * .08}px)` }], [lock + .03, { transform: 'none' }], [.879, { opacity: 1 }], [.88, { opacity: 0 }], [1, { opacity: 0 }]]);
  });
  play(bird, [[0, { opacity: 1, filter: 'none' }], [.139, { opacity: 1 }], [.14, { opacity: 0 }], [.879, { opacity: 0 }], [.88, { opacity: 1, filter: 'brightness(2.2)' }], [.96, { filter: 'none' }], [1, { opacity: 1 }]]);
  const wheel = (r, teeth, fill) => {
    let d = '';
    for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * Math.PI * 2, k = i % 4 < 2 ? r : r * .78; d += `${i ? 'L' : 'M'}${f1(Math.cos(a) * k)} ${f1(Math.sin(a) * k)}`; }
    return path(d + 'Z', fill, 'stroke="#242149" stroke-width="2" stroke-linejoin="round"') + `<circle r="${r * .34}" fill="#242149"/><circle r="${r * .13}" fill="#ff5a45"/>`;
  };
  const works = [[56, 36, 16, 9, '#ffad1f', 1], [70, 62, 20, 11, '#6a4cf0', -.8], [44, 74, 13, 8, '#8f88c9', 1.3]].map(([x, y, r, teeth, fill, speed]) => {
    const g = add(`<g>${wheel(r, teeth, fill)}</g>`, slices[0].g);
    play(g, [[0, { opacity: 0 }], [.16, { opacity: 0 }], [.24, { opacity: 1 }], [.72, { opacity: 1 }], [.80, { opacity: 0 }], [1, { opacity: 0 }]]);
    return { g, x, y, speed };
  });
  const scan = add('<rect x="0" y="-2" width="112" height="4" rx="2" fill="#ff5a45"/><rect x="0" y="-9" width="112" height="18" fill="#ff5a45" opacity=".2"/>', null);
  play(scan, [[0, { transform: 'translateY(0)', opacity: 1 }], [.14, { transform: 'translateY(92px)', opacity: 1 }], [.15, { opacity: 0 }], [1, { opacity: 0 }]]);
  burst(s, null, .84, 56, 56, [[-48, -22], [-30, -46], [30, -44], [52, -16], [-52, 18], [50, 24]], (x, y) => `<rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="#ffad1f"/>`);
  dusk(s, '#0e1030', .10, .98);
  rays(s, '#ffad1f', .86, 1);
  [.72, .75, .78, .81].forEach(at => s.jolts.push([at, 3.5]));
  boom(s, .86, '#fff0c2', 9);
  ['M8 20L24 30 18 38 40 44 34 52 52 58', 'M108 34L90 42 98 50 76 58 84 66 64 72', 'M20 84L34 74 30 68 50 64'].forEach((d, i) => {
    const arc = add(stroke(d, '#59d9ff', 5, 'opacity=".7"') + stroke(d, '#fff', 2), null), flicker = [[0, { opacity: 0 }]];
    for (let k = 0; k < 4; k++) { const t = .34 + k * .085 + i * .022; flicker.push([t, { opacity: 0 }], [t + .004, { opacity: 1 }], [t + .035, { opacity: 0 }]); }
    play(arc, [...flicker, [1, { opacity: 0 }]]);
  });
  [[-6, 60, .30], [118, 40, .34], [-2, 30, .70], [114, 72, .72]].forEach(([x, y, at]) => {
    const puff = add([[0, 0, 9], [9, -5, 7], [-8, -4, 6]].map(([a, b, r]) => `<circle cx="${x + a}" cy="${y + b}" r="${r}" fill="#c9c4e8"/>`).join(''), null);
    puff.style.transformOrigin = `${x}px ${y}px`;
    play(puff, [[0, { transform: 'scale(0)', opacity: 0 }], [at, { transform: 'scale(.2)', opacity: 0 }], [at + .01, { opacity: .9 }], [at + .22, { transform: `translate(${x < 56 ? -18 : 18}px,-22px) scale(1.5)`, opacity: 0 }], [1, { opacity: 0 }]]);
  });
  shock(s, null, '#ffad1f', .86, 56, 55, 74, 68);
  shock(s, null, '#1f9d57', .90, 56, 55, 60, 54);
  return (p, sec) => works.forEach(w => w.g.setAttribute('transform', `translate(${w.x} ${w.y})`) || w.g.firstElementChild.setAttribute('transform', `rotate(${f1(sec * 200 * w.speed % 360)})`));
}

// plates of gold armor fly in and lock on, gleam, then burst off
function onyx(s) {
  const { bird, play, add } = s;
  play(bird, [[0, NONE], [.14, { filter: 'brightness(.6)' }], [.72, { filter: 'brightness(.6)' }], [.80, { filter: 'brightness(1.8)' }], [.94, NONE], [1, NONE]]);
  const plates = [
    ['M43 5L61 20Q78 24 85 40L72 42Q66 30 55 28L45 18Z', -50, -40, -70], ['M39 29L55 36 50 47 33 44Z', -62, -6, 80], ['M12 51L31 45 38 60 25 70 13 63Z', -48, 34, -90],
    ['M63 44L86 50 85 62 61 56Z', 58, -22, 75], ['M55 60L85 66 82 77 53 73Z', 62, 12, -65], ['M38 77H81L79 91H34Z', 6, 44, 30]];
  plates.forEach(([d, x, y, turn], i) => {
    const plate = add(path(d, '#ffad1f', 'stroke="#7a4a00" stroke-width="2" stroke-linejoin="round"') + `<clipPath id="pl${s.n}-${i}"><path d="${d}"/></clipPath><g clip-path="url(#pl${s.n}-${i})"><g transform="rotate(25 56 50)"><rect x="-40" y="-30" width="14" height="170" fill="#fff6b0"/></g></g>`, null);
    const b = plate.querySelector('path').getAttribute('d').match(/[\d.]+/g);
    plate.style.transformOrigin = `${b[0]}px ${b[1]}px`;
    const lock = .22 + i * .045;
    s.jolts.push([lock, 3.5]);
    play(plate, [[0, { transform: move(x * 1.6, y * 1.6, 2.4, turn * 2), opacity: 0 }], [lock - .16, { transform: move(x * 1.6, y * 1.6, 2.4, turn * 2), opacity: 0 }], [lock - .13, { opacity: 1, easing: 'cubic-bezier(.7,0,1,.6)' }], [lock, { transform: 'none', filter: 'brightness(2.2)' }], [lock + .07, { filter: 'none' }],
      [.74, { transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }], [.90, { transform: move(x * .8, y * .8, .6, -turn), opacity: 0 }], [1, { opacity: 0 }]]);
    play(plate.querySelector('rect'), [[0, { transform: 'translateX(0)' }], [.52, { transform: 'translateX(0)' }], [.68, { transform: 'translateX(160px)' }], [1, { transform: 'translateX(160px)' }]]);
    const [sx, sy] = [Number(b[0]), Number(b[1])], flash = add(star(sx, sy, 8, '#fff'), null);
    flash.style.transformOrigin = `${sx}px ${sy}px`;
    play(flash, [[0, { transform: 'scale(0)' }], [lock, { transform: 'scale(0)' }], [lock + .02, { transform: 'scale(1.3)' }], [lock + .1, { transform: 'scale(0) rotate(60deg)' }], [1, { transform: 'scale(0)' }]]);
  });
  dusk(s, '#0a0920', .02, .96);
  rays(s, '#ffad1f', .50, .90);
  [[0, 40, -26], [14, 58, -14], [98, 62, 14], [112, 44, 28], [-12, 24, -40], [124, 26, 40]].forEach(([x, h, lean], i) => {
    const rock = add(path(`M${x - 8} 110L${x + lean * .4} ${110 - h}L${x + 8} 110Z`, '#242149') + path(`M${x} 110L${x + lean * .4} ${110 - h}L${x + 8} 110Z`, '#4a31bd') + stroke(`M${x} 108L${x + lean * .4} ${112 - h}`, '#ffad1f', 2), null), at = .50 + (i % 3) * .025;
    rock.style.transformOrigin = `${x}px 110px`;
    play(rock, [[0, { transform: 'scale(1,0)' }], [at, { transform: 'scale(1,0)' }], [at + .05, { transform: 'scale(1,1.2)' }], [at + .09, { transform: 'scale(1)' }], [.76, { transform: 'scale(1)', opacity: 1 }], [.86, { transform: 'scale(1.5,0)', opacity: 0 }], [1, { opacity: 0 }]]);
  });
  boom(s, .50, '#fff0c2', 8);
  boom(s, .74, '#ffd66b', 9);
  shock(s, null, '#ffad1f', .74, 56, 55, 74, 68);
  shock(s, null, '#fff', .78, 56, 106, 70, 16);
}

// how long each lasts, and the act itself
const ACTS = { phoenix: [3200, phoenix, .2, .96], crystal: [3200, crystal], cosmic: [3600, cosmic], gilded: [3800, gilded], warlord: [3000, warlord], revenant: [3400, revenant], engine: [3400, engine], onyx: [3400, onyx] };

export function stop(host) {
  for (const [svg, act] of live) if (!host || host.contains(svg)) act.end();
}

// `host` holds a coach; nothing happens for a coach with no act
export function perform(host) {
  const svg = host?.querySelector('svg.mascot');
  const act = svg && ACTS[svg.dataset.skin];
  if (!act || still.matches || live.has(svg)) return;
  const inner = svg.querySelector('.m-body > g');
  const base = inner && [...inner.children].find(e => (e.getAttribute('d') || '').startsWith('M32 90'));
  if (!base) return;
  const [length, build, from = 0, to = 1] = act;
  const before = svg.innerHTML, overflow = svg.style.overflow, anims = [];
  let seed = 7;
  const bird = group();
  [...inner.children].filter(e => e !== base && e.tagName !== 'defs').forEach(e => bird.append(e));
  inner.insertBefore(bird, base);
  const s = {
    svg, inner, base, bird, n: ++made, jolts: [],
    rnd: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    play: (el, frames, easing = 'linear') => anims.push(el.animate(frames.map(([offset, f]) => ({ offset, easing, ...f })), { duration: length, fill: 'both' })),
    add: (html, at) => { const g = group(html); inner.insertBefore(g, at); return g; },
  };
  const frame = build(s);
  if (s.jolts.length) {
    const shake = [[0, { transform: 'none' }]];
    for (const [at, power] of s.jolts.sort((a, b) => a[0] - b[0])) {
      [[0, 0, 0], [.012, -power, power * .6], [.026, power * .8, -power * .4], [.042, -power * .4, power * .2], [.058, 0, 0]].forEach(([t, x, y]) => {
        const when = at + t;
        if (when > shake[shake.length - 1][0] && when < 1) shake.push([when, { transform: `translate(${x}px,${y}px)` }]);
      });
    }
    shake.push([1, { transform: 'none' }]);
    s.play(svg, shake);
  }
  svg.style.overflow = 'visible';
  anims.forEach(a => (a.currentTime = from * length));
  let request = 0;
  const end = () => {
    cancelAnimationFrame(request);
    live.delete(svg);
    anims.forEach(a => a.cancel());
    svg.innerHTML = before; svg.style.overflow = overflow;
  };
  const tick = () => {
    const now = Number(anims[0].currentTime), p = now / length;
    if (p >= to || !svg.isConnected) return end();
    frame?.(p, performance.now() / 1000);
    request = requestAnimationFrame(tick);
  };
  live.set(svg, { end });
  tick();
}

// on a screen where the coach is the main thing: once on arriving, then now and then
export function linger(host, every = 30000) {
  let last = 0;
  setInterval(() => {
    const seen = !document.hidden && host.getClientRects().length > 0;
    if (!seen) { last = 0; stop(host); return; }
    if (!last) { last = Date.now() - every + 900; return; }
    if (Date.now() - last >= every) { last = Date.now(); perform(host); }
  }, 500);
}
