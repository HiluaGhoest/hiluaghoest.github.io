import assert from 'assert';
import { faithful } from '../coach.js';
const facts = 'Fork: your knight attacks the king on d5 and the rook on a4 at the same time.';
assert(faithful('Nice! Your knight hits the king on d5 and the rook on a4 at once.', facts));
assert(!faithful('Your knight also attacks the queen on d5.', facts));
assert(!faithful('Now play Qxh7 and you are done.', facts));
assert(!faithful('Your knight controls e6.', facts));
console.log('coach guard ok');
