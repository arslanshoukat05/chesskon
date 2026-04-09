import { hasSupabaseConfig, supabase } from './supabase';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const ROOM_CODE_LENGTH = 4;
const MAX_ROOM_CODE_ATTEMPTS = 8;
const RACE_POOL_SIZE = 75;
const RACE_START_DELAY_SECONDS = 5;
const PUZZLE_MIN_RATING = 1000;
const PUZZLE_MAX_RATING = 1500;

const assertSupabaseReady = () => {
  if (!hasSupabaseConfig || !supabase) {
    throw new Error('Supabase is not configured yet. Add your real project URL to .env.local first.');
  }

  return supabase;
};

const sanitizeNickname = (nickname) => nickname.trim().replace(/\s+/g, ' ').slice(0, 24);

export const normalizeRoomCode = (roomCode) => (
  roomCode.replace(/\s+/g, '').toUpperCase().slice(0, ROOM_CODE_LENGTH)
);

export const generateRoomCode = () => {
  let generatedCode = '';

  for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
    const randomIndex = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    generatedCode += ROOM_CODE_ALPHABET[randomIndex];
  }

  return generatedCode;
};

const shuffleArray = (items) => {
  const nextItems = [...items];

  for (let index = nextItems.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [nextItems[index], nextItems[swapIndex]] = [nextItems[swapIndex], nextItems[index]];
  }

  return nextItems;
};

const normalizePuzzleMoves = (moves) => {
  if (Array.isArray(moves)) {
    return moves.map((move) => String(move).trim()).filter(Boolean);
  }

  if (typeof moves === 'string') {
    return moves.split(',').map((move) => move.trim()).filter(Boolean);
  }

  return [];
};

const sanitizePuzzleForRoomSequence = (puzzle) => {
  if (!puzzle?.fen) {
    return null;
  }

  return {
    id: puzzle.id,
    fen: puzzle.fen,
    moves: normalizePuzzleMoves(puzzle.moves),
    rating: Number(puzzle.rating) || 0,
  };
};

export const normalizeRoomPuzzleSequence = (puzzleSequence) => {
  if (!Array.isArray(puzzleSequence)) {
    return [];
  }

  return puzzleSequence
    .map((puzzle) => sanitizePuzzleForRoomSequence(puzzle))
    .filter((puzzle) => puzzle?.fen && puzzle.moves.length);
};

export const fetchRoomPlayers = async (roomId) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Fetching room players', { roomId });

  const { data, error } = await client
    .from('players')
    .select('*')
    .eq('room_id', roomId)
    .order('is_host', { ascending: false })
    .order('nickname', { ascending: true });

  if (error) {
    console.error('[PuzzleRacerApi] Failed to fetch room players', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Room players fetched', {
    roomId,
    playerCount: data?.length ?? 0,
  });
  return data ?? [];
};

const insertPlayerIntoRoom = async ({ roomId, nickname, isHost }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Inserting player', { roomId, nickname, isHost });

  const { data, error } = await client
    .from('players')
    .insert({
      room_id: roomId,
      nickname,
      score: 0,
      is_host: isHost,
    })
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to insert player', { roomId, nickname, error });
    throw error;
  }

  return data;
};

export const createRoom = async ({ nickname }) => {
  const client = assertSupabaseReady();
  const safeNickname = sanitizeNickname(nickname);

  if (!safeNickname) {
    throw new Error('Please enter a nickname before creating a room.');
  }

  for (let attempt = 1; attempt <= MAX_ROOM_CODE_ATTEMPTS; attempt += 1) {
    const roomCode = generateRoomCode();
    console.log('[PuzzleRacerApi] Creating room', { roomCode, attempt });

    const { data: room, error: roomError } = await client
      .from('rooms')
      .insert({
        room_code: roomCode,
        status: 'waiting',
      })
      .select()
      .single();

    if (roomError?.code === '23505') {
      console.warn('[PuzzleRacerApi] Room code collision detected, retrying', { roomCode, attempt });
      continue;
    }

    if (roomError) {
      console.error('[PuzzleRacerApi] Failed to create room', { roomCode, roomError });
      throw roomError;
    }

    const player = await insertPlayerIntoRoom({
      roomId: room.id,
      nickname: safeNickname,
      isHost: true,
    });
    const players = await fetchRoomPlayers(room.id);

    console.log('[PuzzleRacerApi] Room created successfully', {
      roomId: room.id,
      roomCode: room.room_code,
      hostPlayerId: player.id,
    });

    return { room, player, players };
  }

  throw new Error('Could not generate a unique 4-letter room code. Please try again.');
};

