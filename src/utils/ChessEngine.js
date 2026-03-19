export default class ChessEngine {
  constructor(enginePath = '/stockfish-18-lite-single.js') {
    this.enginePath = enginePath;
    this.worker = new Worker(enginePath);
    this.queue = Promise.resolve();
    this.engineName = 'Stockfish';
    this.failed = false;
    this.isReady = false;
    this.readyPromise = new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        this.failed = true;
        resolve(false);
      }, 8000);

      const handleReady = (event) => {
        const line = event.data;
        if (typeof line !== 'string') return;
        if (line.startsWith('id name')) {
          this.engineName = line.replace('id name', '').trim();
        }
        if (line === 'uciok') {
          this.worker.postMessage('isready');
          return;
        }
        if (line === 'readyok') {
          this.worker.removeEventListener('message', handleReady);
          clearTimeout(timeoutId);
          this.isReady = true;
          resolve(true);
        }
      };

      this.worker.addEventListener('message', handleReady);
    });

    this.worker.addEventListener('error', () => {
      this.failed = true;
    });

    this.worker.postMessage('uci');
  }

  async configure({ threads = 2, multiPV = 1 } = {}) {
    await this.readyPromise;
    if (this.failed) return;
    const safeThreads = Math.max(1, Math.min(8, Number(threads) || 1));
    const safeMultiPV = Math.max(1, Math.min(4, Number(multiPV) || 1));
    this.worker.postMessage('setoption name UCI_AnalyseMode value true');
    this.worker.postMessage(`setoption name Threads value ${safeThreads}`);
    this.worker.postMessage(`setoption name MultiPV value ${safeMultiPV}`);
    this.worker.postMessage('isready');
  }

  quit() {
    this.worker.postMessage('quit');
  }

  async evaluatePosition(fen, { depth = 12, movetime, includePv = false } = {}) {
    this.queue = this.queue
      .then(() => this.evaluatePositionInternal(fen, { depth, movetime, includePv }))
      .catch((error) => {
        console.error('Engine evaluation failed:', error);
        return { type: 'cp', value: 0 };
      });

    return this.queue;
  }

  async evaluatePositionInternal(fen, { depth = 12, movetime, includePv = false } = {}) {
    await this.readyPromise;
    if (this.failed) {
      return includePv ? { score: { type: 'cp', value: 0 }, pv: [], pvLines: [] } : { type: 'cp', value: 0 };
    }

    return new Promise((resolve) => {
      let latestScore = { type: 'cp', value: 0 };
      const isBlackToMove = fen.includes(' b ');
      const multipvData = new Map();

      const toAbsolute = (score) => ({
        type: score.type,
        value: isBlackToMove ? -score.value : score.value
      });

      const finalize = () => {
        if (!includePv) {
          return toAbsolute(latestScore);
        }
        const pvLines = Array.from(multipvData.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([multipv, data]) => ({
            multipv,
            score: data.score ? toAbsolute(data.score) : toAbsolute(latestScore),
            pv: data.pv || []
          }));
        const bestLine = pvLines.find(line => line.multipv === 1) || pvLines[0];
        return {
          score: toAbsolute(latestScore),
          pv: bestLine?.pv || [],
          pvLines
        };
      };

      const cleanup = (listener, timeoutId) => {
        clearTimeout(timeoutId);
        this.worker.removeEventListener('message', listener);
      };

      const listener = (event) => {
        const line = event.data;
        if (typeof line !== 'string') return;

        const scoreMatch = line.match(/score (cp|mate) (-?\d+)/);
        const multiMatch = line.match(/multipv (\d+)/);
        const multipv = multiMatch ? parseInt(multiMatch[1], 10) : 1;

        if (scoreMatch) {
          const scoreObj = {
            type: scoreMatch[1],
            value: parseInt(scoreMatch[2], 10),
          };

          if (multipv === 1) {
            latestScore = scoreObj;
          }

          if (!multipvData.has(multipv)) {
            multipvData.set(multipv, { score: scoreObj, pv: [] });
          } else {
            multipvData.get(multipv).score = scoreObj;
          }
        }

        if (includePv && line.includes(' pv ')) {
          const pvIndex = line.indexOf(' pv ');
          const pvMoves = line.slice(pvIndex + 4).trim().split(' ');
          if (!multipvData.has(multipv)) {
            multipvData.set(multipv, { score: latestScore, pv: pvMoves });
          } else {
            multipvData.get(multipv).pv = pvMoves;
          }
        }

        if (line.startsWith('bestmove')) {
          cleanup(listener, timeoutId);
          resolve(finalize());
        }
      };

      const timeoutId = setTimeout(() => {
        cleanup(listener, timeoutId);
        resolve(finalize());
      }, 6000);

      this.worker.addEventListener('message', listener);
      this.worker.postMessage('ucinewgame');
      this.worker.postMessage(`position fen ${fen}`);
      if (movetime) {
        this.worker.postMessage(`go movetime ${movetime}`);
      } else {
        this.worker.postMessage(`go depth ${depth}`);
      }
    });
  }
}
