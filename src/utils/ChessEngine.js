// ═══════════════════════════════════════════════════════════════
// ChessEngine.js — Worker-Pool Stockfish Engine (Spec Sections 4–8)
// ═══════════════════════════════════════════════════════════════

// ── Feature detection ──────────────────────────────────────────

export function supportsSharedArrayBuffer() {
  try {
    return typeof SharedArrayBuffer !== 'undefined'
      && typeof crossOriginIsolated !== 'undefined'
      && crossOriginIsolated;
  } catch {
    return false;
  }
}

function isIOS() {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function getBestEnginePath() {
  if (supportsSharedArrayBuffer()) {
    return '/stockfish-18-lite.js'; // multithreaded + SIMD
  }
  return '/stockfish-18-lite-single.js'; // single-threaded fallback
}

// ── Recommended worker count (Section 8.3) ─────────────────────

export function getRecommendedWorkers() {
  const cores = navigator?.hardwareConcurrency || 4;

  // From CPU: max(1, cores - 4, floor(2/3 * cores))
  const fromCPU = Math.max(1, cores - 4, Math.floor((2 / 3) * cores));

  // From memory: max(1, round(deviceMemory)), default 4
  const deviceMem = navigator?.deviceMemory;
  const fromMemory = deviceMem ? Math.max(1, Math.round(deviceMem)) : 4;

  // From device type: iOS=2, mobile=4, desktop=8
  let fromDevice = 8;
  if (isIOS()) fromDevice = 2;
  else if (isMobileDevice()) fromDevice = 4;

  return Math.min(fromCPU, fromMemory, fromDevice);
}

// ── Castling normalization (Section 7.5) ────────────────────────

const CASTLING_MAP = {
  'e1h1': 'e1g1', // white kingside
  'e1a1': 'e1c1', // white queenside
  'e8h8': 'e8g8', // black kingside
  'e8a8': 'e8c8', // black queenside
};

function normalizeCastling(uciMove, fen) {
  const mapped = CASTLING_MAP[uciMove];
  if (!mapped) return uciMove;

  // Verify the FEN has castling rights for this move
  const parts = fen.split(' ');
  const castlingRights = parts[2] || '-';
  const from = uciMove.slice(0, 2);
  const to = uciMove.slice(2, 4);

  if (from === 'e1') {
    if (to === 'h1' && castlingRights.includes('K')) return mapped;
    if (to === 'a1' && castlingRights.includes('Q')) return mapped;
  } else if (from === 'e8') {
    if (to === 'h8' && castlingRights.includes('k')) return mapped;
    if (to === 'a8' && castlingRights.includes('q')) return mapped;
  }
  return uciMove;
}

// ── Parse engine output (Section 9) ─────────────────────────────

export function parseEngineOutput(lines, isBlackToMove) {
  let bestMove = null;
  const multipvData = new Map(); // multipv → { depth, score, pv }

  for (const line of lines) {
    if (typeof line !== 'string') continue;

    if (line.startsWith('bestmove')) {
      const tokens = line.split(/\s+/);
      bestMove = tokens[1] || null;
      continue;
    }

    if (!line.startsWith('info') || !line.includes(' depth ')) continue;

    const depthMatch = line.match(/\bdepth (\d+)/);
    const multiMatch = line.match(/\bmultipv (\d+)/);
    const cpMatch = line.match(/\bscore cp (-?\d+)/);
    const mateMatch = line.match(/\bscore mate (-?\d+)/);
    const pvMatch = line.match(/ pv (.+)/);

    if (!depthMatch) continue;
    const depth = parseInt(depthMatch[1], 10);
    const multipv = multiMatch ? parseInt(multiMatch[1], 10) : 1;

    let score = null;
    if (mateMatch) score = { type: 'mate', value: parseInt(mateMatch[1], 10) };
    else if (cpMatch) score = { type: 'cp', value: parseInt(cpMatch[1], 10) };

    const pv = pvMatch ? pvMatch[1].trim().split(/\s+/) : [];

    // Keep only the deepest result per multipv
    const existing = multipvData.get(multipv);
    if (!existing || depth >= existing.depth) {
      multipvData.set(multipv, { depth, score, pv, multipv });
    }
  }

  // Sort lines: positive mates first (closer = better), then by cp desc, negative mates last
  const sortedLines = Array.from(multipvData.values()).sort((a, b) => {
    const sa = a.score, sb = b.score;
    if (!sa && !sb) return 0;
    if (!sa) return 1;
    if (!sb) return -1;
    const aIsMate = sa.type === 'mate';
    const bIsMate = sb.type === 'mate';
    if (aIsMate && bIsMate) {
      if (sa.value > 0 && sb.value > 0) return sa.value - sb.value; // closer mate first
      if (sa.value < 0 && sb.value < 0) return sb.value - sa.value;
      if (sa.value > 0) return -1;
      return 1;
    }
    if (aIsMate) return sa.value > 0 ? -1 : 1;
    if (bIsMate) return sb.value > 0 ? 1 : -1;
    return sb.value - sa.value; // higher cp first
  });

  // Normalize to white's perspective
  const toAbsolute = (score) => {
    if (!score) return { type: 'cp', value: 0 };
    return {
      type: score.type,
      value: isBlackToMove ? -score.value : score.value,
    };
  };

  const pvLines = sortedLines.map((data, idx) => ({
    multipv: idx + 1,
    score: toAbsolute(data.score),
    pv: data.pv,
    depth: data.depth,
  }));

  return {
    bestMove,
    lines: pvLines,
  };
}

// ── Single worker wrapper ───────────────────────────────────────

class StockfishWorker {
  constructor(enginePath, multiPV = 3) {
    this.enginePath = enginePath;
    this.multiPV = multiPV;
    this.busy = false;
    this.worker = new Worker(enginePath);
    this.failed = false;
    this.ready = false;
    this._outputBuffer = [];

    this.readyPromise = new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        this.failed = true;
        resolve(false);
      }, 10000);

      const handler = (event) => {
        const line = event.data;
        if (typeof line !== 'string') return;
        if (line === 'uciok') {
          this.worker.postMessage(`setoption name MultiPV value ${this.multiPV}`);
          this.worker.postMessage('isready');
          return;
        }
        if (line === 'readyok') {
          this.worker.removeEventListener('message', handler);
          clearTimeout(timeoutId);
          this.ready = true;
          resolve(true);
        }
      };
      this.worker.addEventListener('message', handler);
      this.worker.addEventListener('error', () => { this.failed = true; });
    });

    this.worker.postMessage('uci');
  }

  async initialize() {
    await this.readyPromise;
    if (this.failed) return false;
    this.worker.postMessage('ucinewgame');
    this.worker.postMessage('isready');
    await this._waitForReady();
    return true;
  }

  _waitForReady() {
    return new Promise((resolve) => {
      const handler = (event) => {
        if (event.data === 'readyok') {
          this.worker.removeEventListener('message', handler);
          resolve();
        }
      };
      this.worker.addEventListener('message', handler);
    });
  }

  /** Evaluate a single position. Returns array of output lines (strings). */
  evaluate(fen, depth) {
    return new Promise((resolve) => {
      const outputLines = [];
      const timeoutMs = Math.min(15000, Math.max(3000, depth * 500));

      const listener = (event) => {
        const line = event.data;
        if (typeof line !== 'string') return;
        outputLines.push(line);
        if (line.startsWith('bestmove')) {
          cleanup();
          resolve(outputLines);
        }
      };

      const timeoutId = setTimeout(() => {
        this.worker.postMessage('stop');
        setTimeout(() => {
          cleanup();
          resolve(outputLines);
        }, 500);
      }, timeoutMs);

      const cleanup = () => {
        clearTimeout(timeoutId);
        this.worker.removeEventListener('message', listener);
      };

      this.worker.addEventListener('message', listener);
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${depth}`);
    });
  }

  /** Evaluate with streaming updates (for interactive position analysis). */
  evaluateStreaming(fen, depth, onUpdate) {
    return new Promise((resolve) => {
      const outputLines = [];
      const isBlackToMove = fen.includes(' b ');
      const timeoutMs = Math.min(15000, Math.max(3000, depth * 500));

      const listener = (event) => {
        const line = event.data;
        if (typeof line !== 'string') return;
        outputLines.push(line);

        // Stream update on every info line
        if (line.startsWith('info') && line.includes(' pv ') && onUpdate) {
          try {
            const parsed = parseEngineOutput(outputLines, isBlackToMove);
            onUpdate(parsed);
          } catch { /* ignore parse errors during streaming */ }
        }

        if (line.startsWith('bestmove')) {
          cleanup();
          resolve(parseEngineOutput(outputLines, isBlackToMove));
        }
      };

      const timeoutId = setTimeout(() => {
        this.worker.postMessage('stop');
        setTimeout(() => {
          cleanup();
          resolve(parseEngineOutput(outputLines, isBlackToMove));
        }, 500);
      }, timeoutMs);

      const cleanup = () => {
        clearTimeout(timeoutId);
        this.worker.removeEventListener('message', listener);
      };

      this.worker.addEventListener('message', listener);
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${depth}`);
    });
  }

  quit() {
    try {
      this.worker.postMessage('quit');
      this.worker.terminate();
    } catch { /* already terminated */ }
  }
}

