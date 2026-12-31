// Turns chess positions into plain-English facts. No LLM, no DOM, no engine:
// app.js passes in the engine's verdict, everything else is computed here.
let Chess;
export function setChess(C) { Chess = C; }

export const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const FILES = 'abcdefgh';
const SIDE = c => (c === 'w' ? 'White' : 'Black');
const other = c => (c === 'w' ? 'b' : 'w');

export const toMove = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
export const uciOf = m => m.from + m.to + (m.promotion || '');

/* ---------- board geometry ---------- */
const xy = s => [FILES.indexOf(s[0]), +s[1] - 1];
const sqn = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? FILES[f] + (r + 1) : null);

function pieces(game) {
  const map = {};
  game.board().forEach((row, i) => row.forEach((p, f) => { if (p) map[sqn(f, 7 - i)] = p; }));
  return map;
}

// Does the piece on `from` attack `to`?
function hits(map, from, to) {
  const p = map[from];
  if (!p || from === to) return false;
  const [ff, fr] = xy(from), [tf, tr] = xy(to);
  const dx = tf - ff, dy = tr - fr, ax = Math.abs(dx), ay = Math.abs(dy);
  if (p.type === 'n') return ax * ay === 2;
  if (p.type === 'k') return Math.max(ax, ay) === 1;
  if (p.type === 'p') return ax === 1 && dy === (p.color === 'w' ? 1 : -1);
  const straight = dx === 0 || dy === 0, diag = ax === ay;
  if (!(p.type === 'r' ? straight : p.type === 'b' ? diag : straight || diag)) return false;
  for (let i = 1; i < Math.max(ax, ay); i++)
    if (map[sqn(ff + Math.sign(dx) * i, fr + Math.sign(dy) * i)]) return false;
  return true;
}
const attackers = (map, sq, color) => Object.keys(map).filter(s => map[s].color === color && hits(map, s, sq));
const kingOf = (map, color) => Object.keys(map).find(s => map[s].type === 'k' && map[s].color === color);

