import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hasSupabaseConfig } from '../lib/supabase';
import {
  acceptRematch,
  activateRace,
  finishRace,
  normalizeRoomPuzzleSequence,
  requestRematch,
  sendPlayerStatusBroadcast,
  sendScoreBroadcast,
  subscribeToRoomScoreBroadcasts,
} from '../lib/puzzleRacerApi';
import { useAudio } from './useAudio';

const RACE_DURATION_SECONDS = 90;
const COUNTDOWN_GO_DISPLAY_MS = 900;

const getCountdownSeconds = (targetTimestampMs) => {
  if (!targetTimestampMs) {
    return 0;
  }

  return Math.max(0, Math.ceil((targetTimestampMs - Date.now()) / 1000));
};

const sortPlayersByScore = (players) => (
  [...players].sort((left, right) => (
    right.score - left.score
    || Number(Boolean(left.isResigned)) - Number(Boolean(right.isResigned))
    || Number(right.is_host) - Number(left.is_host)
    || left.nickname.localeCompare(right.nickname)
  ))
);

const mergeRacePlayers = ({
  currentPlayerId,
  localScore,
  playerStatusMap,
  previousPlayers,
  sourcePlayers,
}) => {
  const previousPlayerMap = new Map(
    previousPlayers.map((player) => [player.id, player]),
  );

  return sortPlayersByScore(
    sourcePlayers.map((player) => {
      const previousPlayer = previousPlayerMap.get(player.id);
      const statusEntry = playerStatusMap[player.id] ?? {};

      return {
        ...player,
        nickname: statusEntry.nickname || player.nickname || previousPlayer?.nickname || 'Player',
        score: player.id === currentPlayerId
          ? localScore
          : previousPlayer?.score ?? player.score ?? 0,
        isResigned: Boolean(statusEntry.isResigned ?? previousPlayer?.isResigned),
      };
    }),
  );
};

