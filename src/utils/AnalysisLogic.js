// ═══════════════════════════════════════════════════════════════
// AnalysisLogic.js — Full Chess Game Analysis
// Implements Spec Sections 10–14, 17
// ═══════════════════════════════════════════════════════════════

import { Chess } from 'chess.js';
import ChessEngine, { getBestEnginePath, getRecommendedWorkers } from './ChessEngine';
import { fetchCloudEvalFast } from './DatabaseAPI';
import { lookupOpening } from './openingsLookup';

// ═══════════════════════════════════════════════════════════════
// SECTION 10 — Win Percentage Conversion
// ═══════════════════════════════════════════════════════════════

const WIN_MULTIPLIER = -0.00368208;

/** Centipawn → win percentage [0, 100]. Always from white's perspective. */
export function cpToWinPercentage(cpRaw) {
  const cp = Math.max(-1000, Math.min(1000, cpRaw));
  const winChances = 2 / (1 + Math.exp(WIN_MULTIPLIER * cp)) - 1;
  return 50 + 50 * winChances;
}

// Alias for backward compat with existing UI
export const cpToWinProb = cpToWinPercentage;

/** Score object → win percentage. Mate scores are binary 0/100. */
export function scoreToWinPercentage(score) {
  if (!score) return 50;
  if (score.type === 'mate') return score.value > 0 ? 100 : 0;
  return cpToWinPercentage(score.value);
}

/** Convert score object to a centipawn equivalent (for ACPL). */
function scoreToCp(score) {
  if (!score) return 0;
  if (score.type === 'mate') return score.value > 0 ? 10000 : -10000;
  return score.value;
}

// ═══════════════════════════════════════════════════════════════
// SECTION 12 — Accuracy Computation
// ═══════════════════════════════════════════════════════════════

/** Per-move accuracy from win-percentage loss (Lichess formula). */
export function calculateMoveAccuracy(winDiff) {
  if (winDiff <= 0) return 100;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * winDiff) - 3.166924740191411;
  return Math.max(0, Math.min(100, raw + 1));
}