export const joinRoomByCode = async ({ nickname, roomCode }) => {
  const client = assertSupabaseReady();
  const safeNickname = sanitizeNickname(nickname);
  const normalizedRoomCode = normalizeRoomCode(roomCode);

  if (!safeNickname) {
    throw new Error('Please enter a nickname before joining a room.');
  }

  if (normalizedRoomCode.length !== ROOM_CODE_LENGTH) {
    throw new Error('Enter the full 4-letter room code.');
  }

  console.log('[PuzzleRacerApi] Joining room by code', {
    roomCode: normalizedRoomCode,
    nickname: safeNickname,
  });

  const { data: room, error: roomError } = await client
    .from('rooms')
    .select('*')
    .eq('room_code', normalizedRoomCode)
    .single();

  if (roomError || !room) {
    console.error('[PuzzleRacerApi] Room lookup failed', { roomCode: normalizedRoomCode, roomError });
    throw new Error('Room not found. Double-check the 4-letter code and try again.');
  }

  if (room.status !== 'waiting') {
    throw new Error('That room is no longer accepting new players.');
  }

  const player = await insertPlayerIntoRoom({
    roomId: room.id,
    nickname: safeNickname,
    isHost: false,
  });
  const players = await fetchRoomPlayers(room.id);

  console.log('[PuzzleRacerApi] Joined room successfully', {
    roomId: room.id,
    roomCode: room.room_code,
    playerId: player.id,
  });

  return { room, player, players };
};

export const leaveRoom = async ({ playerId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Leaving room as player', { playerId });

  const { error } = await client
    .from('players')
    .delete()
    .eq('id', playerId);

  if (error) {
    console.error('[PuzzleRacerApi] Failed to leave room', { playerId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Player removed from room', { playerId });
};

export const fetchRacePuzzles = async ({ limit = RACE_POOL_SIZE } = {}) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Fetching race puzzles via RPC', {
    limit,
    maxRating: PUZZLE_MAX_RATING,
    minRating: PUZZLE_MIN_RATING,
  });

  // Single RPC call — Postgres ORDER BY random() guarantees a unique set every invocation
  const { data, error } = await client.rpc('get_random_puzzles', {
    min_rating: PUZZLE_MIN_RATING,
    max_rating: PUZZLE_MAX_RATING,
    puzzle_limit: limit,
  });

  if (error) {
    console.error('[PuzzleRacerApi] Failed to fetch race puzzles', { error });
    throw error;
  }

  const normalizedPuzzles = (data ?? []).map((puzzle) => ({
    ...puzzle,
    moves: normalizePuzzleMoves(puzzle.moves),
  }));

  // Belt-and-suspenders: client-side shuffle on top of DB randomization
  const shuffledPuzzles = shuffleArray(normalizedPuzzles);

  console.log('[PuzzleRacerApi] Race puzzles ready', {
    selected: shuffledPuzzles.length,
    sampleIds: shuffledPuzzles.slice(0, 5).map((puzzle) => puzzle.id),
  });

  return shuffledPuzzles;
};

const buildRoomPuzzleSequence = async ({ limit = RACE_POOL_SIZE } = {}) => {
  const batch = await fetchRacePuzzles({ limit });

  if (!batch.length) {
    throw new Error('No puzzles were found in the database. Seed the puzzles table first.');
  }

  return batch
    .map((puzzle) => sanitizePuzzleForRoomSequence(puzzle))
    .filter(Boolean);
};

const buildRaceStartTimestamp = () => (
  new Date(Date.now() + (RACE_START_DELAY_SECONDS * 1000)).toISOString()
);

export const startRace = async ({ roomId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Starting race', { roomId });

  const puzzleSequence = await buildRoomPuzzleSequence();
  const startedAt = buildRaceStartTimestamp();

  const { data, error } = await client
    .from('rooms')
    .update({
      status: 'starting',
      puzzle_sequence: puzzleSequence,
      rematch_requested: false,
      started_at: startedAt,
    })
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to start race', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Race started', {
    roomId,
    status: data.status,
    startedAt,
    puzzleIds: puzzleSequence.map((puzzle) => puzzle.id),
  });
  return data;
};

export const activateRace = async ({ roomId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Activating race after countdown', { roomId });

  const { data, error } = await client
    .from('rooms')
    .update({ status: 'active' })
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to activate race', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Race active', {
    roomId,
    startedAt: data.started_at,
    status: data.status,
  });
  return data;
};

export const requestRematch = async ({ roomId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Requesting rematch', { roomId });

  const { data, error } = await client
    .from('rooms')
    .update({ rematch_requested: true })
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to request rematch', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Rematch requested', {
    roomId,
    rematchRequested: data.rematch_requested,
  });
  return data;
};

export const acceptRematch = async ({ roomId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Accepting rematch', { roomId });

  const puzzleSequence = await buildRoomPuzzleSequence();
  const startedAt = buildRaceStartTimestamp();

  const { data, error } = await client
    .from('rooms')
    .update({
      status: 'starting',
      puzzle_sequence: puzzleSequence,
      rematch_requested: false,
      started_at: startedAt,
    })
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to accept rematch', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Rematch accepted', {
    roomId,
    status: data.status,
    startedAt,
    puzzleIds: puzzleSequence.map((puzzle) => puzzle.id),
  });
  return data;
};

export const finishRace = async ({ roomId }) => {
  const client = assertSupabaseReady();
  console.log('[PuzzleRacerApi] Finishing race', { roomId });

  const { data, error } = await client
    .from('rooms')
    .update({ status: 'finished' })
    .eq('id', roomId)
    .select()
    .single();

  if (error) {
    console.error('[PuzzleRacerApi] Failed to finish race', { roomId, error });
    throw error;
  }

  console.log('[PuzzleRacerApi] Race finished', {
    roomId,
    status: data.status,
  });
  return data;
};

export const subscribeToRoomPlayers = ({ roomId, onChange }) => {
  const client = assertSupabaseReady();
  const channelName = `puzzle-racer-players-${roomId}`;
  console.log('[PuzzleRacerApi] Subscribing to room players', { roomId, channelName });

  const channel = client
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        console.log('[PuzzleRacerApi] Room players changed', {
          roomId,
          eventType: payload.eventType,
          payload,
        });
        onChange?.(payload);
      },
    )
    .subscribe((status) => {
      console.log('[PuzzleRacerApi] Players channel status', { roomId, status });
    });

  return () => {
    console.log('[PuzzleRacerApi] Removing room players subscription', { roomId, channelName });
    client.removeChannel(channel);
  };
};

