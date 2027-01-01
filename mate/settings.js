// The settings dialog, including the reading voice and test mode.
import * as Perf from './perf.js';
import { tr } from './i18n.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import * as speech from './speech.js';
import * as V from './screens.js';

const $ = id => document.getElementById(id);
const BACKUP = 'mate2-real';             // test mode keeps the real save aside under this until the player leaves it
const testing = () => { try { return !!localStorage.getItem(BACKUP); } catch { return false; } };
let app;                                 // { store, save, changed, read, sfx, paintBars, freeze }

export function fill() {
  const { store } = app;
  V.settingChoices(speech.voices().map(v => [speech.keyOf(v), `${v.name} (${v.lang})`]));
  $('autoNext').checked = store.autoNext;
  $('plain').checked = store.plain;
  $('autoExplain').checked = store.autoExplain;
  $('autoExplainSolved').checked = store.autoExplainSolved;
  $('vibrate').checked = store.vibrate;
  $('vibrateUi').checked = store.vibrateUi;
  $('vibrateMs').value = store.vibrateMs;
  $('vibrateMsText').textContent = `${store.vibrateMs} ms`;
  $('sound').checked = store.sound;
  $('volume').value = store.volume;
  $('speak').checked = store.speak;
  $('speak').disabled = !speech.supported();
  $('rate').value = store.rate;
  reveal();
}
// Options only show while the thing they adjust is on. The voice page is always there: the Read button uses it.
function reveal() {
  $('volumeRow').hidden = !app.store.sound;
  $('vibrateMore').hidden = !app.store.vibrate;
}
function page(voice) {
  $('mainPage').hidden = voice;
  $('voicePage').hidden = !voice;
  $('settings').scrollTop = 0;
}
function setting(id, key, value, then) { $(id).onchange = e => app.changed(key, value(e), then); }
const checked = e => e.target.checked, number = e => +e.target.value;
function testVoice() {
  $('speechNote').textContent = tr('Playing: {name}', { name: $('voice').querySelector('[aria-checked=true]').textContent.trim() });
  $('speechNote').hidden = false;
  app.read(tr('Knight takes f3, check. This is how I sound.'));
}
const PICKERS = { theme: 'theme', voice: 'voiceName', lang: 'lang' };
let taps = 0;                            // on the version number: seven open the testing box

function showTestMode(message) {
  const on = testing();
  $('testEntry').hidden = on;
  $('testLeave').hidden = !on;
  $('testNote').textContent = message || (on ? tr('Test mode is on. Your real progress is kept aside, and anything you do now is thrown away when you leave.') : '');
}
function swapSave(write) {
  try { write(); } catch { return showTestMode(tr('This browser would not store the copy, so nothing changed.')); }
  app.freeze();
  location.reload();
}
function applyCode() {
  const code = $('testCode').value.trim().toLowerCase();
  if (code === 'perf') return Perf.toggle();
  if (code !== 'unlockall' && code !== 'startfresh') return showTestMode(code ? tr('That code does nothing.') : '');
  app.save();
  const { lang, theme, economy } = app.store;
  const copy = code === 'startfresh' ? { lang, theme, economy } : R.maxed(app.store, P.dayOf());
  swapSave(() => {
    // already in test mode: the real save is the one set aside, never this copy
    if (!testing()) localStorage.setItem(BACKUP, JSON.stringify(app.store));
    localStorage.setItem('mate2', JSON.stringify(copy));
  });
}