export const useRace = ({ currentPlayer, players, room }) => {
  const { playRaceEnd, playRematchRequest } = useAudio();
  const [raceStatus, setRaceStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RACE_DURATION_SECONDS);
  const [countdownSeconds, setCountdownSeconds] = useState(0);
  const [showGoOverlay, setShowGoOverlay] = useState(false);
  const [localScore, setLocalScore] = useState(0);
  const [puzzleQueue, setPuzzleQueue] = useState([]);
  const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0);
  const [racePlayers, setRacePlayers] = useState([]);
  const [scoreChannelReady, setScoreChannelReady] = useState(false);
  const [hasRequestedRematch, setHasRequestedRematch] = useState(false);
  const [hasUsedHint, setHasUsedHint] = useState(false);
  const [hasUsedSkip, setHasUsedSkip] = useState(false);
  const [hintSquare, setHintSquare] = useState('');
  const [playerStatusMap, setPlayerStatusMap] = useState({});

  const currentPuzzleIndexRef = useRef(0);
  const prevBroadcastScoreRef = useRef(0);
  const secondsLeftRef = useRef(RACE_DURATION_SECONDS);
  const puzzleQueueRef = useRef([]);
  const playersRef = useRef(players);
  const scoreChannelRef = useRef(null);
  const finishRequestedRef = useRef(false);
  const activateRequestedRef = useRef(false);
  const initializedRaceKeyRef = useRef('');
  const previousRoomStatusRef = useRef('');
  const prevGameOverRef = useRef(false);
  const prevRematchRequestedRef = useRef(false);
  const goOverlayTimeoutRef = useRef(null);

  const raceKey = room?.id && room?.started_at
    ? `${room.id}:${room.started_at}`
    : null;

  const raceStartedAtMs = useMemo(() => (
    room?.started_at ? new Date(room.started_at).getTime() : null
  ), [room?.started_at]);

  const roomPuzzleSequence = useMemo(
    () => normalizeRoomPuzzleSequence(room?.puzzle_sequence),
    [room?.puzzle_sequence],
  );

  const currentPuzzle = puzzleQueue[currentPuzzleIndex] ?? null;
  const localPlayerState = currentPlayer?.id ? playerStatusMap[currentPlayer.id] : null;
  const isResigned = Boolean(localPlayerState?.isResigned);
  const isCountdownActive = room?.status === 'starting';
  const isGameOver = raceStatus === 'finished' || room?.status === 'finished' || secondsLeft <= 0;
  const isBoardLocked = raceStatus !== 'running' || isGameOver || isResigned;

  const leaderboard = useMemo(
    () => sortPlayersByScore(racePlayers),
    [racePlayers],
  );

  const winners = useMemo(() => {
    if (!leaderboard.length) {
      return [];
    }

    const winningScore = leaderboard[0].score;
    return leaderboard.filter((player) => player.score === winningScore);
  }, [leaderboard]);

  const resolvedPlayerStates = useMemo(
    () => players.map((player) => ({
      ...player,
      isResigned: Boolean(playerStatusMap[player.id]?.isResigned),
    })),
    [playerStatusMap, players],
  );

  const remainingActivePlayers = useMemo(
    () => resolvedPlayerStates.filter((player) => !player.isResigned).length,
    [resolvedPlayerStates],
  );

  const showCountdownOverlay = isCountdownActive || showGoOverlay;
  const countdownLabel = showGoOverlay
    ? 'GO!'
    : countdownSeconds > 0
      ? String(countdownSeconds)
      : 'GO!';

  const canUseHint = !hasUsedHint && !isBoardLocked && Boolean(currentPuzzle?.moves?.[0]);
  const canSkipPuzzle = !hasUsedSkip && !isBoardLocked && Boolean(currentPuzzle);
  const canResign = !isBoardLocked;

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  useEffect(() => () => {
    if (goOverlayTimeoutRef.current) {
      window.clearTimeout(goOverlayTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    setRacePlayers((currentRacePlayers) => mergeRacePlayers({
      currentPlayerId: currentPlayer?.id,
      localScore,
      playerStatusMap,
      previousPlayers: currentRacePlayers,
      sourcePlayers: players,
    }));
  }, [currentPlayer?.id, localScore, playerStatusMap, players]);

  useEffect(() => {
    console.log('[useRace] Race snapshot', {
      raceKey,
      raceStatus,
      roomId: room?.id ?? null,
      roomStatus: room?.status ?? null,
      puzzleSequenceLength: roomPuzzleSequence.length,
      secondsLeft,
      countdownSeconds,
      localScore,
      currentPuzzleIndex,
      playerCount: racePlayers.length,
      remainingActivePlayers,
      isResigned,
      hasUsedHint,
      hasUsedSkip,
      scoreChannelReady,
    });
  }, [
    countdownSeconds,
    currentPuzzleIndex,
    hasUsedHint,
    hasUsedSkip,
    isResigned,
    localScore,
    raceKey,
    racePlayers.length,
    raceStatus,
    remainingActivePlayers,
    room?.id,
    room?.status,
    roomPuzzleSequence.length,
    scoreChannelReady,
    secondsLeft,
  ]);

  useEffect(() => {
    if (!hasSupabaseConfig || !room?.id || !currentPlayer?.id || !raceKey) {
      return undefined;
    }

    const alreadyInitialized = (
      initializedRaceKeyRef.current === raceKey
      && puzzleQueueRef.current.length > 0
    );

    if (alreadyInitialized) {
      return undefined;
    }

    console.log('[useRace] Preparing race from shared room state', {
      raceKey,
      roomId: room.id,
      roomStatus: room.status,
      currentPlayerId: currentPlayer.id,
      puzzleSequenceLength: roomPuzzleSequence.length,
    });

    if (!roomPuzzleSequence.length) {
      setPuzzleQueue([]);
      puzzleQueueRef.current = [];
      setCurrentPuzzleIndex(0);
      currentPuzzleIndexRef.current = 0;
      setRaceStatus(room?.status === 'starting' ? 'starting' : 'loading');
      setCountdownSeconds(getCountdownSeconds(raceStartedAtMs));
      setErrorMessage('');
      return undefined;
    }

    initializedRaceKeyRef.current = raceKey;
    setErrorMessage('');
    setLocalScore(0);
    setSecondsLeft(RACE_DURATION_SECONDS);
    setCountdownSeconds(getCountdownSeconds(raceStartedAtMs));
    setCurrentPuzzleIndex(0);
    currentPuzzleIndexRef.current = 0;
    prevBroadcastScoreRef.current = 0;
    finishRequestedRef.current = false;
    activateRequestedRef.current = false;
    setHasRequestedRematch(false);
    setHasUsedHint(false);
    setHasUsedSkip(false);
    setHintSquare('');
    setPlayerStatusMap({});
    puzzleQueueRef.current = roomPuzzleSequence;
    setPuzzleQueue(roomPuzzleSequence);
    setRacePlayers(sortPlayersByScore(
      playersRef.current.map((player) => ({
        ...player,
        score: 0,
        isResigned: false,
      })),
    ));

    if (room?.status === 'starting') {
      setRaceStatus('starting');
      return undefined;
    }

    if (room?.status === 'active') {
      setRaceStatus('running');
      return undefined;
    }

    if (room?.status === 'finished') {
      setRaceStatus('finished');
      return undefined;
    }

    setRaceStatus('loading');
    return undefined;
  }, [currentPlayer?.id, raceKey, raceStartedAtMs, room?.id, room?.status, roomPuzzleSequence]);

  useEffect(() => {
    if (!room?.status) {
      return;
    }

    if (room.status === 'starting') {
      setRaceStatus('starting');
      return;
    }

    if (room.status === 'active') {
      setRaceStatus('running');

      // Safety-net: ensure the first puzzle is loaded when the race goes live.
      // This guards against effect-ordering races where puzzleQueue is populated
      // but currentPuzzleIndex has not synced yet.
      if (currentPuzzleIndexRef.current === 0 && puzzleQueueRef.current.length > 0) {
        setCurrentPuzzleIndex(0);
      }
      return;
    }

    if (room.status === 'finished') {
      setRaceStatus('finished');
    }
  }, [room?.status]);

  useEffect(() => {
    if (!room?.rematch_requested) {
      setHasRequestedRematch(false);
    }
  }, [room?.rematch_requested]);

  useEffect(() => {
    setHintSquare('');
  }, [currentPuzzle?.id]);

  useEffect(() => {
    if (!hasSupabaseConfig || !raceKey || !room?.id) {
      return undefined;
    }

    let isCancelled = false;

    const { channel, unsubscribe } = subscribeToRoomScoreBroadcasts({
      roomId: room.id,
      onScoreUpdate: (payload) => {
        if (isCancelled || !payload?.playerId) {
          return;
        }

        setRacePlayers((currentRacePlayers) => {
          const nextPlayers = [...currentRacePlayers];
          const playerIndex = nextPlayers.findIndex((player) => player.id === payload.playerId);

          if (playerIndex >= 0) {
            nextPlayers[playerIndex] = {
              ...nextPlayers[playerIndex],
              score: payload.score ?? 0,
              nickname: payload.nickname || nextPlayers[playerIndex].nickname,
            };
            return sortPlayersByScore(nextPlayers);
          }

          return sortPlayersByScore([
            ...nextPlayers,
            {
              id: payload.playerId,
              nickname: payload.nickname || 'Player',
              score: payload.score ?? 0,
              isResigned: false,
              is_host: false,
            },
          ]);
        });
      },
      onPlayerStateUpdate: (payload) => {
        if (isCancelled || !payload?.playerId) {
          return;
        }

        setPlayerStatusMap((currentMap) => ({
          ...currentMap,
          [payload.playerId]: {
            ...(currentMap[payload.playerId] ?? {}),
            nickname: payload.nickname || currentMap[payload.playerId]?.nickname,
            isResigned: Boolean(payload.isResigned),
          },
        }));
      },
      onStatusChange: (status) => {
        if (!isCancelled) {
          setScoreChannelReady(status === 'SUBSCRIBED');
        }
      },
    });

    scoreChannelRef.current = channel;

    return () => {
      isCancelled = true;
      scoreChannelRef.current = null;
      setScoreChannelReady(false);
      unsubscribe?.();
    };
  }, [raceKey, room?.id]);

  useEffect(() => {
    if (!room?.id || !raceStartedAtMs) {
      setCountdownSeconds(0);
      return undefined;
    }

    if (room?.status !== 'starting') {
      setCountdownSeconds(0);
      return undefined;
    }

    const updateCountdown = () => {
      const nextCountdownSeconds = getCountdownSeconds(raceStartedAtMs);
      setCountdownSeconds(nextCountdownSeconds);

      if (Date.now() < raceStartedAtMs || activateRequestedRef.current || !currentPlayer?.is_host) {
        return;
      }

      activateRequestedRef.current = true;
      activateRace({ roomId: room.id }).catch((error) => {
        activateRequestedRef.current = false;
        console.error('[useRace] Failed to activate race after countdown', error);
        setErrorMessage(error.message || 'The countdown finished, but the race could not go live.');
      });
    };

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 100);

    return () => window.clearInterval(intervalId);
  }, [currentPlayer?.is_host, raceStartedAtMs, room?.id, room?.status]);

  useEffect(() => {
    const previousStatus = previousRoomStatusRef.current;

    if (previousStatus === 'starting' && room?.status === 'active') {
      if (goOverlayTimeoutRef.current) {
        window.clearTimeout(goOverlayTimeoutRef.current);
      }

      setShowGoOverlay(true);
      goOverlayTimeoutRef.current = window.setTimeout(() => {
        setShowGoOverlay(false);
        goOverlayTimeoutRef.current = null;
      }, COUNTDOWN_GO_DISPLAY_MS);
    }

    if (room?.status !== 'starting' && room?.status !== 'active' && goOverlayTimeoutRef.current) {
      window.clearTimeout(goOverlayTimeoutRef.current);
      goOverlayTimeoutRef.current = null;
      setShowGoOverlay(false);
    }

    previousRoomStatusRef.current = room?.status ?? '';
  }, [room?.status]);

  useEffect(() => {
    if (!raceStartedAtMs || !room?.id) {
      setSecondsLeft(RACE_DURATION_SECONDS);
      return undefined;
    }

    if (room?.status !== 'active') {
      if (room?.status === 'starting') {
        setSecondsLeft(RACE_DURATION_SECONDS);
      }

      return undefined;
    }

    const updateTimer = () => {
      const elapsedSeconds = Math.floor((Date.now() - raceStartedAtMs) / 1000);
      const nextSecondsLeft = Math.max(0, RACE_DURATION_SECONDS - elapsedSeconds);
      setSecondsLeft(nextSecondsLeft);

      if (
        nextSecondsLeft === 0
        && currentPlayer?.is_host
        && !finishRequestedRef.current
      ) {
        finishRequestedRef.current = true;
        setRaceStatus('finished');
        finishRace({ roomId: room.id }).catch((error) => {
          finishRequestedRef.current = false;
          console.error('[useRace] Failed to mark the race as finished', error);
        });
      }
    };

    updateTimer();
    const intervalId = window.setInterval(updateTimer, 250);

    return () => window.clearInterval(intervalId);
  }, [currentPlayer?.is_host, raceStartedAtMs, room?.id, room?.status]);

  useEffect(() => {
    if (
      !room?.id
      || room?.status !== 'active'
      || !players.length
      || !currentPlayer?.is_host
      || remainingActivePlayers > 1
      || finishRequestedRef.current
    ) {
      return;
    }

    console.log('[useRace] Only one active player remains, finishing race early', {
      roomId: room.id,
      playerCount: players.length,
      remainingActivePlayers,
    });

    finishRequestedRef.current = true;
    setRaceStatus('finished');
    setSecondsLeft(0);
    finishRace({ roomId: room.id }).catch((error) => {
      finishRequestedRef.current = false;
      console.error('[useRace] Failed to finish race after resignation', error);
    });
  }, [currentPlayer?.is_host, players.length, remainingActivePlayers, room?.id, room?.status]);

  useEffect(() => {
    if (
      !scoreChannelReady
      || !scoreChannelRef.current
      || !currentPlayer?.id
      || !raceKey
      || isResigned
      || room?.status !== 'active'
    ) {
      return;
    }

    if (localScore === prevBroadcastScoreRef.current) {
      return;
    }

    prevBroadcastScoreRef.current = localScore;

    sendScoreBroadcast({
      channel: scoreChannelRef.current,
      playerId: currentPlayer.id,
      nickname: currentPlayer.nickname,
      score: localScore,
    }).catch((error) => {
      console.error('[useRace] Failed to broadcast local score', error);
    });
  }, [
    currentPlayer?.id,
    currentPlayer?.nickname,
    isResigned,
    localScore,
    raceKey,
    room?.status,
    scoreChannelReady,
  ]);

  useEffect(() => {
    if (isGameOver && !prevGameOverRef.current) {
      playRaceEnd();
    }

    prevGameOverRef.current = isGameOver;
  }, [isGameOver, playRaceEnd]);

  useEffect(() => {
    const nextRematchRequested = Boolean(room?.rematch_requested);

    if (
      nextRematchRequested
      && !prevRematchRequestedRef.current
      && !hasRequestedRematch
      && room?.status === 'finished'
    ) {
      playRematchRequest();
    }

    prevRematchRequestedRef.current = nextRematchRequested;
  }, [hasRequestedRematch, playRematchRequest, room?.rematch_requested, room?.status]);

  const loadNextPuzzle = useCallback(() => {
    const totalPuzzles = puzzleQueueRef.current.length;

    if (!totalPuzzles) {
      return;
    }

    const nextIndex = currentPuzzleIndexRef.current + 1;
    const wrappedIndex = nextIndex >= totalPuzzles ? 0 : nextIndex;
    currentPuzzleIndexRef.current = wrappedIndex;
    setCurrentPuzzleIndex(wrappedIndex);
  }, []);

  const handlePuzzleSolved = useCallback((details) => {
    if (raceStatus !== 'running' || secondsLeftRef.current <= 0 || isGameOver || isResigned) {
      return;
    }

    console.log('[useRace] Puzzle solved locally', {
      details,
      localScoreBefore: localScore,
      roomId: room?.id ?? null,
    });

    setLocalScore((currentScore) => currentScore + 1);
    loadNextPuzzle();
  }, [isGameOver, isResigned, loadNextPuzzle, localScore, raceStatus, room?.id]);

  const handleUseHint = useCallback(() => {
    if (!canUseHint) {
      return;
    }

    const nextHintSquare = currentPuzzle?.moves?.[0]?.slice(0, 2) || '';

    console.log('[useRace] Hint requested', {
      puzzleId: currentPuzzle?.id ?? null,
      hintSquare: nextHintSquare,
    });

    setHasUsedHint(true);
    setHintSquare(nextHintSquare);
  }, [canUseHint, currentPuzzle?.id, currentPuzzle?.moves]);

  const handleSkipPuzzle = useCallback(() => {
    if (!canSkipPuzzle) {
      return;
    }

    console.log('[useRace] Skip requested', {
      puzzleId: currentPuzzle?.id ?? null,
    });

    setHasUsedSkip(true);
    setHintSquare('');
    loadNextPuzzle();
  }, [canSkipPuzzle, currentPuzzle?.id, loadNextPuzzle]);

  const handleWrongMove = useCallback(() => {
    if (raceStatus !== 'running' || secondsLeftRef.current <= 0 || isGameOver || isResigned) {
      return;
    }

    console.log('[useRace] Wrong move — auto-skipping puzzle (one-strike rule)', {
      puzzleId: currentPuzzle?.id ?? null,
      localScore,
      roomId: room?.id ?? null,
    });

    // No point awarded — just advance to the next puzzle
    setHintSquare('');
    loadNextPuzzle();
  }, [currentPuzzle?.id, isGameOver, isResigned, loadNextPuzzle, localScore, raceStatus, room?.id]);

  const handleResign = useCallback(() => {
    if (!currentPlayer?.id || !canResign) {
      return;
    }

    console.log('[useRace] Player resigned locally', {
      playerId: currentPlayer.id,
      roomId: room?.id ?? null,
    });

    setPlayerStatusMap((currentMap) => ({
      ...currentMap,
      [currentPlayer.id]: {
        ...(currentMap[currentPlayer.id] ?? {}),
        nickname: currentPlayer.nickname,
        isResigned: true,
      },
    }));

    if (!scoreChannelRef.current) {
      return;
    }

    sendPlayerStatusBroadcast({
      channel: scoreChannelRef.current,
      isResigned: true,
      nickname: currentPlayer.nickname,
      playerId: currentPlayer.id,
    }).catch((error) => {
      console.error('[useRace] Failed to broadcast resignation', error);
    });
  }, [canResign, currentPlayer?.id, currentPlayer?.nickname, room?.id]);

  const handleRequestRematch = useCallback(async () => {
    if (!room?.id) {
      return;
    }

    setErrorMessage('');

    try {
      await requestRematch({ roomId: room.id });
      setHasRequestedRematch(true);
    } catch (error) {
      console.error('[useRace] Failed to request rematch', error);
      setErrorMessage(error.message || 'Could not request a rematch.');
    }
  }, [room?.id]);

  const handleAcceptRematch = useCallback(async () => {
    if (!room?.id) {
      return;
    }

    setErrorMessage('');

    try {
      await acceptRematch({ roomId: room.id });
      setHasRequestedRematch(false);
    } catch (error) {
      console.error('[useRace] Failed to accept rematch', error);
      setErrorMessage(error.message || 'Could not accept the rematch.');
    }
  }, [room?.id]);

  return {
    canResign,
    canSkipPuzzle,
    canUseHint,
    countdownLabel,
    currentPuzzle,
    currentPuzzleNumber: puzzleQueue.length ? currentPuzzleIndex + 1 : 0,
    errorMessage,
    handleAcceptRematch,
    handlePuzzleSolved,
    handleRequestRematch,
    handleResign,
    handleSkipPuzzle,
    handleUseHint,
    handleWrongMove,
    hasRequestedRematch,
    hasUsedHint,
    hasUsedSkip,
    hintSquare,
    isBoardLocked,
    isCountdownActive,
    isGameOver,
    isResigned,
    leaderboard,
    localScore,
    puzzleCount: puzzleQueue.length,
    racePlayers: leaderboard,
    raceStatus,
    secondsLeft,
    showCountdownOverlay,
    winners,
  };
};
