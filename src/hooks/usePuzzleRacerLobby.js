import { useCallback, useEffect, useMemo, useState } from 'react';
import { hasSupabaseConfig } from '../lib/supabase';
import {
  createRoom,
  fetchRoomPlayers,
  joinRoomByCode,
  leaveRoom,
  normalizeRoomCode,
  startRace,
  subscribeToRoomPlayers,
  subscribeToRoomStatus,
} from '../lib/puzzleRacerApi';

const NICKNAME_STORAGE_KEY = 'chesskon-puzzle-racer-nickname';

const getStoredNickname = () => {
  try {
    return localStorage.getItem(NICKNAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
};

export const usePuzzleRacerLobby = () => {
  const [nickname, setNickname] = useState(getStoredNickname);
  const [joinCode, setJoinCode] = useState('');
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [busyAction, setBusyAction] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const phase = useMemo(() => {
    if (room?.status === 'starting') {
      return 'starting';
    }

    if (room?.status === 'active') {
      return 'active';
    }

    if (room?.status === 'finished') {
      return 'finished';
    }

    if (room) {
      return 'waiting';
    }

    return 'entry';
  }, [room]);

  useEffect(() => {
    try {
      localStorage.setItem(NICKNAME_STORAGE_KEY, nickname);
    } catch {
      // Ignore storage failures in private browsing or blocked storage environments.
    }
  }, [nickname]);

  useEffect(() => {
    console.log('[usePuzzleRacerLobby] State snapshot', {
      phase,
      roomId: room?.id ?? null,
      roomCode: room?.room_code ?? null,
      roomStatus: room?.status ?? null,
      currentPlayerId: currentPlayer?.id ?? null,
      playerCount: players.length,
      busyAction,
      supabaseConfigured: hasSupabaseConfig,
    });
  }, [busyAction, currentPlayer?.id, phase, players.length, room?.id, room?.room_code, room?.status]);

  useEffect(() => {
    if (!room?.id || !hasSupabaseConfig) {
      return undefined;
    }

    let isCancelled = false;

    const syncPlayers = async () => {
      try {
        const nextPlayers = await fetchRoomPlayers(room.id);

        if (!isCancelled) {
          setPlayers(nextPlayers);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('[usePuzzleRacerLobby] Failed to sync players', error);
          setErrorMessage(error.message || 'Could not refresh the lobby players.');
        }
      }
    };

    console.log('[usePuzzleRacerLobby] Opening room subscriptions', {
      roomId: room.id,
      roomCode: room.room_code,
    });

    syncPlayers();

    const unsubscribePlayers = subscribeToRoomPlayers({
      roomId: room.id,
      onChange: () => {
        if (!isCancelled) {
          syncPlayers();
        }
      },
    });

    const unsubscribeRoom = subscribeToRoomStatus({
      roomId: room.id,
      onChange: (payload) => {
        if (isCancelled) {
          return;
        }

        setRoom((currentRoom) => (
          currentRoom && currentRoom.id === room.id
            ? { ...currentRoom, ...payload.new }
            : currentRoom
        ));
      },
    });

    return () => {
      isCancelled = true;
      unsubscribePlayers?.();
      unsubscribeRoom?.();
    };
  }, [room?.id, room?.room_code]);

  const handleCreateRoom = useCallback(async () => {
    setBusyAction('create');
    setErrorMessage('');

    try {
      const lobbyState = await createRoom({ nickname });
      setRoom(lobbyState.room);
      setCurrentPlayer(lobbyState.player);
      setPlayers(lobbyState.players);
      setJoinCode(lobbyState.room.room_code);
      console.log('[usePuzzleRacerLobby] Room created and local state updated', {
        roomId: lobbyState.room.id,
        roomCode: lobbyState.room.room_code,
        playerId: lobbyState.player.id,
      });
    } catch (error) {
      console.error('[usePuzzleRacerLobby] Failed to create room', error);
      setErrorMessage(error.message || 'Could not create the room right now.');
    } finally {
      setBusyAction('');
    }
  }, [nickname]);

  const handleJoinRoom = useCallback(async () => {
    setBusyAction('join');
    setErrorMessage('');

    try {
      const lobbyState = await joinRoomByCode({
        nickname,
        roomCode: joinCode,
      });

      setRoom(lobbyState.room);
      setCurrentPlayer(lobbyState.player);
      setPlayers(lobbyState.players);
      setJoinCode(lobbyState.room.room_code);
      console.log('[usePuzzleRacerLobby] Joined room and local state updated', {
        roomId: lobbyState.room.id,
        roomCode: lobbyState.room.room_code,
        playerId: lobbyState.player.id,
      });
    } catch (error) {
      console.error('[usePuzzleRacerLobby] Failed to join room', error);
      setErrorMessage(error.message || 'Could not join that room right now.');
    } finally {
      setBusyAction('');
    }
  }, [joinCode, nickname]);

  const handleStartRace = useCallback(async () => {
    if (!room?.id) {
      return;
    }

    if (players.length < 2) {
      setErrorMessage('At least 2 players are required before the race can start.');
      return;
    }

    setBusyAction('start');
    setErrorMessage('');

    try {
      const nextRoom = await startRace({ roomId: room.id });
      setRoom(nextRoom);
      console.log('[usePuzzleRacerLobby] Race marked starting locally', {
        roomId: room.id,
        nextStatus: nextRoom.status,
        startedAt: nextRoom.started_at,
      });
    } catch (error) {
      console.error('[usePuzzleRacerLobby] Failed to start race', error);
      setErrorMessage(error.message || 'Could not start the race right now.');
    } finally {
      setBusyAction('');
    }
  }, [players.length, room?.id]);

  const resetLobbyState = useCallback(() => {
    console.log('[usePuzzleRacerLobby] Resetting local lobby state');
    setRoom(null);
    setPlayers([]);
    setCurrentPlayer(null);
    setJoinCode('');
    setBusyAction('');
    setErrorMessage('');
  }, []);

  const handleLeaveRoom = useCallback(async () => {
    if (!currentPlayer?.id || !hasSupabaseConfig) {
      resetLobbyState();
      return;
    }

    setBusyAction('leave');
    setErrorMessage('');

    try {
      await leaveRoom({ playerId: currentPlayer.id });
      resetLobbyState();
    } catch (error) {
      console.error('[usePuzzleRacerLobby] Failed to leave room', error);
      setErrorMessage(error.message || 'Could not leave the room right now.');
    } finally {
      setBusyAction('');
    }
  }, [currentPlayer?.id, resetLobbyState, hasSupabaseConfig]);

  return {
    busyAction,
    currentPlayer,
    errorMessage,
    hasSupabaseConfig,
    isBusy: Boolean(busyAction),
    joinCode,
    nickname,
    phase,
    players,
    room,
    setJoinCode: (value) => setJoinCode(normalizeRoomCode(value)),
    setNickname,
    handleCreateRoom,
    handleJoinRoom,
    handleLeaveRoom,
    handleStartRace,
    resetLobbyState,
  };
};
