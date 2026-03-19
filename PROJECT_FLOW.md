# Chess Trainer - Project Flow and Architecture

## Overview
Chess Trainer is a specialized spaced-repetition and opening preparation tool built with React and Vite. It allows players to learn curated opening repertoires (like the Vienna, Ruy Lopez, Caro-Kann, etc.) by testing their memory against automated responses.

## Core Code Flow

### 1. The Opening Registry (`src/data/openingsByCourse.js`)
All opening sequences ("courses") are stored as JSON-like static arrays in `src/data/`. 
Each file (e.g., `caroKannOpenings.js`) defines an array of variations. 
*   **Structure:** Each variation has an `id`, `name`, `description`, `playerColor` ('w' or 'b'), and an array of `steps` defining the `white` and `black` moves in algebraic notation (SAN), along with teaching instructions.
*   **Exporting:** These are unified in `openingsByCourse.js`, mapping string keys (like `caro-kann`) to their data arrays.

### 2. The Homepage (`src/components/Home.jsx`)
*   Displays all available courses using a responsive grid of `CourseCard` components.
*   **Filtering & State:** Defines metadata for every course (Title, color, lines total, fen preview, tags). The array is hardcoded inside `Home.jsx` but routes to dynamic paths (`/course/:id`).
*   **Preview Boards:** Renders a static `<Chessboard>` from `react-chessboard` using the course's starting FEN. **Strategy:** If the course is a Black opening (like the Caro-Kann), `boardOrientation` is explicitly set to `'black'` so the user sees their perspective on the card.

### 3. The Interactive Trainer (`src/components/ChessTrainer.jsx`)
This is the core engine of the application.
*   **Initialization:** Reads the `:courseId` from the URL, fetches the variations from `openingsByCourse`, and initializes a `chess.js` instance.
*   **Board Orientation:** Reads `playerColor` from the selected line. If `'b'`, it flips the `react-chessboard` orientation.
*   **Auto-Play Logic:** Flattens the variation's moves into a linear "ply" array. If the next ply belongs to the `opponentColor`, a `setTimeout` triggers `game.move(...)` automatically to simulate the opponent, accompanied by sound effects.
*   **Validation:** When the user drops a piece, `onPieceDrop` cross-references the resultant SAN against the expected ply move. Invalid moves are softly rejected (or recorded in Practice Mode).
*   **Modes:** 
    *   `Learn Mode`: Step-by-step guidance.
    *   `Practice Mode`: Randomly queues up the selected course's variations, records mistakes (`needsReview`), and logs successes (`mastered`), presenting a summary report at the end.

### 4. Analysis View (`src/components/Analysis.jsx` & `src/utils/ChessEngine.js`)
*   Integrates Stockfish via WebAssembly (`stockfish-16.1-lite` / `17.1`) in Web Workers.
*   Users can diverge from learned lines and spin up the engine to evaluate alternate ideas continuously.

## Recent Strategies & Fixes

### Handling Black Openings
A common stumbling block in board trainers is perspective logic and auto-playing White's first move for Black openings (since White always moves first).
**Strategy Used:**
1.  Ensure **every** variation object in the data files has `playerColor: 'b'`.
2.  In `ChessTrainer.jsx`, the flattened `plies` array interleaves White and Black moves.
3.  The trainer's state loops: if the current `ply.color` matches `opponentColor`, it executes the move via `chess.js` without waiting. For Black openings, Ply 0 is White, so it auto-fires immediately.
4.  In `Home.jsx`, the `color: 'black'` attribute triggers the `CourseCard`'s preview board to flip (`boardOrientation='black'`), showing a consistent perspective from the moment they browse to the moment they train.

## Summary of the Most Recent Changes (Last Session)
1.  **Fixed Metadata Filters:** Fixed mislabeled tags in `Home.jsx` where White openings like Queen's Gambit Declined were incorrectly marked as Black.
2.  **Injected `playerColor: 'b'`:** Programmatically injected the `playerColor` property into 13 separate data files containing Black variations to fix auto-play initialization in the Trainer.
3.  **Homepage Previews:** Updated `CourseCard` to dynamically read `course.color` and apply `boardOrientation` so users see Black opening preview boards from the correct side.
