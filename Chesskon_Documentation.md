# ChessKon Platform Documentation

## 1. Overview
ChessKon is a free, modern, and comprehensive chess training platform designed to democratize high-level chess analysis and opening preparation. Built as a single-page application (SPA), it provides unlimited Stockfish 18 engine analysis, 29 fully unlocked opening courses, tactical puzzle training, and game fetching without paywalls, logins, or trackers.

## 2. Technology Stack & Architecture
- **Frontend Framework:** React 19.2 + Vite 8.0
- **Routing:** React Router v7
- **Styling:** Tailwind CSS + Vanilla CSS (for complex glass-morphism panels, gradients, and custom animations)
- **Board Rendering:** `react-chessboard` combined with `chess.js` for game rules and PGN parsing.
- **Charts & Data Visualization:** Recharts (used for the evaluation/win-probability graphs).
- **Icons:** Lucide React and custom SVG wrapper implementations (`NavIcons.jsx`).
- **Engine Layer:** Local WebAssembly (WASM). Specifically, `stockfish-18-lite.js` loaded via Web Workers.

## 3. Core Modules & Functionality

### 3.1 Game Analysis Engine (`ChessEngine.js` & `AnalysisLogic.js`)
The beating heart of ChessKon is its browser-based evaluation engine, executing complex mathematical models locally to avoid server costs.
- **Worker Pool System:** `ChessEngine.js` manages a dynamic pool of Stockfish workers. It calculates optimal thread limits based on hardware concurrency and device memory (`navigator.hardwareConcurrency`, `navigator.deviceMemory`), preventing mobile browser crashes while maximizing desktop performance.
- **Evaluation Math:** Engine centipawn (CP) scores are converted into Win Percentages using a logistic function: `50 + 50 * (2 / (1 + e^(-0.00368208 * cp)) - 1)`.
- **Classification:** Moves are categorized in priority order (Opening, Forced, Brilliant, Great, Best, Excellent, Okay, Inaccuracy, Mistake, Blunder) using PV-drop thresholds and sacrifice detection tests.
- **Accuracy & Elo:** Accuracy uses an advanced exponential decay algorithm combined with a weighted sliding-window variance blend. Player Elo is estimated based on Average Centipawn Loss (ACPL) anchored to the standard 3100 Stockfish ceiling.

### 3.2 APIs & External Integrations
ChessKon relies entirely on public, open-source APIs to fetch data, avoiding proprietary backend databases.
- **Lichess API:** 
  - *Cloud Eval:* Fetches `https://lichess.org/api/cloud/eval` for instant, depth-70 cached evaluations, offloading work from the client's local engine.
  - *Opening Explorer:* Fetches `https://explorer.lichess.ovh/masters` to show win/draw/loss percentages for book moves.
  - *Game Fetching:* Uses the Lichess NDJSON endpoint to grab a user's 50 most recent games.
- **Chess.com API:**
  - *Game Fetching:* Fetches month-by-month archives via `https://api.chess.com/pub/player/{user}/games/archives` to retrieve a player's newest games.
- **Syzygy Tablebases:**
  - *Endgame resolution:* Automatically queries `http://tablebase.lichess.ovh/standard` when 7 or fewer pieces remain on the board, offering mathematically perfect play without engine calculation.

### 3.3 Learning Modules
- **Opening Courses:** Organized in discrete databases (`src/data/openings/*.js`). Each course maps FENs, move sequences, and instructions for interactive learning. 
- **Puzzles:** Provides tactical scenarios with logic dynamically checking piece orientations and calculating success.

## 4. UI/UX Design System
- **Glass-morphism:** Heavy use of transparent overlays, `backdrop-filter: blur`, and subtle borders (`rgba(255,255,255,0.1)`) to create a premium, deep-dark aesthetic (#121314 base).
- **Responsiveness:** Fluid grid layouts and CSS clamp functions for universally scaled typography.
