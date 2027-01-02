// Living move trails for the shard collections: each is a little scene painted on a canvas that lies under the
// pieces. A painter gets the path and returns draw(t), t in seconds of the scene at normal speed.

const clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
const disc = (g, x, y, r, col) => { if (r <= 0) return; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function path(points) {
  const legs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = legs.reduce((a, b) => a + b, 0);
  const at = d => {
    let i = 0;
    d = Math.max(0, Math.min(total, d));
    while (d > legs[i] && i < legs.length - 1) d -= legs[i++];
    const a = points[i], b = points[i + 1], f = legs[i] ? d / legs[i] : 0, dx = (b[0] - a[0]) / legs[i], dy = (b[1] - a[1]) / legs[i];
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx, dy };
  };
  return { total, at, points };
}

// one serpent that chases the piece, strikes, and melts into puddles
function venom(g, { total, at, points }, u) {
  const DARK = '#2c1840', GREEN = '#8fdc4a', MID = '#4e9e2c', PALE = '#d9ffb0';
  const STOP = total - u * .62;                 // the head halts just short of the piece and strikes
  const drops = [...Array(16)].map((_, i) => ({ a: i * 2.4, v: .45 + (i * 37 % 10) / 14, r: .045 + (i % 3) * .022 }));
  const pools = [...Array(Math.max(3, Math.round(total / u * 1.6)))].map((_, i, all) => ({ d: STOP * (i + .5) / all.length, r: .13 + (i * 7 % 5) / 45, side: (i % 2 ? 1 : -1) * .07 }));
  return function draw(t) {
    const melt = ease(clamp((t - .74) / .3));
    // puddles left behind: spread, bubble, dry up
    if (t > .6) for (const p of pools) {
      const q = at(p.d), born = clamp((t - .68 - p.d / total * .14) / .18), dry = clamp((t - 1.15) / .35), r = u * p.r * born * (1 - dry);
      const x = q.x - q.dy * p.side * u, y = q.y + q.dx * p.side * u;
      g.save(); g.translate(x, y); g.rotate(Math.atan2(q.dy, q.dx)); g.scale(1.45, 1); disc(g, 0, 0, r * 1.2, DARK); disc(g, 0, 0, r, GREEN); g.restore();
      const b = (t * 2.6 + p.d / u) % 1; if (born && dry < 1) { g.strokeStyle = MID; g.lineWidth = u * .025; g.beginPath(); g.arc(x, y - b * u * .22, u * .055 * b * (1 - dry), 0, 7); g.stroke(); }
    }
    const head = STOP * ease(clamp((t - .08) / .46)), len = Math.min(total, u * 2.7);
    // wind-up: a splash where it bursts out
    if (t < .3) { const k = t / .3, o = points[0]; g.strokeStyle = GREEN; g.lineWidth = u * .09 * (1 - k); g.beginPath(); g.arc(o[0], o[1], u * (.15 + .45 * k), 0, 7); g.stroke(); }
    // body: overlapping discs from tail to head, swaying as it travels
    if (melt < 1) {
      const seg = [];
      for (let s = len; s >= 0; s -= u * .055) {
        const d = head - s; if (d < 0) continue;
        const q = at(d), k = 1 - s / len, wave = Math.sin(d / u * 5.2 - t * 9) * u * .17 * Math.min(1, s / u * 1.4);
        seg.push({ x: q.x - q.dy * wave, y: q.y + q.dx * wave, r: u * (.055 + .12 * Math.pow(k, .6)) * (1 - melt), d });
      }
      for (const s of seg) disc(g, s.x, s.y, s.r + u * .045 * (1 - melt), DARK);
      for (const s of seg) disc(g, s.x, s.y, s.r, GREEN);
      seg.forEach((s, i) => { if (i % 5 === 0) disc(g, s.x, s.y, s.r * .45, MID); });
      // head: rears back, then lunges with the jaws open
      if (head > u * .1) {
        const q = at(head), back = Math.sin(clamp((t - .52) / .08) * Math.PI) * .18, lunge = Math.sin(clamp((t - .6) / .16) * Math.PI) * .3;
        const open = clamp((t - .56) / .08) * (1 - clamp((t - .72) / .1)), s = (1 - melt) * (1 + lunge * .7);
        g.save(); g.translate(q.x + q.dx * u * (lunge - back), q.y + q.dy * u * (lunge - back)); g.rotate(Math.atan2(q.dy, q.dx)); g.scale(s * u, s * u);
        const jaw = side => { g.save(); g.rotate(side * open * .62); g.beginPath(); g.moveTo(-.14, 0); g.quadraticCurveTo(-.06, side * .3, .2, side * .17); g.quadraticCurveTo(.38, side * .06, .38, 0); g.closePath();
          g.fillStyle = GREEN; g.strokeStyle = DARK; g.lineWidth = .05; g.fill(); g.stroke();
          if (open > .1) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(.2, 0); g.lineTo(.25, -side * .11); g.lineTo(.3, 0); g.fill(); }
          disc(g, .08, side * .13, .058, PALE); disc(g, .095, side * .13, .026, DARK); g.restore(); };
        jaw(-1); jaw(1);
        if (!open && Math.floor(t * 14) % 2) { g.strokeStyle = '#ff5a7a'; g.lineWidth = .032; g.beginPath(); g.moveTo(.36, 0); g.lineTo(.5, 0); g.lineTo(.58, -.07); g.moveTo(.5, 0); g.lineTo(.58, .07); g.stroke(); }
        g.restore();
      }
    }
    // peak: venom sprays from the strike
    const k = (t - .66) / .42;
    if (k > 0 && k < 1) { const q = at(STOP + u * .3);
      for (const d of drops) { const r = u * d.v * 1.25 * (1 - (1 - k) * (1 - k)), x = q.x + Math.cos(d.a) * r, y = q.y + Math.sin(d.a) * r + u * .5 * k * k; disc(g, x, y, u * d.r * (1 - k) * 1.4, DARK); disc(g, x, y, u * d.r * (1 - k), GREEN); }
      g.strokeStyle = PALE; g.lineWidth = u * .12 * (1 - k); g.beginPath(); g.arc(q.x, q.y, u * (.2 + .85 * k), 0, 7); g.stroke(); }
  };
}

