const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 Knight Trap
1. c4 Nf6 2. Nc3 e6 3. e4 Bb4 4. e5 Bxc3 5. bxc3 Ne4 6. Qg4 Ng5 7. h4
#2 Sacrificial Fork
1. c4 e5 2. Nc3 Nc6 3. Nf3 Bc5 4. Nxe5 Nxe5 5. d4 Nxc4 6. dxc5
#3 Royal Heist
1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. e3 Bb4 5. Qc2 d6 6. Nd5 Nxd5 7. cxd5 Ne7 8. Qa4+ Bd7 9. Qxb4
#4 Center Punisher
1. c4 d5 2. cxd5 Qxd5 3. Nc3 Qd8 4. Nf3 Nf6 5. d4 e6 6. e4 Bb4 7. Bd3
#5 G-Pawn Raid
1. c4 Nf6 2. Nc3 e6 3. e4 Bb4 4. e5 Ng8 5. Qg4
#6 Attack and Capture
1. c4 Nf6 2. Nc3 e6 3. e4 d5 4. e5 Nfd7 5. cxd5 Nxe5 6. d4 Ng6 7. dxe6 Bxe6 8. d5
#7 Bishop Outpost
1. c4 e5 2. Nc3 f5 3. d4 e4 4. Bf4 Nf6 5. e3
#8 Bishop Pair Gambit
1. c4 e5 2. Nc3 Bb4 3. Nd5 Bc5 4. e3 c6 5. d4 cxd5 6. dxc5
#9 Bishop Chase
1. c4 e5 2. Nc3 Bc5 3. e3 Nf6 4. d4 exd4 5. exd4
#10 Mirror Game
1. c4 Nf6 2. Nc3 g6 3. g3 Bg7 4. Bg2 O-O 5. d4 d6 6. Nf3 Nbd7 7. O-O
#11 Great Snake
1. c4 g6 2. Nc3 Bg7 3. g3 d6 4. Bg2 Nf6 5. Nf3 O-O 6. O-O
#12 Symmetry Break
1. c4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. Nf3 Nf6 6. d4 cxd4 7. Nxd4 O-O 8. O-O
#13 Pin Breaker
1. c4 c6 2. Nf3 d5 3. e3 Nf6 4. Nc3 Bg4 5. Qb3 Qb6 6. Ne5
#14 Slow Squeeze
1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. e3 Bb4 5. Qc2 d6 6. Nd5 Bc5 7. a3 a5 8. b3
#15 Bishop Sniper
1. c4 e5 2. Nc3 d6 3. Nf3 f5 4. g3 Nf6 5. Bg2
#16 Central Trade
1. c4 Nf6 2. Nc3 e6 3. e4 d5 4. e5 d4 5. exf6 dxc3 6. bxc3 Qxf6 7. Nf3
#17 Laser Bishop
1. c4 e6 2. Nc3 d5 3. e3 Nf6 4. Nf3 Be7 5. b3 O-O 6. Bb2 c5 7. cxd5 exd5 8. d4`;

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
  id: `english-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the English Opening.`,
  steps: buildSteps(section.moves)
}));

const output = `export const englishOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/englishOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'English lines.');
