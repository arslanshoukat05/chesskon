import { Chess } from 'chess.js';
import ChessEngine, { getBestEnginePath } from './ChessEngine';

const unwrapScore = (evalObj) => evalObj?.score || evalObj;
const unwrapPv = (evalObj) => evalObj?.pv || [];
const unwrapPvLines = (evalObj) => evalObj?.pvLines || [];

// =====================================================
// Chess.com Win-Probability logistic curve
// W = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)
// =====================================================
export function cpToWinProb(cp) {
  if (Math.abs(cp) > 10000) return cp > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

// =====================================================
// CAPS Move-Accuracy formula
// Decay constant scaled ×3 (0.04354 → 0.13062) to
// compensate for browser-Stockfish-Lite being roughly
// 3× less sensitive than Chess.com's server engine.
// =====================================================
export function calculateAccuracyMove(wpLoss) {
  if (wpLoss <= 0) return 100;
  const acc = 103.1668 * Math.exp(-0.13062 * wpLoss) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

// =====================================================
// Move classification  (Chess.com–style)
// =====================================================
export function categorizeMove({
  wpLoss,
  isBook,
  isSacrifice,
  isMateDrop,
  isWinningMiss,
  isTopMove,
  pvGapWp,
}) {
  if (isBook) return 'Book';

  // ── Brilliant ──  best (or near-best) move + material sacrifice
  if (wpLoss <= 2 && isSacrifice && isTopMove) return 'Brilliant';

  // ── Great ──  only good move in a critical position (big PV1-PV2 gap)
  if (wpLoss <= 1 && isTopMove && pvGapWp >= 8) return 'Great';

  // ── Miss ──  had forced mate / massive advantage but threw it away
  if (isMateDrop) return 'Miss';
  if (isWinningMiss && wpLoss > 7) return 'Miss';

  // ── Standard tiers (calibrated for browser engine @ depth 18) ──
  if (wpLoss <= 1)    return 'Best';
  if (wpLoss <= 2.5)  return 'Excellent';
  if (wpLoss <= 4)    return 'Good';
  if (wpLoss <= 7)    return 'Inaccuracy';
  if (wpLoss <= 11)   return 'Mistake';

  return 'Blunder';
}

// =====================================================
// Main entry point – analyse a full PGN
// =====================================================
export async function analyzePGN(pgnString, onProgress, settings = {}) {
  const engine = new ChessEngine(settings.enginePath || getBestEnginePath());
  const {
    maxTimeSec = 2,
    depth = 18,
    multiPV = 2,
    threads = 'auto',
    hash = 128,
    useTime = false,
  } = settings;

  const trimmed = pgnString.trim();
  const { startFen } = extractHeaders(trimmed);
  let chess = new Chess(startFen);
  let loaded = chess.loadPgn(trimmed, { sloppy: true });

  if (!loaded) {
    const normalized = normalizePgnText(trimmed);
    chess = new Chess(startFen);
    loaded = chess.loadPgn(normalized, { sloppy: true });
  }

  if (!loaded) {
    const movetext = extractMoveText(trimmed);
    chess = new Chess(startFen);
    const parsed = parseMovesManually(chess, movetext);
    if (!parsed) throw new Error('Invalid PGN');
  }

  const history = chess.history({ verbose: true });
  const replayBoard = new Chess(startFen);
  const results = [];
  const moveTimeMs = Math.max(250, Math.floor(maxTimeSec * 1000));

  await engine.configure({ threads, multiPV, hash });
  if (engine.failed) throw new Error('Engine failed to load');
  engine.newGame(); // clear hash ONCE at the start, not per-move

  // ── evaluate starting position (shallow — it's the start) ──
  onProgress('Evaluating starting position...');
  let currentEval = await engine.evaluatePosition(
    replayBoard.fen(),
    { depth: 8, includePv: true },
  );

  const BOOK_DEPTH = 8; // book moves (first 6 plies) don't need deep analysis

  for (let i = 0; i < history.length; i++) {
    const move = history[i];
    const prevEval = currentEval;

    // material before the move
    const beforeMat = getMaterial(replayBoard.board());
    const beforeMatSelf = beforeMat[move.color];
    const beforeMatOpp  = beforeMat[move.color === 'w' ? 'b' : 'w'];

    // make the move
    replayBoard.move(move);

    // material after the move
    const afterMat = getMaterial(replayBoard.board());
    const afterMatSelf = afterMat[move.color];
    const afterMatOpp  = afterMat[move.color === 'w' ? 'b' : 'w'];

    const moveNum = Math.floor(i / 2) + 1;
    const totalMoves = Math.ceil(history.length / 2);
    const side = move.color === 'w' ? '.' : '...';
    onProgress(`Evaluating ${moveNum}${side} ${move.san}  (${moveNum}/${totalMoves})`);

    // Book moves get shallow eval; real moves get full depth
    const isBook = i < 6;
    const moveDepth = isBook ? BOOK_DEPTH : depth;

    currentEval = await engine.evaluatePosition(
      replayBoard.fen(),
      useTime
        ? { movetime: moveTimeMs, includePv: true }
        : { depth: moveDepth, includePv: true },
    );

    // ── scores (always from White's perspective) ──
    const prevScore = unwrapScore(prevEval);
    const currScore = unwrapScore(currentEval);
    const toCp = (s) =>
      s.type === 'mate'
        ? s.value > 0
          ? 10000
          : -10000
        : s.value;
    const prevCp = toCp(prevScore);
    const currCp = toCp(currScore);

    // ── Win-Probabilities (White-centric) ──
    const prevWp = cpToWinProb(prevCp);
    const currWp = cpToWinProb(currCp);

    let cpDelta, wpLoss;
    if (move.color === 'w') {
      cpDelta = currCp - prevCp;
      wpLoss  = Math.max(0, prevWp - currWp);
    } else {
      cpDelta = prevCp - currCp;
      wpLoss  = Math.max(0, currWp - prevWp);
    }

    // ── book (first 3 full moves = indices 0-5) ── (isBook already computed above)

    // ── sacrifice detection ──
    const netMaterial = (afterMatSelf - beforeMatSelf) - (afterMatOpp - beforeMatOpp);
    const isSacrifice = netMaterial <= -2;

    // ── best-move matching ──
    const bestLine = unwrapPv(prevEval);
    const pvLines  = unwrapPvLines(prevEval);
    const playerUci   = move.from + move.to + (move.promotion || '');
    const bestMoveUci = bestLine[0] || '';
    const isTopMove   = playerUci === bestMoveUci;

    // ── PV gap (how uniquely strong is the best move?) ──
    let pvGapWp = 0;
    if (pvLines.length >= 2) {
      const pv1Cp = toCp(pvLines[0].score);
      const pv2Cp = toCp(pvLines[1].score);
      const pv1Wp = cpToWinProb(pv1Cp);
      const pv2Wp = cpToWinProb(pv2Cp);
      pvGapWp = Math.abs(pv1Wp - pv2Wp);
    }

    // ── missed-mate detection ──
    let isMateDrop = false;
    if (
      prevScore.type === 'mate' &&
      prevScore.value > 0 &&
      currScore.type === 'cp' &&
      move.color === 'w'
    )
      isMateDrop = true;
    if (
      prevScore.type === 'mate' &&
      prevScore.value < 0 &&
      currScore.type === 'cp' &&
      move.color === 'b'
    )
      isMateDrop = true;

    // ── winning-miss detection ──
    let isWinningMiss = false;
    if (move.color === 'w' && prevWp > 75 && currWp < 55) isWinningMiss = true;
    if (move.color === 'b' && 100 - prevWp > 75 && 100 - currWp < 55)
      isWinningMiss = true;

    // ── classify ──
    const category = categorizeMove({
      wpLoss,
      isBook,
      isSacrifice,
      isMateDrop,
      isWinningMiss,
      isTopMove,
      pvGapWp,
    });

    const accuracy = isBook ? 100 : calculateAccuracyMove(wpLoss);
    const cpLoss = Math.max(0, -cpDelta);

    results.push({
      moveNumber: Math.floor(i / 2) + 1,
      color: move.color,
      san: move.san,
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured,
      netMaterial,
      isSacrifice,
      fen: replayBoard.fen(),
      evalBefore: prevScore,
      evalAfter: currScore,
      cpDelta,
      cpLoss,
      wpLoss,
      moveAccuracy: accuracy,
      category,
      bestLine,
      pvLines,
      evalSource: 'local',
    });
  }

  engine.quit();

  return {
    history: results,
    accuracy: calculateAccuracy(results),
    categories: processCategories(results),
    initialFen: startFen,
  };
}

// =====================================================
// Helpers
// =====================================================
function calculateAccuracy(results) {
  let wAcc = 0, wN = 0, bAcc = 0, bN = 0;
  results.forEach((r) => {
    if (r.color === 'w') { wAcc += r.moveAccuracy; wN++; }
    else                 { bAcc += r.moveAccuracy; bN++; }
  });
  return {
    white: (wN ? wAcc / wN : 100).toFixed(1),
    black: (bN ? bAcc / bN : 100).toFixed(1),
  };
}

function processCategories(results) {
  const init = () => ({
    brilliant: 0, great: 0, book: 0, best: 0, excellent: 0,
    good: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0,
  });
  const counts = { w: init(), b: init() };
  results.forEach((r) => {
    const cat = r.category.toLowerCase();
    if (counts[r.color][cat] !== undefined) counts[r.color][cat]++;
  });
  return counts;
}

function getMaterial(board) {
  const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const totals = { w: 0, b: 0 };
  board.forEach((row) =>
    row.forEach((piece) => {
      if (!piece) return;
      totals[piece.color] += values[piece.type] ?? 0;
    }),
  );
  return totals;
}

function extractHeaders(pgnString) {
  const headers = {};
  const re = /^\s*\[([A-Za-z0-9_]+)\s+"([^"]*)"\s*\]\s*$/gm;
  let m;
  while ((m = re.exec(pgnString)) !== null) headers[m[1]] = m[2];
  const startFen =
    headers?.FEN && headers?.SetUp === '1' ? headers.FEN : new Chess().fen();
  return { headers, startFen };
}

function normalizePgnText(s) {
  return s.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').replace(/^\s*PGN:\s*/i, '').trim();
}

function stripComments(t) {
  return t.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
}

function stripVariations(t) {
  let depth = 0, out = '';
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '(') { depth++; continue; }
    if (t[i] === ')') { depth = Math.max(0, depth - 1); continue; }
    if (depth === 0) out += t[i];
  }
  return out;
}

