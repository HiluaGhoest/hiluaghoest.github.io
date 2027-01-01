// A stutter recorder for finding lag on a real phone. Settings, Testing, code "perf" turns it on and off.
// It notes every hitch and what was on screen, and copies a short report to send back. Nothing leaves the phone.
const KEY = 'mate2-perf';
export const recording = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
export const toggle = () => { recording() ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); location.reload(); };

export function watch(details) {
  if (!recording()) return;
  const hitches = [], gaps = [];
  let last = 0, since = '';
  let shown = -1e9;
  const doing = () => {
    const swapping = !!document.querySelector('.swapping'), now = performance.now(), look = details();
    if (swapping) shown = now;
    const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden)?.id || '?';
    return [screen, swapping && 'swap', !swapping && now - shown < 1500 && 'landing', `${look.swap}/${look.texture}`, document.querySelector('#boardwrap .lifted') && 'drag',
      screen === 'game' && document.querySelector('#game footer')?.dataset.state, document.querySelector('#board img')?.getAnimations().length && 'slide', since].filter(Boolean).join(' ');
  };
  // what was tapped last, and how long ago
  let tap = 0;
  addEventListener('pointerdown', e => { tap = performance.now(); since = `after:${e.target.closest('[id]')?.id || '?'}`; }, true);
  const tick = now => {
    if (last && !document.hidden) {
      const gap = now - last;
      if (gaps.push(gap) > 600) gaps.shift();
      if (gap > 40) hitches.push({ at: Math.round(now / 1000), ms: Math.round(gap), doing: doing() });
      if (hitches.length > 200) hitches.splice(hitches.indexOf(hitches.reduce((a, b) => (b.ms < a.ms ? b : a))), 1);
      button.textContent = `REC ${hitches.length}`;
    }
    last = document.hidden ? 0 : now;
    requestAnimationFrame(tick);
  };
  // which code was running, where the browser can tell
  const long = [];
  try {
    new PerformanceObserver(list => {
      for (const f of list.getEntries()) {
        const s = [...(f.scripts || [])].sort((a, b) => b.duration - a.duration)[0];
        long.push({ at: Math.round(f.startTime / 1000), ms: Math.round(f.duration), style: Math.round(f.styleAndLayoutStart ? f.startTime + f.duration - f.styleAndLayoutStart : 0),
          script: s ? `${s.invoker} ${(s.sourceURL || '').split('/').pop()} ${s.sourceFunctionName} ${Math.round(s.duration)}ms` : 'no script (drawing)' });
        if (long.length > 60) long.shift();
      }
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch {}
  const button = Object.assign(document.createElement('button'), { id: 'perfBtn', type: 'button', textContent: 'REC 0' });
  button.style.cssText = 'position:fixed;right:6px;top:40%;z-index:99;padding:6px 8px;border:0;border-radius:10px;background:#d8323f;color:#fff;font:800 12px system-ui';
  button.onclick = async () => {
    const mid = [...gaps].sort((a, b) => a - b)[gaps.length >> 1] || 0;
    const line = h => `${h.at}s ${h.ms}ms ${h.doing ?? `style:${h.style} ${h.script}`}`;
    const version = await window.caches?.keys().then(k => k.join(' '), () => '?');
    const text = [`Knightwise lag report ${version || ''}`, navigator.userAgent, `screen ${innerWidth}x${innerHeight} dpr ${devicePixelRatio}, typical frame ${mid.toFixed(1)}ms`,
      JSON.stringify(details()), `hitches over 40ms: ${hitches.length}`, ...[...hitches].sort((a, b) => b.ms - a.ms).slice(0, 25).map(line),
      'long frames:', ...[...long].sort((a, b) => b.ms - a.ms).slice(0, 15).map(line)].join('\n');
    try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
    catch { prompt('Copy this report', text); }
  };
  document.body.append(button);
  requestAnimationFrame(tick);
}
