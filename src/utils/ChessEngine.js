// ── Feature detection ──
function supportsSharedArrayBuffer() {
  try {
    return typeof SharedArrayBuffer !== 'undefined'
      && typeof crossOriginIsolated !== 'undefined'
      && crossOriginIsolated;
  } catch {
    return false;
  }
}

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function getOptimalThreads(maxCap = 4) {
  if (!supportsSharedArrayBuffer()) return 1;
  const cores = navigator?.hardwareConcurrency || 1;
  const cap = isMobileDevice() ? 2 : maxCap;
  return Math.max(1, Math.min(cap, cores));
}

function getOptimalHash() {
  // Mobile: 32MB, Desktop: 128MB
  if (isMobileDevice()) return 32;
  return 128;
}

function getBestEnginePath() {
  if (supportsSharedArrayBuffer()) {
    return '/stockfish-18-lite.js'; // multithreaded + SIMD
  }
  return '/stockfish-18-lite-single.js'; // single-threaded fallback
}

export { supportsSharedArrayBuffer, isMobileDevice, getOptimalThreads, getOptimalHash, getBestEnginePath };

export default class ChessEngine {
  constructor(enginePath) {
    // Auto-detect best engine if no explicit path given, or if the default single path is passed
    this.enginePath = enginePath || getBestEnginePath();
    this.isMultiThreaded = this.enginePath.includes('stockfish-18-lite.js')
      && !this.enginePath.includes('single');
    this.worker = new Worker(this.enginePath);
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

  async configure({ threads, multiPV = 1, hash } = {}) {
    await this.readyPromise;
    if (this.failed) return;

    // Resolve thread count: 'auto' or undefined → auto-detect
    let resolvedThreads;
    if (threads === 'auto' || threads == null) {
      resolvedThreads = this.isMultiThreaded ? getOptimalThreads() : 1;
    } else {
      resolvedThreads = this.isMultiThreaded
        ? Math.max(1, Math.min(8, Number(threads) || 1))
        : 1; // Single-threaded build can only use 1
    }

    const safeMultiPV = Math.max(1, Math.min(4, Number(multiPV) || 1));
    const safeHash = Number(hash) || getOptimalHash();

    this.worker.postMessage('setoption name UCI_AnalyseMode value true');
    this.worker.postMessage(`setoption name Threads value ${resolvedThreads}`);
    this.worker.postMessage(`setoption name MultiPV value ${safeMultiPV}`);
    this.worker.postMessage(`setoption name Hash value ${safeHash}`);
    this.worker.postMessage('isready');
  }

  /** Call once at the start of a new game analysis — NOT per move */
  newGame() {
    this.worker.postMessage('ucinewgame');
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

      // Timeout scales with depth: ~500ms per depth level, capped at 8s
      const timeoutMs = movetime ? movetime + 1000 : Math.min(8000, Math.max(2000, depth * 400));
      const timeoutId = setTimeout(() => {
        this.worker.postMessage('stop');
        // Give engine 500ms to respond with bestmove after stop
        setTimeout(() => {
          cleanup(listener, timeoutId);
          resolve(finalize());
        }, 500);
      }, timeoutMs);

      this.worker.addEventListener('message', listener);
      this.worker.postMessage(`position fen ${fen}`);
      if (movetime) {
        this.worker.postMessage(`go movetime ${movetime}`);
      } else {
        this.worker.postMessage(`go depth ${depth}`);
      }
    });
  }
}