const ring = (g, x, y, r, w, col) => { if (r <= 0 || w <= 0) return; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
function shape(g, pts, fill, stroke, w) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); }
}
function star(g, x, y, r, col, turn = 0) {
  shape(g, [...Array(8)].map((_, i) => { const a = turn + i * Math.PI / 4, k = i % 2 ? r * .35 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), col);
}
const back = v => Math.max(0, 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2);   // overshoots, then settles
// evenly spaced stops along the path, ending short of the piece
const stops = (total, u, gap) => { const end = total - u * .55, n = Math.max(2, Math.round(end / (u * gap))); return [...Array(n)].map((_, i) => ({ d: end * (i + .5) / n, k: i / n, i })); };

// ice spikes burst out of the floor one after another, then all shatter
function frost(g, { total, at }, u) {
  const list = stops(total, u, .42);
  return t => {
    for (const s of list) {
      const q = at(s.d), born = clamp((t - .05 - s.k * .38) / .14), broke = clamp((t - .86 - s.k * .1) / .42);
      if (!born) continue;
      const side = (s.i % 2 ? .13 : -.13) * u, x = q.x - q.dy * side, y = q.y + q.dx * side + u * .24, h = u * (.4 + s.k * .38) * back(born), w = u * .17;
      if (!broke) {
        g.fillStyle = 'rgba(190,235,255,.75)';
        g.beginPath(); g.ellipse(x, y, w * 1.5 * born, w * .55 * born, 0, 0, 7); g.fill();
        shape(g, [[x - w, y], [x - w * .35, y - h * .62], [x + w * .1, y - h], [x + w * .55, y - h * .5], [x + w, y]], '#bfe8ff', '#1f4f8c', u * .035);
        shape(g, [[x + w * .1, y - h], [x + w * .55, y - h * .5], [x + w, y], [x + w * .15, y]], '#6fb4ee');
        if (born < 1) ring(g, x, y, u * .45 * born, u * .06 * (1 - born), '#fff');
      } else for (let j = 0; j < 4; j++) {
        const a = j * 1.7 + s.i, px = x + Math.cos(a) * u * .55 * broke, py = y - h * (.2 + j * .22) + u * .9 * broke * broke - u * .25 * broke, r = u * .1 * (1 - broke), turn = broke * 6 + j;
        shape(g, [0, 1, 2].map(v => [px + Math.cos(turn + v * 2.1) * r, py + Math.sin(turn + v * 2.1) * r]), j % 2 ? '#fff' : '#8fccf7', '#1f4f8c', u * .02 * (1 - broke));
      }
    }
  };
}

// a thundercloud races after the piece, striking the ground on its way, with one big bolt at the end
function storm(g, { total, at }, u) {
  const end = total - u * .6, hits = [.12, .42, .72, 1];
  const bolt = (x, y, top, w, seed) => {
    const pts = [...Array(6)].map((_, i) => [x + (i && i < 5 ? ((seed * (i * 37 + 11)) % 10 - 5) / 5 * u * .17 : 0), top + (y - top) * i / 5]);
    for (const [k, col] of [[2.6, '#1d4f9e'], [1.4, '#ffd23f'], [.5, '#fff']]) {
      g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = 'miter'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke();
    }
  };
  return t => {
    const go = ease(clamp((t - .05) / .62)), q = at(end * go), puff = back(clamp(t / .16)) * (1 - clamp((t - 1.02) / .3)), high = u * .72;
    hits.forEach((h, i) => {
      const when = .05 + .62 * h + (i === 3 ? .1 : 0), age = t - when, p = at(end * h), big = i === 3;
      if (age < 0) return;
      const scorch = 1 - clamp((age - .25) / .4);
      g.fillStyle = `rgba(30,28,70,${.45 * scorch})`; g.beginPath(); g.ellipse(p.x, p.y + u * .2, u * (big ? .46 : .24), u * (big ? .17 : .09), 0, 0, 7); g.fill();
      if (age < .13) bolt(p.x, p.y + u * .2, p.y - high + u * .12, u * (big ? .08 : .045), i + 3);
      if (age < .3) { const k = age / .3; ring(g, p.x, p.y + u * .15, u * (big ? .9 : .4) * k, u * .09 * (1 - k), '#ffe27a');
        for (let j = 0; j < (big ? 10 : 5); j++) { const a = j * 2.4 + i; star(g, p.x + Math.cos(a) * u * (big ? .8 : .42) * k, p.y + Math.sin(a) * u * (big ? .55 : .3) * k, u * .09 * (1 - k), '#fff6b0'); } }
    });
    if (puff <= 0) return;
    const bob = Math.sin(t * 13) * u * .035, rain = '#3d8fd1';
    g.strokeStyle = rain; g.lineWidth = u * .03; g.lineCap = 'round';
    for (let j = 0; j < 7; j++) { const f = (t * 3 + j * .37) % 1, x = q.x + (j - 3) * u * .17, y = q.y - high + u * .2 + f * u * .75;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - u * .04, y + u * .11); g.stroke(); }
    const lumps = [[-.42, .06, .2], [-.16, -.1, .28], [.18, -.06, .25], [.43, .08, .17], [0, .1, .24]];
    for (const [dx, dy, r] of lumps) disc(g, q.x + dx * u * puff, q.y - high + dy * u * puff + bob, (r * u + u * .045) * puff, '#1b2247');
    for (const [dx, dy, r] of lumps) disc(g, q.x + dx * u * puff, q.y - high + dy * u * puff + bob, r * u * puff, '#56679f');
    for (const s of [-1, 1]) { disc(g, q.x + s * u * .12 * puff, q.y - high + bob, u * .055 * puff, '#ffd23f');
      g.strokeStyle = '#1b2247'; g.lineWidth = u * .04; g.beginPath(); g.moveTo(q.x + s * u * .22 * puff, q.y - high - u * .11 + bob); g.lineTo(q.x + s * u * .05 * puff, q.y - high - u * .04 + bob); g.stroke(); }
  };
}