export const subscribeToRoomStatus = ({ roomId, onChange }) => {
  const client = assertSupabaseReady();
  const channelName = `puzzle-racer-room-${roomId}`;
  console.log('[PuzzleRacerApi] Subscribing to room status', { roomId, channelName });

  const channel = client
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${roomId}`,
      },
      (payload) => {
        console.log('[PuzzleRacerApi] Room status changed', {
          roomId,
          payload,
        });
        onChange?.(payload);
      },
    )
    .subscribe((status) => {
      console.log('[PuzzleRacerApi] Room channel status', { roomId, status });
    });

  return () => {
    console.log('[PuzzleRacerApi] Removing room status subscription', { roomId, channelName });
    client.removeChannel(channel);
  };
};

export const subscribeToRoomScoreBroadcasts = ({
  roomId,
  onPlayerStateUpdate,
  onScoreUpdate,
  onStatusChange,
}) => {
  const client = assertSupabaseReady();
  const channelName = `puzzle-racer-score-${roomId}`;
  console.log('[PuzzleRacerApi] Subscribing to room score broadcasts', { roomId, channelName });

  const channel = client
    .channel(channelName, {
      config: {
        broadcast: {
          ack: true,
          self: false,
        },
      },
    })
    .on('broadcast', { event: 'score_update' }, ({ payload }) => {
      console.log('[PuzzleRacerApi] Score broadcast received', { roomId, payload });
      onScoreUpdate?.(payload);
    })
    .on('broadcast', { event: 'player_state' }, ({ payload }) => {
      console.log('[PuzzleRacerApi] Player state broadcast received', { roomId, payload });
      onPlayerStateUpdate?.(payload);
    })
    .subscribe((status) => {
      console.log('[PuzzleRacerApi] Score channel status', { roomId, status });
      onStatusChange?.(status);
    });

  return {
    channel,
    unsubscribe: () => {
      console.log('[PuzzleRacerApi] Removing room score subscription', { roomId, channelName });
      client.removeChannel(channel);
    },
  };
};

export const sendScoreBroadcast = async ({ channel, playerId, nickname, score }) => {
  if (!channel) {
    console.warn('[PuzzleRacerApi] Tried to send score broadcast without a channel');
    return;
  }

  const payload = {
    playerId,
    nickname,
    score,
  };

  console.log('[PuzzleRacerApi] Sending score broadcast', payload);
  const response = await channel.send({
    type: 'broadcast',
    event: 'score_update',
    payload,
  });
  console.log('[PuzzleRacerApi] Score broadcast response', { response, payload });
  return response;
};

export const sendPlayerStatusBroadcast = async ({
  channel,
  isResigned,
  nickname,
  playerId,
}) => {
  if (!channel) {
    console.warn('[PuzzleRacerApi] Tried to send player-state broadcast without a channel');
    return;
  }

  const payload = {
    playerId,
    nickname,
    isResigned: Boolean(isResigned),
  };

  console.log('[PuzzleRacerApi] Sending player-state broadcast', payload);
  const response = await channel.send({
    type: 'broadcast',
    event: 'player_state',
    payload,
  });
  console.log('[PuzzleRacerApi] Player-state broadcast response', { response, payload });
  return response;
};
