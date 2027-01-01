import assert from 'node:assert';
import * as B from './blocks.js';
const s = { goal: 20, today: 0, xp: 0, mistakes: {}, count: {} };
let cards = B.deal(s, 'd', ['fork']);
assert.equal(cards.length, 2); assert.notEqual(cards[0].card, cards[1].card);
assert.equal(B.deal(s, 'd', ['fork']), cards, 'the same two until one is taken');
s.block.offer = [{ card: 'hearts' }, { card: 'combo' }];
B.start(s, 'd', 0);
for (let i = 0; i < 3; i++) B.tally(s, 'd', false);
assert.equal(B.active(s, 'd'), null, 'three misses end it'); assert.equal(s.block.done, 1); assert.equal(s.xp, 0);
s.block.offer = [{ card: 'combo' }, { card: 'calm' }]; B.start(s, 'd', 0);
for (let i = 0; i < 5; i++) B.tally(s, 'd', true);
assert.equal(s.xp, 2 * B.unit(20)); assert.equal(s.block.last.clean, 5);
s.block.done = 3; assert(B.deal(s, 'd', ['fork']).every(c => c.boss));
assert.equal(B.total(100), 10); assert.equal(B.total(20), 4);
assert.equal(B.active(s, 'tomorrow'), null);
console.log('blocks ok');
// beginners: two friendly cards every time, even on the fourth block and after one was just played
const n = { goal: 20, today: 0, xp: 0, mistakes: {}, count: {} };
for (let i = 0; i < 8; i++) {
  const two = B.deal(n, 'd', ['fork'], Math.random, true);
  assert(two.every(c => !c.boss && ['combo', 'calm', 'spot'].includes(c.card)) && two[0].card !== two[1].card);
  n.block.done++; n.block.past.push(two[0].card); n.block.offer = null;
}
console.log('easy ok');
