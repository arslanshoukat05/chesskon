import { Chess } from 'chess.js';

const DAILY_PUZZLE_URL = 'https://lichess.org/api/puzzle/daily';
const DATASET_BASE_URL =
  'https://datasets-server.huggingface.co/rows?dataset=Lichess%2Fchess-puzzles&config=default&split=train';
const DATASET_SIZE = 3400000;
const RANDOM_BATCH_SIZE = 24;
const MAX_RANDOM_ATTEMPTS = 3;
const FALLBACK_PUZZLE_RATING = 1500;

function toInteger(value, fallback = FALLBACK_PUZZLE_RATING) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeThemes(rawThemes) {
  if (Array.isArray(rawThemes)) {
    return rawThemes.filter(Boolean);
  }

  if (typeof rawThemes === 'string') {
    return rawThemes.split(/\s+/).filter(Boolean);
  }

  return [];
}

function sanitizePuzzleId(id, fallbackPrefix) {
  if (typeof id === 'string' && id.trim()) return id.trim();
  return `${fallbackPrefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function uciToMove(uciMove) {
  if (typeof uciMove !== 'string' || uciMove.length < 4) {
    throw new Error('Invalid UCI move.');
  }

  const move = {
    from: uciMove.slice(0, 2),
    to: uciMove.slice(2, 4)
  };

  if (uciMove.length >= 5) {
    move.promotion = uciMove[4];
  }

  return move;
}

export function moveToUci(move) {
  if (!move?.from || !move?.to) {
    throw new Error('Cannot serialize move without source and target squares.');
  }

  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

function applyUciMove(game, uciMove) {
  const appliedMove = game.move(uciToMove(uciMove));
  if (!appliedMove) {
    throw new Error(`Illegal puzzle move: ${uciMove}`);
  }

  return appliedMove;
}

function createPuzzlePayload({
  id,
  rating,
  themes,
  source,
  beforeFen,
  introMoveUci,
  solution,
  shouldAnimateIntro
}) {
  if (!beforeFen) {
    throw new Error('Puzzle is missing its initial FEN.');
  }

  if (!Array.isArray(solution) || solution.length === 0) {
    throw new Error('Puzzle is missing its solution line.');
  }

  if (typeof introMoveUci !== 'string' || introMoveUci.length < 4) {
    throw new Error('Puzzle is missing its setup move.');
  }

  const game = new Chess();
  game.load(beforeFen);
  applyUciMove(game, introMoveUci);

  return {
    id: sanitizePuzzleId(id, shouldAnimateIntro ? 'daily' : 'practice'),
    rating: toInteger(rating),
    themes: normalizeThemes(themes),
    source: source ?? 'Lichess',
    beforeFen,
    startFen: game.fen(),
    introMoveUci,
    solution,
    playerColor: game.turn() === 'w' ? 'white' : 'black',
    shouldAnimateIntro: Boolean(shouldAnimateIntro)
  };
}

function buildDailyPuzzlePayload(responseData) {
  const game = new Chess();
  game.loadPgn(responseData?.game?.pgn ?? '');

  if (game.history().length === 0) {
    throw new Error('Unable to parse the daily puzzle PGN.');
  }

  const blunderMove = game.undo();
  if (!blunderMove) {
    throw new Error('Daily puzzle does not contain a setup move.');
  }

  return createPuzzlePayload({
    id: responseData?.puzzle?.id,
    rating: responseData?.puzzle?.rating,
    themes: responseData?.puzzle?.themes,
    source: 'Lichess Daily Puzzle',
    beforeFen: game.fen(),
    introMoveUci: moveToUci(blunderMove),
    solution: responseData?.puzzle?.solution ?? [],
    shouldAnimateIntro: true
  });
}

function buildDatabasePuzzlePayload(row) {
  const moves = typeof row?.Moves === 'string' ? row.Moves.split(' ').filter(Boolean) : [];
  if (moves.length < 2) {
    throw new Error('Practice puzzle is missing a full move sequence.');
  }

  return createPuzzlePayload({
    id: row?.PuzzleId ?? row?.id,
    rating: row?.Rating,
    themes: row?.Themes,
    source: 'Lichess Database',
    beforeFen: row?.FEN,
    introMoveUci: moves[0],
    solution: moves.slice(1),
    shouldAnimateIntro: false
  });
}

function chooseBestPracticePuzzle(candidates, targetRating, excludedIds) {
  const blockedIds = new Set(excludedIds.filter(Boolean));
  let bestPuzzle = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const puzzle of candidates) {
    if (!puzzle || blockedIds.has(puzzle.id)) continue;

    const score = Math.abs(puzzle.rating - targetRating) + Math.random() * 0.01;
    if (score < bestScore) {
      bestScore = score;
      bestPuzzle = puzzle;
    }
  }

  return bestPuzzle;
}

export async function fetchDailyPuzzle() {
  try {
    const response = await fetch(DAILY_PUZZLE_URL);
    if (!response.ok) {
      throw new Error(`Failed to fetch daily puzzle: ${response.status}`);
    }

    return buildDailyPuzzlePayload(await response.json());
  } catch (error) {
    console.error('Error fetching daily puzzle:', error);
    throw error;
  }
}

export async function fetchRandomPuzzle({ targetRating = FALLBACK_PUZZLE_RATING, excludedIds = [] } = {}) {
  let lastError = null;
  const safeTargetRating = toInteger(targetRating);
  const maxOffset = Math.max(0, DATASET_SIZE - RANDOM_BATCH_SIZE);

  for (let attempt = 0; attempt < MAX_RANDOM_ATTEMPTS; attempt += 1) {
    try {
      const randomOffset = Math.floor(Math.random() * (maxOffset + 1));
      const response = await fetch(
        `${DATASET_BASE_URL}&offset=${randomOffset}&length=${RANDOM_BATCH_SIZE}`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch practice puzzles: ${response.status}`);
      }

      const payload = await response.json();
      const candidates = (payload?.rows ?? [])
        .map((entry) => {
          try {
            return buildDatabasePuzzlePayload(entry?.row);
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      const selectedPuzzle = chooseBestPracticePuzzle(candidates, safeTargetRating, excludedIds);
      if (selectedPuzzle) {
        return selectedPuzzle;
      }
    } catch (error) {
      lastError = error;
    }
  }

  console.error('Error fetching random puzzle:', lastError);
  throw lastError ?? new Error('Failed to fetch a practice puzzle.');
}

export function buildPuzzleMoveRequest({ game, sourceSquare, targetSquare, expectedMove }) {
  const movingPiece = game.get(sourceSquare);
  if (!movingPiece) return null;

  const moveRequest = {
    from: sourceSquare,
    to: targetSquare
  };

  const reachesBackRank =
    movingPiece.type === 'p' && (targetSquare.endsWith('1') || targetSquare.endsWith('8'));

  if (reachesBackRank) {
    const expectedBaseMove =
      typeof expectedMove === 'string' && expectedMove.startsWith(`${sourceSquare}${targetSquare}`);

    moveRequest.promotion = expectedBaseMove && expectedMove.length >= 5 ? expectedMove[4] : 'q';
  }

  return moveRequest;
}

export function isExpectedPuzzleMove(move, expectedMove) {
  if (!move || typeof expectedMove !== 'string') return false;
  return moveToUci(move) === expectedMove;
}

export function getHintMove(solution, stepIndex, hintAlreadyUsed) {
  if (hintAlreadyUsed) return null;

  const move = solution?.[stepIndex];
  if (!move) return null;

  return uciToMove(move);
}
