const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 Resilient Core
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. a3 e6 6. b4 a5 7. b5 Nxe5 8. Bb2 f6 9. Bxe5 fxe5 10. Qh5+ g6 11. Qxe5 Nf6
#2 King Hunt
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. f4 Nh6 6. c3 e6 7. b4 a5 8. Bb5 Bd7 9. Bxc6 Bxc6
#3 d4 Heist
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 cxd4 6. cxd4 Bg4 7. h3 Bxf3 8. Qxf3 Nxd4 9. Qd3 Nc6
#4 Structure Break
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 cxd4 6. cxd4 Bg4 7. h3 Bxf3 8. gxf3 Qb6
#5 Pawn Wedge
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. f4 cxd4 6. cxd4 h5 7. Nf3 Bg4 8. Be2 e6 9. O-O Qb6
#6 Exchange Sac
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. a3 e6 6. b4 a5 7. Bb2 axb4 8. axb4 Rxa1 9. Bxa1 Nxb4
#7 Queen's Fork
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3 g6 6. Nf3 Bg7 7. cxd5 Nxd5 8. Bc4 Nxc3 9. bxc3 Qc7
#8 Pawn Snatcher
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 cxd4 6. cxd4 Bg4 7. Be2 e6 8. h3 Bxf3 9. Bxf3 Qb6 10. Be3 Qxb2 11. Nd2 Bb4
#9 Pin Counter
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Bb5 Qa5 6. Bxc6+ bxc6 7. Bd2 Qb6
#10 Kingside Focus
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Ng3 h5 6. h4 Bg4 7. Be2 e6 8. Nf3 Bd6
#11 d4 Pressure
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 cxd4 6. cxd4 Bg4 7. Be2 e6 8. O-O Nge7 9. Nc3 Nf5 10. Be3 Be7 11. a3 O-O
#12 h-Pawn Rush
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Ng3 h5 6. Nf3 h4 7. Ne2 Bg4
#13 Open Gamble
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Be3 Nh6 6. Bxh6 gxh6 7. Nf3 Qb6
#14 Center Strike
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. h3 e5 7. dxe5 Nxe5
#15 Solid Panov
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. cxd5 Nxd5 6. Nc3 Nc6 7. Nf3 Bf5 8. Bc4 e6
#16 Mainline Caro
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4 7. Qb3 Qd7 8. Nd2 e6 9. Ngf3 Bd6 10. Bxd6 Qxd6 11. O-O O-O
#17 File Opener
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. Bb5 e6 6. b4 a5 7. c3 axb4 8. cxb4 Bd7 9. Bxc6 Bxc6
#18 Knight Anchor
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Nxf6+ exf6 6. c3 Bd6 7. Bd3 O-O 8. Qc2 Re8+ 9. Ne2 h5 10. Be3 Nd7 11. O-O-O Nf8
#19 Pin & Battery
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Nf3 Nf6 5. Bd3 Bg4 6. O-O Nc6 7. c3 e6 8. h3 Bh5 9. Bg5 Bd6 10. Nbd2 h6 11. Bh4 Qc7
#20 Chaos Gambit
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. f4 Nh6 6. Nf3 Bg4 7. Be3 Nf5 8. Bf2 g5 9. fxg5 e6
#21 Active Check
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. Nf3 Bg4 6. Bb5 Qa5+ 7. Nc3 e6
#22 Future File
1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Nf3 Nf6 5. Bd3 Bg4 6. O-O Nc6 7. c3 e6 8. Bg5 Be7 9. Nbd2 O-O 10. Qc2 h6 11. Bh4 Rc8
#23 d4 Siege
1. e4 c6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 cxd4 6. cxd4 Bg4 7. Be2 e6 8. O-O Nge7 9. Nc3 Nf5 10. Be3 Be7 11. h3 Bxf3 12. Bxf3 O-O 13. Rc1 f6 14. exf6 Bxf6
#24 Queen Rampage
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. Bb5 e6 6. Bxc6+ bxc6 7. b4 a5 8. c3 axb4 9. cxb4 Qh4 10. Bd2 Qe4+ 11. Qe2 Qxg2 12. Qf3 Qg6
#25 Bishop Target
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. f4 Nh6 6. Nf3 Bg4 7. Be2 e6 8. Be3 Nf5
#26 Knight Journey
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Nxf6+ exf6 6. Nf3 Bd6 7. Bd3 O-O 8. O-O Re8 9. h3 Nd7 10. c3 Nf8
#27 Kingside March
1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Nxf6+ exf6 6. c3 Bd6 7. Bd3 O-O 8. Qc2 Re8+ 9. Ne2 h5 10. O-O h4 11. h3 Nd7 12. Be3 Nf8
#28 Knight Hop
1. e4 c6 2. d4 d5 3. e5 c5 4. dxc5 Nc6 5. Bb5 e6 6. Be3 Ne7 7. c3 Nf5 8. Bd4 Bd7`;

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
  id: `caro-kann-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the Caro-Kann Defense.`,
  steps: buildSteps(section.moves)
}));

const output = `export const caroKannOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/caroKannOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'Caro-Kann lines.');
