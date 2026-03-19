import { Chess } from 'chess.js';

/**
 * Fetches the daily puzzle from Lichess and parses the data into a usable format.
 * Returns an object containing the puzzle FEN (before blunder), the blunder move,
 * the solution array, and basic metadata.
 */
export async function fetchDailyPuzzle() {
  try {
    const response = await fetch('https://lichess.org/api/puzzle/daily');
    if (!response.ok) {
        throw new Error(`Failed to fetch daily puzzle: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Parse the PGN up to the last move
    const game = new Chess();
    game.loadPgn(data.game.pgn);
    
    // The PGN includes the opponent's puzzle-triggering move at the very end.
    // Undo it so we can animate it for the user.
    const blunderMove = game.undo();
    const fenBeforeBlunder = game.fen();
    
    return {
      id: data.puzzle.id,
      rating: data.puzzle.rating,
      themes: data.puzzle.themes,
      fenBeforeBlunder: fenBeforeBlunder,
      blunderMove: blunderMove, // Object with from, to, piece, san
      playerColor: game.turn() === 'w' ? 'white' : 'black', // The color the USER will play
      solution: data.puzzle.solution, // Array of UCI moves, e.g. ["e8d8", "d1d2", ...]
      isDaily: true
    };
  } catch (error) {
    console.error("Error fetching daily puzzle:", error);
    throw error;
  }
}

export async function fetchRandomPuzzle() {
    try {
        // Lichess has ~3,400,000 puzzles; pick a random offset
        const maxPuzzles = 3000000;
        const randomOffset = Math.floor(Math.random() * maxPuzzles);
        
        const response = await fetch(`https://datasets-server.huggingface.co/rows?dataset=Lichess%2Fchess-puzzles&config=default&split=train&offset=${randomOffset}&length=1`);
        if (!response.ok) throw new Error(`Failed to fetch random puzzle: ${response.status}`);
        
        const data = await response.json();
        const p = data.rows[0].row;
        
        // Parse Lichess format
        const moves = p.Moves.split(' ');
        const blunderMove = moves[0];
        const solution = moves.slice(1);
        
        return {
            isDaily: true, // true because we want to animate the blunder
            fenBeforeBlunder: p.FEN,
            blunderMove,
            solution,
            playerColor: p.FEN.split(' ')[1] === 'w' ? 'black' : 'white', // The side to move before the blunder is opposite to the player's side
            rating: p.Rating,
            themes: p.Themes || [],
            source: 'Lichess Database',
        };
    } catch (err) {
        console.error("Error fetching random puzzle:", err);
        throw err;
    }
}