// pines spring up where the piece passed, then a gust sways them and takes their leaves
function forest(g, { total, at }, u) {
  const list = stops(total, u, .55);
  return t => {
    const gust = clamp((t - .8) / .3);
    for (const s of list) {
      const q = at(s.d), born = clamp((t - .06 - s.k * .4) / .2), gone = ease(clamp((t - 1.08 - s.k * .1) / .28));
      if (!born) continue;
      const side = (s.i % 2 ? .16 : -.12) * u, x = q.x - q.dy * side, y = q.y + q.dx * side + u * .26, grow = back(born) * (1 - gone), h = u * (.62 + (s.i * 7 % 5) * .06);
      const lean = Math.sin(t * 11 - s.k * 5) * .22 * gust;
      for (let j = 0; j < 5; j++) { const a = j * 1.25, k = clamp(born * 2) * (1 - born); disc(g, x + Math.cos(a) * u * .34 * born, y - Math.abs(Math.sin(a)) * u * .2 * born, u * .06 * k * 2, '#8a5a2b'); }
      g.save(); g.translate(x, y); g.transform(1, 0, -lean, 1, 0, 0); g.scale(grow, grow);
      shape(g, [[-u * .045, 0], [u * .045, 0], [u * .04, -h * .25], [-u * .04, -h * .25]], '#7a4a22');
      [[.16, .27, .52], [.37, .22, .77], [.58, .17, 1]].forEach(([from, w, to]) => {
        shape(g, [[-w * u, -h * from], [0, -h * to], [w * u, -h * from]], '#2f9e55', '#123d27', u * .03);
        shape(g, [[0, -h * to], [w * u, -h * from], [0, -h * from]], '#1f7a42');
      });
      g.restore();
      const fly = clamp((t - .86 - s.k * .12) / .45);
      if (fly && fly < 1) for (let j = 0; j < 3; j++) {
        const px = x + u * fly * (.5 + j * .3), py = y - h * (.5 + j * .18) + Math.sin(fly * 7 + j) * u * .14;
        g.save(); g.translate(px, py); g.rotate(fly * 9 + j * 2); g.scale(1, .5); disc(g, 0, 0, u * .095 * (1 - fly), j === 1 ? '#ffd23f' : '#6fd66f'); g.restore();
      }
    }
  };
}

