// Optional on-device LLM. It only rewords facts that explain.js already computed,
// and its output is thrown away if it mentions anything that is not in them.
export const MODELS = {
  small: { id: 'SmolLM2-360M-Instruct-q4f16_1-MLC', label: 'Small', note: 'Faster, smaller download, weaker writing' },
  better: { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', label: 'Better', note: 'Needs a recent phone, several hundred MB' },
};

export async function support() {
  if (!navigator.gpu) return 'This browser has no WebGPU, so the AI voice cannot run here.';
  const adapter = await navigator.gpu.requestAdapter().catch(() => null);
  if (!adapter || !adapter.features.has('shader-f16')) return 'This phone’s graphics chip cannot run these models.';
  return '';
}

let llm = null, loading = null, worker = null;
export const ready = () => !!llm;

export function load(key, onProgress) {
  return (loading ||= (async () => {
    const { CreateWebWorkerMLCEngine } = await import('./vendor/web-llm.js');
    worker = new Worker('./coach-worker.js', { type: 'module' });
    llm = await CreateWebWorkerMLCEngine(worker, MODELS[key].id, { initProgressCallback: p => onProgress?.(p) });
  })().catch(e => { unload(); throw e; }));
}
export function unload() {
  worker?.terminate();
  llm = loading = worker = null;
}

const WORDS = /\b(pawn|knight|bishop|rook|queen|king|checkmate|stalemate|fork|pin|skewer|discovered|sacrifice|promot\w*|winning|losing|wins?|loses?|lost|ahead)\b/gi;
const SQUARES = /(?<![a-z])[a-h][1-8](?![0-9])/g;
const MOVES = /(O-O(-O)?|\b([KQRBN][a-h1-8]?x?|[a-h]x)?[a-h][1-8](=[QRBN])?[+#]?)/g;

// A guard against invented pieces, squares, moves and ideas. It cannot prove
// the sentence is right, which is why the plain facts stay one tap away.
export function faithful(text, facts) {
  const low = facts.toLowerCase();
  if (!text || text.length > 420) return false;
  const squares = new Set(low.match(SQUARES));
  if ((text.toLowerCase().match(SQUARES) || []).some(s => !squares.has(s))) return false;
  if ((text.match(MOVES) || []).some(m => !facts.includes(m.replace(/[+#]$/, '')))) return false;
  return (text.toLowerCase().match(WORDS) || []).every(w => low.includes(w));
}

// Resolves to {text} on success, otherwise {reason} so the screen can say why.
export async function reword(facts) {
  if (!llm) return { reason: 'loading' };
  let timer;
  const late = new Promise(res => { timer = setTimeout(() => res({ reason: 'slow' }), 30000); });
  const answer = llm.chat.completions.create({
    temperature: 0.3,
    max_tokens: 110,
    messages: [
      { role: 'system', content: 'You are a friendly chess coach. Rewrite the facts in at most two short sentences, speaking to the player as "you". Use only the facts given. Do not add moves, squares, pieces or ideas.' },
      { role: 'user', content: facts },
    ],
  }).then(r => {
    const text = r.choices[0].message.content.trim();
    return faithful(text, facts) ? { text } : { reason: 'rejected' };
  }).catch(e => { console.error(e); return { reason: 'broken' }; });
  const result = await Promise.race([answer, late]);
  clearTimeout(timer);
  if (result.reason === 'slow') llm?.interruptGenerate();
  // Phones can drop the GPU while the app is in the background: start over next time.
  if (result.reason === 'broken') unload();
  return result;
}
