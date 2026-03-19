import json
import re

raw_data = """
#1 Bishop Snare
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Nf6 6. Nxc6 bxc6 7. Bxc5

#2 E-Pawn Thrust
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 c5 6. Qe3 Nf6 7. e5

#3 Queen's Fork
1. e4 e5 2. Nf3 Nc6 3. d4 Nf6 4. dxe5 Nxe4 5. Bc4 Bc5 6. Qd5 Bxf2+ 7. Kf1 O-O 8. Qxe4

#4 Pawn Gift
1. e4 e5 2. Nf3 Nc6 3. d4 d6 4. d5 Nd4 5. Nxd4 exd4 6. Qxd4

#5 Knightmare Post
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Qf6 5. Nb5 Bc5 6. Qe2 Bb6 7. N1c3 a6 8. Nd5 Qd8 9. Nxb6 cxb6 10. Nd6+ Kf8 11. Bf4

#6 D-File Assault
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 d6 6. Nc3 Nf6 7. Bg5 Be7 8. O-O-O O-O 9. e5 dxe5 10. Qxe5 Qe8 11. Qxc7 Be6 12. Bb5 Qc8 13. Qxe7

#7 Knight's Decree
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Nf6 6. e5 Ng8 7. Nc3 d6 8. Bf4 dxe5 9. Qxe5+ Qe7 10. Nb5 Qxe5+ 11. Bxe5

#8 Double Sac Attack
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. Bd3 Bc5 7. e5 Qe7 8. O-O Nd5 9. Nd2 O-O 10. Ne4 Bb6 11. c4 Nb4 12. Nf6+ gxf6 13. Bxh7+ Kxh7 14. Qh5+ Kg8 15. Qg4+ Kh7 16. Qh4+ Kg8 17. Bh6 Qxe5 18. Qg4+ Qg5 19. Bxg5

#9 C7 Crush
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Nf6 6. e5 Ng8 7. Nc3 d6 8. Bf4 dxe5 9. Qxe5+ Be7 10. Nb5

#10 Rook Snatch
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Nf6 6. e5 Qe7 7. Be3 Ng8 8. Nc3 d6 9. Nd5 Qd7 10. exd6 Bxd6 11. Qxg7

#11 Pawn Plunder
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 d6 6. Nc3 Nf6 7. Bg5 Be7 8. O-O-O O-O 9. e5 dxe5 10. Qxe5 Qe8 11. Qxc7 Be6 12. Bb5 Rc8 13. Qxb7 Rb8 14. Bxe8 Rxb7 15. Ba4

#12 Endgame Edge
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Nxd4 6. Bxd4 Bxd4 7. Qxd4 Qf6 8. e5 Qb6 9. Qxb6 axb6 10. Nc3 Ne7 11. O-O-O O-O 12. Bc4

#13 Poisoned Pawn Gambit
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Qf6 6. e5 Qe6 7. Bc4 Qg6 8. Nc3 Qxg2 9. Bd5 Qg6 10. Bd2

#14 Bishop Skewer
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Nf6 6. e5 Qe7 7. Be3 Ng8 8. Nc3 d6 9. Nd5 Qd7 10. exd6 Qxd6 11. Bf4 Qe6+ 12. Be2

#15 F7 Assault
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Qf6 6. e5 Qe6 7. Bc4 Qb6 8. Qf4

#16 Center Seize
1. e4 e5 2. Nf3 Nc6 3. d4 d6 4. d5 Nce7 5. c4 Nf6 6. Nc3

#17 Castle Denial
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. Bd3 Bc5 7. e5 Nd5 8. Qg4 g6 9. Bh6 d6 10. Qa4 Bd7 11. O-O

#18 Castle Denied
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 dxc6 6. Qxd8+ Kxd8 7. f3

#19 Structure Break
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 O-O 8. O-O Ne5 9. Be2 d5 10. f4 Nc4 11. Bxc4 dxc4 12. Nd2

#20 Center Clamp
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nxd4 5. Qxd4 Qf6 6. e5 Qb6 7. Be3 Qxd4 8. Bxd4

#21 F-Pawn Strike
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 O-O 8. O-O Ne5 9. Be2 d6 10. f4

#22 Gambit Trap
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 Ne5 8. Be2 d5 9. O-O dxe4 10. Nb5 Bd6 11. Bc5 O-O 12. Nxd6 cxd6 13. Qxd6 Qxd6 14. Bxd6

#23 Scotch Standard
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 d6 8. O-O

#24 Knight Hop
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Qf6 5. Nb5 Bc5 6. Qe2 Bb6 7. N1c3 Nge7 8. Be3

#25 Kingside Storm
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 O-O 8. O-O d6 9. Nxc6 Nxc6 10. Bxc5 dxc5 11. f4 Be6 12. e5 Qe7 13. Bxe6 Qxe6 14. Nd2

#26 Relentless Attack
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 Nge7 7. Bc4 O-O 8. O-O d6 9. Nxc6 Nxc6 10. Bxc5 dxc5 11. f4 Be6 12. e5 Qg6 13. Bd3 Bf5 14. Bxf5 Qxf5 15. Nd2

#27 Solid Schmidt
1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nxc6 bxc6 6. Bd3 d5 7. exd5 cxd5 8. O-O Be7 9. c4
"""

