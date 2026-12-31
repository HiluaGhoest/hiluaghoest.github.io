// Reads explanations aloud with the phone's own voices.
import { tr, lang, locale } from './i18n.js';
// How moves are said, in each language's letters and words.
const SAID = lang === 'pt'
  ? { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C', pieces: { R: 'rei', D: 'dama', T: 'torre', B: 'bispo', C: 'cavalo' }, long: 'roque grande', short: 'roque pequeno', takes: 'toma', promotes: 'promove a', check: 'xeque', mate: 'xeque-mate' }
  : { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N', pieces: { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' }, long: 'castles queenside', short: 'castles kingside', takes: 'takes', promotes: 'promotes to', check: 'check', mate: 'checkmate' };
const LETTERS = `${SAID.K}${SAID.Q}${SAID.R}${SAID.B}${SAID.N}`;
const MOVE = new RegExp(`\\b([${LETTERS}])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([${LETTERS}]))?([+#])?`, 'g');
export const speakable = text => text
  .replace(/O-O-O/g, SAID.long).replace(/O-O/g, SAID.short)
  .replace(MOVE, (all, p, from, x, to, promo, mark) =>
    [SAID.pieces[p], from, x && SAID.takes, to, promo && `${SAID.promotes} ${SAID.pieces[promo]}`,
      mark === '+' ? SAID.check : mark === '#' ? SAID.mate : ''].filter(Boolean).join(' '));

export const supported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const voices = () => supported() ? speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(lang)) : [];
export const keyOf = v => [v.voiceURI, v.name, v.lang].join('|');
if (supported()) speechSynthesis.getVoices();   // some phones only load the list after the first ask

let current = null, timer = 0, watchdog = 0;    // keeping `current` stops Chrome discarding it mid-sentence
export const speaking = () => supported() && (speechSynthesis.speaking || speechSynthesis.pending);
export function stop() {
  clearTimeout(timer); clearTimeout(watchdog);
  current = null;
  if (supported() && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
}
// onProblem(message) is called if nothing comes out, so silence is never unexplained.
export function speak(text, { voice: wanted = '', rate = 1, onProblem = () => {} } = {}) {
  if (!supported()) return onProblem(tr('This browser cannot read text aloud.'));
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  stop();
  const u = current = new SpeechSynthesisUtterance(speakable(text));
  u.lang = lang === 'pt' ? locale : 'en-US';
  // Leave the phone's default voice alone unless it is not an English one.
  const list = voices(), preferred = list.find(v => v.default);
  const chosen = list.find(v => keyOf(v) === wanted);
  const voice = chosen || preferred || list.find(v => v.localService) || list[0];
  if (voice && (chosen || voice !== preferred)) u.voice = voice;
  // Android ignores `voice` and goes by the language tag, so set that to match.
  if (chosen) u.lang = chosen.lang.replace('_', '-');
  u.rate = rate;
  const fail = why => {
    if (current !== u) return;
    clearTimeout(watchdog);
    onProblem(tr('No sound from the phone’s voice ({why}, {n} voices). Check media volume and the text-to-speech settings.', { why, n: list.length }));
  };
  u.onstart = () => clearTimeout(watchdog);
  u.onerror = e => { if (!['interrupted', 'canceled'].includes(e.error)) fail(e.error || 'error'); };
  const go = () => {
    speechSynthesis.resume();
    speechSynthesis.speak(u);
    watchdog = setTimeout(() => fail(tr('it never started')), 4000);
  };
  // Android drops a sentence queued right after cancel(). Otherwise speak at once, inside the tap.
  if (busy) timer = setTimeout(go, 150);
  else go();
}
