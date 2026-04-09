import React from 'react';
import { AlertCircle, Crown, LoaderCircle, Play, Plus, Users } from 'lucide-react';

const Lobby = ({
  busyAction,
  currentPlayer,
  errorMessage,
  hasSupabaseConfig,
  joinCode,
  nickname,
  onCreateRoom,
  onJoinRoom,
  onJoinCodeChange,
  onNicknameChange,
  onStartRace,
  players,
  room,
}) => {
  const isWaitingRoom = Boolean(room);
  const canStartRace = players.length >= 2;

  if (!isWaitingRoom) {
    return (
      <div className="w-full max-w-[1120px] rounded-[32px] border border-white/10 bg-black/20 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.38)] backdrop-blur-xl md:p-6">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="platform-card rounded-[30px] p-6 md:p-8">
            <div className="max-w-2xl">
              <span className="platform-section-label">Lobby</span>
              <h2 className="mt-3 font-heading text-3xl font-semibold text-white">
                Create a room or join one with a 4-letter code
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400 md:text-base">
                Everyone stays inside Chesskon. No signup flow, no account wall, just a nickname,
                a shared room code, and a fast path into Puzzle Racer.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="platform-card-muted rounded-[26px] p-5">
                <span className="platform-section-label">Your Nickname</span>
                <input
                  type="text"
                  value={nickname}
                  onChange={(event) => onNicknameChange(event.target.value)}
                  maxLength={24}
                  placeholder="Enter your nickname"
                  className="platform-input mt-3"
                  disabled={busyAction === 'create' || busyAction === 'join'}
                />
                <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                  This is what everyone in the room will see.
                </p>
              </div>

              <div className="platform-card-muted rounded-[26px] p-5">
                <span className="platform-section-label">Room Code</span>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(event) => onJoinCodeChange(event.target.value)}
                  maxLength={4}
                  placeholder="ABCD"
                  className="platform-input mt-3 uppercase tracking-[0.35em]"
                  disabled={busyAction === 'create' || busyAction === 'join'}
                />
                <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                  Enter the 4-letter code shared by your host.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2">
              <button
                onClick={onCreateRoom}
                disabled={!hasSupabaseConfig || busyAction === 'create' || busyAction === 'join'}
                className="platform-button flex items-center justify-center gap-2 rounded-2xl border border-[#dab9ff]/20 bg-[#dab9ff]/12 px-5 py-4 font-semibold text-[#f1ddff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'create' ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Create Room
              </button>
              <button
                onClick={onJoinRoom}
                disabled={!hasSupabaseConfig || busyAction === 'create' || busyAction === 'join'}
                className="platform-button flex items-center justify-center gap-2 rounded-2xl border border-[#6ab0ff]/20 bg-[#6ab0ff]/12 px-5 py-4 font-semibold text-[#b6ddff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'join' ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
                Join Room
              </button>
            </div>

            {errorMessage && (
              <div className="mt-5 flex items-start gap-3 rounded-[22px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="platform-card rounded-[28px] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#f0b021]/25 bg-[#f0b021]/10 text-[#f0b021]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <span className="platform-section-label">How It Works</span>
                  <p className="mt-1 text-sm text-neutral-300">
                    Create a room, share the code, then the host starts the race.
                  </p>
                </div>
              </div>
            </div>

            <div className="platform-card-muted rounded-[24px] p-5">
              <span className="platform-section-label">Realtime Status</span>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                {hasSupabaseConfig
                  ? 'Supabase is configured. Once your real project URL is added, room creation and live player updates are ready to test.'
                  : 'Your publishable key is saved, but the project URL is still a placeholder. Replace it with the real Supabase URL before creating rooms.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1120px] rounded-[32px] border border-white/10 bg-black/20 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.38)] backdrop-blur-xl md:p-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="platform-card rounded-[30px] p-6 md:p-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="platform-section-label">Waiting Room</span>
              <h2 className="mt-3 font-heading text-3xl font-semibold text-white">
                Room {room.room_code}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                Share this code with your friends. The race starts the moment the host hits start.
              </p>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] px-5 py-4 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#dab9ff]/70">
                Share Code
              </div>
              <div className="mt-2 font-heading text-4xl tracking-[0.25em] text-white">
                {room.room_code}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <span className="platform-section-label">Players In Lobby</span>
              <span className="platform-chip text-[11px]">
                <Users className="h-3.5 w-3.5" />
                {players.length} joined
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {players.map((player) => {
                const isCurrentPlayer = currentPlayer?.id === player.id;

                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between gap-3 rounded-[22px] border px-4 py-3 ${
                      isCurrentPlayer
                        ? 'border-[#dab9ff]/25 bg-[#dab9ff]/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-sm font-semibold text-white">
                        {player.nickname.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-semibold text-white">
                            {player.nickname}
                          </span>
                          {player.is_host && (
                            <span className="platform-chip text-[10px] text-[#f7d27d]">
                              <Crown className="h-3 w-3" />
                              Host
                            </span>
                          )}
                          {isCurrentPlayer && (
                            <span className="platform-chip text-[10px]">You</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">
                          Score resets to 0 when the race begins.
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs uppercase tracking-[0.22em] text-neutral-500">
                        Score
                      </div>
                      <div className="mt-1 text-lg font-semibold text-white">{player.score}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div className="mt-5 flex items-start gap-3 rounded-[22px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="platform-card rounded-[28px] p-5">
            <span className="platform-section-label">Room Status</span>
            <p className="mt-3 text-2xl font-semibold text-white">
              {room.status === 'waiting' ? 'Waiting for host' : room.status}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              {currentPlayer?.is_host
                ? 'You are the host. Start the race when everyone is ready.'
                : 'The host will start the race for everyone in this room.'}
            </p>
          </div>

          <div className="platform-card-muted rounded-[24px] p-5">
            <span className="platform-section-label">You</span>
            <p className="mt-3 text-lg font-semibold text-white">{currentPlayer?.nickname}</p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-400">
              {currentPlayer?.is_host
                ? 'Host controls the transition from lobby to race.'
                : 'Sit tight. Realtime subscriptions will bring you into the race automatically.'}
            </p>
          </div>

          {currentPlayer?.is_host && (
            canStartRace ? (
              <button
                onClick={onStartRace}
                disabled={busyAction === 'start'}
                className="platform-button flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/12 px-5 py-4 font-semibold text-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyAction === 'start' ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                Start Race
              </button>
            ) : (
              <div className="rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-4 text-sm text-neutral-400">
                Waiting for opponents...
              </div>
            )
          )}

          {!currentPlayer?.is_host && (
            <div className="rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-4 text-sm text-neutral-400">
              Waiting for the host to start the race.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Lobby;
