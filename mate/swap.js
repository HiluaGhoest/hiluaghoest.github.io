// The animations that take one puzzle off the board and bring in the next. The real pieces are hidden
// while copies of them act it out, and only transforms and opacity move, so phones keep up.
import { tr } from './i18n.js';
export const SWAPS = { none: tr('No animation'), sweep: tr('Table sweep'), vortex: tr('Vortex'), beam: tr('Warp beam'),
  regroup: tr('Regroup'), colossus: tr('Colossus'), puppet: tr('Puppet master') };

let wrap, board, layer, over, live, now, voice;
let speed = 1, run = 0;
const $ = id => (id === 'layer' ? layer : over);
const anim = (el, frames, o = {}) => {
  const a = el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.4,0,.2,1)', ...o, duration: (o.duration || 300) * speed, delay: (o.delay || 0) * speed });
  live.push(a);
  a.finished.catch(() => {});                 // cancelling is not an error
  return a.finished;
};
const all = list => Promise.all(list);
const T = (x = 0, y = 0, s = 1, r = 0) => `translate(${x}%,${y}%) rotate(${r}deg) scale(${s})`;
const place = (el, p) => { el.style.left = p.c * 12.5 + '%'; el.style.top = p.r * 12.5 + '%'; };
function box(p, css) { const e = document.createElement('div'); e.className = 'swfx'; e.style.cssText = css; e.style.width = e.style.width || '12.5%'; e.style.height = e.style.height || '12.5%'; place(e, p); over.append(e); return e; }
const late = p => (p.t[1] === 'K' ? 220 : 0);   // kings leave last and arrive last
const px = () => wrap.offsetWidth / 8;
const rnd = (a, b) => a + Math.random() * (b - a);
function layerBox(css, behind) { const e = document.createElement('div'); e.className = 'swfx'; e.style.cssText = css; behind ? layer.prepend(e) : over.append(e); return e; }
const shake = (amp, delay, dur = 300) => anim(wrap, [...Array(9)].map((_, i) => ({ transform: i && i < 8 ? `translate(${rnd(-amp, amp)}px,${rnd(-amp, amp)}px) rotate(${rnd(-amp, amp) / 9}deg)` : 'none' })), { delay, duration: dur, fill: 'none', easing: 'linear' });
const flash = (color, delay, dur = 260, top = .95) => anim(layerBox(`inset:0;border-radius:14px;background:${color};opacity:0;z-index:4`), [{ opacity: 0 }, { opacity: top, offset: .15 }, { opacity: 0 }], { delay, duration: dur, easing: 'linear' });
const dim = (delay, dur, depth = .62) => anim(layerBox('inset:0;border-radius:14px;background:#0b0820;opacity:0', true), [{ opacity: 0 }, { opacity: depth, offset: .18 }, { opacity: depth, offset: .8 }, { opacity: 0 }], { delay, duration: dur, easing: 'linear' });
const ring = (r, c, delay, to = 5, color = '#fff', dur = 420) => anim(layerBox(`left:${c * 12.5}%;top:${r * 12.5}%;width:12.5%;height:12.5%;box-sizing:border-box;border-radius:50%;border:3px solid ${color};opacity:0`),
  [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.35)', opacity: 1, offset: .05 }, { transform: `scale(${to})`, opacity: 0 }], { delay, duration: dur, easing: 'ease-out' });
function burst(r, c, delay, n, colors, reach = 2, dur = 450) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), d = rnd(.4, reach) * px(), size = rnd(4, 9);
    anim(layerBox(`left:calc(${(c + .5) * 12.5}% - ${size / 2}px);top:calc(${(r + .5) * 12.5}% - ${size / 2}px);width:${size}px;height:${size}px;border-radius:2px;background:${colors[i % colors.length]};opacity:0;z-index:3`),
      [{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: 'translate(0,0) rotate(0)', opacity: 1, offset: .02 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + px() * .7}px) rotate(${rnd(90, 500)}deg)`, opacity: 0 }], { delay, duration: dur * rnd(.7, 1.2), easing: 'cubic-bezier(.15,.7,.5,1)' }); }
}
const tremble = (ps, dur) => ps.forEach(p => anim(p.img, [...Array(9)].map((_, i) => ({ transform: i && i < 8 ? `translate(${rnd(-6, 6)}%,${rnd(-5, 3)}%)` : 'none' })), { duration: dur, fill: 'none', easing: 'linear' }));

const boom = (when, g = .5) => { voice('sine', 130, 30, when, 500, g); voice('noise', 1800, 80, when, 420, g * .6); };
const whoosh = (when, dur = 450, up = false) => voice('noise', up ? 200 : 3500, up ? 4000 : 200, when, dur, .22);
const chime = (when, notes) => notes.forEach((f, i) => voice('triangle', f, f, when + i * 70, 260, .12));

// squares jump outward from a point, so the floor itself feels the blow
function ripple(delay, r, c, power = 1) { board.querySelectorAll('.sq').forEach((sq, i) => { const d = Math.hypot(Math.floor(i / 8) - r, i % 8 - c), h = Math.max(0, 16 - d * 1.9) * power; if (h < 1) return;
  anim(sq, [{ transform: 'none' }, { transform: `translateY(${-h}px) scale(${1 + h / 130})`, offset: .4 }, { transform: `translateY(${h / 4}px)`, offset: .75 }, { transform: 'none' }], { delay: delay + d * 48, duration: 300, fill: 'none', easing: 'ease-out' }); }); }
function dust(r, c, delay, n, size = 1) { for (let i = 0; i < n; i++) { const w = rnd(1.1, 2.3) * px() * size, dx = (i % 2 ? 1 : -1) * rnd(.4, 3.6) * px() * size;
  anim(layerBox(`left:calc(${(c + .5) * 12.5}% - ${w / 2}px);top:calc(${(r + .5) * 12.5}% - ${w / 2}px);width:${w}px;height:${w}px;border-radius:50%;background:radial-gradient(closest-side,rgba(232,228,250,.9),transparent);opacity:0;z-index:4`),
    [{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: `translate(${dx * .6}px,${-rnd(0, .4) * px()}px) scale(1)`, opacity: .8, offset: .25 }, { transform: `translate(${dx}px,${-rnd(.2, 1) * px()}px) scale(1.6)`, opacity: 0 }], { delay, duration: rnd(450, 800) * (size < 1 ? .6 : 1), easing: 'cubic-bezier(.1,.7,.4,1)' }); } }
function beam(p, d, gold) { const w = gold ? 1.7 : 1; const b = box(p, `background:linear-gradient(transparent,${gold ? '#ffd27a' : '#a98bff'} 30%,#fff);border-radius:8px;transform-origin:bottom`); b.style.height = (p.r + 1) * 12.5 + '%'; b.style.top = '0';
  anim(b, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: `scaleX(${.25 * w})`, opacity: .7, offset: .2 }, { transform: `scaleX(${w})`, opacity: 1, offset: .45 }, { transform: 'scaleX(0)', opacity: 0 }], { delay: d, duration: gold ? 620 : 440 }); }