// a whirlwind of petals spins along the path and opens into one great flower
function blossom(g, { total, at }, u) {
  const end = total - u * .6;
  const petal = (x, y, r, turn, col, thin = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, thin); g.fillStyle = col; g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r, r, -r * .18); g.lineTo(r * .72, 0); g.lineTo(r, r * .18); g.quadraticCurveTo(0, r, -r, 0); g.fill(); g.restore(); };
  const flower = (x, y, r, turn) => { for (let i = 0; i < 5; i++) { const a = turn + i * Math.PI * .4; petal(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .62, a, '#8c2f5c'); petal(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .53, a, i % 2 ? '#ff9dc0' : '#ffb7d1'); } disc(g, x, y, r * .24, '#ffd23f'); };
  return t => {
    const go = ease(clamp((t - .04) / .6)), head = end * go, q = at(head), spin = 1 - clamp((t - .62) / .14);
    // small blooms left on the ground behind the whirlwind
    stops(total, u, .6).forEach(s => { const born = clamp((head - s.d) / (u * .5)), gone = clamp((t - 1 - s.k * .12) / .28), p = at(s.d); if (born && gone < 1) flower(p.x - p.dy * (s.i % 2 ? .2 : -.2) * u, p.y + p.dx * (s.i % 2 ? .2 : -.2) * u, u * .17 * back(born) * (1 - gone), s.i + t); });
    if (spin > 0) for (let i = 0; i < 26; i++) {
      const lift = i / 26, a = t * 17 + i * 2.4, r = u * (.08 + lift * .38) * spin;
      petal(q.x + Math.cos(a) * r, q.y + u * .24 - lift * u * .85 + Math.sin(a) * r * .35, u * (.085 + lift * .05) * spin, a + 1.6, ['#ff8fb4', '#ffc2d6', '#e96a98'][i % 3], .65);
    }
    const open = clamp((t - .62) / .2), fall = clamp((t - .92) / .45);
    if (open && fall < 1) {
      const p = at(end);
      ring(g, p.x, p.y, u * (.3 + .75 * open), u * .1 * (1 - open), '#fff');
      if (!fall) flower(p.x, p.y, u * .62 * back(open), t * 1.5);
      else for (let i = 0; i < 12; i++) { const a = i * .52; petal(p.x + Math.cos(a) * u * (.35 + fall * .55), p.y + Math.sin(a) * u * (.35 + fall * .4) + u * .5 * fall * fall, u * .18 * (1 - fall), a + fall * 5, i % 2 ? '#ff9dc0' : '#ffc2d6'); }
    }
  };
}

