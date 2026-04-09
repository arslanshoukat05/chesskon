import React, { useEffect } from 'react';
import {
  Crown,
  Flag,
  Lightbulb,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import SEO from './SEO';
import Sidebar from './Sidebar';
import PuzzleBoard from './puzzle-racer/PuzzleBoard';
import Lobby from './puzzle-racer/Lobby';
import RaceTrack from './puzzle-racer/RaceTrack';
import { hasSupabaseConfig, supabase } from '../lib/supabase';
import { usePuzzleRacerLobby } from '../hooks/usePuzzleRacerLobby';
import { useRace } from '../hooks/useRace';

const formatRaceClock = (seconds) => {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
};

const HUD_BUTTON_CLASS = 'inline-flex w-full items-center justify-center gap-2 border border-white/[0.15] px-4 py-3 text-xs font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-35';

const PuzzleRacerPage = () => {
  const {
    busyAction,
    currentPlayer,
    errorMessage,
    isBusy,
    joinCode,
    nickname,
    phase,
    players,
    room,
    setJoinCode,
    setNickname,
    handleCreateRoom,
    handleJoinRoom,
    handleLeaveRoom,
    handleStartRace,
  } = usePuzzleRacerLobby();
  const {
    canResign,
    canSkipPuzzle,
    canUseHint,
    countdownLabel,
    currentPuzzle,
    currentPuzzleNumber,
    errorMessage: raceErrorMessage,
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
    localScore: raceLocalScore,
    puzzleCount,
    racePlayers,
    raceStatus,
    secondsLeft,
    showCountdownOverlay,
    winners,
  } = useRace({
    currentPlayer,
    players,
    room,
  });

  useEffect(() => {
    console.log('[PuzzleRacerPage] Mounted', {
      supabaseConfigured: hasSupabaseConfig,
      hasClient: Boolean(supabase),
    });
  }, []);

  useEffect(() => {
    console.log('[PuzzleRacerPage] Render state changed', {
      phase,
      roomCode: room?.room_code ?? null,
      roomStatus: room?.status ?? null,
      playerCount: players.length,
      currentPlayerId: currentPlayer?.id ?? null,
      isBusy,
      busyAction,
      raceStatus,
      secondsLeft,
      rematchRequested: room?.rematch_requested ?? false,
      puzzleSequenceLength: Array.isArray(room?.puzzle_sequence) ? room.puzzle_sequence.length : 0,
    });
  }, [
    busyAction,
    currentPlayer?.id,
    isBusy,
    phase,
    players.length,
    raceStatus,
    room?.puzzle_sequence,
    room?.rematch_requested,
    room?.room_code,
    room?.status,
    secondsLeft,
  ]);

  const showRaceView = phase === 'starting' || phase === 'active' || phase === 'finished';
  const activeErrorMessage = raceErrorMessage || errorMessage;
  const raceClock = formatRaceClock(secondsLeft);
  const raceTrackHeight = Math.max(108, racePlayers.length * 40 + 42);
  const showAcceptRematch = Boolean(room?.rematch_requested) && !hasRequestedRematch;
  const showRematchWaiting = Boolean(room?.rematch_requested) && hasRequestedRematch;
  const winnerNames = winners.map((winner) => winner.nickname).join(', ');
  const boardLockMessage = isResigned
    ? 'You resigned from this race.'
    : isCountdownActive
      ? `Race starts in ${countdownLabel}.`
      : currentPuzzle
        ? ''
        : 'Loading the first shared puzzle...';

  return (
    <div className="app-shell">
      <SEO
        title="Puzzle Racer"
        description="Race through chess puzzles on Chesskon with a live multiplayer format, a 90-second clock, and guest-friendly access."
        canonicalPath="/puzzle-racer"
      />
      <Sidebar />

      <main className="app-main overflow-hidden bg-zinc-950">
        {showRaceView ? (
          <div className="flex min-h-screen flex-col overflow-hidden bg-zinc-950 text-white">
            {isGameOver ? (
              <div className="flex flex-1 flex-col px-4 pb-8 pt-6 sm:px-6 xl:px-10">
                <div className="flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
                  <span>Puzzle Racer</span>
                  {room?.room_code && <span>Room {room.room_code}</span>}
                </div>

                <div className="flex flex-1 items-center justify-center">
                  <div className="w-full max-w-5xl">
                    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
                      <div>
                        <div className="flex items-center gap-3 text-amber-300">
                          <Trophy className="h-5 w-5" />
                          <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
                            Finish
                          </span>
                        </div>

                        <h1 className="mt-5 text-4xl font-bold tracking-tight text-white md:text-6xl">
                          {winners.length > 1 ? 'Photo Finish' : `${winners[0]?.nickname ?? 'No winner'} wins`}
                        </h1>
                        <p className="mt-4 max-w-2xl text-base text-zinc-400 md:text-lg">
                          {winners.length > 1
                            ? `${winnerNames} finished level on score.`
                            : `${winners[0]?.nickname ?? 'The field'} crossed the line first with ${leaderboard[0]?.score ?? 0} solved puzzle${leaderboard[0]?.score === 1 ? '' : 's'}.`}
                        </p>

                        {activeErrorMessage && (
                          <p className="mt-4 text-sm text-red-300">{activeErrorMessage}</p>
                        )}

                        <div className="mt-10 border-t border-white/10 pt-6">
                          <div className="space-y-3">
                            {leaderboard.map((player, index) => {
                              const isCurrentPlayer = player.id === currentPlayer?.id;
                              const isWinner = winners.some((winner) => winner.id === player.id);

                              return (
                                <div
                                  key={player.id}
                                  className={`flex items-center justify-between gap-4 border-b border-white/5 py-4 ${
                                    isCurrentPlayer ? 'text-white' : 'text-zinc-300'
                                  }`}
                                >
                                  <div className="flex min-w-0 items-center gap-4">
                                    <span className="w-8 text-2xl font-mono text-zinc-600">
                                      {index + 1}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="truncate text-lg font-semibold">
                                          {player.nickname}
                                        </span>
                                        {player.is_host && <Crown className="h-4 w-4 text-amber-300" />}
                                        {isWinner && <Trophy className="h-4 w-4 text-amber-300" />}
                                        {player.isResigned && (
                                          <span className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                                            Resigned
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-1 text-sm text-zinc-500">
                                        {isCurrentPlayer ? 'You' : 'Opponent'}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="text-right">
                                    <div className="font-mono text-3xl font-bold text-white">
                                      {player.score}
                                    </div>
                                    <div className="text-[11px] uppercase tracking-[0.28em] text-zinc-500">
                                      solves
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-center gap-6 lg:items-start">
                        <div className="text-center lg:text-left">
                          <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
                            Your Score
                          </div>
                          <div className="mt-3 font-mono text-6xl font-bold leading-none text-white">
                            {raceLocalScore}
                          </div>
                        </div>

                        {showAcceptRematch && (
                          <div className="w-full text-center lg:text-left">
                            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-emerald-300">
                              Opponent wants a rematch!
                            </p>
                          </div>
                        )}

                        {showRematchWaiting && (
                          <div className="w-full text-center lg:text-left">
                            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-zinc-400">
                              Rematch requested. Waiting for opponents...
                            </p>
                          </div>
                        )}

                        <div className="flex w-full flex-col gap-3">
                          <button
                            onClick={handleLeaveRoom}
                            className="inline-flex w-full items-center justify-center gap-2 border border-white/[0.15] px-4 py-3 text-sm font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-white/5"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Create New Game
                          </button>

                          {showAcceptRematch ? (
                            <button
                              onClick={handleAcceptRematch}
                              className="inline-flex w-full items-center justify-center border border-emerald-300/40 bg-emerald-300/10 px-4 py-3 text-sm font-semibold uppercase tracking-[0.22em] text-emerald-200 transition hover:bg-emerald-300/[0.15]"
                            >
                              Accept Rematch
                            </button>
                          ) : (
                            <button
                              onClick={handleRequestRematch}
                              disabled={showRematchWaiting}
                              className="inline-flex w-full items-center justify-center border border-white/[0.15] px-4 py-3 text-sm font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {showRematchWaiting ? 'Rematch Requested' : 'Rematch'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative flex flex-1 flex-col overflow-hidden">
                <div className="flex items-center justify-between gap-4 px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500 sm:px-6 xl:px-10">
                  <div className="flex items-center gap-4">
                    <span>Puzzle Racer</span>
                    {room?.room_code && <span>Room {room.room_code}</span>}
                  </div>
                  <span className="truncate">{currentPlayer?.nickname ?? 'Guest'}</span>
                </div>

                {activeErrorMessage && (
                  <div className="px-4 pb-2 text-sm text-red-300 sm:px-6 xl:px-10">
                    {activeErrorMessage}
                  </div>
                )}

                <div
                  className="grid flex-1 items-center gap-8 px-4 pb-8 pt-2 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12 xl:px-10"
                  style={{ paddingBottom: `${raceTrackHeight}px` }}
                >
                  <div className="flex min-h-0 items-center justify-center">
                    <PuzzleBoard
                      currentPuzzle={currentPuzzle}
                      currentPuzzleNumber={currentPuzzleNumber}
                      hintSquare={hintSquare}
                      isBoardLocked={isBoardLocked}
                      lockMessage={boardLockMessage}
                      onPuzzleSolved={handlePuzzleSolved}
                      onWrongMove={handleWrongMove}
                      puzzleCount={puzzleCount}
                    />
                  </div>

                  <aside className="flex items-center justify-center">
                    <div className="flex w-full max-w-[280px] flex-col items-center gap-5 text-center">
                      <div className={`font-mono text-7xl font-bold leading-none sm:text-8xl xl:text-9xl ${
                        secondsLeft <= 10 ? 'text-red-300' : 'text-white'
                      }`}>
                        {raceClock}
                      </div>
                      <div className="font-mono text-5xl font-bold leading-none text-white sm:text-6xl">
                        {raceLocalScore}
                      </div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
                        {isResigned ? 'Resigned' : currentPlayer?.nickname ?? 'Guest'}
                      </div>

                      <div className="grid w-full gap-3">
                        <button
                          onClick={handleUseHint}
                          disabled={!canUseHint}
                          className={HUD_BUTTON_CLASS}
                        >
                          <Lightbulb className="h-4 w-4" />
                          {hasUsedHint ? 'Hint Used' : 'Hint'}
                        </button>
                        <button
                          onClick={handleSkipPuzzle}
                          disabled={!canSkipPuzzle}
                          className={HUD_BUTTON_CLASS}
                        >
                          <SkipForward className="h-4 w-4" />
                          {hasUsedSkip ? 'Skip Used' : 'Skip'}
                        </button>
                        <button
                          onClick={handleResign}
                          disabled={!canResign}
                          className={`${HUD_BUTTON_CLASS} ${isResigned ? 'border-zinc-700 text-zinc-500' : 'border-red-400/25 text-red-200 hover:bg-red-400/10'}`}
                        >
                          <Flag className="h-4 w-4" />
                          {isResigned ? 'Resigned' : 'Resign'}
                        </button>
                      </div>
                    </div>
                  </aside>
                </div>

                <div className="absolute bottom-0 left-0 right-0">
                  <RaceTrack
                    currentPlayerId={currentPlayer?.id}
                    players={racePlayers}
                  />
                </div>

                {showCountdownOverlay && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/80 backdrop-blur-[2px]">
                    <div className="px-6 text-center">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.35em] text-zinc-500">
                        Puzzle Racer
                      </div>
                      <div className="mt-4 font-mono text-7xl font-bold leading-none text-white sm:text-8xl xl:text-[10rem]">
                        {countdownLabel}
                      </div>
                      <p className="mt-4 text-sm font-semibold uppercase tracking-[0.28em] text-zinc-400 sm:text-base">
                        {countdownLabel === 'GO!'
                          ? 'Race live'
                          : 'Shared puzzles locked in. Get ready.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-screen flex-col bg-zinc-950 text-white">
            <div className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-10 pt-6 sm:px-6 xl:px-8">
              <div className="max-w-2xl">
                <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
                  Puzzle Racer
                </span>
                <h1 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
                  Fast puzzles. Shared clock. No signup wall.
                </h1>
                <p className="mt-4 text-base leading-relaxed text-zinc-400">
                  Create a room, drop into the lobby, and race to solve more puzzles than everyone else before the 90-second sprint ends.
                </p>
              </div>

              {!hasSupabaseConfig && (
                <div className="mt-6 border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
                  Supabase is not configured yet. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `.env.local`
                  before creating live rooms.
                </div>
              )}

              <div className="flex flex-1 items-center justify-center py-8">
                <Lobby
                  busyAction={busyAction}
                  currentPlayer={currentPlayer}
                  errorMessage={errorMessage}
                  hasSupabaseConfig={hasSupabaseConfig}
                  joinCode={joinCode}
                  nickname={nickname}
                  onCreateRoom={handleCreateRoom}
                  onJoinCodeChange={setJoinCode}
                  onJoinRoom={handleJoinRoom}
                  onNicknameChange={setNickname}
                  onStartRace={handleStartRace}
                  players={players}
                  room={room}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default PuzzleRacerPage;
