const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 Trappy Line
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Nh5 5. Qxh5
#2 Royal Fork
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Qe7 5. Qe2 Ng8 6. Nf3 d6 7. Nd5 Qe6 8. Nxc7+
#3 Queen Discovered!!
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Qe7 5. Qe2 Ng8 6. Nf3 d6 7. Nd5 Qd7 8. Nxc7+ Qxc7 9. exd6+ Qe7 10. dxe7
#4 Knight Retreats
1. e4 e5 2. Nc3 Nf6 3. f4 Nc6 4. fxe5 Nxe5 5. d4 Ng6 6. e5 Ng8 7. Nf3
#5 Popular Line
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 Nc6 6. d4 d6 7. Bxf4 dxe5 8. Nxe5 Nxe5 9. Bxe5
#6 Pawn Frozen
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 d6 6. d4 dxe5 7. Qe2 Nc6 8. Bxf4
#7 Queen Re-Discovered
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Qe7 5. Qe2 Ng8 6. Nf3 Nc6 7. d4 d6 8. Nd5 Qd8 9. Nxc7+ Qxc7 10. exd6+ Be7 11. dxc7
#8 Material Sacrifice
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 g5 6. d4 g4 7. Bxf4 gxf3 8. Qxf3 d6 9. Bb5+ c6 10. O-O cxb5 11. Bg5
#9 Developed Pieces
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 d6 6. d4 dxe5 7. Qe2 Bb4 8. Qxe5+ Qe7 9. Bxf4
#10 Bishop Blockade
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 d6 6. d4 dxe5 7. Qe2 Be7 8. Qxe5 Nc6 9. Bb5 Bd7 10. Bxc6 Bxc6 11. d5 Bd7 12. Bxf4
#11 Center Space
1. e4 e5 2. Nc3 Nf6 3. f4 d6 4. Nf3 exf4 5. d4
#12 Knight Pinned
1. e4 e5 2. Nc3 Nf6 3. f4 d6 4. Nf3 Nc6 5. Bb5
#13 Main Line
1. e4 e5 2. Nc3 Nf6 3. f4 d5 4. fxe5 Nxe4 5. Qf3 Nxc3 6. bxc3 Be7 7. d4 O-O 8. Bd3 Be6 9. Ne2
#14 Easy Position
1. e4 e5 2. Nc3 Nf6 3. f4 exf4 4. e5 Ng8 5. Nf3 d6 6. d4 dxe5 7. Qe2 Be7 8. Qxe5 Nf6 9. Bxf4`;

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
  id: `vienna-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the Vienna Gambit.`,
  steps: buildSteps(section.moves)
}));

const output = `export const viennaOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/viennaOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'Vienna Gambit lines.');
