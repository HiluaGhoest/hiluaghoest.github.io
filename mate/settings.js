// The settings dialog, including the reading voice and test mode.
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
  $('vibrate').checked = store.vibrate;
  $('vibrateUi').checked = store.vibrateUi;
  $('vibrateMs').value = store.vibrateMs;
  $('vibrateMsText').textContent = `${store.vibrateMs} ms`;
  $('playerName').value = store.name;
  $('sound').checked = store.sound;
  $('volume').value = store.volume;
  $('speak').checked = store.speak;
  $('speak').disabled = !speech.supported();
  $('rate').value = store.rate;
}
function setting(id, key, value, then) { $(id).onchange = e => app.changed(key, value(e), then); }
const checked = e => e.target.checked, number = e => +e.target.value;
function testVoice() {
  $('speechNote').textContent = `Playing: ${$('voice').querySelector('[aria-checked=true]').textContent.trim()}`;
  $('speechNote').hidden = false;
  app.read('Knight takes f3, check. This is how I sound.');
}
const PICKERS = { dailyGoal: 'goal', weekGoal_: 'weekGoal', theme: 'theme', voice: 'voiceName' };

function showTestMode(message) {
  const on = testing();
  $('testEntry').hidden = on;
  $('backup').hidden = on;
  $('testLeave').hidden = !on;
  $('testNote').textContent = message || (on ? 'Test mode is on: everything is unlocked. Your real progress is kept aside, and anything you do now is thrown away when you leave.' : '');
}
function swapSave(write) {
  try { write(); } catch { return showTestMode('This browser would not store the copy, so nothing changed.'); }
  app.freeze();
  location.reload();
}
function applyCode() {
  const code = $('testCode').value.trim().toLowerCase();
  if (code !== 'unlockall') return showTestMode(code ? 'That code does nothing.' : '');
  app.save();
  swapSave(() => {
    localStorage.setItem(BACKUP, JSON.stringify(app.store));
    localStorage.setItem('mate2', JSON.stringify(R.maxed(app.store, P.dayOf())));
  });
}

function saveBackup() {
  app.save();
  const url = URL.createObjectURL(new Blob([JSON.stringify(app.store)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `knightwise-backup-${P.dayOf()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $('backupNote').textContent = 'Backup saved to your downloads.';
}
let pending = null;                       // a chosen backup waiting for a second tap
async function chooseBackup() {
  const file = $('backupFile').files[0];
  $('backupFile').value = '';
  if (!file) return;
  pending = P.readBackup(await file.text());
  $('backupNote').textContent = pending
    ? `That backup has ${pending.xp} XP and ${pending.solved} puzzles solved. You have ${app.store.xp} XP and ${app.store.solved}. Tap “Replace my progress” to use it.`
    : 'That file is not a Knightwise backup.';
  $('backupLoad').textContent = pending ? 'Replace my progress' : 'Restore';
}
function loadBackup() {
  if (!pending) return $('backupFile').click();
  try { localStorage.setItem('mate2', JSON.stringify(pending)); }
  catch { return ($('backupNote').textContent = 'This browser would not store it, so nothing changed.'); }
  app.freeze();
  location.reload();
}

export function open(section) {
  fill();
  pending = null;
  $('backupNote').textContent = '';
  $('backupLoad').textContent = 'Restore';
  $('testCode').value = '';
  showTestMode();
  $('offline').textContent = navigator.serviceWorker?.controller
    ? 'Saved on this device. You can use it without internet.'
    : 'Not saved yet. Open the app once over https while online.';
  $('settings').showModal();
  if (typeof section === 'string') $(section).scrollIntoView();
  app.paintBars();
}

export function init(context) {
  app = context;
  if (speech.supported()) speechSynthesis.addEventListener?.('voiceschanged', fill);
  setting('autoNext', 'autoNext', checked);
  setting('vibrate', 'vibrate', checked, () => app.store.vibrate && navigator.vibrate?.(150));
  setting('vibrateUi', 'vibrateUi', checked);
  setting('vibrateMs', 'vibrateMs', number, () => {
    $('vibrateMsText').textContent = `${app.store.vibrateMs} ms`;
    if (app.store.vibrate) navigator.vibrate?.(app.store.vibrateMs);
  });
  setting('playerName', 'name', e => (e.target.value = e.target.value.replace(/[<>&"]/g, '').trim().slice(0, 16)));
  setting('sound', 'sound', checked, () => app.sfx.good());
  setting('volume', 'volume', number, () => app.sfx.good());
  setting('speak', 'speak', checked, () => (app.store.speak ? app.read('I will read my explanations out loud.') : speech.stop()));
  setting('rate', 'rate', number);
  $('testVoice').onclick = testVoice;
  $('settings').addEventListener('click', e => {
    const b = e.target.closest('.opt'), row = b?.parentElement.id;
    if (!b || !PICKERS[row]) return;
    app.changed(PICKERS[row], row === 'dailyGoal' || row === 'weekGoal_' ? +b.dataset.v : b.dataset.v, row === 'voice' ? testVoice : null);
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
