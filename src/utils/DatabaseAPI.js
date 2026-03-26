// =====================================================
// DatabaseAPI.js — Lichess API clients for hybrid eval
// Cloud eval used during batch analysis (200ms timeout)
// and manual review (3s timeout).
// =====================================================

const API_TIMEOUT = 3000; // 3s abort timeout for review mode
const FAST_TIMEOUT = 200; // 200ms abort timeout for batch analysis (Section 5.3)

// ─── FEN helpers ─────────────────────────────────────

/** Count ALL pieces on the board (Kings, Pawns, everything) */
export function countAllPieces(fen) {
  const ranks = fen.split(' ')[0];
  let count = 0;
  for (const ch of ranks) {
    if (/[a-zA-Z]/.test(ch)) count++;
  }
  return count;
}

/** Extract fullmove number from FEN (field 6, 1-indexed) */
export function getFullmoveNumber(fen) {
  const parts = fen.split(' ');
  return parseInt(parts[5], 10) || 1;
}

// ─── Guarded fetch with timeout ──────────────────────

async function safeFetch(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    clearTimeout(timeoutId);
    return null;
  }
}

// ─── Cloud Eval API ──────────────────────────────────

export async function fetchCloudEval(fen) {
  const encoded = encodeURIComponent(fen);
  const data = await safeFetch(`https://lichess.org/api/cloud-eval?fen=${encoded}`);
  if (!data || !data.pvs || data.pvs.length === 0) return null;

  const best = data.pvs[0];
  let score;
  if (best.mate !== undefined) {
    score = { type: 'mate', value: best.mate };
  } else if (best.cp !== undefined) {
    score = { type: 'cp', value: best.cp };
  } else {
    return null;
  }

  const pv = best.moves ? best.moves.split(' ') : [];

  // Build pvLines from all pvs entries
  const pvLines = data.pvs.map((line, idx) => {
    let lineScore;
    if (line.mate !== undefined) lineScore = { type: 'mate', value: line.mate };
    else lineScore = { type: 'cp', value: line.cp || 0 };
    return {
      multipv: idx + 1,
      score: lineScore,
      pv: line.moves ? line.moves.split(' ') : [],
    };
  });

  return {
    score,
    pv,
    pvLines,
    depth: data.depth || 0,
    knodes: data.knodes || 0,
    source: 'cloud',
  };
}

// ─── Opening Explorer API ────────────────────────────

export async function fetchOpeningExplorer(fen) {
  const encoded = encodeURIComponent(fen);
  const url = `https://explorer.lichess.ovh/lichess?fen=${encoded}&speeds=blitz,rapid,classical&ratings=1000,1200,1400`;
  const data = await safeFetch(url);
  if (!data) return null;

  const white = data.white || 0;
  const draws = data.draws || 0;
  const black = data.black || 0;
  const totalGames = white + draws + black;

  // Not enough data to be meaningful
  if (totalGames < 50) return null;

  // Top moves with their stats
  const topMoves = (data.moves || []).slice(0, 5).map((m) => ({
    uci: m.uci,
    san: m.san,
    white: m.white || 0,
    draws: m.draws || 0,
    black: m.black || 0,
    total: (m.white || 0) + (m.draws || 0) + (m.black || 0),
    averageRating: m.averageRating,
  }));

  return {
    white,
    draws,
    black,
    totalGames,
    whitePercent: Math.round((white / totalGames) * 100),
    drawPercent: Math.round((draws / totalGames) * 100),
    blackPercent: Math.round((black / totalGames) * 100),
    topMoves,
    source: 'book',
  };
}

// ─── Syzygy Tablebase API ────────────────────────────

export async function fetchTablebase(fen) {
  const encoded = encodeURIComponent(fen);
  const data = await safeFetch(`https://tablebase.lichess.ovh/standard?fen=${encoded}`);
  if (!data || !data.category) return null;

  let score;
  const dtm = Math.abs(data.dtm || data.dtz || 50);

  switch (data.category) {
    case 'win':
      score = { type: 'mate', value: dtm };
      break;
    case 'maybe-win':
      score = { type: 'mate', value: dtm };
      break;
    case 'loss':
      score = { type: 'mate', value: -dtm };
      break;
    case 'maybe-loss':
      score = { type: 'mate', value: -dtm };
      break;
    case 'draw':
    case 'blessed-loss':
    case 'cursed-win':
      score = { type: 'cp', value: 0 };
      break;
    default:
      return null;
  }

  // Best move from the tablebase
  const bestMove = data.moves?.[0]?.uci || null;

  return {
    score,
    bestMove,
    dtz: data.dtz,
    dtm: data.dtm,
    category: data.category,
    source: 'tablebase',
  };
}

// ─── Hybrid Orchestrator ─────────────────────────────
// Picks the best API for the position, returns null if all fail.

export async function fetchHybridEval(fen) {
  const pieceCount = countAllPieces(fen);
  const fullmove = getFullmoveNumber(fen);

  // 1. Endgame: ≤7 pieces → Syzygy tablebase (perfect play)
  if (pieceCount <= 7) {
    const tb = await fetchTablebase(fen);
    if (tb) return tb;
  }

  // 2. Opening: fullmove ≤15 → try opening explorer first, then cloud
  if (fullmove <= 15) {
    const explorer = await fetchOpeningExplorer(fen);
    if (explorer) return explorer;
    // Fallback to cloud for opening positions without enough games
    const cloud = await fetchCloudEval(fen);
    if (cloud) return cloud;
    return null;
  }

  // 3. Middlegame/late: cloud eval
  const cloud = await fetchCloudEval(fen);
  if (cloud) return cloud;

  return null;
}

// ─── Fast Cloud Eval for Batch Analysis (Section 5) ──
// 200ms timeout. Returns parsed result or null on miss.
// Cache hit requires: pvs.length >= multiPV AND depth >= minDepth.
// All scores normalized to white's perspective.

export async function fetchCloudEvalFast(fen, multiPV = 3, minDepth = 14) {
  const encoded = encodeURIComponent(fen);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FAST_TIMEOUT);

  let data;
  try {
    const res = await fetch(
      `https://lichess.org/api/cloud-eval?fen=${encoded}&multiPv=${multiPV}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    data = await res.json();
  } catch {
    clearTimeout(timeoutId);
    return null;
  }

  if (!data || !data.pvs || data.pvs.length === 0) return null;

  // Cache hit validation (Section 5.2)
  if (data.pvs.length < multiPV) return null;
  if ((data.depth || 0) < minDepth) return null;

  const isBlackToMove = fen.includes(' b ');

  // Normalize scores to white's perspective (Section 5.4)
  const normalizeScore = (score) => {
    if (!score) return { type: 'cp', value: 0 };
    return {
      type: score.type,
      value: isBlackToMove ? -score.value : score.value,
    };
  };

  const pvLines = data.pvs.map((line, idx) => {
    let lineScore;
    if (line.mate !== undefined) lineScore = { type: 'mate', value: line.mate };
    else lineScore = { type: 'cp', value: line.cp || 0 };
    return {
      multipv: idx + 1,
      score: normalizeScore(lineScore),
      pv: line.moves ? line.moves.split(' ') : [],
      depth: data.depth || 0,
    };
  });

  const bestLine = pvLines[0];
  return {
    bestMove: bestLine?.pv?.[0] || null,
    lines: pvLines,
    depth: data.depth || 0,
    source: 'cloud',
  };
}
