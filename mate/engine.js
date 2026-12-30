// Stockfish (WebAssembly) in a worker. Calls are queued, one search at a time.
export class Engine {
  constructor(url = './vendor/stockfish-19-lite-single.js') {
    this.url = url;
    this.queue = Promise.resolve();
  }
  start() {
    return (this.ready ||= new Promise((resolve, reject) => {
      this.worker = new Worker(this.url);
      const fail = () => { this.ready = null; this.worker.terminate(); reject(new Error('engine failed to start')); };
      const timer = setTimeout(fail, 20000);
      this.worker.onerror = () => { clearTimeout(timer); fail(); };
      this.worker.onmessage = e => {
        if (e.data === 'uciok') this.worker.postMessage('isready');
        if (e.data === 'readyok') { clearTimeout(timer); resolve(); }
      };
      this.worker.postMessage('uci');
    }));
  }
  // Resolves to {cp, mate, pv} from the side to move.
  analyse(fen, ms = 700) {
    const run = async () => {
      await this.start();
      return new Promise((resolve, reject) => {
        let last = { cp: 0, mate: null, pv: [] };
        const timer = setTimeout(() => { this.worker.terminate(); this.ready = null; reject(new Error('engine timed out')); }, ms + 8000);
        this.worker.onmessage = e => {
          const line = String(e.data);
          const score = line.match(/ score (cp|mate) (-?\d+)/);
          const pv = line.match(/ pv (.+)$/);
          if (score && pv && !/bound/.test(line))
            last = { cp: score[1] === 'cp' ? +score[2] : null, mate: score[1] === 'mate' ? +score[2] : null, pv: pv[1].trim().split(' ') };
          if (line.startsWith('bestmove')) { clearTimeout(timer); resolve(last); }
        };
        this.worker.postMessage('position fen ' + fen);
        this.worker.postMessage('go movetime ' + ms);
      });
    };
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
    return result;
  }
}