function portal(delay, dur) {
  [['radial-gradient(circle,#000 30%,#4a2bd0 46%,transparent 68%)', 1.25, 540], ['conic-gradient(transparent,#a98bff,transparent 30%,#fff 50%,transparent 65%,#6a4cf0,transparent)', 1, 900], ['conic-gradient(#ff9ad5,transparent 25%,transparent 50%,#7fd8ff,transparent 75%)', .7, -720]].forEach(([bg, s, turn]) => {
    const o = layerBox(`left:10%;top:10%;width:80%;height:80%;border-radius:50%;background:${bg};-webkit-mask:radial-gradient(circle,#000 35%,transparent 70%);mask:radial-gradient(circle,#000 35%,transparent 70%)`, true);
    anim(o, [{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: `scale(${s}) rotate(${turn * .35}deg)`, opacity: 1, offset: .3 }, { transform: `scale(${s * 1.25}) rotate(${turn * .8}deg)`, opacity: 1, offset: .82 }, { transform: `scale(0) rotate(${turn}deg)`, opacity: 0 }], { delay, duration: dur, easing: 'linear' }); });
  const dark = $('layer').querySelector('.swfx'); if (dark) $('layer').prepend(...[...$('layer').querySelectorAll('.swfx')].reverse());
}
function spiral(delay, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), R = rnd(3, 5.5) * px(), at = k => `translate(${Math.cos(a + k * 3.4) * R * (1 - k)}px,${Math.sin(a + k * 3.4) * R * (1 - k)}px)`;
  anim(layerBox('left:49.5%;top:49.5%;width:5px;height:5px;border-radius:50%;background:#e2d6ff;opacity:0;z-index:3'), [{ transform: at(0), opacity: 0 }, { transform: at(.33), opacity: 1, offset: .33 }, { transform: at(.66), opacity: 1, offset: .66 }, { transform: at(1), opacity: 0 }], { delay: delay + rnd(0, 500), duration: 650, easing: 'ease-in' }); } }
