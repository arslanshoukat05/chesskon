// ═══════════════════════════════════════════════════════════════
// openingsLookup.js — FEN-based openings database for move
// classification (Spec Section 11.1, label #1: OPENING)
// ═══════════════════════════════════════════════════════════════
//
// Each entry maps the piece-placement portion of a FEN
// (everything before the first space) to a human-readable
// opening name. Only the piece positions matter, not whose
// turn it is or castling rights.
// ═══════════════════════════════════════════════════════════════

const OPENINGS_DB = new Map([
  // ── Starting position ──
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', 'Starting Position'],

  // ── King's Pawn Openings (1.e4) ──
  ['rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR', "King's Pawn Opening"],
  ['rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR', "King's Pawn Game"],
  ['rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', "King's Knight Opening"],

  // ── Italian Game ──
  ['r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Italian Game'],
  ['r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R', 'Italian Game'],
  ['r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R', 'Italian Game: Two Knights'],
  ['r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R', 'Italian Game: Giuoco Piano'],
  ['r1bqk1nr/pppp1ppp/2n5/2b1p3/2BPP3/5N2/PPP2PPP/RNBQK2R', 'Italian Game: Giuoco Piano d4'],

  // ── Ruy Lopez ──
  ['r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R', 'Ruy Lopez'],
  ['r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R', 'Ruy Lopez: Morphy Defense'],
  ['r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R', 'Ruy Lopez: Morphy, Columbus'],
  ['r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R', 'Ruy Lopez: Berlin Defense'],

  // ── Scotch Game ──
  ['r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R', 'Scotch Game'],
  ['r1bqkbnr/pppp1ppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R', 'Scotch Game'],

  // ── King's Gambit ──
  ['rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR', "King's Gambit"],
  ['rnbqkbnr/pppp1ppp/8/8/4Pp2/8/PPPP2PP/RNBQKBNR', "King's Gambit Accepted"],

  // ── Vienna Game ──
  ['rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR', 'Vienna Game'],
  ['rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR', 'Vienna Game'],
  ['rnbqkbnr/pppp1ppp/8/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR', 'Vienna Gambit'],

  // ── Petrov Defense ──
  ['rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', "Petrov's Defense"],
  ['rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R', "Petrov's Defense: Classical"],

  // ── Philidor Defense ──
  ['rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Philidor Defense'],

  // ── Four Knights ──
  ['r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R', 'Four Knights Game'],

  // ── Sicilian Defense ──
  ['rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR', 'Sicilian Defense'],
  ['rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Sicilian Defense: Open'],
  ['rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR', 'Sicilian Defense: Closed'],
  ['rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Sicilian Defense: d6'],
  ['rnbqkbnr/pp2pppp/3p4/8/3pP3/5N2/PPP2PPP/RNBQKB1R', 'Sicilian Defense: Open, d6'],
  ['rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R', 'Sicilian: Najdorf Setup'],
  ['rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R', 'Sicilian: Najdorf'],
  ['r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Sicilian Defense: Nc6'],
  ['r1bqkbnr/pp1ppppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R', 'Sicilian Defense: Open, Nc6'],
  ['r1bqkbnr/pp1p1ppp/2n1p3/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R', 'Sicilian: Paulsen/Taimanov'],

  // ── Alapin Sicilian ──
  ['rnbqkbnr/pp1ppppp/8/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR', 'Sicilian: Alapin Variation'],

  // ── French Defense ──
  ['rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR', 'French Defense'],
  ['rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR', 'French Defense: Advance'],
  ['rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR', 'French Defense: Normal'],
  ['rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR', 'French Defense: Advance Variation'],
  ['rnbqkbnr/ppp2ppp/4p3/3P4/3P4/8/PPP2PPP/RNBQKBNR', 'French Defense: Exchange'],
  ['rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR', 'French Defense: Nc3'],

  // ── Caro-Kann ──
  ['rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR', 'Caro-Kann Defense'],
  ['rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR', 'Caro-Kann Defense'],
  ['rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR', 'Caro-Kann Defense: Main Line'],
  ['rnbqkbnr/pp2pppp/2p5/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR', 'Caro-Kann: Classical'],
  ['rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR', 'Caro-Kann: Advance'],

  // ── Scandinavian ──
  ['rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR', 'Scandinavian Defense'],
  ['rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR', 'Scandinavian Defense: Main'],
  ['rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR', 'Scandinavian: Qxd5'],
  ['rnbqkb1r/ppp1pppp/5n2/3P4/8/8/PPPP1PPP/RNBQKBNR', 'Scandinavian: Modern'],

  // ── Pirc Defense ──
  ['rnbqkbnr/ppp1pppp/3p4/8/4P3/8/PPPP1PPP/RNBQKBNR', 'Pirc Defense'],
  ['rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/8/PPP2PPP/RNBQKBNR', 'Pirc Defense'],
  ['rnbqkb1r/ppp1pp1p/3p1np1/8/3PP3/2N5/PPP2PPP/R1BQKBNR', 'Pirc Defense: Classical'],

  // ── Alekhine Defense ──
  ['rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR', "Alekhine's Defense"],
  ['rnbqkb1r/pppppppp/8/4n3/4PP2/8/PPPP2PP/RNBQKBNR', "Alekhine's Defense: Four Pawns"],

  // ── Queen's Pawn Openings (1.d4) ──
  ['rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR', "Queen's Pawn Opening"],
  ['rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR', "Queen's Pawn Game"],

  // ── Queen's Gambit ──
  ['rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR', "Queen's Gambit"],
  ['rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR', "Queen's Gambit Accepted"],
  ['rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR', "Queen's Gambit Declined"],
  ['rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R', "Queen's Gambit Declined"],
  ['rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR', 'Slav Defense'],
  ['rnbqkbnr/pp2pppp/2p5/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R', 'Slav Defense'],

  // ── London System ──
  ['rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR', 'London System'],
  ['rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R', 'London System'],
  ['rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/2N5/PPP1PPPP/R2QKBNR', 'Jobava London System'],

  // ── King's Indian Defense ──
  ['rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR', "King's Indian Defense"],
  ['rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR', "King's Indian Defense"],
  ['rnbqk2r/ppppppbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR', "King's Indian Defense: Classical"],

  // ── Nimzo-Indian ──
  ['rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR', 'Nimzo-Indian Defense'],

  // ── Queen's Indian ──
  ['rnbqkb1r/p1pp1ppp/1p2pn2/8/2PP4/5N2/PP2PPPP/RNBQKB1R', "Queen's Indian Defense"],

  // ── Grünfeld Defense ──
  ['rnbqkb1r/ppp1pp1p/5np1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR', 'Grünfeld Defense'],
  ['rnbqkb1r/ppp1pp1p/5np1/3P4/3P4/2N5/PP2PPPP/R1BQKBNR', 'Grünfeld: Exchange'],

  // ── Dutch Defense ──
  ['rnbqkbnr/ppppp1pp/8/5p2/3P4/8/PPP1PPPP/RNBQKBNR', 'Dutch Defense'],

  // ── Benoni Defense ──
  ['rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP2PPPP/RNBQKBNR', 'Modern Benoni'],

  // ── English Opening (1.c4) ──
  ['rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR', 'English Opening'],
  ['rnbqkbnr/pppp1ppp/8/4p3/2P5/8/PP1PPPPP/RNBQKBNR', 'English Opening: Reversed Sicilian'],
  ['rnbqkb1r/pppppppp/5n2/8/2P5/8/PP1PPPPP/RNBQKBNR', 'English Opening: Anglo-Indian'],

  // ── Réti Opening (1.Nf3) ──
  ['rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R', 'Réti Opening'],
  ['rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R', 'Réti Opening'],

  // ── Catalan Opening ──
  ['rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/6P1/PP2PP1P/RNBQKBNR', 'Catalan Opening'],
  ['rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/5NP1/PP2PP1P/RNBQKB1R', 'Catalan Opening'],

  // ── Bird's Opening ──
  ['rnbqkbnr/pppppppp/8/8/5P2/8/PPPPP1PP/RNBQKBNR', "Bird's Opening"],

  // ── Fried Liver Attack ──
  ['r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R', 'Italian: Two Knights Defense'],
  ['r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R', 'Fried Liver Attack'],
  ['r1bqkb1r/ppp2ppp/2n2n2/3Np3/2B1P3/8/PPPP1PPP/RNBQK2R', 'Fried Liver Attack'],

  // ── Stafford Gambit ──
  ['r1bqkb1r/pppp1ppp/2n2n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R', 'Stafford Gambit'],

  // ── Traxler Counterattack ──
  ['r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R', 'Traxler Counterattack'],

  // ── Ponziani Opening ──
  ['r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2P2N2/PP1P1PPP/RNBQKB1R', 'Ponziani Opening'],

  // ── Danish Gambit ──
  ['rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR', 'Center Game / Danish Gambit'],

  // ── Bishop's Opening ──
  ['rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR', "Bishop's Opening"],

  // ── Englund Gambit ──
  ['rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR', 'Englund Gambit'],

  // ── Albin Countergambit ──
  ['rnbqkbnr/ppp2ppp/8/3pp3/2PP4/8/PP2PPPP/RNBQKBNR', 'Albin Countergambit'],

  // ── Rousseau Gambit ──
  ['r1bqk2r/pppp1ppp/2n2n2/2b1p3/2BPP3/5N2/PPP2PPP/RNBQK2R', 'Rousseau Gambit'],
]);

/**
 * Look up an opening name for a given FEN string.
 * Only matches the piece-placement portion (before the first space).
 * @param {string} fen - Full FEN string
 * @returns {{ name: string } | null}
 */
export function lookupOpening(fen) {
  if (!fen) return null;
  const placement = fen.split(' ')[0];
  const name = OPENINGS_DB.get(placement);
  return name ? { name } : null;
}

export default lookupOpening;
