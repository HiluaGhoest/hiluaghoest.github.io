// Checkmate finishers and move trails. Drawing only: nothing here knows or changes the game.
const running = new Map();                 // host element -> stop function

export function stop(host) { running.get(host)?.(); }

// Plays a finisher over `host`, on the square `box` = {x, y, size} in the host's own pixels.
// `king` is the image to destroy. Resolves when the board is back to normal.
export function finisher(host, kind, box, king, { still = false } = {}) {
  stop(host);
  if (kind === 'none' || !kind) return Promise.resolve();
  const canvas = document.createElement('canvas'), W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  canvas.className = 'finish'; canvas.width = W * dpr; canvas.height = H * dpr;
  host.append(canvas);
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const { x, y, size: s } = box, cx = x + s / 2, cy = y + s / 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const bits = [];
  const spark = (n, color, speed, life, grav = 0, at = 0, r = s / 14) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), v = rnd(.3, 1) * speed * s;
      bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, at, life: rnd(.5, 1) * life, color, r: rnd(.5, 1) * r, grav: grav * s });
    }
  };
  const HIT = .28, END = still ? .9 : kind === 'inferno' ? 2.3 : 1.9;
  let shards = [], bolts = [];
  if (!still && kind === 'shatter') {
    // the king is cut into wedges that fly apart and fall
    const rim = [[0, 0], [.34, 0], [.7, 0], [1, 0], [1, .5], [1, 1], [.62, 1], [.3, 1], [0, 1], [0, .55]];
    shards = rim.map((p, i) => {
      const q = rim[(i + 1) % rim.length], mx = (p[0] + q[0] + .5) / 3 - .5, my = (p[1] + q[1] + .5) / 3 - .5;
      return { pts: [p, q, [.5 + rnd(-.1, .1), .5 + rnd(-.1, .1)]], vx: mx * s * rnd(5, 9), vy: my * s * rnd(5, 8) - s * 2.2, spin: rnd(-9, 9) };
    });
    spark(34, '#fff', 5, .7, 9, HIT); spark(16, '#c7baff', 3, 1, 9, HIT);
  }
  if (!still && kind === 'lightning') {
    const bolt = (x0, y0, x1, y1, n, sway) => Array.from({ length: n + 1 }, (_, i) =>
      [x0 + (x1 - x0) * i / n + (i && i < n ? rnd(-sway, sway) : 0), y0 + (y1 - y0) * i / n]);
    bolts = [bolt(cx + rnd(-s, s), -s / 2, cx, cy, 11, s * .5)];
    bolts.push(bolt(...bolts[0][5], cx + rnd(1.2, 2) * s, cy - s * rnd(.2, 1), 5, s * .25), bolt(...bolts[0][7], cx - rnd(1.2, 2) * s, cy, 5, s * .25));
    spark(40, '#fff6b0', 6, .5, 6, HIT); spark(20, '#9c86ff', 4, .8, 0, HIT);
    spark(26, '#242149', 2.4, 1.2, 8, HIT + .1, s / 11);             // ashes
  }
  if (!still) host.classList.add('quake');
  king?.classList.add('struck');

  return new Promise(resolve => {
    let start = null, frame = 0, done = false;
    const finish = () => {
      if (done) return;
      done = true; cancelAnimationFrame(frame); clearTimeout(timer);
      canvas.remove(); king?.classList.remove('struck'); host.classList.remove('quake');
      if (running.get(host) === finish) running.delete(host);
      resolve();
    };
    const timer = setTimeout(finish, END * 1000 + 600);       // in case the tab is hidden
    running.set(host, finish);
    const glow = (r, color, alpha) => {
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, color); grad.addColorStop(1, 'transparent');
      g.globalAlpha = Math.max(0, alpha); g.fillStyle = grad; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.globalAlpha = 1;
    };
    const piece = (alpha, dx = 0) => {
      if (!king?.complete) return;
      g.globalAlpha = Math.max(0, Math.min(1, alpha)); g.drawImage(king, x + dx, y, s, s); g.globalAlpha = 1;
    };
    const tick = now => {
      start ??= now;
      const t = (now - start) / 1000, after = t - HIT, fade = Math.min(1, Math.max(0, (END - t) / .35));
      g.clearRect(0, 0, W, H);
      const back = Math.max(0, 1 - fade);                     // the king fades back in at the end
      if (still) {
        glow(s * 1.3, { shatter: '#c7baff', inferno: '#ff8a1f', lightning: '#fff6b0' }[kind], .8 * fade); piece(1 - t / .4 + back);
      } else if (kind === 'shatter') {
        if (after < 0) piece(1, Math.sin(t * 90) * s * .05 * (t / HIT));
        else {
          glow(s * 2.2, '#fff', .9 - after * 3.5);
          for (const sh of shards) {
            g.save(); g.globalAlpha = fade;
            g.translate(cx + sh.vx * after, cy + sh.vy * after + s * 7 * after * after); g.rotate(sh.spin * after); g.translate(-s / 2, -s / 2);
            g.beginPath(); sh.pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px * s, py * s)); g.closePath(); g.clip();
            if (king?.complete) g.drawImage(king, 0, 0, s, s);
            g.restore();
          }
          piece(back);
        }
      } else if (kind === 'inferno') {
        const burn = Math.min(1, t / .9);
        g.fillStyle = `rgba(20,8,30,${.35 * burn * fade})`; g.fillRect(0, 0, W, H);
        // the king burns away from the feet up
        if (burn < 1) { g.save(); g.beginPath(); g.rect(x, y, s, s * (1 - burn)); g.clip(); piece(1); g.restore(); }
        else piece(back);
        if (t < 1.05) for (let i = 0; i < 5; i++) bits.push({ x: cx + rnd(-.4, .4) * s, y: y + s * (burn < 1 ? 1 - burn * .7 + rnd(-.1, .2) : rnd(.8, 1.05)), vx: rnd(-.3, .3) * s, vy: -rnd(.9, 2.4) * s, at: t, life: rnd(.35, .8), r: rnd(.12, .3) * s, grav: -s, color: ['#ff3b1f', '#ff8a1f', '#ffc21f'][i % 3], fire: true });
        glow(s * 2.4, '#ff6a1f', .65 * burn * fade * (1 + Math.sin(t * 34) * .12));
      } else if (kind === 'lightning') {
        g.fillStyle = `rgba(22,20,50,${.5 * fade * Math.min(1, t / .2)})`; g.fillRect(0, 0, W, H);
        piece(after < 0 ? 1 : Math.max(1 - after / .3, back));       // gone once the bolt lands
        if (after >= 0 && after < .5 && (after < .14 || after > .2 && after < .27 || after > .34 && after < .39)) {
          g.lineJoin = g.lineCap = 'round';
          for (const [i, b] of bolts.entries()) for (const [w, c] of [[s * .3, 'rgba(156,134,255,.45)'], [s * .12, '#fff6b0'], [s * .045, '#fff']]) {
            g.strokeStyle = c; g.lineWidth = w * (i ? .55 : 1);
            g.beginPath(); b.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px, py)); g.stroke();
          }
          if (after < .08) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, W, H); }
        }
        if (after >= 0) glow(s * 1.8, '#fff6b0', .8 - after);
      }
      g.globalCompositeOperation = 'lighter';
      for (const p of bits) {
        const age = t - p.at;
        if (age < 0 || age > p.life) continue;
        g.globalCompositeOperation = p.fire ? 'lighter' : 'source-over';
        g.globalAlpha = (1 - age / p.life) * (p.fire ? .75 : 1); g.fillStyle = p.color;
        g.beginPath(); g.arc(p.x + p.vx * age, p.y + p.vy * age + p.grav * age * age / 2, p.r * (p.fire ? 1 - age / p.life * .7 : 1), 0, 6.3); g.fill();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (t < END) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
  });
}

