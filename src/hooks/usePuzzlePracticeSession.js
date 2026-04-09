import { useCallback, useState } from 'react';
import {
  applyPuzzlePracticeOutcome,
  getPuzzlePracticeSession,
  setPuzzlePracticeElo
} from '../utils/puzzleSession';

export function usePuzzlePracticeSession() {
  const [session, setSession] = useState(() => getPuzzlePracticeSession());

  const refreshSession = useCallback(() => {
    const nextSession = getPuzzlePracticeSession();
    setSession(nextSession);
    return nextSession;
  }, []);

  const setPlayerElo = useCallback((nextElo) => {
    const nextSession = setPuzzlePracticeElo(nextElo);
    setSession(nextSession);
    return nextSession;
  }, []);

  const applyOutcome = useCallback((payload) => {
    const nextSession = applyPuzzlePracticeOutcome(payload);
    setSession(nextSession);
    return nextSession;
  }, []);

  return {
    session,
    refreshSession,
    setPlayerElo,
    applyOutcome
  };
}
