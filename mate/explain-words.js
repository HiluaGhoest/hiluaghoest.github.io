// Every sentence explain.js can say, once per language. Pieces are passed as letters (p n b r q k),
// sides as colours (w b) and moves in international notation, so each language can get its own
// grammar right. A piece standing somewhere is { type, sq }.
import { lang, san } from './i18n.js';

const moves = list => list.map(san).join(', ');

/* ---------- English ---------- */
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const SIDE = c => (c === 'w' ? 'White' : 'Black');
const on = p => `${NAME[p.type]} on ${p.sq}`;
const the = p => `the ${on(p)}`;
const and = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

const EN = {
  names: NAME, and, the,
  some: (type, n) => (n === 1 ? 'a ' : ['two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n - 2] + ' ') + NAME[type] + (n > 1 ? 's' : ''),
  material: 'material',

  mate: (loser, king, checkers) => `Checkmate. The ${SIDE(loser)} king on ${king} is attacked by ${and(checkers.map(the))}.`,
  covers: (p, squares) => `${the(p)} covers ${and(squares)}`,
  guarded: (sq, type) => `the king cannot take on ${sq} because your ${NAME[type]} protects it`,
  noEscape: parts => 'No escape: ' + parts.join('; ') + '.',
  ownBlock: squares => `Its own pieces block ${and(squares)}.`,
  doubleAttack: 'With two attackers at once, blocking or capturing cannot save it.',
  noDefence: 'Nothing can capture the attacker or block the line.',

  takesLoose: cap => `It takes a ${NAME[cap]} that nothing defends.`,
  winsMaterial: (piece, cap) => `It wins material: your ${NAME[piece]} takes a more valuable ${NAME[cap]}.`,
  givesUp: (piece, cap) => `It gives up the ${NAME[piece]} for a ${NAME[cap]}, a sacrifice.`,
  trades: sq => `It trades on ${sq}.`,
  promotes: type => `Your pawn promotes to a ${NAME[type]}.`,
  fork: (piece, targets) => `Fork: your ${NAME[piece]} attacks ${and(targets.map(the))} at the same time.`,
  discovered: (check, from, to) => `Discovered ${check ? 'check' : 'attack'}: moving away opens ${the(from)} onto ${the(to)}.`,
  givesCheck: 'It gives check, so the reply is forced.',
  pin: (a, b) => `Pin: ${the(a)} is stuck in front of ${the(b)}.`,
  skewer: (a, b) => `Skewer: when ${the(a)} moves away, ${the(b)} behind it falls.`,
  serious: 'It creates a serious threat.',
  threatensMate: move => `It threatens ${move}, which would be checkmate.`,

  outOfCheck: 'It gets you out of check.',
  attacks: p => `It attacks ${the(p)}.`,
  takesCare: p => `It takes care of your ${on(p)}, which was in danger.`,
  movesOut: type => `It moves your ${NAME[type]} out of danger.`,
  takesAway: squares => `It takes ${and(squares)} away from their king.`,
  passed: 'It pushes your passed pawn closer to promoting.',
  kingFight: 'It brings your king into the fight, which matters with so few pieces left.',
  openFile: (type, file) => `It puts your ${NAME[type]} on the open ${file} file.`,
  secondRank: type => `It plants your ${NAME[type]} on their second rank.`,

  about: {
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
  },
  turnsOn: idea => `This puzzle turns on ${idea}.`,
  turnsOnButNot: idea => `This puzzle turns on ${idea}, and this move does not set it up.`,

  rightIdea: 'That is the right idea. Keep going.',
  forces: (n, rest) => `It forces checkmate in ${n}: ${moves(rest)}.`,
  queens: rest => `It gets your pawn through to promote: ${moves(rest)}.`,
  comeOut: (won, lost) => `By the end of the line you come out ahead, winning ${won}${lost ? ' for ' + lost : ''}.`,
  follows: rest => `The point is what follows: ${moves(rest)}.`,
  stepsAway: n => `Your pawn is now ${n === 1 ? 'one step' : 'two steps'} from promoting.`,
  quiet: 'It is a quiet move that improves your position.',

  verdict: cp => (cp > 500 ? 'you are still winning' : cp > 200 ? 'you are still clearly better'
    : cp > 80 ? 'you are only slightly better' : cp > -80 ? 'the game is about even'
    : cp > -200 ? 'you are slightly worse' : cp > -500 ? 'you are clearly worse' : 'you are losing'),

  replyTakes: (side, move, cap, inCheck) => `${SIDE(side)} plays ${san(move)}, taking your ${NAME[cap]}${inCheck ? ' and ending the check' : ''}.`,
  kingSteps: move => `The king simply steps out with ${san(move)}.`,
  blocks: (side, move) => `${SIDE(side)} blocks the check with ${san(move)}.`,
  hitsBack: (side, move) => `${SIDE(side)} hits back with ${san(move)}, giving check.`,
  replyAttacks: (side, move, piece, target) => `${SIDE(side)} plays ${san(move)}, and the ${NAME[piece]} now attacks your ${on(target)}.`,
  bestAnswer: (side, move) => `${SIDE(side)}'s best answer is ${san(move)}.`,

  slipsAway: sq => `Their king slips away to ${sq}.`,
  takesChecker: side => `${SIDE(side)} simply takes the piece that gave check.`,
  canBlock: side => `${SIDE(side)} can block the check, so it is not mate.`,
  leaves: p => `It leaves your ${on(p)} without enough protection.`,
  canBeTaken: p => `On ${p.sq} your ${NAME[p.type]} can be taken by something worth less, or with nothing to take back.`,
  ignored: p => `Your ${on(p)} was already in danger, and this does not deal with it.`,
  notCheck: side => `It is not a check, so ${SIDE(side)} gets a free turn to defend.`,
  letsMateGo: 'There was a forced checkmate here, and this lets it go.',
  noQueen: 'The right move gets a pawn through to promote. This one does not.',
  letsGo: won => `The right move ends up winning ${won}. This one lets that go.`,

  stalemate: side => `Stalemate. ${SIDE(side)} has no legal move but is not in check, so the game is a draw.`,
  draw: 'That move ends the game in a draw.',
  letsMate: side => `This lets ${SIDE(side)} force checkmate against you.`,
  asFast: 'That mates just as fast. Well found.',
  slower: (total, mateIn) => `That still forces mate, but in ${total} moves. There is a way to do it in ${mateIn}. Look again.`,
  alsoStrong: 'That is a strong move too, but this puzzle has a sharper one. No penalty, try again.',
  giving: (lost, won) => `You end up giving ${lost} for only ${won}.`,
  losing: lost => `You end up losing ${lost}.`,
  lineRuns: line => `The line runs ${moves(line)}.`,
  mateGone: n => `The mate in ${n} is gone.`,
  afterThat: (verdict, stronger) => `After that ${verdict}.${stronger ? ' There is a stronger move.' : ''}`,

  threatMate: move => (move ? `It threatens ${san(move)}, which is checkmate.` : 'It threatens checkmate.'),
  threatForced: move => (move ? `It threatens a forced mate, starting with ${san(move)}.` : 'It threatens a forced mate.'),
  threatWins: (move, gain) => (move ? `It threatens ${san(move)}, winning ${gain}.` : `It threatens to win ${gain}.`),
  alreadyThreat: 'They were already threatening that, and this does not stop it.',
  rightThreatens: (mate, gain) => `The right move threatens ${mate ? 'checkmate' : `to win ${gain}`}. Yours leaves them free to do what they like.`,

  // the replay says each move in words, never in notation
  spoken: ({ mine, piece, cap, back, castle, promo, check, mate, target, escape, block }) => {
    if (castle) return mine ? 'You castle.' : 'They castle.';
    const who = `${mine ? 'Your' : 'Their'} ${NAME[piece]}`, of = t => `${mine ? 'their' : 'your'} ${NAME[t]}`;
    const did = back ? 'takes back' : cap ? `takes ${of(cap)}` : escape ? 'steps out of check' : block ? 'blocks the check'
      : target ? `moves and attacks ${of(target)}` : 'moves';
    return `${who} ${did}${promo ? ` and becomes a ${NAME[promo]}` : ''}${mate ? '. Checkmate' : check ? ', giving check' : ''}.`;
  },
  open: type => `Look: your ${NAME[type]} can now be taken.`,
  watch: 'Watch their answer.',
  onlyMove: 'It was their only legal move.',
  comingUp: what => `Coming up next. ${what}`,
  fewWays: n => `They had only ${n} ways out of check.`,
  pictureMate: n => (n === 1 ? 'Here is the whole picture. You had checkmate in one move.' : `Here is the whole picture. You could force checkmate in ${n} moves.`),
  pictureWins: (won, lost) => `Here is the whole picture. This line wins you ${won}${lost ? ' for ' + lost : ''}.`,
  picturePosition: 'Here is the whole picture. This one is about position more than material.',
  tally: (won, lost) => (lost && won ? `You have lost ${lost} for ${won}.` : lost ? `You have lost ${lost}.`
    : won ? `You have won ${won}.` : 'Nothing has been captured yet.'),
  matedWords: mine => (mine ? 'That is checkmate. You win.' : 'That is checkmate against you.'),

  ideas: {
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
  },
  tactics: ['tactics', 'Start with checks, captures and threats.'],
  badges: { brilliant: 'Brilliant', great: 'Great move', best: 'Best move', good: 'Good', miss: 'Miss', mistake: 'Mistake', blunder: 'Blunder' },

  useYour: type => `Use your ${NAME[type]}`,
  itIsOn: sq => `It is the one on ${sq}. Where does it want to go?`,
  moveTo: (type, sq) => `Move your ${NAME[type]} to ${sq}. This one will come back tomorrow.`,
  promoteTo: type => `Promote to ${NAME[type]}`,
};

/* ---------- Brazilian Portuguese ---------- */
const PECA = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
const PLURAL = { p: 'peões', n: 'cavalos', b: 'bispos', r: 'torres', q: 'damas', k: 'reis' };
const fem = type => type === 'r' || type === 'q';
const g = (type, masculine, feminine) => (fem(type) ? feminine : masculine);
const o = type => `${g(type, 'o', 'a')} ${PECA[type]}`;              // o bispo, a torre
const um = type => `${g(type, 'um', 'uma')} ${PECA[type]}`;
const seu = type => `${g(type, 'seu', 'sua')} ${PECA[type]}`;
const em = p => `${PECA[p.type]} em ${p.sq}`;
const oEm = p => `${o(p.type)} em ${p.sq}`;
const seuEm = p => `${g(p.type, 'seu', 'sua')} ${em(p)}`;
const Maius = text => text[0].toUpperCase() + text.slice(1);
const e = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
const LADO = c => (c === 'w' ? 'as brancas' : 'as pretas');
const COR = c => (c === 'w' ? 'branco' : 'preto');
const lances = n => `${n} ${n === 1 ? 'lance' : 'lances'}`;

const PT = {
  names: PECA, and: e, the: oEm,
  some: (type, n) => (n === 1 ? um(type) : `${['dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito'][n - 2].replace('dois', g(type, 'dois', 'duas'))} ${PLURAL[type]}`),
  material: 'material',

  mate: (loser, king, checkers) => `Xeque-mate. O rei ${COR(loser)} em ${king} está sendo atacado ${e(checkers.map(p => `${g(p.type, 'pelo', 'pela')} ${em(p)}`))}.`,
  covers: (p, squares) => `${oEm(p)} controla ${e(squares)}`,
  guarded: (sq, type) => `o rei não pode capturar em ${sq} porque ${seu(type)} protege essa casa`,
  noEscape: parts => 'Sem fuga: ' + parts.join('; ') + '.',
  ownBlock: squares => `As próprias peças ocupam ${e(squares)}.`,
  doubleAttack: 'Com dois atacantes ao mesmo tempo, não adianta bloquear nem capturar.',
  noDefence: 'Nada consegue capturar o atacante nem bloquear a linha.',

  takesLoose: cap => `Captura ${um(cap)} que ninguém defende.`,
  winsMaterial: (piece, cap) => `Ganha material: ${seu(piece)} captura ${um(cap)}, que vale mais.`,
  givesUp: (piece, cap) => `Entrega ${o(piece)} por ${um(cap)}: um sacrifício.`,
  trades: sq => `Troca as peças em ${sq}.`,
  promotes: type => `Seu peão é promovido a ${PECA[type]}.`,
  fork: (piece, targets) => `Garfo: ${seu(piece)} ataca ${e(targets.map(oEm))} ao mesmo tempo.`,
  discovered: (check, from, to) => `${check ? 'Xeque' : 'Ataque'} descoberto: a peça sai da frente e abre caminho ${g(from.type, 'para o', 'para a')} ${em(from)} contra ${oEm(to)}.`,
  givesCheck: 'Dá xeque, então a resposta é forçada.',
  pin: (a, b) => `Cravada: ${oEm(a)} está ${g(a.type, 'preso', 'presa')} na frente ${g(b.type, 'do', 'da')} ${em(b)}.`,
  skewer: (a, b) => `Espeto: quando ${oEm(a)} sair, ${oEm(b)}, logo atrás, cai.`,
  serious: 'Cria uma ameaça séria.',
  threatensMate: move => `Ameaça ${move}, que seria xeque-mate.`,

  outOfCheck: 'Tira você do xeque.',
  attacks: p => `Ataca ${oEm(p)}.`,
  takesCare: p => `Resolve o problema ${g(p.type, 'do seu', 'da sua')} ${em(p)}, que estava em perigo.`,
  movesOut: type => `Tira ${seu(type)} do perigo.`,
  takesAway: squares => (squares.length > 1 ? `Tira as casas ${e(squares)} do rei adversário.` : `Tira a casa ${squares[0]} do rei adversário.`),
  passed: 'Leva seu peão passado para mais perto da promoção.',
  kingFight: 'Coloca seu rei na luta, o que importa com tão poucas peças.',
  openFile: (type, file) => `Coloca ${seu(type)} na coluna ${file}, que está aberta.`,
  secondRank: type => `Planta ${seu(type)} na segunda fileira do adversário.`,

  about: {
    backRankMate: 'um mate do corredor: o rei está preso atrás das próprias peças',
    smotheredMate: 'um mate sufocado: o rei está encurralado pelas próprias peças',
    doubleCheck: 'um xeque duplo, que só se responde movendo o rei',
    discoveredCheck: 'um xeque descoberto: uma peça sai e a outra dá xeque',
    fork: 'um garfo: uma peça atacando duas coisas ao mesmo tempo',
    pin: 'uma cravada: uma peça que não pode sair porque há algo maior atrás dela',
    skewer: 'um espeto: atacar uma peça grande e capturar o que está atrás',
    discoveredAttack: 'um ataque descoberto: mover uma peça abre a linha de outra',
    deflection: 'desvio: arrancar um defensor da sua função',
    attraction: 'atração: puxar uma peça para uma casa ruim',
    capturingDefender: 'a eliminação do defensor',
    interference: 'interferência: cortar a linha entre uma peça e o que ela protege',
    intermezzo: 'um lance intermediário: uma ameaça maior antes da resposta esperada',
    clearance: 'liberação: tirar sua própria peça do caminho',
    xRayAttack: 'um raio X: uma peça agindo através de outra',
    trappedPiece: 'uma peça presa, sem casa segura para ir',
    hangingPiece: 'uma peça solta, sem defesa suficiente',
    zugzwang: 'zugzwang: qualquer lance do adversário só piora a situação dele',
    promotion: 'levar um peão até a promoção',
    advancedPawn: 'um peão avançado e perigoso',
    exposedKing: 'um rei com pouca proteção',
    sacrifice: 'um sacrifício: entregar material para conseguir algo melhor',
    quietMove: 'um lance silencioso: a chave não é xeque nem captura',
  },
  turnsOn: idea => `A ideia deste problema é ${idea}.`,
  turnsOnButNot: idea => `A ideia deste problema é ${idea}, e este lance não prepara isso.`,

  rightIdea: 'A ideia é essa. Continue.',
  forces: (n, rest) => `Força xeque-mate em ${lances(n)}: ${moves(rest)}.`,
  queens: rest => `Leva seu peão até a promoção: ${moves(rest)}.`,
  comeOut: (won, lost) => `No fim da sequência você sai na frente, ganhando ${won}${lost ? ' em troca de ' + lost : ''}.`,
  follows: rest => `O ponto é o que vem depois: ${moves(rest)}.`,
  stepsAway: n => `Seu peão está agora a ${n === 1 ? 'uma casa' : 'duas casas'} da promoção.`,
  quiet: 'É um lance silencioso que melhora sua posição.',

  verdict: cp => (cp > 500 ? 'você ainda está ganhando' : cp > 200 ? 'você ainda está claramente melhor'
    : cp > 80 ? 'você só está um pouco melhor' : cp > -80 ? 'o jogo está mais ou menos igual'
    : cp > -200 ? 'você está um pouco pior' : cp > -500 ? 'você está claramente pior' : 'você está perdendo'),

  replyTakes: (side, move, cap, inCheck) => `${Maius(LADO(side))} jogam ${san(move)}, capturando ${seu(cap)}${inCheck ? ' e saindo do xeque' : ''}.`,
  kingSteps: move => `O rei simplesmente sai com ${san(move)}.`,
  blocks: (side, move) => `${Maius(LADO(side))} bloqueiam o xeque com ${san(move)}.`,
  hitsBack: (side, move) => `${Maius(LADO(side))} contra-atacam com ${san(move)}, dando xeque.`,
  replyAttacks: (side, move, piece, target) => `${Maius(LADO(side))} jogam ${san(move)}, e ${o(piece)} passa a atacar ${seuEm(target)}.`,
  bestAnswer: (side, move) => `A melhor resposta das ${side === 'w' ? 'brancas' : 'pretas'} é ${san(move)}.`,

  slipsAway: sq => `O rei adversário escapa para ${sq}.`,
  takesChecker: side => `${Maius(LADO(side))} simplesmente capturam a peça que deu xeque.`,
  canBlock: side => `${Maius(LADO(side))} conseguem bloquear o xeque, então não é mate.`,
  leaves: p => `Deixa ${seuEm(p)} sem proteção suficiente.`,
  canBeTaken: p => `Em ${p.sq}, ${seu(p.type)} pode ser ${g(p.type, 'capturado', 'capturada')} por uma peça que vale menos, ou sem que você recapture.`,
  ignored: p => `${Maius(seuEm(p))} já estava em perigo, e este lance não resolve isso.`,
  notCheck: side => `Não é xeque, então ${LADO(side)} ganham um lance livre para se defender.`,
  letsMateGo: 'Havia um xeque-mate forçado aqui, e este lance deixa passar.',
  noQueen: 'O lance certo leva um peão até a promoção. Este não.',
  letsGo: won => `O lance certo acaba ganhando ${won}. Este deixa isso escapar.`,

  stalemate: side => `Afogamento. ${Maius(LADO(side))} não têm lance legal, mas não estão em xeque, então é empate.`,
  draw: 'Esse lance termina o jogo em empate.',
  letsMate: side => `Isso permite que ${LADO(side)} forcem xeque-mate contra você.`,
  asFast: 'Esse dá mate tão rápido quanto. Bem visto.',
  slower: (total, mateIn) => `Ainda força o mate, mas em ${lances(total)}. Dá para fazer em ${mateIn}. Olhe de novo.`,
  alsoStrong: 'Esse também é um lance forte, mas o problema tem um melhor. Sem penalidade, tente de novo.',
  giving: (lost, won) => `Você acaba entregando ${lost} e ganhando só ${won}.`,
  losing: lost => `Você acaba perdendo ${lost}.`,
  lineRuns: line => `A sequência é ${moves(line)}.`,
  mateGone: n => `O mate em ${n} se foi.`,
  afterThat: (verdict, stronger) => `Depois disso, ${verdict}.${stronger ? ' Há um lance mais forte.' : ''}`,

  threatMate: move => (move ? `Ameaça ${san(move)}, que é xeque-mate.` : 'Ameaça xeque-mate.'),
  threatForced: move => (move ? `Ameaça um mate forçado, começando com ${san(move)}.` : 'Ameaça um mate forçado.'),
  threatWins: (move, gain) => (move ? `Ameaça ${san(move)}, ganhando ${gain}.` : `Ameaça ganhar ${gain}.`),
  alreadyThreat: 'O adversário já estava ameaçando isso, e este lance não impede.',
  rightThreatens: (mate, gain) => `O lance certo ameaça ${mate ? 'xeque-mate' : `ganhar ${gain}`}. O seu deixa o adversário livre para fazer o que quiser.`,

  spoken: ({ mine, piece, cap, back, castle, promo, check, mate, target, escape, block }) => {
    if (castle) return mine ? 'Você faz o roque.' : 'Eles fazem o roque.';
    const who = mine ? Maius(`${seu(piece)}`) : Maius(`${o(piece)} deles`);
    const of = t => (mine ? `${o(t)} deles` : seu(t));
    const did = back ? 'toma de volta' : cap ? `toma ${of(cap)}` : escape ? 'sai do xeque' : block ? 'bloqueia o xeque'
      : target ? `se move e ataca ${of(target)}` : 'se move';
    return `${who} ${did}${promo ? ` e vira ${um(promo)}` : ''}${mate ? '. Xeque-mate' : check ? ', dando xeque' : ''}.`;
  },
  open: type => `Olhe: ${seu(type)} agora pode ser ${g(type, 'capturado', 'capturada')}.`,
  watch: 'Veja a resposta deles.',
  onlyMove: 'Era o único lance legal deles.',
  comingUp: what => `Logo a seguir. ${what}`,
  fewWays: n => `Eles só tinham ${n} maneiras de sair do xeque.`,
  pictureMate: n => (n === 1 ? 'Veja o quadro completo. Você tinha xeque-mate em um lance.' : `Veja o quadro completo. Você podia forçar xeque-mate em ${n} lances.`),
  pictureWins: (won, lost) => `Veja o quadro completo. Esta linha ganha para você ${won}${lost ? ' por ' + lost : ''}.`,
  picturePosition: 'Veja o quadro completo. Este é mais sobre posição do que material.',
  tally: (won, lost) => (lost && won ? `Você perdeu ${lost} por ${won}.` : lost ? `Você perdeu ${lost}.`
    : won ? `Você ganhou ${won}.` : 'Nada foi capturado até agora.'),
  matedWords: mine => (mine ? 'Xeque-mate. Você venceu.' : 'Xeque-mate contra você.'),

  ideas: {
    fork: ['garfo', 'Procure uma peça que ataque duas coisas ao mesmo tempo.'],
    pin: ['cravada', 'Procure uma peça que não pode sair porque há algo maior atrás.'],
    skewer: ['espeto', 'Ataque uma peça grande para que ela saia e exponha o que está atrás.'],
    discoveredAttack: ['ataque descoberto', 'Mover uma peça pode abrir a linha de outra.'],
    hangingPiece: ['peça solta', 'Alguma coisa não está bem defendida.'],
    deflection: ['desvio', 'Ache o defensor que tem uma função e tire-o dela.'],
    attraction: ['atração', 'Force uma peça adversária para uma casa ruim.'],
    sacrifice: ['sacrifício', 'Entregar material aqui compensa.'],
    quietMove: ['lance silencioso', 'O lance-chave não é xeque nem captura.'],
    backRankMate: ['mate do corredor', 'O rei está preso atrás dos próprios peões.'],
    mate: ['xeque-mate', 'Teste todos os xeques.'],
    endgame: ['final', 'Com poucas peças, a atividade do rei e os peões decidem.'],
  },
  tactics: ['tática', 'Comece pelos xeques, capturas e ameaças.'],
  badges: { brilliant: 'Brilhante', great: 'Ótimo lance', best: 'Melhor lance', good: 'Bom', miss: 'Errou', mistake: 'Erro', blunder: 'Capivarada' },

  useYour: type => `Use ${seu(type)}`,
  itIsOn: sq => `É a peça em ${sq}. Para onde ela quer ir?`,
  moveTo: (type, sq) => `Leve ${seu(type)} para ${sq}. Este problema volta amanhã.`,
  promoteTo: type => `Promover a ${PECA[type]}`,
};

export const LANGUAGES = { en: EN, pt: PT };
export const words = LANGUAGES[lang];
