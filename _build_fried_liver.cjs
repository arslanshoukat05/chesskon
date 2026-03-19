const fs = require('fs');
let Chess;
try {
  ({ Chess } = require('chess.js'));
} catch (err) {
  console.error('Failed to load chess.js:', err.message);
  process.exit(1);
}

const input = `#1 King's Peril
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke8 8. Bxd5
#2 Knight Detonator
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Kg8 8. Bxd5+ Qxd5 9. Qxd5+ Be6 10. Qxe6#
#3 Rook Rampage
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. O-O c6 10. d4 Nxc2 11. dxe5 Nxa1 12. Rd1
#4 Tempo Strike
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Nxe4 5. Bxf7+ Ke7 6. d4 Nxd4 7. c3
#5 Queen Skewer
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Nxe4 5. Bxf7+ Ke7 6. d4 Nxg5 7. Bxg5+ Kxf7 8. Bxd8
#6 Central Push
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Nxe4 5. Bxf7+ Ke7 6. d4 h6 7. Nxe4 Kxf7 8. d5
#7 Pressure Cooker
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nd4 9. Bxd5+ Kd6 10. Qd3
#8 Castle Crush
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. O-O Nxc2 10. Bxd5+
#9 Piece Swarm
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. O-O c6 10. d4 exd4 11. Re1+ Kd6 12. Bf4+
#10 King Chase
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Ne7 9. d4 c6 10. dxe5 Kd7 11. Bg5 Kc7 12. Bxd5 cxd5 13. Nb5+ Kb8 14. e6 Qa5+ 15. Bd2 Qxb5 16. Bf4#
#11 Royal Fork
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Ne7 9. d4 c6 10. dxe5 Kd7 11. Bg5 Kc7 12. Bxd5 cxd5 13. Nb5+ Kb8 14. e6 b6 15. Qg3+ Kb7 16. Nd6+ Kc6 17. Nf7
#12 Queen Snatcher
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Ne7 9. d4 exd4 10. Bf4 dxc3 11. O-O-O cxb2+ 12. Kb1 c6 13. Rhe1+ Kf7 14. Bc7+ Ke8 15. Bxd8 Kxd8 16. Bxd5
#13 Mating Net
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Ne7 9. d4 c6 10. dxe5 Kd7 11. Bg5 Kc7 12. Bxd5 cxd5 13. Nb5+ Kb8 14. e6 Bxe6 15. Qc3 b6 16. Bf4+ Kb7 17. Nd6+ Ka6 18. Qa3#
#14 Traxler Tamer
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 Bc5 5. Bxf7+ Ke7 6. Bb3
#15 Equalizer Gambit
1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Bd3`;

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
  id: `fried-liver-${slugify(section.name)}-${section.number}`,
  name: section.name,
  description: `Variation #${section.number} of the Fried Liver Attack.`,
  steps: buildSteps(section.moves)
}));

const output = `export const friedLiverOpenings = ${JSON.stringify(openings, null, 4)};\n`;
fs.writeFileSync('H:/chess-trainer/src/data/friedLiverOpenings.js', output, 'utf8');
console.log('Wrote', openings.length, 'Fried Liver lines.');
