// Turns chess positions into plain-English facts. No LLM, no DOM, no engine:
// app.js passes in the engine's verdict, everything else is computed here.
import { words as W } from './explain-words.js';
import { san } from './i18n.js';
export { W as words };

// Some sentences only fill space. Remembering which lets them be dropped in any language.
const kinds = new Map();
const mark = (kind, text) => (kinds.set(text, kind), text);
const isKind = (text, ...list) => list.includes(kinds.get(text));
mark('idea', W.rightIdea); mark('quiet', W.quiet); mark('serious', W.serious); mark('check', W.givesCheck);

let Chess;
export function setChess(C) { Chess = C; }

export const NAME = W.names;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const FILES = 'abcdefgh';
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

const aPieces = types => {
  const count = {};
  types.sort((a, b) => VAL[b] - VAL[a]).forEach(t => (count[t] = (count[t] || 0) + 1));
  return W.and(Object.entries(count).map(([t, n]) => W.some(t, n)));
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
  const here = sq => ({ type: map[sq].type, sq });
  const out = [W.mate(loser, king, checkers.map(here))];
  if (covered.length) {
    const byPiece = {};
    covered.filter(c => !c.guard).forEach(c => (byPiece[c.by] ||= []).push(c.s));
    const parts = Object.entries(byPiece).map(([by, ss]) => W.covers(here(by), ss))
      .concat(covered.filter(c => c.guard).map(c => W.guarded(c.s, map[c.by].type)));
    out.push(W.noEscape(parts));
  }
  if (own.length) out.push(W.ownBlock(own));
  out.push(checkers.length > 1 ? W.doubleAttack : W.noDefence);
  // the same facts, each with only the marks it talks about (for the replay)
  const escapes = covered.filter(c => !checkers.includes(c.by));
  let i = 0;
  const facts = [{ say: out[i++], arrows: checkers.map(s => [s, king]), rings: [king] }];
  if (covered.length) facts.push({ say: out[i++], arrows: escapes.map(c => [c.by, c.s]), rings: covered.map(c => c.s) });
  if (own.length) facts.push({ say: out[i++], arrows: [], rings: own });
  facts.push({ say: out[i], arrows: checkers.map(s => [s, king]), rings: [] });
  return { facts, sentences: out, arrows: [...checkers.map(s => [s, king]), ...covered.filter(c => !checkers.includes(c.by)).slice(0, 4).map(c => [c.by, c.s])] };
}

