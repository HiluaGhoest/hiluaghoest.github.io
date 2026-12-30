// Reads explanations aloud with the phone's own offline voices.
const PIECE = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
export const speakable = text => text
  .replace(/O-O-O/g, 'castles queenside').replace(/O-O/g, 'castles kingside')
  .replace(/\b([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([QRBN]))?([+#])?/g, (all, p, from, x, to, promo, mark) =>
    [PIECE[p], from, x && 'takes', to, promo && 'promotes to ' + PIECE[promo],
      mark === '+' ? 'check' : mark === '#' ? 'checkmate' : ''].filter(Boolean).join(' '));

export const supported = () => 'speechSynthesis' in window;
export function stop() { if (supported()) speechSynthesis.cancel(); }
export function speak(text) {
  if (!supported()) return;
  stop();
  const u = new SpeechSynthesisUtterance(speakable(text));
  u.lang = 'en-US';
  const voices = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en'));
  const voice = voices.find(v => v.localService) || voices[0];
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
