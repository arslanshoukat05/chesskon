export const getMoveExplanation = (move) => {
    if (!move) return "";
    
    // Exact popular pawn moves
    if (move === 'e4') return "Takes central space, controls d5 and f5, and opens lines for the Queen and Bishop.";
    if (move === 'd4') return "Claims strong central control, eyeing e5 and c5, and frees the dark-squared Bishop.";
    if (move === 'c4') return "Challenges the center asymmetrically, controlling d5 without committing central pawns immediately.";
    if (move === 'e5') return "Challenges White's central control directly and opens paths for pieces.";
    if (move === 'd5') return "Strikes at the center immediately, preventing White from establishing a dominating pawn duo.";
    if (move === 'c5') return "Fights for the d4 square asymmetrically, leading to dynamic, unbalanced play.";

    // Common minor piece moves
    if (move === 'Nf3') return "Develops the knight to its best square, controlling d4/e5 and preparing to castle.";
    if (move === 'Nc3') return "Develops the knight naturally, placing pressure on e4 and d5.";
    if (move === 'Nf6') return "Develops the knight naturally, controlling e4/d5 and bringing the King closer to safety.";
    if (move === 'Nc6') return "Puts immediate pressure on the central d4 and e5 squares.";
    if (move === 'Bc4') return "Aims at f7, the weakest point in Black's camp, putting immediate pressure.";
    if (move === 'Bc5') return "Targets the weak f2 square and fights for important central diagonals.";
    
    // Castling
    if (move === 'O-O') return "Safeguards the King behind a wall of pawns and brings the Rook into the game.";
    if (move === 'O-O-O') return "Castles queenside, keeping the King safe while placing the Rook on an active, central file.";
    
    // Patterns
    if (move.includes('=')) return "Promotes a pawn into a more powerful piece, usually a Queen.";
    if (move.includes('#')) return "Delivers checkmate, ending the game immediately!";
    if (move.includes('+')) return "Delivers a check, forcing the opponent to react immediately instead of executing their own plan.";
    
    if (move.includes('x')) {
        if (move[0] >= 'a' && move[0] <= 'h' && move[1] === 'x') {
             return "A pawn capture that alters the structure, often opening a file for the rooks.";
        }
        return "Captures an enemy piece, altering the material balance or removing a key defender.";
    }

    if (move.startsWith('N')) return "Repositions the Knight to control new key squares or jump to an outpost.";
    if (move.startsWith('B')) return "Develops or repositions the Bishop to control a long diagonal or create a pin.";
    if (move.startsWith('R')) return "Activates the Rook, usually placing it on an open or semi-open file.";
    if (move.startsWith('Q')) return "Activates the Queen. Such early or aggressive Queen moves dictate the flow of the game.";
    if (move.startsWith('K')) return "Moves the King out of danger or improves its central position in an endgame.";

    // Fallback for pawns (e.g. h3, a6, g6)
    if (move[0] >= 'a' && move[0] <= 'h') {
        if (move.includes('3') || move.includes('6')) {
            if (move.startsWith('a') || move.startsWith('h')) return "A prophylactic pawn move, preventing enemy pieces from intruding or preparing expansion.";
            if (move.startsWith('g') || move.startsWith('b')) return "Prepares to fianchetto a Bishop on the longest diagonal of the board.";
        }
        return "A solid pawn push to control key squares, gain space, or restrict the opponent.";
    }

    return "A subtle positional maneuver.";
};