// First two pieces along a ray, for pins and skewers.
function ray(map, from, dx, dy) {
  const [f, r] = xy(from), found = [];
  for (let i = 1; found.length < 2; i++) {
    const s = sqn(f + dx * i, r + dy * i);
    if (!s) break;
    if (map[s]) found.push(s);
  }
  return found;
}
const DIRS = { r: [[1, 0], [-1, 0], [0, 1], [0, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
DIRS.q = DIRS.r.concat(DIRS.b);

export function sanLine(fen, ucis) {
  const g = new Chess(fen), out = [];
  for (const u of ucis) {
    const m = g.move(toMove(u));
    if (!m) break;
    out.push(m.san);
  }
  return out;
}

// Material from `color`'s point of view.
function balance(game, color) {
  return Object.values(pieces(game)).reduce((n, p) =>
    n + (p.type === 'k' ? 0 : (p.color === color ? 1 : -1) * VAL[p.type]), 0);
}

// Net material change over a line, only counted at quiet points so that a
// half-finished trade is never reported as a loss or a win.
export function swing(fen, ucis, color, maxPlies = 8) {
  const g = new Chess(fen), start = balance(g, color);
  const plies = [];
  for (const u of ucis.slice(0, maxPlies + 1)) {
    const m = g.move(toMove(u));
    if (!m) break;
    plies.push({ m, diff: balance(g, color) - start });
  }
  let end = Math.min(plies.length, maxPlies) - 1;
  while (end >= 0 && plies[end + 1] && (plies[end + 1].m.captured || plies[end + 1].m.promotion)) end--;
  if (end < 0) return { diff: 0, lost: [], won: [] };
  const lost = [], won = [];
  for (const { m } of plies.slice(0, end + 1))
    if (m.captured) (m.color === color ? won : lost).push(m.captured);
  // cancel like-for-like trades
  for (let i = won.length - 1; i >= 0; i--) {
    const j = lost.indexOf(won[i]);
    if (j >= 0) { won.splice(i, 1); lost.splice(j, 1); }
  }
  return { diff: plies[end].diff, lost, won };
}

const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const aPieces = types => {
  const count = {};
  types.sort((a, b) => VAL[b] - VAL[a]).forEach(t => (count[t] = (count[t] || 0) + 1));
  return list(Object.entries(count).map(([t, n]) => (n === 1 ? 'a ' : ['two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n - 2] + ' ') + NAME[t] + (n > 1 ? 's' : '')));
};

/* ---------- checkmate ---------- */
function mateFacts(game) {
  const loser = game.turn(), winner = other(loser), map = pieces(game);
  const king = kingOf(map, loser);
  const checkers = attackers(map, king, winner);
  const noKing = { ...map };
  delete noKing[king];
  const [f, r] = xy(king), covered = [], own = [];
  for (const [dx, dy] of DIRS.q) {
    const s = sqn(f + dx, r + dy);
    if (!s) continue;
    if (map[s] && map[s].color === loser) { own.push(s); continue; }
    const by = attackers(noKing, s, winner);
    if (by.length) covered.push({ s, by: by[0], guard: checkers.includes(s) });
  }
  const out = [`Checkmate. The ${SIDE(loser)} king on ${king} is attacked by ${list(checkers.map(s => `the ${NAME[map[s].type]} on ${s}`))}.`];
  if (covered.length) {
    const byPiece = {};
    covered.filter(c => !c.guard).forEach(c => (byPiece[c.by] ||= []).push(c.s));
    const parts = Object.entries(byPiece).map(([by, ss]) => `the ${NAME[map[by].type]} on ${by} covers ${list(ss)}`)
      .concat(covered.filter(c => c.guard).map(c => `the king cannot take on ${c.s} because your ${NAME[map[c.by].type]} protects it`));
    out.push('No escape: ' + parts.join('; ') + '.');
  }
  if (own.length) out.push(`Its own pieces block ${list(own)}.`);
  out.push(checkers.length > 1
    ? 'With two attackers at once, blocking or capturing cannot save it.'
    : 'Nothing can capture the attacker or block the line.');
  return { sentences: out, arrows: [...checkers.map(s => [s, king]), ...covered.filter(c => !checkers.includes(c.by)).slice(0, 4).map(c => [c.by, c.s])] };
}

/* ---------- what a good move does ---------- */
function motifs(fen, uci, spoil = true) {
  const g = new Chess(fen);
  const before = pieces(g);
  const m = g.move(toMove(uci));
  const map = pieces(g), me = m.color, them = other(me);
  const sentences = [], arrows = [];
  const piece = map[m.to];
  const label = s => `the ${NAME[map[s].type]} on ${s}`;
  const loose = (s, byType) => !attackers(map, s, map[s].color).length || VAL[map[s].type] > VAL[byType];

  if (m.captured) {
    const defended = attackers(map, m.to, them).length > 0;
    if (!defended) sentences.push(`It takes a ${NAME[m.captured]} that nothing defends.`);
    else if (VAL[m.captured] > VAL[piece.type]) sentences.push(`It wins material: your ${NAME[piece.type]} takes a more valuable ${NAME[m.captured]}.`);
    else if (VAL[m.captured] < VAL[piece.type]) sentences.push(`It gives up the ${NAME[piece.type]} for a ${NAME[m.captured]}, a sacrifice.`);
    else sentences.push(`It trades on ${m.to}.`);
  }
  if (m.promotion) sentences.push(`Your pawn promotes to a ${NAME[m.promotion]}.`);

  // fork
  const targets = Object.keys(map).filter(s => map[s].color === them && hits(map, m.to, s) && map[s].type !== 'p' &&
    (map[s].type === 'k' || loose(s, piece.type)));
  if (targets.length >= 2) {
    sentences.push(`Fork: your ${NAME[piece.type]} attacks ${list(targets.map(label))} at the same time.`);
    targets.forEach(s => arrows.push([m.to, s]));
  }

  // discovered attack: another of your pieces gained a target
  let discovered = false;
  for (const s of Object.keys(map)) {
    if (s === m.to || map[s].color !== me || !'rbq'.includes(map[s].type) || m.san.startsWith('O-O')) continue;
    for (const t of Object.keys(map)) {
      if (map[t].color !== them || map[t].type === 'p' || !hits(map, s, t) || hits(before, s, t)) continue;
      if (map[t].type !== 'k' && !loose(t, map[s].type)) continue;
      sentences.push(`Discovered ${map[t].type === 'k' ? 'check' : 'attack'}: moving away opens ${label(s)} onto ${label(t)}.`);
      arrows.push([s, t]);
      discovered = true;
    }
  }

  if (g.in_check() && !discovered && targets.length < 2) {
    sentences.push('It gives check, so the reply is forced.');
    arrows.push([m.to, kingOf(map, them)]);
  }

  // pin and skewer
  if (DIRS[piece.type]) {
    for (const [dx, dy] of DIRS[piece.type]) {
      const [a, b] = ray(map, m.to, dx, dy);
      if (!b || map[a].color !== them || map[b].color !== them) continue;
      const va = VAL[map[a].type], vb = VAL[map[b].type];
      if (map[a].type !== 'p' && vb > va && (map[b].type === 'k' || loose(b, piece.type))) {
        sentences.push(`Pin: ${label(a)} is stuck in front of ${label(b)}.`);
        arrows.push([m.to, b]);
      } else if (va > vb && map[a].type !== 'p' && map[b].type !== 'p' && (map[a].type === 'k' || va > VAL[piece.type]) && loose(b, piece.type)) {
        sentences.push(`Skewer: when ${label(a)} moves away, ${label(b)} behind it falls.`);
        arrows.push([m.to, b]);
      }
    }
  }

  // threat of mate next move
  if (!g.in_check() && !g.game_over()) {
    const parts = g.fen().split(' ');
    parts[1] = me; parts[3] = '-';
    const t = new Chess(parts.join(' '));
    const mate = t.moves({ verbose: true }).find(x => { t.move(x); const c = t.in_checkmate(); t.undo(); return c; });
    if (mate && !spoil) sentences.push('It creates a serious threat.');
    else if (mate) {
      sentences.push(`It threatens ${mate.san}, which would be checkmate.`);
      arrows.push([mate.from, mate.to]);
    }
  }
  return { m, game: g, sentences, arrows };
}

/* ---------- what a move changes on the board ---------- */
const at = (map, s) => `${NAME[map[s].type]} on ${s}`;
// Attacked by something cheaper, or attacked and not defended at all.
function inDanger(map, sq) {
  const p = map[sq], foes = attackers(map, sq, other(p.color));
  if (!foes.length) return false;
  return !attackers(map, sq, p.color).length || foes.some(f => map[f].type !== 'k' && VAL[map[f].type] < VAL[p.type]);
}
const passed = (map, sq) => {
  const [f, r] = xy(sq), me = map[sq].color, dir = me === 'w' ? 1 : -1;
  return !Object.keys(map).some(s => map[s].type === 'p' && map[s].color !== me && Math.abs(xy(s)[0] - f) <= 1 && (xy(s)[1] - r) * dir > 0);
};
// Plain effects of one move, most important first. Nothing here depends on moves still to come.
export function deeds(fen, uci) {
  const g = new Chess(fen), checked = g.in_check(), before = pieces(g);
  const m = g.move(toMove(uci)), map = pieces(g), me = m.color, them = other(me), out = [];
  if (checked) out.push('It gets you out of check.');
  const newly = Object.keys(map).filter(s => map[s].color === them && !'pk'.includes(map[s].type) && inDanger(map, s) &&
    !(before[s]?.color === them && inDanger(before, s))).sort((a, b) => VAL[map[b].type] - VAL[map[a].type])[0];
  if (newly) out.push(`It attacks the ${at(map, newly)}.`);
  const saved = Object.keys(map).find(s => s !== m.to && map[s].color === me && map[s].type !== 'k' && before[s] && inDanger(before, s) && !inDanger(map, s));
  if (saved) out.push(`It takes care of your ${at(map, saved)}, which was in danger.`);
  if (m.piece !== 'k' && before[m.from] && inDanger(before, m.from) && !inDanger(map, m.to) && !m.captured)
    out.push(`It moves your ${NAME[m.piece]} out of danger.`);
  const king = kingOf(map, them), [kf, kr] = xy(king);
  const sealed = DIRS.q.map(([dx, dy]) => sqn(kf + dx, kr + dy)).filter(s => s && !map[s] && hits(map, m.to, s) && !attackers(before, s, me).length);
  if (sealed.length) out.push(`It takes ${list(sealed)} away from their king.`);
  if (m.piece === 'p' && !m.promotion && passed(map, m.to)) out.push('It pushes your passed pawn closer to promoting.');
  const men = Object.values(map).filter(p => !'pk'.includes(p.type)).length;
  if (m.piece === 'k' && men <= 3 && !checked) out.push('It brings your king into the fight, which matters with so few pieces left.');
  if ('rq'.includes(m.piece)) {
    const [f, r] = xy(m.to), file = Object.keys(map).filter(s => xy(s)[0] === f && map[s].type === 'p');
    if (!file.length && xy(m.from)[0] !== f) out.push(`It puts your ${NAME[m.piece]} on the open ${FILES[f]} file.`);
    else if (r === (me === 'w' ? 6 : 1) && xy(m.from)[1] !== r) out.push(`It plants your ${NAME[m.piece]} on their second rank.`);
  }
  return out.slice(0, 2);
}

// line[0] is the correct move being explained; the rest is how it plays out.
// The puzzle's own tags, used when the board alone gives nothing specific to say. Most telling first.
const ABOUT = {
  backRankMate: 'a back rank mate: the king is stuck behind its own pieces',
  smotheredMate: 'a smothered mate: the king is boxed in by its own pieces',
  doubleCheck: 'a double check, which only a king move can answer',
  discoveredCheck: 'a discovered check: one piece moves and another gives check',
  fork: 'a fork: one piece attacking two things at once',
  pin: 'a pin: a piece that cannot move because something bigger stands behind it',
  skewer: 'a skewer: attack a big piece and take what is behind it',
  discoveredAttack: 'a discovered attack: moving one piece opens the line of another',
  deflection: 'deflection: dragging a defender away from its job',
  attraction: 'attraction: luring a piece onto a bad square',
  capturingDefender: 'removing the defender',
  interference: 'interference: cutting the line between a piece and what it protects',
  intermezzo: 'an in-between move: a bigger threat before the expected reply',
  clearance: 'clearance: moving your own piece out of the way',
  xRayAttack: 'an x-ray: a piece acting through another one',
  trappedPiece: 'a trapped piece with nowhere safe to go',
  hangingPiece: 'a loose piece that is not defended well enough',
  zugzwang: 'zugzwang: any move they make only hurts them',
  promotion: 'getting a pawn through to promote',
  advancedPawn: 'a dangerous advanced pawn',
  exposedKing: 'a king with too little cover',
  sacrifice: 'a sacrifice: giving up material to get something better',
  quietMove: 'a quiet move: the key is neither a check nor a capture',
};
const GENERIC = /^(That is the right idea|It is a quiet move|The point is what follows|It gives check, so|It trades on|It creates a serious threat)/;
export const about = themes => {
  const key = Object.keys(ABOUT).find(k => themes.includes(k));
  return key ? `This puzzle turns on ${ABOUT[key]}.` : '';
};

export function explainCorrect(fen, line, { spoil = true, themes = [] } = {}) {
  const { m, game, sentences, arrows } = motifs(fen, line[0], spoil);
  if (game.in_checkmate()) return { san: m.san, ...mateFacts(game) };

  const end = new Chess(fen);
  line.forEach(u => end.move(toMove(u)));
  const rest = sanLine(game.fen(), line.slice(1));
  if (line.length > 1 && !spoil) {
    if (!sentences.length) sentences.push('That is the right idea. Keep going.');
  } else if (line.length > 1) {
    if (end.in_checkmate()) {
      const n = Math.ceil(line.length / 2);
      sentences.push(`It forces checkmate in ${n}: ${rest.join(', ')}.`);
    } else {
      const s = swing(fen, line, m.color, line.length);
      const value = a => a.reduce((t, x) => t + VAL[x], 0);
      if (end.history({ verbose: true }).some((x, i) => i % 2 === 0 && x.promotion) && !m.promotion)
        sentences.push(`It gets your pawn through to promote: ${rest.join(', ')}.`);
      else if (s.diff > 0 && value(s.won) > value(s.lost))
        sentences.push(`By the end of the line you come out ahead, winning ${aPieces(s.won)}${s.lost.length ? ' for ' + aPieces(s.lost) : ''}.`);
      else if (rest.length) sentences.push(`The point is what follows: ${rest.join(', ')}.`);
    }
  } else if (!sentences.length) {
    const toGo = m.color === 'w' ? 8 - +m.to[1] : +m.to[1] - 1;
    sentences.push(m.piece === 'p' && toGo <= 2
      ? `Your pawn is now ${toGo === 1 ? 'one step' : 'two steps'} from promoting.`
      : 'It is a quiet move that improves your position.');
  }
  if (sentences.every(x => GENERIC.test(x))) {
    const idea = about(themes), done = deeds(fen, line[0]);
    if (done.length) {
      // say what the move does, and drop the lines that said nothing
      const rest = sentences.filter(x => !/^(That is the right idea|It is a quiet move|It creates a serious threat|It gives check)/.test(x));
      sentences.splice(0, sentences.length, ...done, ...rest);
      if (idea) sentences.push(idea);
    } else if (idea) sentences.unshift(idea);      // first, so it is what shows in the coach's bubble
  }
  return { san: m.san, sentences, arrows };
}

/* ---------- why a move fails ---------- */
const verdict = cp => cp > 500 ? 'you are still winning' : cp > 200 ? 'you are still clearly better'
  : cp > 80 ? 'you are only slightly better' : cp > -80 ? 'the game is about even'
  : cp > -200 ? 'you are slightly worse' : cp > -500 ? 'you are clearly worse' : 'you are losing';
const asCp = s => (s.mate != null ? Math.sign(s.mate || -1) * 10000 : s.cp);

function replyWords(fen, uci) {
  const g = new Chess(fen), inCheck = g.in_check();
  const m = g.move(toMove(uci));
  const who = SIDE(m.color), name = NAME[m.piece];
  if (m.captured) return `${who} plays ${m.san}, taking your ${NAME[m.captured]}${inCheck ? ' and ending the check' : ''}.`;
  if (inCheck) return m.piece === 'k' ? `The king simply steps out with ${m.san}.` : `${who} blocks the check with ${m.san}.`;
  const map = pieces(g);
  const hit = Object.keys(map).filter(s => map[s].color !== m.color && !'pk'.includes(map[s].type) && hits(map, m.to, s))
    .sort((a, b) => VAL[map[b].type] - VAL[map[a].type])[0];
  if (g.in_check()) return `${who} hits back with ${m.san}, giving check.`;
  if (hit) return `${who} plays ${m.san}, and the ${name} now attacks your ${NAME[map[hit].type]} on ${hit}.`;
  return `${who}'s best answer is ${m.san}.`;
}

/**
 * fen: position before the user's move.   uci: the user's move.
 * reply: engine result for the position after it, from the OPPONENT's side {cp|mate, pv}.
 * best: same for the position after the intended move (may be null).
 * mateIn: solver moves still needed if the puzzle is a forced mate, else 0.
 */
// The most concrete thing that can be said about why this try does not work.
function cause({ fen, uci, pv, mateIn, solution, themes }) {
  const g = new Chess(fen), before = pieces(g), m = g.move(toMove(uci)), map = pieces(g), me = m.color, them = other(me);
  const gaveCheck = g.in_check(), who = SIDE(them);
  if (mateIn && gaveCheck && pv[0]) {
    const r = new Chess(g.fen()).move(toMove(pv[0]));
    if (r.piece === 'k' && !r.captured) return `Their king slips away to ${r.to}.`;
    if (r.captured && r.to === m.to) return `${who} simply takes the piece that gave check.`;
    return `${who} can block the check, so it is not mate.`;
  }
  const dropped = Object.keys(map).find(s => s !== m.to && map[s].color === me && map[s].type !== 'k' && before[s] && !inDanger(before, s) && inDanger(map, s));
  if (dropped) return `It leaves your ${at(map, dropped)} without enough protection.`;
  if (map[m.to] && inDanger(map, m.to) && !(m.captured && VAL[m.captured] >= VAL[m.piece]))
    return `On ${m.to} your ${NAME[map[m.to].type]} can be taken by something worth less, or with nothing to take back.`;
  const ignored = Object.keys(map).find(s => map[s].color === me && !'pk'.includes(map[s].type) && before[s] && inDanger(before, s) && inDanger(map, s));
  if (ignored) return `Your ${at(map, ignored)} was already in danger, and this does not deal with it.`;
  if (mateIn) return `It is not a check, so ${who} gets a free turn to defend.`;
  if (solution?.length) {
    const end = new Chess(fen);
    solution.forEach(u => end.move(toMove(u)));
    if (end.in_checkmate()) return 'There was a forced checkmate here, and this lets it go.';
    const s = swing(fen, solution, me, solution.length);
    if (end.history({ verbose: true }).some((x, i) => i % 2 === 0 && x.promotion)) return 'The right move gets a pawn through to promote. This one does not.';
    if (s.diff > 0 && s.won.length) return `The right move ends up winning ${aPieces(s.won)}. This one lets that go.`;
  }
  const idea = about(themes || []);
  return idea ? idea.replace(/\.$/, ', and this move does not set it up.') : '';
}

export function explainWrong({ fen, uci, reply, best, mateIn, solution, themes }) {
  const g = new Chess(fen), m = g.move(toMove(uci)), me = m.color, them = SIDE(other(me));
  const after = g.fen();
  const out = (kind, sentences, line = [], arrows, mistake) => ({
    kind, mistake, san: m.san, sentences, line,
    arrows: arrows || (line[0] ? [[line[0].slice(0, 2), line[0].slice(2, 4)]] : []),
  });

  if (g.in_stalemate()) return out('blunder', [`Stalemate. ${them} has no legal move but is not in check, so the game is a draw.`], [], [], 'stalemate');
  if (g.game_over()) return out('blunder', ['That move ends the game in a draw.']);

  const mine = { cp: reply.cp != null ? -reply.cp : null, mate: reply.mate != null ? -reply.mate : null };
  const userCp = asCp(mine);
  const bestCp = best ? -asCp(best) : null;
  const pv = reply.pv;

  if (mine.mate != null && mine.mate < 0) {
    const sans = sanLine(after, pv);
    return out('blunder', [`This lets ${them} force checkmate against you: ${sans.join(', ')}.`], pv, undefined, 'mated');
  }
  if (mineIsMate()) {
    const total = 1 + mine.mate;
    if (total <= mateIn) return { ...out('also-mate', [`That mates just as fast. Well found.`], pv), pv };
    if (mateIn) return out('good', [`That still forces mate, but in ${total} moves. There is a way to do it in ${mateIn}. Look again.`]);
  }
  function mineIsMate() { return mine.mate != null && mine.mate > 0; }

  const s = swing(fen, [uci, ...pv], me);
  const first = pv[0] ? replyWords(after, pv[0]) : '';

  if (!mateIn && bestCp != null && userCp >= bestCp - 60 && userCp > -50)
    return out('good', ['That is a strong move too, but this puzzle has a sharper one. No penalty, try again.']);

  if (s.diff <= -2 && (bestCp == null || userCp < bestCp - 150)) {
    const sans = sanLine(after, pv.slice(0, 5));
    const sentences = [first];
    sentences.push(s.won.length
      ? `You end up giving ${aPieces(s.lost)} for only ${aPieces(s.won)}.`
      : `You end up losing ${aPieces(s.lost)}.`);
    if (sans.length > 1) sentences.push(`The line runs ${sans.join(', ')}.`);
    return { ...out('blunder', sentences, pv.slice(0, 5), undefined, 'material'), loss: -s.diff };
  }

  const sentences = [];
  if (first) sentences.push(first);
  const why = cause({ fen, uci, pv, mateIn, solution, themes });
  if (why) sentences.push(why);
  if (mateIn) sentences.push(`The mate in ${mateIn} is gone.`);
  else sentences.push(`After that ${verdict(userCp)}.${why ? '' : ' There is a stronger move.'}`);
  return out('miss', sentences, pv.slice(0, 3), undefined, mateIn ? 'missedMate' : 'slow');
}

/* ---------- threats ---------- */
// The same position with the other side to move: what would they do if you passed?
// null when passing means nothing (someone is in check, or the game is over).
export function passFen(fen) {
  const g = new Chess(fen);
  if (g.in_check() || g.game_over()) return null;
  const f = fen.split(' ');
  f[1] = other(f[1]); f[3] = '-';
  const passed = f.join(' '), h = new Chess();
  return h.load(passed) && !h.in_check() ? passed : null;
}
// result: the engine's answer for a passed position. Only a mate, or winning real material, counts.
export function threat(fen, result) {
  if (!result?.pv?.length) return null;
  const g = new Chess(fen), m = g.move(toMove(result.pv[0]));
  if (!m) return null;
  const base = { uci: result.pv[0], san: m.san, from: m.from, to: m.to, mate: 0, won: [] };
  if (result.mate > 0) return result.mate <= 2 ? { ...base, mate: result.mate } : null;
  const s = swing(fen, result.pv.slice(0, 5), m.color);
  return s.diff >= 2 && m.captured ? { ...base, won: s.won, diff: s.diff } : null;
}
// spoil: false while the puzzle goes on, so the next move is not given away.
export function threatWords(t, spoil = true) {
  const gain = t.won.length ? aPieces(t.won) : 'material';
  if (t.mate === 1) return spoil ? `It threatens ${t.san}, which is checkmate.` : 'It threatens checkmate.';
  if (t.mate) return spoil ? `It threatens a forced mate, starting with ${t.san}.` : 'It threatens a forced mate.';
  return spoil ? `It threatens ${t.san}, winning ${gain}.` : `It threatens to win ${gain}.`;
}
const VAGUE = /^(That is the right idea|It is a quiet move|It creates a serious threat|This puzzle turns on)/;
export function withThreat(info, t, spoil) {
  if (!t) return info;
  info.sentences = [threatWords(t, spoil), ...info.sentences.filter(x => !VAGUE.test(x))];
  return info;
}
// ignored: what they already threatened before your move. wanted: what the right move would have threatened.
// made: what your move threatens. Nothing here names the right move.
export function sharpen(verdict, { ignored, wanted, made }) {
  if (verdict.kind !== 'miss' && verdict.kind !== 'blunder') return verdict;
  const list = verdict.sentences;
  if (ignored && verdict.line[0] === ignored.uci) {
    list.splice(1, 0, 'They were already threatening that, and this does not stop it.');
  } else if (verdict.kind === 'miss' && wanted && !made) {
    const at = list.findIndex(x => /does not set it up|There is a stronger move/.test(x));
    const what = wanted.mate ? 'checkmate' : `to win ${wanted.won.length ? aPieces(wanted.won) : 'material'}`;
    const line = `The right move threatens ${what}. Yours leaves them free to do what they like.`;
    if (at >= 0) list.splice(at, 1, line); else list.splice(Math.max(1, list.length - 1), 0, line);
  }
  return verdict;
}

/* ---------- step by step ---------- */
// One sentence per half-move. me: the player's colour.
export function walk(fen, ucis, me) {
  const g = new Chess(fen), steps = [];
  for (const uci of ucis) {
    const before = g.fen(), mine = g.turn() === me, m = g.move(toMove(uci));
    if (!m) break;
    let text;
    if (g.in_checkmate()) text = `${m.san} is checkmate.`;
    else if (mine) text = `You play ${m.san}. ${explainCorrect(before, [uci]).sentences[0] || ''}`.trim();
    else text = replyWords(before, uci);
    steps.push({ uci, from: m.from, to: m.to, fen: g.fen(), text });
  }
  return steps;
}

/* ---------- hints ---------- */
export const IDEAS = {
  fork: ['fork', 'Look for one piece that can attack two things at once.'],
  pin: ['pin', 'Look for a piece that cannot move because something bigger stands behind it.'],
  skewer: ['skewer', 'Attack a big piece so that it moves and exposes what is behind it.'],
  discoveredAttack: ['discovered attack', 'Moving one piece can open the line of another.'],
  hangingPiece: ['hanging piece', 'Something is not defended well enough.'],
  deflection: ['deflection', 'Find the defender that has a job, and drag it away from it.'],
  attraction: ['attraction', 'Force an enemy piece onto a bad square.'],
  sacrifice: ['sacrifice', 'Giving up material here pays off.'],
  quietMove: ['quiet move', 'The key move is not a check or a capture.'],
  backRankMate: ['back rank mate', 'The king is trapped behind its own pawns.'],
  mate: ['checkmate', 'Check every check.'],
  endgame: ['endgame', 'With few pieces left, king activity and pawns decide.'],
};
export function ideaFor(themes) {
  const key = Object.keys(IDEAS).find(k => themes.includes(k));
  return key ? { name: IDEAS[key][0], tip: IDEAS[key][1] } : { name: 'tactics', tip: 'Start with checks, captures and threats.' };
}

/* ---------- move labels ---------- */
export const BADGES = {
  brilliant: ['!!', 'Brilliant'], great: ['!', 'Great move'], best: ['★', 'Best move'], good: ['✓', 'Good'],
  miss: ['✕', 'Miss'], mistake: ['?', 'Mistake'], blunder: ['??', 'Blunder'],
};
// line is the solution from here on, line[0] being the move just found.
// Brilliant: a real sacrifice, still paid for after their reply, from a position not already won.
// Great: a quiet move that is not just saving a piece or pushing a pawn home, and that wins.
export function judge(fen, line) {
  const g = new Chess(fen), before = pieces(g), m = g.move(toMove(line[0]));
  if (g.in_checkmate()) return 'best';
  const me = m.color, start = balance(new Chess(fen), me);
  const takes = g.moves({ verbose: true }).some(x => x.to === m.to && x.captured);
  if (takes && m.piece !== 'p' && m.piece !== 'k' && VAL[m.piece] - (VAL[m.captured] || 0) >= 2 &&
    start < 5 && swing(fen, line, me, 3).diff <= -2) return 'brilliant';
  if (m.captured || m.promotion || g.in_check() || new Chess(fen).in_check()) return 'best';
  const fleeing = m.piece !== 'p' && attackers(before, m.from, other(me)).length > 0;
  const queening = m.piece === 'p' && (me === 'w' ? +m.to[1] >= 7 : +m.to[1] <= 2);
  if (fleeing || queening) return 'best';
  const end = new Chess(fen);
  line.forEach(u => end.move(toMove(u)));
  return end.in_checkmate() || swing(fen, line, me, line.length).diff >= 3 ? 'great' : 'best';
}
export const judgeWrong = v => v.kind === 'good' ? 'good' : v.kind === 'miss' ? 'miss'
  : v.mistake === 'material' && v.loss < 3 ? 'mistake' : 'blunder';
