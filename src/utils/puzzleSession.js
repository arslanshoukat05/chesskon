const STORAGE_KEY = 'chesskon:puzzle-practice-session:v1';
const DEFAULT_PLAYER_ELO = 1500;
const MIN_PLAYER_ELO = 400;
const MAX_PLAYER_ELO = 3200;
const K_FACTOR = 24;

let inMemorySession = null;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function toInteger(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function getStorage() {
  if (typeof window === 'undefined') return null;

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createDefaultSession() {
  return {
    playerElo: DEFAULT_PLAYER_ELO,
    currentStreak: 0,
    longestStreak: 0,
    puzzlesSolved: 0,
    puzzlesFailed: 0,
    puzzlesSkipped: 0,
    lastOutcome: null,
    lastPuzzleId: null,
    lastPuzzleRating: null,
    updatedAt: null
  };
}

export function normalizePuzzleElo(value) {
  const parsed = toInteger(value);
  if (parsed === null) return null;
  return clamp(parsed, MIN_PLAYER_ELO, MAX_PLAYER_ELO);
}

function normalizeCount(value) {
  const parsed = toInteger(value);
  if (parsed === null) return 0;
  return Math.max(parsed, 0);
}

function normalizeSession(rawSession = {}) {
  const defaults = createDefaultSession();
  const playerElo = normalizePuzzleElo(rawSession.playerElo) ?? defaults.playerElo;
  const lastPuzzleRating = normalizePuzzleElo(rawSession.lastPuzzleRating);

  return {
    playerElo,
    currentStreak: normalizeCount(rawSession.currentStreak),
    longestStreak: normalizeCount(rawSession.longestStreak),
    puzzlesSolved: normalizeCount(rawSession.puzzlesSolved),
    puzzlesFailed: normalizeCount(rawSession.puzzlesFailed),
    puzzlesSkipped: normalizeCount(rawSession.puzzlesSkipped),
    lastOutcome:
      rawSession.lastOutcome === 'solved' ||
      rawSession.lastOutcome === 'failed' ||
      rawSession.lastOutcome === 'skipped'
        ? rawSession.lastOutcome
        : null,
    lastPuzzleId: typeof rawSession.lastPuzzleId === 'string' ? rawSession.lastPuzzleId : null,
    lastPuzzleRating,
    updatedAt: Number.isFinite(rawSession.updatedAt) ? rawSession.updatedAt : null
  };
}

function persistSession(nextSession) {
  const normalizedSession = normalizeSession({
    ...nextSession,
    updatedAt: Date.now()
  });

  inMemorySession = normalizedSession;

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(normalizedSession));
    } catch {
      // Ignore storage write failures and fall back to in-memory state.
    }
  }

  return normalizedSession;
}

export function getPuzzlePracticeSession() {
  if (inMemorySession) return inMemorySession;

  const storage = getStorage();
  if (storage) {
    try {
      const rawValue = storage.getItem(STORAGE_KEY);
      if (rawValue) {
        inMemorySession = normalizeSession(JSON.parse(rawValue));
        return inMemorySession;
      }
    } catch {
      // Ignore parse/storage failures and rebuild a clean session snapshot.
    }
  }

  inMemorySession = normalizeSession(createDefaultSession());
  return inMemorySession;
}

export function setPuzzlePracticeElo(nextElo) {
  const normalizedElo = normalizePuzzleElo(nextElo);
  if (normalizedElo === null) return getPuzzlePracticeSession();

  const currentSession = getPuzzlePracticeSession();
  return persistSession({
    ...currentSession,
    playerElo: normalizedElo
  });
}

export function readPuzzleEloFromSearch(search = '') {
  if (!search) return null;

  try {
    const params = new URLSearchParams(search);
    return normalizePuzzleElo(params.get('elo'));
  } catch {
    return null;
  }
}

function getExpectedScore(playerElo, puzzleRating) {
  return 1 / (1 + 10 ** ((puzzleRating - playerElo) / 400));
}

function getNextPlayerElo(playerElo, puzzleRating, actualScore) {
  const nextValue = playerElo + K_FACTOR * (actualScore - getExpectedScore(playerElo, puzzleRating));
  return clamp(Math.round(nextValue), MIN_PLAYER_ELO, MAX_PLAYER_ELO);
}

function normalizeOutcome(outcome) {
  if (outcome === 'solved' || outcome === 'failed' || outcome === 'skipped') {
    return outcome;
  }

  return null;
}

export function applyPuzzlePracticeOutcome({ outcome, puzzleRating, puzzleId } = {}) {
  const normalizedOutcome = normalizeOutcome(outcome);
  if (!normalizedOutcome) return getPuzzlePracticeSession();

  const currentSession = getPuzzlePracticeSession();
  const normalizedRating = normalizePuzzleElo(puzzleRating) ?? currentSession.playerElo;

  const nextSession = {
    ...currentSession,
    lastOutcome: normalizedOutcome,
    lastPuzzleId: typeof puzzleId === 'string' ? puzzleId : null,
    lastPuzzleRating: normalizedRating
  };

  if (normalizedOutcome === 'solved') {
    nextSession.puzzlesSolved += 1;
    nextSession.currentStreak += 1;
    if (nextSession.currentStreak > currentSession.longestStreak) {
      nextSession.longestStreak = nextSession.currentStreak;
    }
    nextSession.playerElo = getNextPlayerElo(currentSession.playerElo, normalizedRating, 1);
  } else if (normalizedOutcome === 'failed') {
    nextSession.puzzlesFailed += 1;
    nextSession.currentStreak = 0;
    nextSession.playerElo = getNextPlayerElo(currentSession.playerElo, normalizedRating, 0);
  } else {
    nextSession.puzzlesSkipped += 1;
  }

  return persistSession(nextSession);
}