export const TRAILS = { off: 'No trail', comet: 'Comet', ember: 'Embers', sparkle: 'Stardust', royal: 'Royal' };
const TINT = { comet: ['#6a4cf0', '#8f88c9'], ember: ['#ff5a1f', '#ffad1f'], sparkle: ['#fff', '#c7baff'], royal: ['#ffad1f', '#ffe08a'] };
// Leaves a short-lived trail along `points` (host pixels). Sits above the board and ignores taps.
export function trail(host, kind, points, size) {
  if (!TINT[kind] || points.length < 2) return;
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0), n = 14;
  for (let k = 0; k < n; k++) {
    let d = total * k / n, i = 0;
    while (d > lengths[i] && i < lengths.length - 1) d -= lengths[i++];
    const f = lengths[i] ? d / lengths[i] : 0, [a, b] = [points[i], points[i + 1]], dot = document.createElement('i');
    const r = size * (kind === 'comet' ? .08 + .2 * k / n : kind === 'sparkle' || kind === 'royal' ? .1 + (k % 3) * .05 : .1 + Math.random() * .1);
    const spread = kind === 'comet' ? 0 : size * .14;
    dot.className = `mtrail t-${kind}`;
    dot.style.cssText = `left:${a[0] + (b[0] - a[0]) * f + (Math.random() - .5) * spread}px;top:${a[1] + (b[1] - a[1]) * f + (Math.random() - .5) * spread}px;`
      + `width:${r * 2}px;height:${r * 2}px;background:${TINT[kind][k % 2]};animation-delay:${k * 14}ms`;
    dot.onanimationend = () => dot.remove();
    host.append(dot);
    setTimeout(() => dot.remove(), 1200);
  }
}
