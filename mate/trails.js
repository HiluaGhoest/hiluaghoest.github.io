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

const SCENES = { venom: { paint: venom, length: 1.5 } };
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