function cracks(delay, dur) {
  ['M50 50L44 38 52 27 46 15 50 0', 'M50 50L62 55 70 46 84 54 100 49', 'M50 50L56 63 47 74 55 86 50 100', 'M50 50L37 45 27 55 13 47 0 51'].forEach((d, i) => {
    const e = layerBox('inset:0;z-index:2;opacity:0;transform-origin:50% 50%'); e.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="${d}" fill="none" stroke="#1d1a3d" stroke-width="2.4"/><path d="${d}" fill="none" stroke="#ffd27a" stroke-width=".9"/></svg>`;
    anim(e, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .45 }, { transform: 'scale(1)', opacity: 1, offset: .75 }, { transform: 'scale(1.05)', opacity: 0 }], { delay: delay + i * 70, duration: dur }); });
}
function string(p, d, way) {
  const line = box(p, 'width:2px;background:linear-gradient(transparent,#fff 25%);transform-origin:top'); line.style.left = `calc(${(p.c + .5) * 12.5}% - 1px)`; line.style.top = '-12.5%'; line.style.height = (p.r + 1.35) * 12.5 + '%';
  anim(line, way === 'out' ? [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: .3 }, { transform: 'scaleY(1)', opacity: 1, offset: .65 }, { transform: 'scaleY(0)', opacity: 1 }]
    : [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: .5 }, { transform: 'scaleY(1)', opacity: 1, offset: .82 }, { transform: 'scaleY(0)', opacity: 0 }], { delay: d, duration: way === 'out' ? 950 : 1000 });
}
function make(p) { const el = document.createElement('div'), img = document.createElement('div'), art = new Image(); el.className = 'swp'; art.src = p.src; art.alt = ''; img.append(art); el.append(img); place(el, p); layer.append(el); return { ...p, el, img }; }
async function regroup(next) {
  const mine = run, free = [...now], moves = [], fresh = [];
  for (const p of next) {
    const near = free.filter(o => o.t === p.t).sort((a, b) => Math.hypot(a.r - p.r, a.c - p.c) - Math.hypot(b.r - p.r, b.c - p.c))[0];
    if (near) { free.splice(free.indexOf(near), 1); moves.push([near, p]); } else fresh.push(p);
  }
  dim(0, 1900, .5);
  [0, 240, 480, 640, 800].forEach(d => { voice('sine', 110, 45, d, 220, .45); shake(3, d, 110); });
  await all(free.map((o, i) => { const side = o.c < 4 ? -1 : 1, d = i * 60; burst(o.r, o.c, d + 90, 6, ['#fff', '#ff8a7a'], 2); ring(o.r, o.c, d + 80, 2.2, '#ff6a5a');
    return anim(o.img, [{ transform: T(), opacity: 1 }, { transform: T(0, -35, 1.4, side * -25), opacity: 1, offset: .2 }, { transform: T(side * 250, -220, 1.2, side * 420), opacity: 1, offset: .6 }, { transform: T(side * 520, 250, .6, side * 900), opacity: 0 }], { delay: d, duration: 560, easing: 'cubic-bezier(.3,.3,.6,1)' }); }));
  if (mine !== run) return;
  free.forEach(o => o.el.remove());
  const walked = all(moves.map(([o, p], i) => { const x = (o.c - p.c) * 100, y = (o.r - p.r) * 100, d = i * 30, still = !x && !y; place(o.el, p); Object.assign(o, { r: p.r, c: p.c }); o.el.style.zIndex = 2;
    if (!still) { burst(p.r, p.c, d + 520, 4, ['#c9c6e8', '#fff'], 1.1, 300); ring(p.r, p.c, d + 520, 2); }
    return anim(o.img, [{ transform: T(x, y) }, { transform: `${T(x, y)} scale(1.15,.75)`, offset: .14 }, { transform: T(x / 2, y / 2 - (still ? 35 : 150), 1.55, x > 0 ? -18 : 18), offset: .55 }, { transform: 'scale(1.3,.68)', offset: .87 }, { transform: 'none' }], { delay: d, duration: 600 }); }));
  const made = fresh.map(make), start = 380 + moves.length * 30;
  await all([walked, ...made.map((p, i) => { const d = start + i * 90, k = p.t[1] === 'K'; ring(p.r, p.c, d + 230, k ? 7 : 2.8, '#ffd27a'); burst(p.r, p.c, d + 230, 6, ['#ffd27a', '#fff'], 1.6); shake(6, d + 230, 160); voice('sine', 170, 50, d + 230, 180, .3);
    return anim(p.img, [{ transform: T(0, -450, 2.4), opacity: 0 }, { transform: 'scale(1.35,.65)', opacity: 1, offset: .7 }, { transform: 'translateY(-14%)', opacity: 1, offset: .86 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 340, easing: 'ease-in' }); })]);
  chime(0, [523, 659, 784]);
  now = [...moves.map(m => m[0]), ...made];
}
const STYLES = {
  sweep: {
  out: ps => { dim(0, 900, .4); tremble(ps, 260); whoosh(0, 300, true); whoosh(260, 420);
    const bar = box({ r: 0, c: 0 }, 'width:22%;height:112%;margin-top:-6%;border-radius:40%;background:linear-gradient(90deg,transparent,#a98bff 45%,#fff 85%,#ffd27a)');
    anim(bar, [{ transform: 'translateX(-150%) skewX(-10deg)', opacity: 0 }, { transform: 'translateX(-70%) skewX(-10deg)', opacity: 1, offset: .4 }, { transform: 'translateX(520%) skewX(-10deg)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.7,0,.8,.6)' });
    shake(5, 330, 380);
    return all(ps.map(p => { const d = 300 + p.c * 30 + late(p); burst(p.r, p.c, d, 4, ['#fff', '#ffd27a', '#a98bff'], 2.6);
      return anim(p.img, [{ transform: T(), opacity: 1 }, { transform: T(-18, 0, 1.05, -12), opacity: 1, offset: .15 }, { transform: T(750 + p.r * 60, (p.r - 3.5) * 130 + rnd(-90, 90), rnd(1, 2), rnd(500, 900)), opacity: 0 }], { delay: d, duration: 460, easing: 'cubic-bezier(.3,0,.8,1)' }); })); },
  in: ps => all(ps.map(p => { const d = p.r * 55 + late(p) * 1.6, land = d + 260; ring(p.r, p.c, land, p.t[1] === 'K' ? 7 : 2.2); burst(p.r, p.c, land, 3, ['#c9c6e8', '#fff'], 1.2, 320);
    if (p.t[1] === 'K') { boom(land); shake(9, land, 320); flash('#fff', land, 260, .6); } else if (p.c % 3 === 0) voice('sine', 190, 60, land, 130, .18);
    return anim(p.img, [{ transform: T(0, -260, 2.6), opacity: 0 }, { transform: T(0, -60, 1.8), opacity: 1, offset: .45 }, { transform: 'scale(1.28,.7)', opacity: 1, offset: .74 }, { transform: 'translateY(-12%) scale(.94,1.08)', opacity: 1, offset: .87 }, { transform: T(), opacity: 1 }], { delay: d, duration: 380, easing: 'ease-in' }); })) },
  vortex: {
  out: ps => { dim(0, 1250, .8); portal(0, 1250); tremble(ps, 260); whoosh(0, 1000, true); voice('sawtooth', 50, 320, 0, 1100, .1); shake(3, 400, 600); spiral(100, 40); boom(1080);
    flash('#d9ccff', 1090, 300); ring(3.5, 3.5, 1100, 12, '#c7b2ff', 500);
    return all(ps.map(p => { const x = (3.5 - p.c) * 100, y = (3.5 - p.r) * 100; return anim(p.img, [{ transform: T(), opacity: 1 }, { transform: T(-x * .1, -y * .1, 1.15, -25), opacity: 1, offset: .16 }, { transform: T(x * .35 - y * .55, y * .35 + x * .55, .9, 200), opacity: 1, offset: .52 }, { transform: T(x * .85 - y * .25, y * .85 + x * .25, .45, 480), opacity: 1, offset: .8 }, { transform: T(x, y, .02, 900), opacity: 0 }], { delay: 150 + Math.hypot(p.r - 3.5, p.c - 3.5) * 40 + late(p), duration: 640, easing: 'ease-in' }); })); },
  in: ps => { shake(10, 60, 360); flash('#fff', 0, 300, .8); ring(3.5, 3.5, 0, 14, '#a98bff', 600); burst(3.5, 3.5, 0, 36, ['#fff', '#a98bff', '#6a4cf0'], 4.5, 650); chime(450, [392, 523, 784]);
    return all(ps.map(p => { const x = (3.5 - p.c) * 100, y = (3.5 - p.r) * 100; return anim(p.img, [{ transform: T(x, y, .05, -600), opacity: 0 }, { transform: T(-x * .12, -y * .12, 1.35, -40), opacity: 1, offset: .7 }, { transform: T(), opacity: 1 }], { delay: late(p), duration: 560, easing: 'cubic-bezier(.1,.8,.3,1)' }); })); } },
  beam: {
  out: ps => { dim(0, 1150, .72); voice('sawtooth', 110, 880, 0, 500, .08); whoosh(450, 500, true); shake(4, 480, 420); flash('#e6dcff', 760, 300, .7);
    return all(ps.map(p => { const d = 330 + (7 - p.r) * 45 + late(p); ring(p.r, p.c, d - 320, .9, '#c7b2ff', 300); ring(p.r, p.c, d - 180, .7, '#fff', 260); beam(p, d); burst(p.r, p.c, d + 90, 4, ['#fff', '#b9a8ff'], 1.4);
      return anim(p.img, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14%) scale(1.12)', opacity: 1, offset: .25 }, { transform: 'translateY(4%) scale(1.35,.65)', opacity: 1, offset: .45 }, { transform: 'translateY(-420%) scale(.04,3.6)', opacity: 0 }], { delay: d, duration: 420, easing: 'ease-in' }); })); },
  in: ps => { dim(0, 1100, .6); return all(ps.map(p => { const k = p.t[1] === 'K', d = p.r * 50 + (k ? 520 : 0); beam(p, d, k); ring(p.r, p.c, d + 200, k ? 8 : 2, k ? '#ffd27a' : '#c7b2ff'); burst(p.r, p.c, d + 200, k ? 16 : 3, k ? ['#ffd27a', '#fff'] : ['#fff', '#b9a8ff'], k ? 3 : 1);
    if (k) { boom(d + 200); shake(9, d + 200, 300); flash('#ffe6b0', d + 200, 300, .6); chime(d + 200, [523, 659, 1046]); }
    return anim(p.img, [{ transform: 'translateY(-420%) scale(.04,3.6)', opacity: 0 }, { transform: 'translateY(2%) scale(1.3,.7)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 1 }], { delay: d, duration: 360, easing: 'ease-out' }); })); } },
  colossus: {
  out: ps => { const shadow = layerBox('left:12%;top:56%;width:76%;height:26%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.85),transparent)', true);
    const aura = layerBox('left:0;top:0;width:100%;height:100%;z-index:3;border-radius:50%;background:radial-gradient(closest-side,rgba(255,186,70,.75),transparent 72%)');
    const giant = layerBox('left:10%;top:-2%;width:80%;height:80%;z-index:3;background:center/contain no-repeat;transform-origin:50% 92%'); giant.style.backgroundImage = `url("${(ps.find(p => p.t === 'bK') || ps[0]).src}")`;
    dim(0, 1900, .66);
    anim(shadow, [{ transform: 'scale(.08)', opacity: 0 }, { transform: 'scale(.5)', opacity: .8, offset: .22 }, { transform: 'scale(1.25)', opacity: 1, offset: .33 }, { transform: 'scale(1.15)', opacity: 1, offset: .72 }, { transform: 'scale(.2)', opacity: 0, offset: .92 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 1900, easing: 'linear' });
    tremble(ps, 520); voice('sine', 60, 90, 0, 520, .2); voice('sine', 1200, 90, 300, 330, .12);
    // fall, squash, hold, rise, crouch, leap
    anim(giant, [{ transform: 'translateY(-240%) scale(.72,1.4)', offset: 0 }, { transform: 'translateY(-240%) scale(.72,1.4)', offset: .17 }, { transform: 'translateY(0) scale(.78,1.32)', offset: .33 }, { transform: 'translateY(0) scale(1.38,.62)', offset: .37 }, { transform: 'translateY(0) scale(1.34,.65)', offset: .42 }, { transform: 'translateY(-5%) scale(.9,1.12)', offset: .5 }, { transform: 'translateY(0) scale(1.03,.97)', offset: .57 }, { transform: 'translateY(0) scale(1)', offset: .68 }, { transform: 'translateY(0) scale(1.2,.76)', offset: .77 }, { transform: 'translateY(-260%) scale(.74,1.36)', offset: .93 }, { transform: 'translateY(-260%) scale(.74,1.36)', offset: 1 }], { duration: 1900, easing: 'ease-in-out' });
    anim(aura, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: .33 }, { transform: 'scale(1.5)', opacity: 1, offset: .38 }, { transform: 'scale(1)', opacity: .35, offset: .65 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 1900 });
    const hit = 630; boom(hit, .8); voice('noise', 900, 60, hit + 40, 900, .35); flash('#fff4d6', hit, 240); shake(16, hit + 70, 480); cracks(hit, 1150); ripple(hit + 60, 5, 5);
    ring(5, 3.5, hit, 12, '#fff', 420); ring(5, 3.5, hit + 110, 14, '#ffd27a', 560); dust(5.4, 3.5, hit + 30, 18); burst(5, 3.5, hit, 24, ['#8f88c9', '#e9e8f8', '#5a5494'], 5, 750);
    return all(ps.map(p => { const dx = p.c - 3.5, dy = p.r - 5, a = Math.atan2(dy, dx), far = rnd(420, 700), ux = Math.cos(a) * far, side = dx < 0 ? -1 : 1; p.el.style.zIndex = p.r > 4 ? 4 : '';
      return anim(p.img, [{ transform: T(), opacity: 1 }, { transform: T(ux * .22, -190 - rnd(0, 90), 1.75, side * rnd(40, 120)), opacity: 1, offset: .34 }, { transform: T(ux * .55, -230, 1.9, side * rnd(180, 300)), opacity: 1, offset: .55 }, { transform: T(ux, 650, .9, side * rnd(450, 700)), opacity: 0 }], { delay: hit + 60 + Math.hypot(dx, dy) * 34, duration: 820, easing: 'cubic-bezier(.25,.5,.6,1)' }); })); },
  in: ps => { dim(0, 900, .4); return all(ps.map(p => { const d = p.r * 48 + Math.abs(p.c - 3.5) * 26 + late(p), land = d + 310, k = p.t[1] === 'K'; const sh = box(p, 'border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),transparent)'); $('layer').prepend(sh);
    anim(sh, [{ transform: 'translateY(34%) scale(.2)', opacity: 0 }, { transform: 'translateY(34%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translateY(34%) scale(.8)', opacity: 0 }], { delay: d, duration: 420 });
    dust(p.r + .35, p.c, land, 3, .5); if (k) { boom(land, .45); shake(8, land, 260); ring(p.r, p.c, land, 6, '#ffd27a'); ripple(land, p.r, p.c, .6); } else if (p.c % 2 === 0) voice('sine', 210, 65, land, 110, .16);
    return anim(p.img, [{ transform: T(0, -620, 1.5), opacity: 0 }, { transform: 'translateY(-200%) scale(.88,1.2)', opacity: 1, offset: .45 }, { transform: 'scale(1.3,.68)', opacity: 1, offset: .74 }, { transform: 'translateY(-20%) scale(.93,1.08)', opacity: 1, offset: .87 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 420, easing: 'ease-in' }); })); } },
  puppet: {
  out: ps => { dim(0, 1250, .75); [0, 110, 220].forEach(d => voice('triangle', 140, 120, d, 90, .25)); whoosh(620, 420, true); voice('sine', 330, 990, 640, 300, .12);
    return all(ps.map(p => { const d = p.c * 22 + late(p); string(p, d, 'out'); burst(p.r, p.c, 640 + d, 2, ['#c9c6e8'], .8, 300);
      return anim(p.img, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .32 }, { transform: 'translateY(-22%) rotate(14deg)', opacity: 1, offset: .44 }, { transform: 'translateY(4%) rotate(-9deg)', opacity: 1, offset: .56 }, { transform: 'translateY(12%) scale(1.08,.9)', opacity: 1, offset: .66 }, { transform: `translateY(-${(p.r + 3) * 100}%) rotate(${rnd(-40, 40)}deg)`, opacity: 1 }], { delay: d, duration: 950, easing: 'cubic-bezier(.5,0,.7,.4)' }); })); },
  in: ps => { dim(0, 1250, .6); shake(4, 640, 200); chime(850, [659, 523, 784]);
    return all(ps.map(p => { const d = (7 - p.c) * 30 + late(p); string(p, d, 'in'); voice('triangle', 260 + p.c * 30, 250 + p.c * 30, d + 520, 70, .08); burst(p.r, p.c, d + 540, 2, ['#fff'], .7, 260);
      return anim(p.img, [{ transform: `translateY(-${(p.r + 3) * 100}%) rotate(-28deg)`, opacity: 1 }, { transform: 'translateY(10%) rotate(20deg)', opacity: 1, offset: .58 }, { transform: 'translateY(-14%) rotate(-13deg)', opacity: 1, offset: .74 }, { transform: 'translateY(3%) rotate(7deg)', opacity: 1, offset: .88 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 900, easing: 'ease-out' }); })); } },
  regroup: {},
};

// Which pieces the board shows right now, by their place on screen.
const read = () => [...board.children].flatMap((sq, i) => {
  const img = sq.querySelector('img[data-p]:not(.struck)');
  return img ? [{ t: img.dataset.p, src: img.getAttribute('src'), r: Math.floor(i / 8), c: i % 8 }] : [];
});
// Stops whatever is playing and gives the real pieces back.
export function cancel() {
  run++;
  if (!layer) return;
  live.forEach(a => a.cancel());
  layer.remove(); over.remove();
  wrap.classList.remove('swapping');
  layer = over = null;
}
// Tapping skips to the end.
export function skip() {
  if (!layer) return;
  speed = .001;
  const mine = run, finish = () => { if (mine !== run || !layer) return; live.forEach(a => { try { a.finish(); } catch {} }); setTimeout(finish, 20); };
  finish();
}
// `change` redraws `board` (a grid of .sq inside `host`) with the next position.
export async function play(host, squares, kind, change, sound) {
  cancel();
  if (!STYLES[kind]) return change();
  wrap = host; board = squares; voice = sound || (() => {});
  const mine = run, style = STYLES[kind], old = read();
  change();
  const next = read();
  speed = 1; live = [];
  layer = Object.assign(document.createElement('div'), { className: 'swaplayer' });
  over = Object.assign(document.createElement('div'), { className: 'swaplayer' });
  wrap.append(layer, over);
  wrap.classList.add('swapping');
  const clear = () => { live.forEach(a => a.cancel()); live = []; layer.textContent = over.textContent = ''; };
  try {
    now = old.map(make);
    if (kind === 'regroup') await regroup(next);
    else {
      await style.out(now);
      if (mine !== run) return;
      clear(); now = next.map(make);
      await style.in(now);
    }
  } catch (e) {
    if (e.name !== 'AbortError') console.error(e);     // cancelled animations reject
  } finally {
    if (mine === run) cancel();
  }
}
