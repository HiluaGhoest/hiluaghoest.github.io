// The app's language. English text is written where it is used and doubles as the key; other
// languages live in one file each (lang-pt.js). Changing language reloads the app, so it is read once.
import PT from './lang-pt.js';

const chosen = () => { try { return JSON.parse(localStorage.getItem('mate2'))?.lang || ''; } catch { return ''; } };
const phone = () => { try { return /^pt/i.test(navigator.language) ? 'pt' : 'en'; } catch { return 'en'; } };
// without a browser (the tests) it is always English
export const lang = typeof localStorage === 'undefined' ? 'en' : chosen() || phone();
export const locale = lang === 'pt' ? 'pt-BR' : 'en';

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (all, k) => vars[k] ?? all) : s);
export const tr = (text, vars) => fill((lang === 'pt' && PT[text]) || text, vars);
// one thing, or several: {n} is filled in
export const trn = (n, one, many, vars) => tr(n === 1 ? one : many, { n, ...vars });
// Moves in the letters Brazilian books use: rei R, dama D, torre T, bispo B, cavalo C.
const PIECE = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' };
export const san = move => (lang === 'pt' ? move.replace(/[KQRBN]/g, c => PIECE[c]) : move);

// Words already in index.html.
export function translatePage(root = document) {
  if (lang === 'en') return;
  document.documentElement.lang = locale;
  const walker = document.createTreeWalker(root.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    const text = node.nodeValue.trim().replace(/\s+/g, ' ');
    if (text && PT[text]) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), PT[text]);
  }
  for (const el of root.body.querySelectorAll('[aria-label],[title],[placeholder]'))
    for (const name of ['aria-label', 'title', 'placeholder']) {
      const v = el.getAttribute(name);
      if (v && PT[v]) el.setAttribute(name, PT[v]);
    }
}
