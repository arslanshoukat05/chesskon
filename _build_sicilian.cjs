const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 Knight Deflection
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. Kb1 a5 14. a4 bxa4 15. Nxa4 Bxa4 16. Bxa4 Rc4 17. Bb3 Nxe4 18. fxe4 Rxd4
#2 C-File Crush
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. h4 Ne5 12. h5 Qa5 13. hxg6 fxg6 14. Bh6 Bxh6 15. Qxh6 Rxc3 16. bxc3 Qxc3 17. Nb3 Rc8
#3 Fork and Sac
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. h4 Ne5 12. Kb1 Qa5 13. Nd5 Qxd2 14. Nxe7+ Kh8 15. Rxd2 Rce8 16. Nd5 Nxd5 17. exd5 Nxf3 18. Nxf3 Rxe3
#4 Sacrifice Storm
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. h4 Ne5 12. h5 Qa5 13. Kb1 Nxf3 14. Nxf3 Rxc3 15. Qxc3 Qxc3 16. bxc3 Bxg4 17. Be2 Nxe4 18. Bd4 e5 19. Bxa7 Nxc3+ 20. Kb2 Nxd1+
#5 Rook Blast
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. h4 Ne5 12. h5 Qa5 13. hxg6 fxg6 14. Bh6 Bxh6 15. Qxh6 Rxc3 16. bxc3 Qxc3 17. g5 Qa1+ 18. Kd2 Qxd4+
#6 Knight Decoy
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. a4 bxa4 15. Nxa4 Bxa4 16. Bxa4 Rc4 17. Bb3 Nxe4 18. fxe4 Rxd4
#7 Pawn Demolition
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. h5 a4 15. Bd5 e5 16. Be3 b4 17. Ne2 Nxd5 18. exd5 Bf5 19. c3 a3
#8 Pawn Tsunami
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. h5 a4 15. Bd5 e5 16. Be3 b4 17. Ne2 Nxd5 18. Qxd5 Qc7 19. Rd2 Be6 20. Qxd6 Qc4
#9 Double Knight Win
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. Be3 O-O 8. O-O Nc6 9. f4 Qb6 10. Nf5 Qxb2 11. Nxg7 Qxc3 12. Bd2 Qd4+ 13. Kh1 Kxg7
#10 Discovery Trap
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Kb1 Nxd4 12. Qxd4 Ng4 13. Qd3 Nxe3 14. Qxe3 Rxc4
#11 Unnamed Line
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. a3 b4 15. axb4 axb4 16. Nd5 Nxd5 17. Bxg7 Kxg7 18. exd5 Qa5 19. Qd4+ Kg8 20. h5 Bf5 21. g4 Bxc2 22. Bxc2 b3 23. Rh2 Rc7
#12 Queen Decoy
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Nxc6 bxc6 10. Bh6 Bxh6 11. Qxh6 Qa5 12. O-O-O Be6 13. a3 Rab8
#13 Central Snare
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bg5 Bg7 7. Qd2 h6 8. Bh4 Nc6 9. O-O-O Nxe4 10. Nxe4 Nxd4
#14 Bishop Snatch
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. Qd2 Ng4 8. O-O-O Nxe3
#15 Bishop Purge
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bg5 Bg7 7. Qd2 h6 8. Be3 Ng4 9. O-O-O Nxe3
#16 Tactical Mayhem
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bg5 Bg7 7. Qd2 h6 8. Bh4 Nc6 9. O-O-O Nxe4 10. Nxc6 Nxd2 11. Nxd8 Nxf1 12. Rhxf1 g5 13. Nxf7 Kxf7 14. Bg3 Bxc3
#17 Solid Shelter
1. e4 c5 2. Nf3 d6 3. Bc4 Nf6 4. Nc3 e6 5. d3 Be7 6. Bg5 O-O
#18 Active Queen
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. Be3 O-O 8. Qd2 Nc6 9. f3 d5 10. exd5 Nxd5 11. Nxd5 Qxd5 12. Nxc6 Qxc6
#19 Bishop Reroute
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. f4 Nc6 7. Nxc6 bxc6 8. e5 Nd7 9. exd6 exd6 10. Be3 Be7 11. Qd2 d5 12. O-O-O O-O
#20 Queen Target
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bg5 Bg7 7. Qd2 h6 8. Bh4 Nc6 9. Nxc6 bxc6 10. Bc4 Qb6
#21 Queen Tempo
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Qxd4 Nc6 5. Bb5 Bd7 6. Bxc6 Bxc6
#22 Classic Dragon
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bg5 Bg7 7. Bc4 O-O
#23 Deflection Gambit
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. h4 Ne5 12. Kb1 Qa5 13. Nd5 Qxd2 14. Nxe7+ Kh8 15. Rxd2 Rce8 16. g5 Nxe4 17. fxe4 Rxe7
#24 Alapin Block
1. e4 c5 2. Nf3 d6 3. c3 Nf6 4. Be2 g6 5. O-O Bg7 6. Re1 O-O 7. Bf1 e5
#25 E5 Control
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. f4 Nc6 7. Be3 Bg7
#26 B-File Gambit
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Bc4 Bg7 7. O-O O-O 8. Bg5 Nc6 9. Nxc6 bxc6
#27 Bishop Expel
1. e4 c5 2. Nf3 d6 3. Bc4 Nf6 4. d3 g6 5. O-O Bg7 6. Bg5 h6 7. Bh4 g5 8. Bg3 Bg4
#28 B-Pawn Rush
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Bc4 Nc6 9. Bb3 Bd7 10. Qd2 Nxd4 11. Bxd4 b5
#29 Central Thrust
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. Be3 O-O 8. Qd2 Nc6 9. f3 d5 10. Nxc6 bxc6 11. e5 Nd7 12. f4 e6
#30 Bishop Harass
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. Qd2 Ng4 8. Bg5 h6 9. Bh4 Nc6
#31 F-File Counter
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. a3 b4 15. axb4 axb4 16. Nd5 Nxd5 17. Bxg7 Kxg7 18. exd5 Qa5 19. Qd4+ Kg8 20. h5 Bf5 21. hxg6 fxg6
#32 Bishop Swap Attack
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. Be3 O-O 8. Qd2 Nc6 9. O-O-O Ng4 10. Bxg4 Bxg4 11. f3 Be6 12. h4 Qa5
#33 F-File Pressure
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be2 Bg7 7. Be3 O-O 8. Qd2 Nc6 9. O-O-O Ng4 10. Bxg4 Bxg4 11. f3 Be6 12. Nxe6 fxe6 13. Bh6 Qa5 14. Bxg7 Kxg7
#34 Knight Outpost
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. g4 Be6 10. Nxe6 fxe6 11. O-O-O Ne5
#35 Knight Shift
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. g4 Rc8 11. g5 Nh5
#36 Bishop Shield
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. h4 a5 14. h5 a4 15. Bxf6 exf6
#37 Pawn Barricade
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 10. h4 h5 11. Be2 Rc8
#38 King Tuck
1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. Bc4 Bd7 10. O-O-O Rc8 11. Bb3 Nxd4 12. Bxd4 b5 13. Nd5 Nxd5 14. Bxg7 Kxg7 15. exd5 a5 16. a3 Kg8`;

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function parseSections(raw) {
  const sections = [];
  const regex = /#(\d+)\s+([^\n]+)\n([\s\S]*?)(?=\n#\d+|$)/g;
  let match;
  while ((match = regex.exec(raw)) !== null) {
    sections.push({
      number: Number(match[1]),
      name: match[2].trim(),
      moves: match[3].trim().replace(/\s+/g, ' ')
    });
  }
  return sections;
}

function buildSteps(movesText) {
  const chess = new Chess();
  const tokens = movesText
    .replace(/\d+\.(\.\.)?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  const steps = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const whiteToken = tokens[i];
    const blackToken = tokens[i + 1];

    const whiteMove = chess.move(whiteToken, { sloppy: true });
    if (!whiteMove) {
      throw new Error(`Illegal white move: ${whiteToken} in sequence: ${movesText}`);
    }

    let blackMove = null;
    if (blackToken) {
      blackMove = chess.move(blackToken, { sloppy: true });
      if (!blackMove) {
        throw new Error(`Illegal black move: ${blackToken} in sequence: ${movesText}`);
      }
    }

    steps.push({
      white: whiteMove.san,
      black: blackMove ? blackMove.san : '',
      instruction: blackMove
        ? `Play ${whiteMove.san}. Black responds ${blackMove.san}.`
        : `Play ${whiteMove.san}.`
    });
  }

  return steps;
}

const sections = parseSections(input);
const openings = sections.map(section => ({
  id: `sicilian-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the Sicilian Defense.`,
  steps: buildSteps(section.moves)
}));

const output = `export const sicilianOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/sicilianOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'Sicilian lines.');