/** Standard deviation of an array of numbers. */
function stdDev(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** Compute per-player accuracy with weighted + harmonic mean blend (Section 12). */
function computePlayerAccuracy(playerMoves, allWinPercentages, totalMoves) {
  if (playerMoves.length === 0) return 100;

  // Window size for volatility weighting
  const windowSize = Math.max(2, Math.min(8, Math.ceil(totalMoves / 10)));

  const accuracies = [];
  const weights = [];

  for (const { moveIndex, accuracy } of playerMoves) {
    // Sliding window of win percentages centered on this move
    const halfWin = Math.floor(windowSize / 2);
    const start = Math.max(0, moveIndex - halfWin);
    const end = Math.min(allWinPercentages.length - 1, moveIndex + halfWin);
    const windowValues = [];
    for (let j = start; j <= end; j++) {
      windowValues.push(allWinPercentages[j]);
    }
    const weight = Math.max(0.5, Math.min(12, stdDev(windowValues)));
    accuracies.push(accuracy);
    weights.push(weight);
  }

  // Weighted mean
  let weightedSum = 0, weightTotal = 0;
  for (let i = 0; i < accuracies.length; i++) {
    weightedSum += accuracies[i] * weights[i];
    weightTotal += weights[i];
  }
  const weightedMean = weightTotal > 0 ? weightedSum / weightTotal : 100;

  // Harmonic mean (floor at 10 to prevent division by zero)
  let harmonicDenom = 0;
  for (const acc of accuracies) {
    harmonicDenom += 1 / Math.max(acc, 10);
  }
  const harmonicMean = accuracies.length > 0 ? accuracies.length / harmonicDenom : 100;

  // Final: average of weighted and harmonic
  return (weightedMean + harmonicMean) / 2;
}

// ═══════════════════════════════════════════════════════════════
// SECTION 13 — Elo Estimation
// ═══════════════════════════════════════════════════════════════

function estimateElo(acpl, knownRating) {
  // Base Elo from ACPL (Formula 9)
  const baseElo = 3100 * Math.exp(-0.01 * acpl);

  if (!knownRating || knownRating <= 0) return Math.round(baseElo);

  // Anchored Elo (Formulas 10–11)
  const expectedACPL = -100 * Math.log(Math.min(knownRating, 3100) / 3100);
  const cplDiff = acpl - expectedACPL;

  if (Math.abs(cplDiff) < 0.01) return Math.round(baseElo);

  let estimated;
  if (cplDiff > 0) {
    // Played worse than expected
    estimated = knownRating * Math.exp(-0.005 * cplDiff);
  } else {
    // Played better than expected
    estimated = knownRating / Math.exp(0.005 * Math.abs(cplDiff));
  }
  return Math.round(Math.max(100, Math.min(3500, estimated)));
}

// ═══════════════════════════════════════════════════════════════
// SECTION 11 — Move Classification
// ═══════════════════════════════════════════════════════════════

/**
 * Classify a move per spec Section 11 priority order:
 * Opening → Forced → Brilliant → Great → Best → Excellent → Okay → Inaccuracy → Mistake → Blunder
 */
function classifyMove({
  winPercentageDiff, // from moving player's perspective
  previousWinPct,    // white-perspective before this move
  currentWinPct,     // white-perspective after this move
  isWhiteMove,
  isOpeningMatch,
  openingName,
  previousPvCount,   // number of PV lines for the PREVIOUS position
  isSacrifice,
  isRecapture,
  playedMoveUci,
  bestMoveUci,
  pvGap,             // win% gap between PV1 and PV2 for the PREVIOUS position
}) {
  // 1. OPENING
  if (isOpeningMatch) {
    return { label: 'Opening', openingName };
  }

  // 2. FORCED — previous position had only 1 analyzed line
  if (previousPvCount <= 1) {
    return { label: 'Forced' };
  }

  // Helper: player's own win perspective
  const playerWinBefore = isWhiteMove ? previousWinPct : (100 - previousWinPct);
  const playerWinAfter = isWhiteMove ? currentWinPct : (100 - currentWinPct);
  const isAlreadyLosing = playerWinBefore < 30;
  const isAlreadyWinning = playerWinBefore > 97 || (isWhiteMove ? previousWinPct > 97 : previousWinPct < 3);

  const isGoodMove = winPercentageDiff >= -2;

  // 3. BRILLIANT — sacrifice that works
  if (isGoodMove && isSacrifice && !isAlreadyLosing && !isAlreadyWinning) {
    return { label: 'Brilliant' };
  }

  // 4. GREAT — uniquely correct critical move
  if (isGoodMove && !isRecapture && !isAlreadyLosing && !isAlreadyWinning) {
    // Check if the move changed the game outcome (crossed 50% threshold by >10pp)
    const hasChangedOutcome =
      winPercentageDiff > 10 &&
      ((previousWinPct < 50 && currentWinPct > 50) ||
       (previousWinPct > 50 && currentWinPct < 50));

    // Check if played move was the only good move (PV gap > 10pp)
    const isOnlyGoodMove = pvGap > 10;

    if (hasChangedOutcome || isOnlyGoodMove) {
      return { label: 'Great' };
    }
  }

  // 5. BEST — played the engine's top move
  if (playedMoveUci && bestMoveUci && playedMoveUci === bestMoveUci) {
    return { label: 'Best' };
  }

  // 6. EXCELLENT — good move, residual
  if (winPercentageDiff >= -2) {
    return { label: 'Excellent' };
  }

  // 7–10: Negative tiers
  if (winPercentageDiff >= -5) return { label: 'Okay' };
  if (winPercentageDiff >= -10) return { label: 'Inaccuracy' };
  if (winPercentageDiff >= -20) return { label: 'Mistake' };
  return { label: 'Blunder' };
}

// ═══════════════════════════════════════════════════════════════
// Sacrifice detection (Section 11 — Brilliant criteria)
// ═══════════════════════════════════════════════════════════════

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function getMaterial(board) {
  const totals = { w: 0, b: 0 };
  board.forEach(row =>
    row.forEach(piece => {
      if (!piece) return;
      totals[piece.color] += PIECE_VALUES[piece.type] ?? 0;
    })
  );
  return totals;
}

/**
 * Check if a move is a sacrifice: simulate the move + engine's best response,
 * and check if the moving player ended up with a net material deficit.
 */
function isSacrificeMove(chess, moveObj, bestResponsePv) {
  // Simple: check if the move itself loses material relative to what it captures
  const boardBeforeMat = getMaterial(chess.board());
  const selfColor = moveObj.color;
  const oppColor = selfColor === 'w' ? 'b' : 'w';
  const selfBefore = boardBeforeMat[selfColor];
  const oppBefore = boardBeforeMat[oppColor];

  // Make the move on a temporary board
  const tempChess = new Chess(chess.fen());
  const played = tempChess.move(moveObj.san);
  if (!played) return false;

  // Simulate a few response moves from the best PV
  const pvMoves = bestResponsePv ? bestResponsePv.slice(0, 3) : [];
  for (const uciMove of pvMoves) {
    if (uciMove.length < 4) break;
    const from = uciMove.slice(0, 2);
    const to = uciMove.slice(2, 4);
    const promo = uciMove.length > 4 ? uciMove[4] : undefined;
    try {
      const m = tempChess.move({ from, to, promotion: promo });
      if (!m) break;
    } catch { break; }
  }

  const boardAfterMat = getMaterial(tempChess.board());
  const selfAfter = boardAfterMat[selfColor];
  const oppAfter = boardAfterMat[oppColor];

  // Net material change from the self player's perspective
  const selfLoss = selfBefore - selfAfter;
  const oppLoss = oppBefore - oppAfter;
  const netDeficit = selfLoss - oppLoss;

  return netDeficit >= 2; // Lost 2+ more material points than opponent
}

// ═══════════════════════════════════════════════════════════════
// SECTION 14 — Progress reporting (exponential curve)
// ═══════════════════════════════════════════════════════════════

function progressCurve(completionFraction) {
  return 99 - 99 * Math.exp(-4 * completionFraction);
}

// ═══════════════════════════════════════════════════════════════
// PGN Parsing Helpers
// ═══════════════════════════════════════════════════════════════

function extractHeaders(pgnString) {
  const headers = {};
  const re = /^\s*\[([A-Za-z0-9_]+)\s+"([^"]*)"\s*\]\s*$/gm;
  let m;
  while ((m = re.exec(pgnString)) !== null) headers[m[1]] = m[2];
  const startFen = headers?.FEN && headers?.SetUp === '1' ? headers.FEN : new Chess().fen();

  // Extract ratings from headers
  const whiteElo = parseInt(headers?.WhiteElo, 10) || null;
  const blackElo = parseInt(headers?.BlackElo, 10) || null;

  return { headers, startFen, whiteElo, blackElo };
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

// ═══════════════════════════════════════════════════════════════
// MAIN ENTRY POINT — analyzePGN
// ═══════════════════════════════════════════════════════════════

export async function analyzePGN(pgnString, onProgress, settings = {}) {
  const { abortSignal } = settings;
  const {
    depth = 14,
    multiPV = 3,
  } = settings;

  // ── Parse PGN ──
  const trimmed = pgnString.trim();
  const { startFen, whiteElo, blackElo } = extractHeaders(trimmed);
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
  if (history.length === 0) throw new Error('No moves found in PGN');

  // ── Build FEN list (N+1 positions) and UCI move list (N moves) ──
  const replayBoard = new Chess(startFen);
  const fens = [replayBoard.fen()];
  const uciMoves = [];

  for (const move of history) {
    uciMoves.push(move.from + move.to + (move.promotion || ''));
    replayBoard.move(move);
    fens.push(replayBoard.fen());
  }

  // ── Create engine with worker pool ──
  onProgress?.('Initializing engine...');
  const enginePath = settings.enginePath || getBestEnginePath();
  const engine = await ChessEngine.create(enginePath, { multiPV, depth });
  if (engine.failed) throw new Error('Engine failed to load');

  // Scale to recommended worker count
  const workerCount = getRecommendedWorkers();
  await engine.setWorkerCount(Math.max(1, workerCount));

  // ── Evaluate ALL positions in parallel (Section 15.2) ──
  const totalPositions = fens.length;
  let completedPositions = 0;

  const evaluateOne = async (fen, index) => {
    if (abortSignal?.aborted) return null;

    // Terminal position detection (Section 3.3)
    const tempChess = new Chess(fen);
    if (tempChess.isCheckmate()) {
      const isBlackMated = fen.includes(' b '); // It's black's turn but checkmate = black is in checkmate
      // Actually: if it's side-to-move that is checkmated, then:
      // if white to move is in checkmate → black wins → score from white's perspective is -mate
      // if black to move is in checkmate → white wins → score from white's perspective is +mate
      return {
        bestMove: null,
        lines: [{
          multipv: 1,
          score: { type: 'mate', value: isBlackMated ? 1 : -1 },
          pv: [],
          depth: 0,
        }],
        source: 'terminal',
      };
    }
    if (tempChess.isStalemate() || tempChess.isDraw()) {
      return {
        bestMove: null,
        lines: [{
          multipv: 1,
          score: { type: 'cp', value: 0 },
          pv: [],
          depth: 0,
        }],
        source: 'terminal',
      };
    }

    // Try Lichess cloud eval first (200ms timeout, Section 5)
    try {
      const cloudResult = await fetchCloudEvalFast(fen, multiPV, depth);
      if (cloudResult) {
        completedPositions++;
        onProgress?.(`Analyzing... ${Math.round(progressCurve(completedPositions / totalPositions))}%`);
        return { ...cloudResult, source: 'cloud' };
      }
    } catch { /* cloud miss, use local engine */ }

    // Local engine evaluation
    const result = await engine.evaluatePosition(fen, depth);
    completedPositions++;
    onProgress?.(`Analyzing... ${Math.round(progressCurve(completedPositions / totalPositions))}%`);
    return { ...result, source: 'local' };
  };

  onProgress?.('Analyzing... 0%');

  // Dispatch all positions in parallel
  const evalPromises = fens.map((fen, i) => evaluateOne(fen, i));
  const evaluations = await Promise.all(evalPromises);

  if (abortSignal?.aborted) {
    engine.shutdown();
    throw new Error('Analysis aborted');
  }

  // ── Post-processing: classify moves, compute accuracy, estimate Elo ──
  onProgress?.('Classifying moves...');

  const replayBoard2 = new Chess(startFen);
  const results = [];
  const allWinPercentages = [];

  // Win% for position 0 (before first move)
  const startEval = evaluations[0];
  const startScore = startEval?.lines?.[0]?.score || { type: 'cp', value: 0 };
  allWinPercentages.push(scoreToWinPercentage(startScore));

  for (let i = 0; i < history.length; i++) {
    const move = history[i];
    const prevEval = evaluations[i];     // evaluation of position BEFORE this move
    const currEval = evaluations[i + 1]; // evaluation of position AFTER this move

    if (!prevEval || !currEval) continue;

    const prevScore = prevEval.lines?.[0]?.score || { type: 'cp', value: 0 };
    const currScore = currEval.lines?.[0]?.score || { type: 'cp', value: 0 };

    const prevWinPct = scoreToWinPercentage(prevScore);
    const currWinPct = scoreToWinPercentage(currScore);
    allWinPercentages.push(currWinPct);

    const isWhiteMove = move.color === 'w';
    const directionMultiplier = isWhiteMove ? 1 : -1;
    const winPercentageDiff = (currWinPct - prevWinPct) * directionMultiplier;

    // Win diff for accuracy (only losses)
    const winDiff = isWhiteMove
      ? Math.max(0, prevWinPct - currWinPct)
      : Math.max(0, currWinPct - prevWinPct);

    // Opening match
    const positionFen = fens[i + 1];
    const openingMatch = lookupOpening(positionFen);

    // Previous position PV count (for Forced detection)
    const previousPvCount = prevEval.lines?.length || 0;

    // Best move from the previous position's evaluation
    const bestMoveUci = prevEval.bestMove || prevEval.lines?.[0]?.pv?.[0] || '';
    const playedMoveUci = move.from + move.to + (move.promotion || '');

    // PV gap (win% between line 1 and line 2 of the PREVIOUS position)
    let pvGap = 0;
    if (prevEval.lines?.length >= 2) {
      const pv1WinPct = scoreToWinPercentage(prevEval.lines[0].score);
      const pv2WinPct = scoreToWinPercentage(prevEval.lines[1].score);
      pvGap = Math.abs(pv1WinPct - pv2WinPct);
    }

    // Recapture detection
    const isRecapture = i > 0 && history[i - 1].captured && move.captured &&
      move.to === history[i - 1].to;

    // Sacrifice detection
    let sacrifice = false;
    try {
      const preMoveFen = fens[i];
      const preMoveChess = new Chess(preMoveFen);
      const bestResponsePv = prevEval.lines?.[0]?.pv?.slice(1) || []; // skip first (the played move), use rest
      sacrifice = isSacrificeMove(preMoveChess, move, bestResponsePv);
    } catch { /* ignore */ }

    // ── Classify ──
    const classification = classifyMove({
      winPercentageDiff,
      previousWinPct: prevWinPct,
      currentWinPct: currWinPct,
      isWhiteMove,
      isOpeningMatch: !!openingMatch,
      openingName: openingMatch?.name || null,
      previousPvCount,
      isSacrifice: sacrifice,
      isRecapture,
      playedMoveUci,
      bestMoveUci,
      pvGap,
    });

    // ── Per-move accuracy ──
    const moveAccuracy = classification.label === 'Opening' || classification.label === 'Forced'
      ? 100
      : calculateMoveAccuracy(winDiff);

    // ── CP loss for ACPL ──
    const prevCp = scoreToCp(prevScore);
    const currCp = scoreToCp(currScore);
    let cpLoss = 0;
    if (isWhiteMove) {
      cpLoss = prevCp > currCp ? Math.min(prevCp - currCp, 1000) : 0;
    } else {
      cpLoss = currCp > prevCp ? Math.min(currCp - prevCp, 1000) : 0;
    }

    replayBoard2.move(move);

    results.push({
      moveNumber: Math.floor(i / 2) + 1,
      color: move.color,
      san: move.san,
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured,
      fen: replayBoard2.fen(),
      evalBefore: prevScore,
      evalAfter: currScore,
      cpDelta: (currCp - prevCp) * directionMultiplier,
      cpLoss,
      wpLoss: winDiff,
      winPercentageDiff,
      moveAccuracy,
      category: classification.label,
      openingName: classification.openingName || null,
      bestLine: prevEval.lines?.[0]?.pv || [],
      pvLines: prevEval.lines || [],
      evalSource: currEval.source || 'local',
    });
  }

  // ── Compute player accuracy (Section 12) ──
  const whiteMoves = [];
  const blackMoves = [];
  results.forEach((r, idx) => {
    const entry = { moveIndex: idx, accuracy: r.moveAccuracy };
    if (r.color === 'w') whiteMoves.push(entry);
    else blackMoves.push(entry);
  });

  const whiteAccuracy = computePlayerAccuracy(whiteMoves, allWinPercentages, results.length);
  const blackAccuracy = computePlayerAccuracy(blackMoves, allWinPercentages, results.length);

  // ── Compute ACPL and estimate Elo (Section 13) ──
  let whiteCplTotal = 0, whiteMoveCount = 0;
  let blackCplTotal = 0, blackMoveCount = 0;
  for (const r of results) {
    if (r.category === 'Opening') continue; // Skip book moves for ACPL
    if (r.color === 'w') {
      whiteCplTotal += r.cpLoss;
      whiteMoveCount++;
    } else {
      blackCplTotal += r.cpLoss;
      blackMoveCount++;
    }
  }
  const whiteACPL = whiteMoveCount > 0 ? whiteCplTotal / whiteMoveCount : 0;
  const blackACPL = blackMoveCount > 0 ? blackCplTotal / blackMoveCount : 0;

  const whiteEstElo = estimateElo(whiteACPL, whiteElo);
  const blackEstElo = estimateElo(blackACPL, blackElo);

  // ── Category counts ──
  const categories = processCategoryCounts(results);

  engine.shutdown();
  onProgress?.('Complete');

  return {
    history: results,
    accuracy: {
      white: whiteAccuracy.toFixed(1),
      black: blackAccuracy.toFixed(1),
    },
    acpl: {
      white: Math.round(whiteACPL),
      black: Math.round(blackACPL),
    },
    estimatedElo: {
      white: whiteEstElo,
      black: blackEstElo,
    },
    categories,
    initialFen: startFen,
  };
}

// ═══════════════════════════════════════════════════════════════
// Category processing
// ═══════════════════════════════════════════════════════════════

function processCategoryCounts(results) {
  const init = () => ({
    opening: 0, forced: 0, brilliant: 0, great: 0, best: 0,
    excellent: 0, okay: 0, inaccuracy: 0, mistake: 0, blunder: 0,
  });
  const counts = { w: init(), b: init() };
  for (const r of results) {
    const cat = r.category.toLowerCase();
    if (counts[r.color][cat] !== undefined) counts[r.color][cat]++;
  }
  return counts;
}
