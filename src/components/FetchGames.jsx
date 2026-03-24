import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Swords, AlertCircle, ChevronRight } from 'lucide-react';
import { fetchChessComGames, fetchLichessGames } from '../utils/gameFetcher';

/* ── Quick-try suggestions per platform ── */
const SUGGESTIONS = {
  'chess.com': [
    { name: 'Magnus Carlsen', username: 'MagnusCarlsen' },
    { name: 'GothamChess', username: 'GothamChess' },
    { name: 'Hikaru', username: 'Hikaru' },
  ],
  lichess: [
    { name: 'DrNykterstein', username: 'DrNykterstein' },
    { name: 'german11', username: 'german11' },
    { name: 'Fins', username: 'Fins' },
  ],
};

/**
 * FetchGames — username input + game list for a given platform.
 * Platform is now controlled by the parent (Analysis).
 *
 * Props:
 *   platform  – 'chess.com' | 'lichess'
 *   onSelectGame(pgn) – callback when user clicks Analyze
 */
const FetchGames = ({ platform = 'chess.com', onSelectGame, initialUsername = '' }) => {
  const [username, setUsername] = useState(initialUsername);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasAutoFetched, setHasAutoFetched] = useState(false);

  /* ── Auto-fetch when initialUsername is provided from Dashboard ── */
  useEffect(() => {
    if (initialUsername && !hasAutoFetched) {
      setHasAutoFetched(true);
      handleFetch(initialUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUsername]);

  /* ── Fetch handler ── */
  const handleFetch = async (overrideUser) => {
    const user = overrideUser || username;
    if (!user.trim()) return;
    if (overrideUser) setUsername(overrideUser);
    setLoading(true);
    setError('');
    setGames([]);

    try {
      const fetcher = platform === 'chess.com' ? fetchChessComGames : fetchLichessGames;
      const results = await fetcher(user);
      setGames(results);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Result badge color ── */
  const resultColor = (res) => {
    if (res === '1-0') return 'text-white bg-white/10';
    if (res === '0-1') return 'text-neutral-400 bg-white/5';
    return 'text-neutral-300 bg-white/5';
  };

  /* ── Time control → friendly label ── */
  const formatTC = (tc) => {
    if (!tc || tc === '—') return '—';
    if (/^\d+$/.test(tc)) {
      const mins = Math.floor(Number(tc) / 60);
      return `${mins}+0`;
    }
    if (/^\d+\+\d+$/.test(tc)) {
      const [base, inc] = tc.split('+');
      const mins = Math.floor(Number(base) / 60);
      return `${mins}+${inc}`;
    }
    return tc;
  };

  const suggestions = SUGGESTIONS[platform] || [];

  /* ════════════════════════════════════════════
     RENDER
     ════════════════════════════════════════════ */
  return (
    <div className="flex flex-col gap-3 h-full">
      {/* ── Label + Input ── */}
      <label className="text-[13px] font-semibold text-neutral-300">
        {platform === 'chess.com' ? 'Chess.com' : 'Lichess'} username
      </label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
        <input
          id="fetch-games-username"
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleFetch(); }}
          placeholder={platform === 'chess.com' ? 'MagnusCarlsen' : 'DrNykterstein'}
          className="w-full bg-[#0f1012] border border-white/5 rounded-lg pl-9 pr-3 py-2.5 text-sm text-neutral-300 placeholder-neutral-600 focus:outline-none focus:border-[#8B5CF6]/60 font-mono"
        />
      </div>

      {/* ── Fetch button ── */}
      <button
        id="fetch-games-btn"
        onClick={() => handleFetch()}
        disabled={!username.trim() || loading}
        className="w-full py-3 bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-lg flex justify-center items-center gap-2 text-[14px]"
      >
        {loading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            Fetching…
          </>
        ) : (
          <>
            <Swords className="w-4 h-4" />
            Fetch Recent Games
          </>
        )}
      </button>

      {/* ── Try it out suggestions ── */}
      {games.length === 0 && !loading && !error && suggestions.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-neutral-500 font-semibold shrink-0">Try it out:</span>
          {suggestions.map(s => (
            <button
              key={s.username}
              onClick={() => handleFetch(s.username)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-[11px] text-neutral-300 hover:text-white transition-colors"
            >
              <div className="w-4 h-4 rounded-full bg-[#8B5CF6]/30 flex items-center justify-center text-[8px] font-bold text-[#8B5CF6]">
                {s.name[0]}
              </div>
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* ── Error banner ── */}
      {error && (
        <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-[13px] text-red-300 leading-snug">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Game list ── */}
      {games.length > 0 && (
        <div className="flex-1 min-h-0 overflow-y-auto styled-scroll -mx-1 px-1 flex flex-col gap-2">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500 font-bold px-1">
            {games.length} Recent Game{games.length !== 1 ? 's' : ''}
          </div>

          {games.map(game => (
            <div
              key={game.id}
              className="group bg-[#1f2124] hover:bg-[#282a2f] border border-white/5 hover:border-white/10 rounded-xl p-3 transition-all cursor-default"
            >
              {/* Players row */}
              <div className="flex items-center gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded-sm bg-slate-200 shrink-0" />
                    <span className="text-[13px] font-semibold text-white truncate">
                      {game.white}
                    </span>
                    {game.whiteRating && (
                      <span className="text-[11px] text-neutral-500 font-mono">({game.whiteRating})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="w-3.5 h-3.5 rounded-sm bg-neutral-700 shrink-0" />
                    <span className="text-[13px] font-semibold text-neutral-300 truncate">
                      {game.black}
                    </span>
                    {game.blackRating && (
                      <span className="text-[11px] text-neutral-500 font-mono">({game.blackRating})</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-[12px] font-bold px-2 py-0.5 rounded ${resultColor(game.result)}`}>
                    {game.result}
                  </span>
                  <span className="text-[11px] text-neutral-500 font-mono">
                    {formatTC(game.timeControl)}
                  </span>
                </div>
              </div>

              {/* Analyze button */}
              <button
                onClick={() => onSelectGame(game.pgn)}
                disabled={!game.pgn}
                className="w-full py-2 rounded-lg bg-[#2b2d32] hover:bg-[#8B5CF6] border border-white/10 hover:border-[#8B5CF6] text-[12px] font-semibold text-neutral-300 hover:text-white flex items-center justify-center gap-1.5 transition-all disabled:opacity-30 disabled:pointer-events-none"
              >
                Analyze Game <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FetchGames;