function saveBackup() {
  app.save();
  const url = URL.createObjectURL(new Blob([JSON.stringify(app.store)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `knightwise-backup-${P.dayOf()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $('backupNote').textContent = tr('Backup saved to your downloads.');
}
let pending = null;                       // a chosen backup waiting for a second tap
async function chooseBackup() {
  const file = $('backupFile').files[0];
  $('backupFile').value = '';
  if (!file) return;
  pending = P.readBackup(await file.text());
  $('backupNote').textContent = pending
    ? tr('That backup has {xp} XP and {solved} puzzles solved. You have {myXp} XP and {mySolved}. Tap “Replace my progress” to use it.', { xp: pending.xp, solved: pending.solved, myXp: app.store.xp, mySolved: app.store.solved })
    : tr('That file is not a Knightwise backup.');
  $('backupLoad').textContent = pending ? tr('Replace my progress') : tr('Restore');
}
function loadBackup() {
  if (!pending) return $('backupFile').click();
  try { localStorage.setItem('mate2', JSON.stringify(pending)); }
  catch { return ($('backupNote').textContent = tr('This browser would not store it, so nothing changed.')); }
  app.freeze();
  location.reload();
}

// The You tab holds the backup buttons; each visit starts them fresh.
export function resetBackup() {
  pending = null;
  $('backupNote').textContent = '';
  $('backupLoad').textContent = tr('Restore');
}
async function showVersion() {
  const name = (await window.caches?.keys().catch(() => []))?.find(k => k.startsWith('knightwise-'));
  if (name) $('versionBtn').textContent = `Knightwise ${name.split('-')[1]}`;
}
export function open() {
  fill();
  page(false);
  taps = 0;
  $('testCode').value = '';
  showTestMode();
  $('testing').hidden = !testing();
  showVersion();
  $('offline').textContent = navigator.serviceWorker?.controller
    ? tr('Saved on this device. You can use it without internet.')
    : tr('Not saved yet. Open the app once over https while online.');
  $('settings').showModal();
  app.paintBars();
}

export function init(context) {
  app = context;
  if (speech.supported()) speechSynthesis.addEventListener?.('voiceschanged', fill);
  setting('autoNext', 'autoNext', checked);
  setting('plain', 'plain', checked);
  setting('autoExplain', 'autoExplain', checked);
  setting('autoExplainSolved', 'autoExplainSolved', checked);
  // the whole app is drawn in one language, so changing it starts it again
  const restart = () => { app.save(); location.reload(); };
  setting('vibrate', 'vibrate', checked, () => app.store.vibrate && navigator.vibrate?.(150));
  setting('vibrateUi', 'vibrateUi', checked);
  setting('vibrateMs', 'vibrateMs', number, () => {
    $('vibrateMsText').textContent = `${app.store.vibrateMs} ms`;
    if (app.store.vibrate) navigator.vibrate?.(app.store.vibrateMs);
  });
  setting('sound', 'sound', checked, () => app.sfx.good());
  setting('volume', 'volume', number, () => app.sfx.good());
  setting('speak', 'speak', checked, () => (app.store.replayVoice = null, app.save(), app.store.speak ? app.read(tr('I will read my explanations out loud.')) : speech.stop()));
  setting('rate', 'rate', number);
  $('testVoice').onclick = testVoice;
  $('voiceOpen').onclick = () => page(true);
  $('voiceBack').onclick = () => page(false);
  $('versionBtn').onclick = () => { if (++taps >= 7) { $('testing').hidden = false; $('testing').scrollIntoView(); } };
  $('settings').addEventListener('click', e => {
    const b = e.target.closest('.opt'), row = b?.parentElement.id;
    if (!b || !PICKERS[row]) return;
    if (row === 'lang' && b.dataset.v === app.store.lang) return;
    app.changed(PICKERS[row], b.dataset.v, row === 'voice' ? testVoice : row === 'lang' ? restart : null);
  });
  $('testApply').onclick = applyCode;
  $('backupSave').onclick = saveBackup;
  $('backupLoad').onclick = loadBackup;
  $('backupFile').onchange = chooseBackup;
  $('testCode').onkeydown = e => { if (e.key === 'Enter') applyCode(); };
  $('testLeave').onclick = () => swapSave(() => {
    localStorage.setItem('mate2', localStorage.getItem(BACKUP));
    localStorage.removeItem(BACKUP);
  });
}