// a ringed planet rolls after the piece with two moons, then goes supernova
function cosmos(g, { total, at }, u) {
  const end = total - u * .62;
  return t => {
    const go = ease(clamp((t - .06) / .6)), head = end * go, q = at(head), grow = back(clamp(t / .18)), squeeze = 1 - ease(clamp((t - .7) / .14));
    // stardust that stays, joined like a constellation
    const dots = stops(total, u, .7).map(s => { const p = at(s.d), side = (s.i % 2 ? .28 : -.28) * u; return { x: p.x - p.dy * side, y: p.y + p.dx * side, on: clamp((head - s.d) / (u * .4)) * (1 - clamp((t - 1.05 - s.k * .15) / .25)), i: s.i }; });
    g.strokeStyle = '#4b3fa8'; g.lineWidth = u * .025;
    dots.forEach((d, i) => { const n = dots[i + 1]; if (n && d.on && n.on) { g.globalAlpha = Math.min(d.on, n.on); g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(n.x, n.y); g.stroke(); g.globalAlpha = 1; } });
    for (const d of dots) if (d.on) { star(g, d.x, d.y, u * .17 * back(d.on), '#2a1b5e', t * 3 + d.i); star(g, d.x, d.y, u * .11 * back(d.on), '#ffe27a', t * 3 + d.i); }
    if (squeeze > 0) {
      const r = u * .27 * grow * squeeze, x = q.x, y = q.y - u * .05;
      const ringHalf = (from, to) => { g.save(); g.translate(x, y); g.rotate(-.35); g.strokeStyle = '#35d6ff'; g.lineWidth = r * .22; g.beginPath(); g.ellipse(0, 0, r * 1.75, r * .55, 0, from, to); g.stroke(); g.restore(); };
      const moon = i => { const a = t * 9 + i * Math.PI; return { x: x + Math.cos(a) * r * 2, y: y + Math.sin(a) * r * .9, front: Math.sin(a) > 0, col: i ? '#ffad1f' : '#ff7ad9' }; };
      const moons = [moon(0), moon(1)];
      for (const m of moons) if (!m.front) disc(g, m.x, m.y, r * .24, m.col);
      ringHalf(Math.PI, Math.PI * 2);
      disc(g, x, y, r * 1.13, '#1c1145'); disc(g, x, y, r, '#7b4fd1');
      g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
      for (let i = -1; i < 3; i++) { const sx = x + ((i * r * .9 + head * .8) % (r * 2.7)) - r * .9; disc(g, sx, y + (i % 2 ? .35 : -.3) * r, r * .3, '#5a35a8'); }
      disc(g, x - r * .35, y - r * .35, r * .3, 'rgba(255,255,255,.5)'); g.restore();
      ringHalf(0, Math.PI);
      for (const m of moons) if (m.front) disc(g, m.x, m.y, r * .24, m.col);
    }
    const boom = clamp((t - .82) / .45);
    if (boom && boom < 1) {
      const p = at(end);
      disc(g, p.x, p.y, u * .5 * (1 - boom) * (boom < .25 ? boom * 4 : 1), '#fff');
      ring(g, p.x, p.y, u * 1.2 * ease(boom), u * .14 * (1 - boom), '#a06bff');
      ring(g, p.x, p.y, u * .8 * ease(boom), u * .07 * (1 - boom), '#35d6ff');
      for (let i = 0; i < 12; i++) { const a = i * .52, far = u * (.3 + (i % 3) * .3) * ease(boom) * 1.3; star(g, p.x + Math.cos(a) * far, p.y + Math.sin(a) * far, u * .13 * (1 - boom), i % 2 ? '#ffe27a' : '#fff', boom * 4); }
    }
  };
}

