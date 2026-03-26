/**
 * gameFetcher.js
 * ──────────────
 * Utility functions for fetching recent chess games from Chess.com and Lichess
 * public APIs. Each returns a unified array of game objects.
 *
 * Unified game shape:
 *   { id, white, black, result, timeControl, pgn, url, platform }
 */

/* ── Chess.com ──────────────────────────────────────────────── */

/**
 * Fetch the most recent 10 games for a Chess.com user.
 * Strategy: GET /pub/player/{user}/games/archives → last archive URL → fetch games.
 */
export async function fetchChessComGames(username) {
  if (!username?.trim()) throw new Error('Please enter a username.');

  const user = username.trim().toLowerCase();

  // 1. Get the list of monthly archive URLs
  const archivesRes = await fetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/archives`,
    { headers: { Accept: 'application/json' } }
  );

  if (archivesRes.status === 404) throw new Error(`Chess.com user "${username}" not found.`);
  if (archivesRes.status === 429) throw new Error('Rate-limited by Chess.com. Please wait a moment and try again.');
  if (!archivesRes.ok) throw new Error(`Chess.com API error (${archivesRes.status}).`);

  const archivesData = await archivesRes.json();
  const archives = archivesData?.archives;

  if (!archives || archives.length === 0) {
    throw new Error(`No games found for Chess.com user "${username}".`);
  }

  // 2. Fetch the most recent archive
  const latestArchiveUrl = archives[archives.length - 1];
  const gamesRes = await fetch(latestArchiveUrl, {
    headers: { Accept: 'application/json' }
  });

  if (!gamesRes.ok) throw new Error(`Failed to fetch games from Chess.com (${gamesRes.status}).`);

  const gamesData = await gamesRes.json();
  let rawGames = gamesData?.games || [];

  // 3. If fewer than 50, also fetch the previous month
  if (rawGames.length < 50 && archives.length >= 2) {
    try {
      const prevArchiveUrl = archives[archives.length - 2];
      const prevRes = await fetch(prevArchiveUrl, {
        headers: { Accept: 'application/json' }
      });
      if (prevRes.ok) {
        const prevData = await prevRes.json();
        rawGames = [...(prevData?.games || []), ...rawGames];
      }
    } catch { /* ignore previous month errors */ }
  }

  if (rawGames.length === 0) {
    throw new Error(`No recent games found for Chess.com user "${username}".`);
  }

  // 4. Sort by end_time descending, cap at 50
  rawGames.sort((a, b) => (b.end_time || 0) - (a.end_time || 0));
  const recent = rawGames.slice(0, 50);

  return recent.map((g, i) => {
    // Determine result string
    let result = '½–½';
    if (g.white?.result === 'win') result = '1-0';
    else if (g.black?.result === 'win') result = '0-1';
    else if (g.white?.result === 'draw' || g.white?.result === 'stalemate' || g.white?.result === 'repetition' || g.white?.result === 'agreed' || g.white?.result === 'insufficient' || g.white?.result === '50move' || g.white?.result === 'timevsinsufficient') result = '½–½';
    else if (g.white?.result === 'checkmated' || g.white?.result === 'resigned' || g.white?.result === 'timeout' || g.white?.result === 'abandoned') result = '0-1';
    else if (g.black?.result === 'checkmated' || g.black?.result === 'resigned' || g.black?.result === 'timeout' || g.black?.result === 'abandoned') result = '1-0';

    return {
      id: `chesscom-${g.end_time || i}`,
      white: g.white?.username || 'White',
      whiteRating: g.white?.rating,
      black: g.black?.username || 'Black',
      blackRating: g.black?.rating,
      result,
      timeControl: g.time_control || '—',
      pgn: g.pgn || '',
      url: g.url || '',
      platform: 'chess.com',
    };
  });
}

/* ── Lichess ────────────────────────────────────────────────── */

/**
 * Fetch the most recent 10 games for a Lichess user.
 * Uses the NDJSON streaming API.
 */
export async function fetchLichessGames(username) {
  if (!username?.trim()) throw new Error('Please enter a username.');

  const user = username.trim();

  const res = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=50&pgnInJson=true&sort=dateDesc&clocks=true`,
    {
      headers: {
        Accept: 'application/x-ndjson',
      },
    }
  );

  if (res.status === 404) throw new Error(`Lichess user "${username}" not found.`);
  if (res.status === 429) throw new Error('Rate-limited by Lichess. Please wait a moment and try again.');
  if (!res.ok) throw new Error(`Lichess API error (${res.status}).`);

  const text = await res.text();
  if (!text.trim()) {
    throw new Error(`No recent games found for Lichess user "${username}".`);
  }

  // Parse newline-delimited JSON
  const lines = text.trim().split('\n');
  const games = lines
    .map(line => {
      try { return JSON.parse(line); }
      catch { return null; }
    })
    .filter(Boolean);

  if (games.length === 0) {
    throw new Error(`No recent games found for Lichess user "${username}".`);
  }

  return games.map((g, i) => {
    // Determine result
    let result = '½–½';
    if (g.winner === 'white') result = '1-0';
    else if (g.winner === 'black') result = '0-1';
    else if (g.status === 'draw' || g.status === 'stalemate') result = '½–½';

    // Build time control label
    let timeControl = '—';
    if (g.clock) {
      const mins = Math.floor(g.clock.initial / 60);
      const inc = g.clock.increment || 0;
      timeControl = `${mins}+${inc}`;
    } else if (g.speed) {
      timeControl = g.speed;
    }

    return {
      id: g.id || `lichess-${i}`,
      white: g.players?.white?.user?.name || g.players?.white?.user?.id || 'White',
      whiteRating: g.players?.white?.rating,
      black: g.players?.black?.user?.name || g.players?.black?.user?.id || 'Black',
      blackRating: g.players?.black?.rating,
      result,
      timeControl,
      pgn: g.pgn || '',
      url: `https://lichess.org/${g.id}`,
      platform: 'lichess',
    };
  });
}
