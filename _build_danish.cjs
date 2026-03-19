const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 Bishop Gift
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Bb4+ 6. Nc3 Nf6 7. Qb3 O-O 8. Qxb4
#2 Bishop Onslaught
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Bb4+ 6. Nc3 Qe7 7. Ne2 Qxe4 8. Qb3 Bxc3+ 9. Bxc3 Qg6 10. O-O
#3 King's Gambit
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 d5 7. exf6 dxc4 8. Qxd8+ Kxd8 9. fxg7 Bxg7 10. Bxg7 Rg8 11. Bf6+
#4 Knight Blunder
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 Nh5 7. Qxh5
#5 Greedy Mate
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Bb4+ 6. Nc3 Nf6 7. Qb3 Bxc3+ 8. Qxc3 O-O 9. Nf3 Nc6 10. O-O Nxe4 11. Qxg7#
#6 Rook Snatch
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 Qe7 7. Qe2 Ng8 8. Nc3 Nc6 9. Nd5 Qd8 10. Nf6+ gxf6 11. exf6+ Nge7 12. fxe7 Qxe7 13. Bxh8
#7 Rook Forker
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 d5 7. exf6 Bb4+ 8. Bc3 Bxc3+ 9. Nxc3 dxc4 10. fxg7 Qxd1+ 11. Rxd1 Rg8 12. Nd5 Na6 13. Nf6+ Ke7 14. Nxg8+
#8 Sacrificial Fury
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 Qe7 7. Qe2 Ng8 8. Nc3 Nc6 9. Nd5 Qd8 10. Nf6+ gxf6 11. exf6+ Be7 12. fxe7 Qxe7 13. Bxh8
#9 Royal Skewer
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 d5 7. exf6 Bb4+ 8. Bc3 Bxc3+ 9. Nxc3 dxc4 10. fxg7 Qxd1+ 11. Rxd1 Rg8 12. Nd5 Rxg7 13. Nxc7+
#10 Easy Space
1. e4 e5 2. d4 Nc6 3. d5 Nce7 4. Nf3
#11 Safe Recapture
1. e4 e5 2. d4 exd4 3. c3 d3 4. Bxd3
#12 Center Play
1. e4 e5 2. d4 exd4 3. c3 d5 4. exd5 Qxd5 5. cxd4 Nc6 6. Nf3
#13 Tricky Endgame
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 d5 6. Bxd5 Nf6 7. Bxf7+ Kxf7 8. Qxd8 Bb4+ 9. Qd2 Bxd2+ 10. Nxd2
#14 Pawn Promotion
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Nf6 6. e5 d5 7. exf6 dxc4 8. Qxd8+ Kxd8 9. fxg7 Bb4+ 10. Nc3 Rg8 11. O-O-O+ Bd7 12. Nd5
#15 Central Siege
1. e4 e5 2. d4 exd4 3. c3 dxc3 4. Bc4 cxb2 5. Bxb2 Bb4+ 6. Nc3 Nf6 7. Qb3 Bxc3+ 8. Qxc3 O-O 9. Nf3 Nc6 10. O-O d6 11. Rfe1`;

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
  id: `danish-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the Danish Gambit.`,
  steps: buildSteps(section.moves)
}));

const output = `export const danishOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/danishOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'Danish lines.');