data = [
    {
        "id": 'scotch-gambit-main',
        "name": 'Scotch Gambit: Main Line',
        "description": 'The aggressive main line against the Two Knights Defense.',
        "steps": [
            { "white": 'e4', "black": 'e5', "instruction": "Let's learn the Scotch Gambit! Start by claiming the center." },
            { "white": 'Nf3', "black": 'Nc6', "instruction": "Develop your knight and attack Black's e5 pawn." },
            { "white": 'd4', "black": 'exd4', "instruction": "Strike in the center immediately. This is the hallmark of the Scotch." },
            { "white": 'Bc4', "black": 'Nf6', "instruction": "The Gambit! Instead of recapturing the pawn, develop your bishop to its most aggressive square, eyeing f7. Black develops their knight." },
            { "white": 'e5', "black": 'd5', "instruction": "Kick the knight! Black responds by counter-attacking your bishop." },
            { "white": 'Bb5', "black": 'Ne4', "instruction": "Pin the c6 knight to the king. Black moves their attacked knight to a strong central outpost." },
            { "white": 'Nxd4', "black": 'Bd7', "instruction": "Capture the d4 pawn, piling immense pressure on the pinned c6 knight." },
            { "white": 'Bxc6', "black": 'bxc6', "instruction": "Cash in the tension. You've reached a very comfortable, aggressive middlegame!" }
        ]
    }
]

blocks = raw_data.strip().split("\n\n")
for block in blocks:
    lines = block.strip().split("\n")
    if not lines: continue
    
    title_match = re.search(r'#(\d+)\s+(.+)', lines[0].strip())
    if not title_match: continue
    
    idx = title_match.group(1)
    name = title_match.group(2).strip()
    
    pgn_lines = lines[1:]
    pgn = " ".join([l.strip() for l in pgn_lines])
    
    # regex matches "number. move (optional space move)"
    moves = re.findall(r'\d+\.\s+([a-zA-Z0-9\+\-\=O]+)(?:\s+([a-zA-Z0-9\+\-\=O]+))?', pgn)
    steps = []
    
    for white, black in moves:
        step = {
            "white": white.strip(),
            "black": black.strip() if black else "",
            "instruction": f"Play {white.strip()}." if white else ""
        }
        if black:
            step["instruction"] += f" Black responds {black.strip()}."
        steps.append(step)
        
    data.append({
        "id": f"scotch-{name.lower().replace(' ', '-')}-{idx}",
        "name": f"Scotch: {name}",
        "description": f"Variation #{idx} of the Scotch Gambit.",
        "steps": steps
    })

js_file_content = "export const openings = " + json.dumps(data, indent=4) + ";\n"

with open("h:/chess-trainer/src/data/openings.js", "w") as f:
    f.write(js_file_content)

print("Parsed successfully!")