// a wind-up toy train lays its own rails and chugs after the piece
function clockwork(g, { total, at }, u) {
  const end = total - u * .5;
  const cog = (x, y, r, turn, col) => { shape(g, [...Array(24)].map((_, i) => { const a = turn + i * Math.PI / 12, k = (i % 4 < 2 ? r : r * .72); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), col, '#4a2a0c', r * .14); disc(g, x, y, r * .25, '#4a2a0c'); };
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.strokeStyle = '#3a2008'; g.lineWidth = u * .035; g.beginPath(); g.roundRect(x, y, w, h, u * .05); g.fill(); g.stroke(); };
  return t => {
    const head = end * ease(clamp((t - .06) / .72)), laid = end * clamp(t / .4), lift = 1 - clamp((t - 1.05) / .3);
    // sleepers click down ahead of the engine
    for (let d = u * .12; d < laid; d += u * .22) {
      const p = at(d); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.dy, p.dx)); g.globalAlpha = lift;
      g.fillStyle = '#6b3f17'; g.fillRect(-u * .035, -u * .17, u * .07, u * .34);
      g.fillStyle = '#d9a441'; g.fillRect(-u * .12, -u * .12, u * .24, u * .04); g.fillRect(-u * .12, u * .08, u * .24, u * .04);
      g.restore(); g.globalAlpha = 1;
    }
    const pop = clamp((t - .84) / .16);
    for (let c = 2; c >= 0; c--) {
      const d = head - c * u * .68;
      if (d < 0) continue;
      const p = at(d), flip = p.dx < -.1 ? -1 : 1, jig = Math.sin(t * 40 + c * 2) * u * .012;
      if (pop >= 1) continue;
      g.save(); g.translate(p.x, p.y + jig); g.scale(flip * (1 - pop) * 1.35, (1 - pop) * 1.35); g.rotate(pop * 5 * (c - 1));
      if (c === 0) {
        box(-u * .22, -u * .16, u * .44, u * .2, '#c9542f');
        box(-u * .22, -u * .36, u * .19, u * .22, '#e2b23c');
        box(u * .06, -u * .33, u * .09, u * .17, '#3a2008');
        box(u * .035, -u * .37, u * .14, u * .06, '#e2b23c');
        shape(g, [[u * .22, -u * .06], [u * .32, u * .08], [u * .22, u * .08]], '#d9a441', '#3a2008', u * .025);
      } else {
        box(-u * .19, -u * .14, u * .38, u * .18, c === 1 ? '#d9a441' : '#b87333');
        cog(0, -u * .18, u * .12, t * 9, '#ffe08a');
      }
      for (const wx of [-.13, .13]) cog(wx * u, u * .08, u * .09, head / (u * .09) * .5, '#c9762f');
      g.restore();
    }
    // puffs of steam from the chimney
    for (let i = 0; i < 7; i++) {
      const born = .1 + i * .11, age = (t - born) / .45;
      if (age < 0 || age > 1) continue;
      const p = at(end * ease(clamp((born - .06) / .72)));
      disc(g, p.x + (p.dx < -.1 ? -1 : 1) * u * .1, p.y - u * (.42 + age * .45), u * (.07 + age * .13) * (1 - age * .6), '#fff'); ring(g, p.x + (p.dx < -.1 ? -1 : 1) * u * .1, p.y - u * (.42 + age * .45), u * (.07 + age * .13) * (1 - age * .6), u * .025, '#8a7f9e');
    }
    // at the station it bursts into springs and cogs
    const burst = clamp((t - .86) / .45);
    if (burst && burst < 1) {
      const p = at(end);
      ring(g, p.x, p.y, u * .9 * burst, u * .08 * (1 - burst), '#ffd23f');
      for (let i = 0; i < 9; i++) { const a = i * .7, far = u * (.25 + (i % 3) * .25) * burst * 1.5; cog(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far * .7 - u * .5 * burst + u * .9 * burst * burst, u * (.07 + (i % 3) * .035) * (1 - burst * .7), burst * 9 + i, ['#ffe08a', '#c9762f', '#d9a441'][i % 3]); }
    }
  };
}