/* ---------- what a good move does ---------- */
function motifs(fen, uci, spoil = true) {
  const g = new Chess(fen);
  const before = pieces(g);
  const m = g.move(toMove(uci));
  const map = pieces(g), me = m.color, them = other(me);
  const sentences = [], arrows = [];
  const piece = map[m.to];
  const here = s => ({ type: map[s].type, sq: s });
  const loose = (s, byType) => !attackers(map, s, map[s].color).length || VAL[map[s].type] > VAL[byType];

  if (m.captured) {
    const defended = attackers(map, m.to, them).length > 0;
    if (!defended) sentences.push(W.takesLoose(m.captured));
    else if (VAL[m.captured] > VAL[piece.type]) sentences.push(W.winsMaterial(piece.type, m.captured));
    else if (VAL[m.captured] < VAL[piece.type]) sentences.push(W.givesUp(piece.type, m.captured));
    else sentences.push(mark('trade', W.trades(m.to)));
  }
  if (m.promotion) sentences.push(W.promotes(m.promotion));

  // fork
  const targets = Object.keys(map).filter(s => map[s].color === them && hits(map, m.to, s) && map[s].type !== 'p' &&
    (map[s].type === 'k' || loose(s, piece.type)));
  if (targets.length >= 2) {
    sentences.push(mark('fork', W.fork(piece.type, targets.map(here))));
    targets.forEach(s => arrows.push([m.to, s]));
  }

  // discovered attack: another of your pieces gained a target
  let discovered = false;
  for (const s of Object.keys(map)) {
    if (s === m.to || map[s].color !== me || !'rbq'.includes(map[s].type) || m.san.startsWith('O-O')) continue;
    for (const t of Object.keys(map)) {
      if (map[t].color !== them || map[t].type === 'p' || !hits(map, s, t) || hits(before, s, t)) continue;
      if (map[t].type !== 'k' && !loose(t, map[s].type)) continue;
      sentences.push(mark('discoveredAttack', W.discovered(map[t].type === 'k', here(s), here(t))));
      arrows.push([s, t]);
      discovered = true;
    }
  }

  if (g.in_check() && !discovered && targets.length < 2) {
    sentences.push(mark('check', W.givesCheck));
    arrows.push([m.to, kingOf(map, them)]);
  }

  // pin and skewer
  if (DIRS[piece.type]) {
    for (const [dx, dy] of DIRS[piece.type]) {
      const [a, b] = ray(map, m.to, dx, dy);
      if (!b || map[a].color !== them || map[b].color !== them) continue;
      const va = VAL[map[a].type], vb = VAL[map[b].type];
      if (map[a].type !== 'p' && vb > va && (map[b].type === 'k' || loose(b, piece.type))) {
        sentences.push(mark('pin', W.pin(here(a), here(b))));
        arrows.push([m.to, b]);
      } else if (va > vb && map[a].type !== 'p' && map[b].type !== 'p' && (map[a].type === 'k' || va > VAL[piece.type]) && loose(b, piece.type)) {
        sentences.push(mark('skewer', W.skewer(here(a), here(b))));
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
    if (mate && !spoil) sentences.push(mark('serious', W.serious));
    else if (mate) {
      sentences.push(mark('mateThreat', W.threatensMate(san(mate.san))));
      arrows.push([mate.from, mate.to]);
    }
  }
  return { m, game: g, sentences, arrows };
}

/* ---------- what a move changes on the board ---------- */
const at = (map, sq) => ({ type: map[sq].type, sq });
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
  if (checked) out.push(W.outOfCheck);
  const newly = Object.keys(map).filter(s => map[s].color === them && !'pk'.includes(map[s].type) && inDanger(map, s) &&
    !(before[s]?.color === them && inDanger(before, s))).sort((a, b) => VAL[map[b].type] - VAL[map[a].type])[0];
  if (newly) out.push(W.attacks(at(map, newly)));
  const saved = Object.keys(map).find(s => s !== m.to && map[s].color === me && map[s].type !== 'k' && before[s] && inDanger(before, s) && !inDanger(map, s));
  if (saved) out.push(W.takesCare(at(map, saved)));
  if (m.piece !== 'k' && before[m.from] && inDanger(before, m.from) && !inDanger(map, m.to) && !m.captured)
    out.push(W.movesOut(m.piece));
  const king = kingOf(map, them), [kf, kr] = xy(king);
  const sealed = DIRS.q.map(([dx, dy]) => sqn(kf + dx, kr + dy)).filter(s => s && !map[s] && hits(map, m.to, s) && !attackers(before, s, me).length);
  if (sealed.length) out.push(W.takesAway(sealed));
  if (m.piece === 'p' && !m.promotion && passed(map, m.to)) out.push(W.passed);
  const men = Object.values(map).filter(p => !'pk'.includes(p.type)).length;
  if (m.piece === 'k' && men <= 3 && !checked) out.push(W.kingFight);
  if ('rq'.includes(m.piece)) {
    const [f, r] = xy(m.to), file = Object.keys(map).filter(s => xy(s)[0] === f && map[s].type === 'p');
    if (!file.length && xy(m.from)[0] !== f) out.push(W.openFile(m.piece, FILES[f]));
    else if (r === (me === 'w' ? 6 : 1) && xy(m.from)[1] !== r) out.push(W.secondRank(m.piece));
  }
  return out.slice(0, 2);
}

// line[0] is the correct move being explained; the rest is how it plays out.
// The puzzle's own tags, used when the board alone gives nothing specific to say. Most telling first.
const aboutKey = themes => Object.keys(W.about).find(k => themes.includes(k));
// When the puzzle's idea only shows up later in the line, name the pieces it happens to.
function later(fen, line, themes) {
  const key = ['fork', 'pin', 'skewer', 'discoveredAttack'].find(k => themes.includes(k));
  if (!key) return '';
  const g = new Chess(fen);
  for (let i = 0; i < line.length; i++) {
    if (i && i % 2 === 0) {
      const found = motifs(g.fen(), line[i]).sentences.find(x => isKind(x, key));
      if (found) return mark('puzzle', W.comingUp(found));
    }
    g.move(toMove(line[i]));
  }
  return '';
}
export const about = themes => {
  const key = aboutKey(themes);
  return key ? mark('puzzle', W.turnsOn(W.about[key])) : '';
};

export function explainCorrect(fen, line, { spoil = true, themes = [] } = {}) {
  const { m, game, sentences, arrows } = motifs(fen, line[0], spoil);
  if (game.in_checkmate()) return { san: m.san, ...mateFacts(game) };

  const end = new Chess(fen);
  line.forEach(u => end.move(toMove(u)));
  const rest = sanLine(game.fen(), line.slice(1));
  if (line.length > 1 && !spoil) {
    if (!sentences.length) sentences.push(mark('idea', W.rightIdea));
  } else if (line.length > 1) {
    if (end.in_checkmate()) {
      const n = Math.ceil(line.length / 2);
      sentences.push(W.forces(n, rest));
    } else {
      const s = swing(fen, line, m.color, line.length);
      const value = a => a.reduce((t, x) => t + VAL[x], 0);
      if (end.history({ verbose: true }).some((x, i) => i % 2 === 0 && x.promotion) && !m.promotion)
        sentences.push(W.queens(rest));
      else if (s.diff > 0 && value(s.won) > value(s.lost))
        sentences.push(W.comeOut(aPieces(s.won), s.lost.length ? aPieces(s.lost) : ''));
      else if (rest.length) sentences.push(mark('follows', W.follows(rest)));
    }
  } else if (!sentences.length) {
    const toGo = m.color === 'w' ? 8 - +m.to[1] : +m.to[1] - 1;
    sentences.push(m.piece === 'p' && toGo <= 2 ? W.stepsAway(toGo) : mark('quiet', W.quiet));
  }
  if (sentences.every(x => isKind(x, 'idea', 'quiet', 'follows', 'check', 'trade', 'serious'))) {
    const idea = (spoil && later(fen, line, themes)) || about(themes), done = deeds(fen, line[0]);
    if (done.length) {
      // say what the move does, and drop the lines that said nothing
      const rest = sentences.filter(x => !isKind(x, 'idea', 'quiet', 'serious', 'check'));
      sentences.splice(0, sentences.length, ...done, ...rest);
      if (idea) sentences.push(idea);
    } else if (idea) sentences.unshift(idea);      // first, so it is what shows in the coach's bubble
  }
  return { san: m.san, sentences, arrows };
}

/* ---------- why a move fails ---------- */
const asCp = s => (s.mate != null ? Math.sign(s.mate || -1) * 10000 : s.cp);

function replyWords(fen, uci) {
  const g = new Chess(fen), inCheck = g.in_check();
  const m = g.move(toMove(uci));
  if (m.captured) return W.replyTakes(m.color, m.san, m.captured, inCheck);
  if (inCheck) return m.piece === 'k' ? W.kingSteps(m.san) : W.blocks(m.color, m.san);
  const map = pieces(g);
  const hit = Object.keys(map).filter(s => map[s].color !== m.color && !'pk'.includes(map[s].type) && hits(map, m.to, s))
    .sort((a, b) => VAL[map[b].type] - VAL[map[a].type])[0];
  if (g.in_check()) return W.hitsBack(m.color, m.san);
  if (hit) return W.replyAttacks(m.color, m.san, m.piece, at(map, hit));
  return W.bestAnswer(m.color, m.san);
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
  const gaveCheck = g.in_check();
  if (mateIn && gaveCheck && pv[0]) {
    const r = new Chess(g.fen()).move(toMove(pv[0]));
    if (r.piece === 'k' && !r.captured) return W.slipsAway(r.to);
    if (r.captured && r.to === m.to) return W.takesChecker(them);
    return W.canBlock(them);
  }
  const dropped = Object.keys(map).find(s => s !== m.to && map[s].color === me && map[s].type !== 'k' && before[s] && !inDanger(before, s) && inDanger(map, s));
  if (dropped) return W.leaves(at(map, dropped));
  if (map[m.to] && inDanger(map, m.to) && !(m.captured && VAL[m.captured] >= VAL[m.piece]))
    return W.canBeTaken(at(map, m.to));
  const ignored = Object.keys(map).find(s => map[s].color === me && !'pk'.includes(map[s].type) && before[s] && inDanger(before, s) && inDanger(map, s));
  if (ignored) return W.ignored(at(map, ignored));
  if (mateIn) return W.notCheck(them);
  if (solution?.length) {
    const end = new Chess(fen);
    solution.forEach(u => end.move(toMove(u)));
    if (end.in_checkmate()) return W.letsMateGo;
    const s = swing(fen, solution, me, solution.length);
    if (end.history({ verbose: true }).some((x, i) => i % 2 === 0 && x.promotion)) return W.noQueen;
    if (s.diff > 0 && s.won.length) return W.letsGo(aPieces(s.won));
  }
  const key = aboutKey(themes || []);
  return key ? mark('noSetup', W.turnsOnButNot(W.about[key])) : '';
}

export function explainWrong({ fen, uci, reply, best, mateIn, solution, themes }) {
  const g = new Chess(fen), m = g.move(toMove(uci)), me = m.color, them = other(me);
  const after = g.fen();
  const out = (kind, sentences, line = [], arrows, mistake) => ({
    kind, mistake, san: m.san, sentences, line,
    arrows: arrows || (line[0] ? [[line[0].slice(0, 2), line[0].slice(2, 4)]] : []),
  });

  if (g.in_stalemate()) return out('blunder', [W.stalemate(them)], [], [], 'stalemate');
  if (g.game_over()) return out('blunder', [W.draw]);

  const mine = { cp: reply.cp != null ? -reply.cp : null, mate: reply.mate != null ? -reply.mate : null };
  const userCp = asCp(mine);
  const bestCp = best ? -asCp(best) : null;
  const pv = reply.pv;

  if (mine.mate != null && mine.mate < 0) {
    return out('blunder', [W.letsMate(them)], pv, undefined, 'mated');
  }
  if (mineIsMate()) {
    const total = 1 + mine.mate;
    if (total <= mateIn) return { ...out('also-mate', [W.asFast], pv), pv };
    if (mateIn) return out('good', [W.slower(total, mateIn)]);
  }
  function mineIsMate() { return mine.mate != null && mine.mate > 0; }

  const s = swing(fen, [uci, ...pv], me);
  const first = pv[0] ? replyWords(after, pv[0]) : '';

  if (!mateIn && bestCp != null && userCp >= bestCp - 60 && userCp > -50)
    return out('good', [W.alsoStrong]);

  if (s.diff <= -2 && (bestCp == null || userCp < bestCp - 150)) {
    const sentences = [first];
    sentences.push(s.won.length ? W.giving(aPieces(s.lost), aPieces(s.won)) : W.losing(aPieces(s.lost)));
    return { ...out('blunder', sentences, pv.slice(0, 5), undefined, 'material'), loss: -s.diff };
  }

  const sentences = [];
  if (first) sentences.push(first);
  const why = cause({ fen, uci, pv, mateIn, solution, themes });
  if (why) sentences.push(why);
  if (mateIn) sentences.push(W.mateGone(mateIn));
  else {
    const after = W.afterThat(W.verdict(userCp), !why);
    sentences.push(why ? after : mark('stronger', after));
  }
  return { ...out('miss', sentences, pv.slice(0, 3), undefined, mateIn ? 'missedMate' : 'slow'), cp: userCp };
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
  const gain = t.won.length ? aPieces(t.won) : W.material, move = spoil ? t.san : '';
  if (t.mate === 1) return W.threatMate(move);
  if (t.mate) return W.threatForced(move);
  return W.threatWins(move, gain);
}
export function withThreat(info, t, spoil) {
  if (!t) return info;
  info.sentences = [threatWords(t, spoil), ...info.sentences.filter(x => !isKind(x, 'idea', 'quiet', 'serious', 'puzzle'))];
  return info;
}
// ignored: what they already threatened before your move. wanted: what the right move would have threatened.
// made: what your move threatens. Nothing here names the right move.
export function sharpen(verdict, { ignored, wanted, made }) {
  if (verdict.kind !== 'miss' && verdict.kind !== 'blunder') return verdict;
  const list = verdict.sentences;
  if (ignored && verdict.line[0] === ignored.uci) {
    list.splice(1, 0, W.alreadyThreat);
  } else if (verdict.kind === 'miss' && wanted && !made) {
    const at = list.findIndex(x => isKind(x, 'noSetup', 'stronger'));
    const line = W.rightThreatens(!!wanted.mate, wanted.won.length ? aPieces(wanted.won) : W.material);
    if (at >= 0) list.splice(at, 1, line); else list.splice(Math.max(1, list.length - 1), 0, line);
  }
  return verdict;
}

// The bubble shows the first line, so the reason goes there and their reply comes second.
export function keyFirst({ kind, sentences }) {
  if ((kind !== 'miss' && kind !== 'blunder') || sentences.length < 2) return sentences;
  const [reply, reason, ...rest] = sentences;
  return [reason, reply, ...rest];
}

/* ---------- replay ---------- */
// A line told move by move: each beat has a position, one short sentence and only the marks it is about.
// fen: where the replay starts. me: the player's colour. For a wrong try, `before` is the position
// before it, `uci` the try itself and `sentences` the verdict on it.
export function replay({ fen, ucis, me, before, uci, sentences = [], cp = null, themes = [] }) {
  const g = new Chess(fen), beats = [], base = before || fen, them = other(me);
  const beat = (say, move, arrows = [], rings = []) => {
    const now = balance(g, me) - balance(new Chess(base), me);
    const lost = [], won = [], count = (f, c) => Object.values(pieces(new Chess(f))).filter(p => p.color === c).map(p => p.type);
    for (const [color, out] of [[me, lost], [them, won]]) {
      const left = count(g.fen(), color);
      for (const t of count(base, color)) { const i = left.indexOf(t); if (i >= 0) left.splice(i, 1); else out.push(t); }
    }
    const mated = g.in_checkmate() ? (g.turn() === me ? -1 : 1) : 0;
    beats.push({
      fen: g.fen(), move: move && { from: move.from, to: move.to, flags: move.flags, captured: move.captured, san: move.san }, say, arrows, rings, diff: now,
      words: mated ? W.matedWords(mated > 0) : W.tally(won.length ? aPieces(won) : '', lost.length ? aPieces(lost) : ''),
      bar: mated ? (mated > 0 ? 96 : 4) : Math.max(6, Math.min(94, 50 + 5 * balance(g, me))),
    });
  };
  const king = color => kingOf(pieces(g), color);
  if (uci) {
    const m = new Chess(before).move(toMove(uci));
    const next = ucis[0] && new Chess(fen).move(toMove(ucis[0]));
    if (sentences.length === 1) beat(sentences[0], m);
    else if (next?.captured) beat(W.open(next.captured), m, [[next.from, next.to, 'bad']]);
    else beat(sentences.length > 2 ? sentences[1] : W.watch, m, next ? [[next.from, next.to, 'bad']] : []);
  }
  // a solved line starts with what it was all about
  if (!uci && ucis.length) {
    const end = new Chess(fen);
    ucis.forEach(u => end.move(toMove(u)));
    const s = swing(fen, ucis, me, ucis.length), value = a => a.reduce((t, x) => t + VAL[x], 0);
    const goal = end.in_checkmate() ? W.pictureMate(Math.ceil(ucis.length / 2))
      : value(s.won) > value(s.lost) ? W.pictureWins(aPieces(s.won), s.lost.length ? aPieces(s.lost) : '') : W.picturePosition;
    const idea = about(themes);
    beat(goal, null);
    if (idea) beat(idea, null);          // its own step, so the bubble never overflows
  }
  let last = null, lastLoss = null;
  for (const u of ucis) {
    const prior = g.fen(), checked = g.in_check(), mine = g.turn() === me, m = g.move(toMove(u));
    if (!m) break;
    const map = pieces(g), check = g.in_check(), mate = g.in_checkmate();
    const target = check ? null : Object.keys(map).filter(s => map[s].color !== m.color && !'pk'.includes(map[s].type) && hits(map, m.to, s) && inDanger(map, s))
      .sort((a, b) => VAL[map[b].type] - VAL[map[a].type])[0];
    const back = !!(m.captured && last?.captured && last.to === m.to);
    let say = W.spoken({
      mine, piece: m.piece, cap: m.captured, back, castle: /^O/.test(m.san), promo: m.promotion, check, mate,
      target: target && map[target].type, escape: checked && m.piece === 'k' && !m.captured, block: checked && m.piece !== 'k' && !m.captured,
    });
    const extra = [];
    // on a solved line: why your move works, and how little choice they had
    if (!uci && !mate) {
      if (mine) {
        const found = motifs(prior, u);
        const why = found.sentences.filter(x => !isKind(x, 'check'))
          .map(x => (isKind(x, 'mateThreat') ? W.threatMate('') : x))[0] || deeds(prior, u)[0];
        if (why) { say = `${say} ${why}`; extra.push(...found.arrows.map(a => [...a, 'good'])); }
      } else {
        const ways = new Chess(prior).moves().length;
        if (ways === 1) say = `${say} ${W.onlyMove}`;
        else if (checked && ways <= 3) say = `${say} ${W.fewWays(ways)}`;
      }
    }
    const kind = mine ? 'good' : 'bad', arrows = [[m.from, m.to, kind]];
    if (target) arrows.push([m.to, target, kind]);
    if (check && !mate) arrows.push([m.to, king(g.turn()), kind]);
    for (const a of extra) if (!arrows.some(x => x[0] === a[0] && x[1] === a[1])) arrows.push(a);
    if (m.captured && !mine) lastLoss = m.to;
    beat(say, m, arrows, mate ? [king(g.turn())] : []);
    last = m;
  }
  if (!uci && last) {
    if (g.in_checkmate()) {
      // why it is mate, one fact at a time
      const color = g.turn() === me ? 'bad' : 'good';
      for (const f of mateFacts(g).facts) beat(f.say, last, f.arrows.map(a => [...a, color]), f.rings);
    }
  }
  if (uci && sentences.length > 1) {
    const ring = g.in_checkmate() ? king(g.turn()) : lastLoss;
    beat(sentences[sentences.length - 1], last, [], ring ? [ring] : []);
    if (cp != null && Math.abs(cp) < 10000) beats[beats.length - 1].bar = Math.round(50 + 44 * Math.tanh(cp / 400));
  }
  return beats;
}

/* ---------- hints ---------- */
export const IDEAS = W.ideas;
export function ideaFor(themes) {
  const [name, tip] = IDEAS[Object.keys(IDEAS).find(k => themes.includes(k))] || W.tactics;
  return { name, tip };
}

/* ---------- move labels ---------- */
export const BADGES = Object.fromEntries(Object.entries({
  brilliant: '!!', great: '!', best: '★', good: '✓', miss: '✕', mistake: '?', blunder: '??',
}).map(([k, mark]) => [k, [mark, W.badges[k]]]));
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
