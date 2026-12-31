// Reads explanations aloud with the phone's own voices.
const PIECE = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
export const speakable = text => text
  .replace(/O-O-O/g, 'castles queenside').replace(/O-O/g, 'castles kingside')
  .replace(/\b([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([QRBN]))?([+#])?/g, (all, p, from, x, to, promo, mark) =>
    [PIECE[p], from, x && 'takes', to, promo && 'promotes to ' + PIECE[promo],
      mark === '+' ? 'check' : mark === '#' ? 'checkmate' : ''].filter(Boolean).join(' '));

export const supported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
export const voices = () => supported() ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : [];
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
  if (!supported()) return onProblem('This browser cannot read text aloud.');
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  stop();
  const u = current = new SpeechSynthesisUtterance(speakable(text));
  u.lang = 'en-US';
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
    onProblem(`No sound from the phone’s voice (${why}, ${list.length} English voices). Check media volume and the text-to-speech settings.`);
  };
  u.onstart = () => clearTimeout(watchdog);
  u.onerror = e => { if (!['interrupted', 'canceled'].includes(e.error)) fail(e.error || 'error'); };
  const go = () => {
    speechSynthesis.resume();
    speechSynthesis.speak(u);
    watchdog = setTimeout(() => fail('it never started'), 4000);
  };
  // Android drops a sentence queued right after cancel(). Otherwise speak at once, inside the tap.
  if (busy) timer = setTimeout(go, 150);
  else go();
}
