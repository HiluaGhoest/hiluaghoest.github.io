import assert from 'node:assert';
import * as B from './blocks.js';
const s = { goal: 20, today: 0, xp: 0, mistakes: {}, count: {} };
let offer = B.deal(s, 'd', ['fork']);
assert(offer.card && !offer.boss);
assert.equal(B.deal(s, 'd', ['fork']), offer, 'the same one until it is answered');
B.start(s, 'd', false);
for (let i = 0; i < 5; i++) B.tally(s, 'd', true);
assert.equal(s.xp, 0, 'turned down pays nothing extra'); assert.equal(s.block.done, 1);
s.block.offer = { card: 'hearts' }; B.start(s, 'd', true);
for (let i = 0; i < 3; i++) B.tally(s, 'd', false);
assert.equal(B.active(s, 'd'), null, 'three misses end it'); assert.equal(s.xp, 0);
s.block.offer = { card: 'combo' }; B.start(s, 'd', true);
for (let i = 0; i < 5; i++) B.tally(s, 'd', true);
assert.equal(s.xp, B.bonus('combo', 20));
s.block.done = 3; s.block.offer = null; assert(B.deal(s, 'd', ['fork']).boss);
assert.equal(B.total(100), 10); assert.equal(B.total(20), 4);
assert.equal(B.active(s, 'tomorrow'), null);
console.log('blocks ok');
const n = { goal: 20, today: 0, xp: 0, mistakes: {}, count: {} };
for (let i = 0; i < 12; i++) {
  const one = B.deal(n, 'd', ['fork'], Math.random, true);
  assert(!one.boss && ['combo', 'spot'].includes(one.card));
  n.block.done++; n.block.past.push(one.card); n.block.offer = null;
}
console.log('easy ok');