// ── Worker Pool (Section 8) ─────────────────────────────────────

export default class ChessEngine {
  constructor(enginePath, options = {}) {
    this.enginePath = enginePath || getBestEnginePath();
    this.multiPV = options.multiPV || 3;
    this.depth = options.depth || 14;
    this.pool = [];
    this.pendingJobs = []; // FIFO queue of { resolve, fen, depth }
    this.failed = false;
    this.isReady = false;
    this._initPromise = null;
  }

  /** Create the engine with an initial worker and mark as ready. */
  static async create(enginePath, options = {}) {
    const engine = new ChessEngine(enginePath, options);
    await engine._init();
    return engine;
  }

  async _init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      const worker = new StockfishWorker(this.enginePath, this.multiPV);
      const ok = await worker.initialize();
      if (!ok) {
        this.failed = true;
        return;
      }
      this.pool.push(worker);
      this.isReady = true;
    })();
    return this._initPromise;
  }

  /** Ensure engine is initialized (for backward compatibility). */
  async ensureReady() {
    if (!this._initPromise) await this._init();
    else await this._initPromise;
  }

  /** Scale to the desired number of workers. */
  async setWorkerCount(count) {
    const target = Math.max(1, count);
    while (this.pool.length < target) {
      const w = new StockfishWorker(this.enginePath, this.multiPV);
      await w.initialize();
      if (w.failed) break;
      this.pool.push(w);
    }
    while (this.pool.length > target) {
      const w = this.pool.pop();
      w.quit();
    }
  }

  /** Acquire an idle worker. If none available, queue the job. */
  _acquireWorker() {
    const idle = this.pool.find(w => !w.busy && !w.failed);
    if (idle) {
      idle.busy = true;
      return Promise.resolve(idle);
    }
    // All busy → queue a pending job
    return new Promise((resolve) => {
      this.pendingJobs.push(resolve);
    });
  }

  /** Release a worker. If pending jobs exist, dispatch immediately. */
  _releaseWorker(worker) {
    if (this.pendingJobs.length > 0) {
      const nextResolve = this.pendingJobs.shift();
      // Worker stays busy, handed to next job
      nextResolve(worker);
    } else {
      worker.busy = false;
    }
  }

  /**
   * Evaluate a single position using the worker pool.
   * Returns a parsed evaluation object { bestMove, lines }.
   */
  async evaluatePosition(fen, depth) {
    await this.ensureReady();
    if (this.failed) return { bestMove: null, lines: [] };

    const d = depth || this.depth;
    const worker = await this._acquireWorker();
    try {
      const isBlackToMove = fen.includes(' b ');
      const rawLines = await worker.evaluate(fen, d);
      const parsed = parseEngineOutput(rawLines, isBlackToMove);

      // Normalize castling in PV moves
      parsed.lines.forEach(line => {
        line.pv = line.pv.map(m => normalizeCastling(m, fen));
      });
      if (parsed.bestMove) {
        parsed.bestMove = normalizeCastling(parsed.bestMove, fen);
      }

      return parsed;
    } finally {
      this._releaseWorker(worker);
    }
  }

  /**
   * Evaluate with streaming updates (for interactive single-position use).
   * Uses first available worker, streams intermediate results.
   */
  async evaluatePositionWithUpdate(fen, depth, onUpdate) {
    await this.ensureReady();
    if (this.failed) return { bestMove: null, lines: [] };

    const d = depth || this.depth;
    const worker = await this._acquireWorker();
    try {
      const result = await worker.evaluateStreaming(fen, d, onUpdate);
      // Normalize castling
      result.lines.forEach(line => {
        line.pv = line.pv.map(m => normalizeCastling(m, fen));
      });
      if (result.bestMove) result.bestMove = normalizeCastling(result.bestMove, fen);
      return result;
    } finally {
      this._releaseWorker(worker);
    }
  }

  /** Shut down all workers and clear the queue. */
  shutdown() {
    this.pendingJobs.forEach(resolve => resolve(null));
    this.pendingJobs = [];
    this.pool.forEach(w => w.quit());
    this.pool = [];
    this.isReady = false;
  }

  // Alias for backward compat
  quit() {
    this.shutdown();
  }
}
