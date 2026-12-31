import assert from 'node:assert';
import { PATTERNS, createHaptics } from './haptics.js';

let time = 0;
const played = [], store = { vibrate: true, vibrateMs: 70 };
const buzz = createHaptics(store, { now: () => time, vibrate: p => (played.push(p), true) });

assert(buzz('check'));
assert.deepEqual(played.at(-1), [90, 60, 90], 'pulses scale, pauses do not');
assert(!buzz('tick'), 'a tick does not cut off a check');
assert(buzz('wrong'), 'something more important does');
time = 1000;
assert(buzz('tick'), 'free again once it has finished');
store.vibrate = false;
assert(!buzz('mate'), 'off means off');
store.vibrate = true; delete store.vibrateMs; time = 2000;
buzz('move');
assert.deepEqual(played.at(-1), PATTERNS.move);
console.log('haptics ok');
