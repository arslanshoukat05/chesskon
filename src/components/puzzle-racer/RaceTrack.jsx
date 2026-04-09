import React, { useMemo } from 'react';
import { Crown, Flag } from 'lucide-react';
import carOne from '../../assets/car1.svg';
import carTwo from '../../assets/car 2.svg';
import raceTrackBackground from '../../assets/race track.svg';

const CAR_ASSETS = [carOne, carTwo];
const CAR_FILTER_CLASSES = [
  'filter',
  'filter hue-rotate-[55deg] saturate-150',
  'filter hue-rotate-[155deg] saturate-150',
  'filter hue-rotate-[235deg] saturate-150',
];

const RaceTrack = ({ currentPlayerId, players }) => {
  const trackGoal = useMemo(() => {
    const highestScore = players.reduce(
      (currentHighest, player) => Math.max(currentHighest, player.score ?? 0),
      0,
    );

    return Math.max(5, highestScore + 2);
  }, [players]);

  const markers = useMemo(
    () => Array.from({ length: trackGoal + 1 }, (_, index) => index),
    [trackGoal],
  );

  return (
    <div
      className="w-full border-t border-white/10 bg-zinc-900/95 px-3 pb-2 pt-2 backdrop-blur-md sm:px-4"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(12, 14, 18, 0.96), rgba(16, 19, 24, 0.96)), url(${raceTrackBackground})`,
        backgroundPosition: 'center',
        backgroundRepeat: 'repeat-x',
        backgroundSize: 'cover',
      }}
    >
      <style>{`
        @keyframes race-road-scroll {
          from { background-position: 0 center; }
          to   { background-position: -32px center; }
        }
        @keyframes race-car-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-1.5px); }
        }
        @keyframes race-exhaust {
          0%   { opacity: 0.55; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.3) translateX(-10px); }
        }
        @keyframes race-flag-wave {
          0%, 100% { transform: rotate(0deg); }
          25%      { transform: rotate(5deg); }
          75%      { transform: rotate(-5deg); }
        }
      `}</style>
      <div className="flex flex-col">
        <div className="relative mb-2 h-5">
          {markers.map((marker) => (
            <span
              key={marker}
              className="absolute top-0 -translate-x-1/2 text-[10px] font-mono font-semibold text-zinc-500"
              style={{ left: `${(marker / trackGoal) * 100}%` }}
            >
              {marker}
            </span>
          ))}
        </div>

        <div className="flex flex-col">
          {players.map((player, index) => {
            const progress = Math.min(((player.score ?? 0) / trackGoal) * 100, 100);
            const iconProgress = Math.max(progress, 2);
            const isCurrentPlayer = player.id === currentPlayerId;
            const isLeader = index === 0;
            const isResigned = Boolean(player.isResigned);
            const assignedCar = CAR_ASSETS[index % CAR_ASSETS.length];
            const filterClass = index >= CAR_ASSETS.length
              ? CAR_FILTER_CLASSES[index % CAR_FILTER_CLASSES.length]
              : 'filter';

            return (
              <div
                key={player.id}
                className={`grid h-10 grid-cols-[minmax(0,112px)_minmax(0,1fr)_56px] items-center border-t border-white/8 first:border-t-0 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)_72px] ${
                  isResigned ? 'opacity-45' : ''
                }`}
              >
                <div className={`flex min-w-0 items-center gap-2 pr-3 text-[11px] font-semibold uppercase tracking-[0.18em] ${
                  isCurrentPlayer ? 'text-white' : 'text-zinc-400'
                }`}>
                  <span className="truncate">{player.nickname}</span>
                  {player.is_host && <Crown className="h-3 w-3 shrink-0 text-amber-300" />}
                  {isResigned && (
                    <span className="hidden text-[10px] text-zinc-500 sm:inline">Resigned</span>
                  )}
                </div>

                <div className="relative h-full overflow-hidden">
                  <div className="absolute inset-0 bg-black/[0.16]" />
                  <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center">
                    <div
                      className="h-[1.5px] w-full"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0px, rgba(255,255,255,0.16) 14px, transparent 14px, transparent 32px)',
                        backgroundSize: '32px 100%',
                        animation: 'race-road-scroll 0.9s linear infinite',
                      }}
                    />
                  </div>
                  <div
                    className="absolute inset-y-0 right-2 flex items-center text-amber-300"
                    style={{ animation: 'race-flag-wave 1.4s ease-in-out infinite' }}
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </div>
                  <div
                    className={`absolute inset-y-0 left-0 transition-[width] duration-300 ${
                      isResigned
                        ? 'bg-zinc-500/[0.18]'
                        : isCurrentPlayer
                          ? 'bg-emerald-400/[0.18]'
                          : 'bg-white/[0.08]'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 transition-[left] duration-300 ease-out"
                    style={{ left: `calc(${iconProgress}% - 18px)` }}
                  >
                    {!isResigned && (
                      <div className="pointer-events-none absolute right-full top-1/2 flex -translate-y-1/2 items-center gap-[3px] pr-1.5">
                        <span
                          className="block h-1 w-1 rounded-full bg-white/30"
                          style={{ animation: 'race-exhaust 0.6s ease-out infinite' }}
                        />
                        <span
                          className="block h-[3px] w-[3px] rounded-full bg-white/20"
                          style={{ animation: 'race-exhaust 0.6s ease-out 0.2s infinite' }}
                        />
                      </div>
                    )}
                    <div style={isResigned ? undefined : { animation: 'race-car-bob 0.4s ease-in-out infinite' }}>
                      <img
                        src={assignedCar}
                        alt={`${player.nickname} car`}
                        className={`h-6 w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] transition-transform duration-300 ${
                          filterClass
                        } ${isResigned ? 'grayscale' : ''}`}
                      />
                    </div>
                  </div>
                </div>

                <div className={`text-right font-mono text-xs sm:text-sm ${
                  isResigned
                    ? 'text-zinc-500'
                    : isLeader
                      ? 'text-amber-300'
                      : 'text-zinc-300'
                }`}>
                  {isResigned ? 'OUT' : player.score ?? 0}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RaceTrack;