function normalizeFigurines(t) {
  return t
    .replace(/[\u2654\u265A]/g, 'K')
    .replace(/[\u2655\u265B]/g, 'Q')
    .replace(/[\u2656\u265C]/g, 'R')
    .replace(/[\u2657\u265D]/g, 'B')
    .replace(/[\u2658\u265E]/g, 'N')
    .replace(/[\u2659\u265F]/g, '');
}

function extractMoveText(pgn) {
  let t = pgn.replace(/^\s*\[[^\]]+\]\s*$/gm, ' ');
  t = stripComments(t);
  t = stripVariations(t);
  t = normalizeFigurines(t);
  t = t.replace(/\$[0-9]+/g, ' ');
  return normalizePgnText(t);
}

function parseMovesManually(chess, movetext) {
  if (!movetext) return false;
  const tokens = movetext.split(/\s+/).filter(Boolean);
  let moveCount = 0;

  for (const raw of tokens) {
    let tok = raw;
    if (/^\d+\.(\.\.)?$/.test(tok) || /^\d+\.\.\.$/.test(tok)) continue;
    if (['1-0', '0-1', '1/2-1/2', '*'].includes(tok)) continue;

    tok = tok.replace(/\.\.\./g, '').replace(/…/g, '');
    tok = tok.replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
    tok = tok.replace(/[!?]+$/g, '');
    tok = tok.replace(/^[^a-hNBRQKO0-9]+/g, '');
    if (!tok) continue;

    let mv = chess.move(tok, { sloppy: true });
    if (!mv) {
      const u = tok.match(/^([a-h][1-8])[-]?([a-h][1-8])([qrbn])?$/i);
      if (u) mv = chess.move({ from: u[1], to: u[2], promotion: u[3]?.toLowerCase() });
    }
    if (!mv) return false;
    moveCount++;
  }
  return moveCount > 0;
}