// the board cracks open along the path, molten gold pours in, and the break is mended
function kintsugi(g, { total, at }, u) {
  const end = total - u * .35, n = Math.max(6, Math.round(end / (u * .24)));
  const spine = [...Array(n + 1)].map((_, i) => { const p = at(end * i / n), j = i && i < n ? ((i * 53 % 11) - 5) / 5 * u * .17 : 0; return { x: p.x - p.dy * j, y: p.y + p.dx * j, dx: p.dx, dy: p.dy }; });
  const upTo = (f, w, col) => {
    const m = f * n, last = Math.floor(m);
    if (m <= 0) return;
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(spine[0].x, spine[0].y);
    for (let i = 1; i <= last; i++) g.lineTo(spine[i].x, spine[i].y);
    if (last < n) g.lineTo(spine[last].x + (spine[last + 1].x - spine[last].x) * (m - last), spine[last].y + (spine[last + 1].y - spine[last].y) * (m - last));
    g.stroke();
  };
  const twigs = (f, w, col) => spine.forEach((p, i) => {
    if (i % 2 !== 1 || i / n > f) return;
    const s = i % 4 === 1 ? 1 : -1, k = clamp((f - i / n) * 6);
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p.x, p.y);
    g.lineTo(p.x + (-p.dy * s * .22 + p.dx * .1) * u * k, p.y + (p.dx * s * .22 + p.dy * .1) * u * k);
    g.lineTo(p.x + (-p.dy * s * .36 + p.dx * .26) * u * k, p.y + (p.dx * s * .36 + p.dy * .26) * u * k); g.stroke();
  });
  return t => {
    const crack = clamp(t / .28), pour = ease(clamp((t - .3) / .45)), fade = 1 - clamp((t - 1.1) / .38);
    g.globalAlpha = fade;
    upTo(crack, u * .13, '#1d1712'); twigs(crack, u * .05, '#1d1712');
    upTo(pour, u * .21, '#a86a00'); upTo(pour, u * .15, '#ffc62e'); upTo(pour, u * .05, '#fff3b0'); twigs(pour, u * .055, '#ffc62e');
    g.globalAlpha = 1;
    if (crack < 1) { const p = spine[Math.round(crack * n)]; for (let j = 0; j < 5; j++) disc(g, p.x + Math.cos(j * 2.1 + t * 30) * u * .2, p.y + Math.sin(j * 2.1 + t * 30) * u * .2, u * .035, '#1d1712'); }
    if (pour > 0 && pour < 1) { const p = spine[Math.round(pour * n)]; disc(g, p.x, p.y, u * .17, '#ffc62e'); disc(g, p.x, p.y, u * .09, '#fff');
      for (let j = 0; j < 6; j++) { const f = (t * 4 + j / 6) % 1, a = j * 1.05; star(g, p.x + Math.cos(a) * u * .5 * f, p.y + Math.sin(a) * u * .4 * f, u * .1 * (1 - f), '#ffd23f'); } }
    // the mend flashes, and a gold ring closes it
    const done = clamp((t - .78) / .4);
    if (done && done < 1) {
      const glint = done * n;
      for (let j = 0; j < 3; j++) { const p = spine[Math.max(0, Math.min(n, Math.round(glint - j * 2)))]; star(g, p.x, p.y, u * (.3 - j * .07) * Math.sin(done * Math.PI), '#fff', done * 3); }
      const p = at(end); g.strokeStyle = '#e8a91d'; g.lineWidth = u * .1 * (1 - done); g.beginPath(); g.arc(p.x, p.y, u * .62, -1.6, -1.6 + Math.PI * 2 * clamp(done * 1.8)); g.stroke();
    }
  };
}

const SCENES = Object.fromEntries(Object.entries({ venom, frost, storm, forest, blossom, cosmos, clockwork, kintsugi }).map(([k, paint]) => [k, { paint, length: 1.5 }]));
export const living = theme => theme in SCENES;

export function play(host, theme, points, size, life) {
  const { paint, length } = SCENES[theme], pad = size * 1.6;
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad, w = Math.max(...xs) + pad - x, h = Math.max(...ys) + pad - y;
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  c.className = 'mtrail-live';
  c.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  host.append(c);
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(-x, -y);
  const draw = paint(g, path(points), size), pace = life / .65 * 1.3 / 1.5;
  let from;
  const frame = now => {
    const t = (now - (from ??= now)) / 1000 / pace;
    if (t >= length || !c.isConnected) return c.remove();
    g.clearRect(x, y, w, h);
    draw(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  setTimeout(() => c.remove(), length * pace * 1000 + 600);
}
