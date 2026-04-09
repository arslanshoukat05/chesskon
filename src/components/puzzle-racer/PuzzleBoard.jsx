import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import {
  SHARED_CHESSBOARD_PROPS,
  buildCustomPieces,
  getBoardColors,
  getSavedBoardTheme,
  getSavedTheme,
} from '../../utils/pieceThemes.jsx';
import { playIncorrectSound, playMoveSound, playNotifySound } from '../../utils/audio';

const normalizePuzzleMoves = (moves) => {
  if (Array.isArray(moves)) {
    return moves.map((move) => String(move).trim()).filter(Boolean);
  }

  if (typeof moves === 'string') {
    return moves.split(',').map((move) => move.trim()).filter(Boolean);
  }

  return [];
};

const moveMatchesExpected = (move, expectedMove) => {
  if (!move || !expectedMove) {
    return false;
  }

  const normalizedExpectedMove = expectedMove.toLowerCase();
  const actualMove = `${move.from}${move.to}${move.promotion ?? ''}`.toLowerCase();
  return actualMove === normalizedExpectedMove;
};

// ── Style constants for legal move indicators ──
const LEGAL_MOVE_DOT_STYLE = {
  background: 'radial-gradient(circle, rgba(0,0,0,.15) 25%, transparent 25%)',
  borderRadius: '50%',
};

const LEGAL_CAPTURE_DOT_STYLE = {
  background: 'radial-gradient(circle, rgba(0,0,0,.3) 85%, transparent 85%)',
  borderRadius: '50%',
};

const CHECK_SQUARE_STYLE = {
  background: 'radial-gradient(circle, rgba(255,0,0,.5) 25%, transparent 100%)',
};

// ── Utility: find the square of the king whose turn it is ──
const findCheckSquare = (game) => {
  if (!game.inCheck()) {
    return null;
  }

  const turnColor = game.turn();
  const board = game.board();

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (piece && piece.type === 'k' && piece.color === turnColor) {
        const file = String.fromCharCode(97 + col); // a-h
        const rank = String(8 - row);                // 8-1
        return `${file}${rank}`;
      }
    }
  }

  return null;
};

const PuzzleBoard = ({
  currentPuzzle = null,
  currentPuzzleNumber = 0,
  hintSquare = '',
  isBoardLocked = false,
  lockMessage = '',
  onPuzzleSolved,
  onWrongMove,
  puzzleCount = 0,
}) => {

  const gameRef = useRef(new Chess());
  const boardWrapRef = useRef(null);
  const boardSizeRef = useRef(520);
  const stepIndexRef = useRef(0);
  const solutionMovesRef = useRef([]);
  const solvedGuardRef = useRef(false);
  const scheduledTasksRef = useRef(new Set());
  const puzzleIdRef = useRef(null);
  const onWrongMoveRef = useRef(onWrongMove);

  const [status, setStatus] = useState('loading');
  const [statusMessage, setStatusMessage] = useState('Preparing the next puzzle...');
  const [fen, setFen] = useState(null);
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [boardSize, setBoardSize] = useState(520);
  const [optionSquares, setOptionSquares] = useState({});
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [checkSquare, setCheckSquare] = useState(null);
  const [pieceTheme] = useState(getSavedTheme);
  const [boardTheme] = useState(getSavedBoardTheme);

  // Keep onWrongMove ref always fresh — avoids stale closure issues with queueTask
  useEffect(() => {
    onWrongMoveRef.current = onWrongMove;
  }, [onWrongMove]);

  const customPieces = useMemo(() => buildCustomPieces(pieceTheme), [pieceTheme]);
  const boardColors = useMemo(() => getBoardColors(boardTheme), [boardTheme]);

  // ── Merged square styles: option dots + hint highlight + check highlight ──
  const boardSquareStyles = useMemo(() => {
    const styles = { ...optionSquares };

    if (hintSquare) {
      styles[hintSquare] = {
        ...(styles[hintSquare] ?? {}),
        boxShadow: 'inset 0 0 0 4px rgba(250, 204, 21, 0.95), 0 0 24px rgba(250, 204, 21, 0.28)',
      };
    }

    if (checkSquare) {
      styles[checkSquare] = {
        ...(styles[checkSquare] ?? {}),
        ...CHECK_SQUARE_STYLE,
      };
    }

    return styles;
  }, [checkSquare, hintSquare, optionSquares]);

  const clearScheduledTasks = useCallback(() => {
    scheduledTasksRef.current.forEach((taskId) => window.clearTimeout(taskId));
    scheduledTasksRef.current.clear();
  }, []);

  const queueTask = useCallback((callback, delay) => {
    const taskId = window.setTimeout(() => {
      scheduledTasksRef.current.delete(taskId);
      callback();
    }, delay);

    scheduledTasksRef.current.add(taskId);
    return taskId;
  }, []);

  // ── Recompute check square from current game state ──
  const updateCheckSquare = useCallback(() => {
    setCheckSquare(findCheckSquare(gameRef.current));
  }, []);

  // ── Core puzzle loader ──
  // Runs every time currentPuzzle changes (including after wrong-move auto-skips).
  // MUST hard-reset ALL internal sequence state to prevent stale refs from the old puzzle.
  useEffect(() => {
    // 1. Immediately kill any pending auto-reply / wrong-move tasks from the previous puzzle
    clearScheduledTasks();

    // 2. Hard-reset ALL sequence-tracking state
    stepIndexRef.current = 0;
    solutionMovesRef.current = [];
    solvedGuardRef.current = false;
    setOptionSquares({});
    setSelectedSquare(null);
    setCheckSquare(null);

    const puzzle = currentPuzzle;
    const nextMoves = normalizePuzzleMoves(puzzle?.moves);

    console.log('[PuzzleBoard] Loading puzzle', {
      puzzleId: puzzle?.id ?? null,
      previousPuzzleId: puzzleIdRef.current,
      rating: puzzle?.rating ?? null,
      moveCount: nextMoves.length,
    });

    puzzleIdRef.current = puzzle?.id ?? null;

    // 3. Guard: if no valid puzzle, show loading state with NO board position
    if (!puzzle?.fen || !nextMoves.length) {
      solutionMovesRef.current = [];
      gameRef.current = new Chess();
      setFen(null);
      setBoardOrientation('white');
      setStatus('loading');
      setStatusMessage('Waiting for the next shared puzzle...');
      return;
    }

    // 4. Load the puzzle FEN into a fresh chess.js instance
    try {
      const nextGame = new Chess(puzzle.fen);
      gameRef.current = nextGame;
      solutionMovesRef.current = nextMoves;
      setFen(nextGame.fen());
      setBoardOrientation(nextGame.turn() === 'w' ? 'white' : 'black');
      setCheckSquare(findCheckSquare(nextGame));
      setStatus('ready');
      setStatusMessage('Find the move and keep the car flying.');
      console.log('[PuzzleBoard] Puzzle ready', {
        puzzleId: puzzle.id,
        fen: nextGame.fen(),
        turn: nextGame.turn(),
        solutionLength: nextMoves.length,
      });
    } catch (error) {
      console.error('[PuzzleBoard] Failed to load puzzle', error);
      gameRef.current = new Chess();
      setFen(null);
      setStatus('error');
      setStatusMessage('This puzzle position could not be loaded.');
    }
  }, [currentPuzzle, clearScheduledTasks]);

  // ── Board sizing ──
  useEffect(() => {
    const boardElement = boardWrapRef.current;

    if (!boardElement) {
      return undefined;
    }

    const updateSize = () => {
      const boardRect = boardElement.getBoundingClientRect();
      const nextSize = Math.max(280, Math.floor(Math.min(boardRect.width, boardRect.height || boardRect.width)));

      if (nextSize && nextSize !== boardSizeRef.current) {
        boardSizeRef.current = nextSize;
        setBoardSize(nextSize);
      }
    };

    updateSize();

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
        updateSize();
      })
      : null;

    resizeObserver?.observe(boardElement);
    window.addEventListener('resize', updateSize);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => () => {
    clearScheduledTasks();
  }, [clearScheduledTasks]);

  useEffect(() => {
    console.log('[PuzzleBoard] State changed', {
      puzzleId: currentPuzzle?.id ?? null,
      status,
      boardSize,
      currentPuzzleNumber,
      puzzleCount,
      hintSquare,
      isBoardLocked,
    });
  }, [boardSize, currentPuzzle?.id, currentPuzzleNumber, hintSquare, isBoardLocked, puzzleCount, status]);

  // ── Legal move indicators ──
  const showLegalMoves = useCallback((sourceSquare) => {
    if (status !== 'ready' || isBoardLocked) {
      setOptionSquares({});
      setSelectedSquare(null);
      return;
    }

    const game = gameRef.current;
    const piece = game.get(sourceSquare);

    // Only show moves for the side to move
    if (!piece || piece.color !== game.turn()) {
      setOptionSquares({});
      setSelectedSquare(null);
      return;
    }

    const moves = game.moves({ square: sourceSquare, verbose: true });

    if (!moves.length) {
      setOptionSquares({});
      setSelectedSquare(null);
      return;
    }

    const nextOptionSquares = {};
    moves.forEach((move) => {
      const targetPiece = game.get(move.to);
      const isCapture = targetPiece && targetPiece.color !== piece.color;
      nextOptionSquares[move.to] = isCapture ? LEGAL_CAPTURE_DOT_STYLE : LEGAL_MOVE_DOT_STYLE;
    });

    // Highlight the source square
    nextOptionSquares[sourceSquare] = {
      backgroundColor: 'rgba(255, 255, 0, 0.4)',
    };

    setOptionSquares(nextOptionSquares);
    setSelectedSquare(sourceSquare);
  }, [isBoardLocked, status]);

  const clearInteractionState = useCallback(() => {
    setOptionSquares({});
    setSelectedSquare(null);
  }, []);

  // ── Process a move (shared by drag-drop and click-to-move) ──
  const processMove = useCallback((sourceSquare, targetSquare) => {
    clearInteractionState();

    if (status !== 'ready' || isBoardLocked) {
      return false;
    }

    console.log('[PuzzleBoard] Move attempt', {
      puzzleId: currentPuzzle?.id ?? null,
      sourceSquare,
      targetSquare,
      stepIndex: stepIndexRef.current,
      fen: gameRef.current.fen(),
    });

    try {
      const nextGame = new Chess(gameRef.current.fen());
      const move = nextGame.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: 'q',
      });

      // ── Illegal move: snap back silently, let the player retry ──
      if (!move) {
        console.log('[PuzzleBoard] Illegal move — snap back', { sourceSquare, targetSquare });
        playIncorrectSound();
        return false;
      }

      const expectedMove = solutionMovesRef.current[stepIndexRef.current];

      // ── Wrong solution: one-strike skip ──
      if (!moveMatchesExpected(move, expectedMove)) {
        console.log('[PuzzleBoard] Incorrect puzzle move (one-strike skip)', {
          actualMove: `${move.from}${move.to}${move.promotion ?? ''}`,
          expectedMove,
          stepIndex: stepIndexRef.current,
          puzzleId: puzzleIdRef.current,
        });

        // Lock the board IMMEDIATELY to prevent double-interaction during the skip delay
        setStatus('loading');
        setStatusMessage('Wrong move — skipping to next puzzle...');
        playIncorrectSound();

        // Fire onWrongMove via ref to guarantee we have the latest callback,
        // regardless of useCallback closure timing
        queueTask(() => {
          onWrongMoveRef.current?.();
        }, 200);
        return false;
      }

      // ── Correct move ──
      gameRef.current = nextGame;
      setFen(nextGame.fen());
      playMoveSound(nextGame, move);
      updateCheckSquare();
      console.log('[PuzzleBoard] Correct puzzle move', {
        san: move.san,
        nextFen: nextGame.fen(),
      });

      const nextStep = stepIndexRef.current + 1;

      if (nextStep >= solutionMovesRef.current.length) {
        setStatus('solved');
        setStatusMessage(`Solved with ${move.san}. Loading the next puzzle...`);
        playNotifySound();

        if (!solvedGuardRef.current) {
          solvedGuardRef.current = true;
          queueTask(() => {
            onPuzzleSolved?.({
              moveSan: move.san,
              puzzleId: currentPuzzle?.id ?? null,
              rating: currentPuzzle?.rating ?? null,
            });
          }, 180);
        }

        return true;
      }

      stepIndexRef.current = nextStep;
      const replyMove = solutionMovesRef.current[nextStep];
      setStatus('loading');
      setStatusMessage('Correct. Playing the reply...');

      // Capture the current puzzle ID so the auto-reply can bail if the puzzle changed
      const activePuzzleId = puzzleIdRef.current;

      queueTask(() => {
        // Guard: if the puzzle changed while this task was queued, abort
        if (puzzleIdRef.current !== activePuzzleId) {
          console.log('[PuzzleBoard] Auto-reply aborted — puzzle changed', {
            expectedPuzzleId: activePuzzleId,
            currentPuzzleId: puzzleIdRef.current,
          });
          return;
        }

        try {
          const replyGame = new Chess(gameRef.current.fen());
          const autoReply = replyGame.move({
            from: replyMove.slice(0, 2),
            to: replyMove.slice(2, 4),
            promotion: replyMove.slice(4, 5) || 'q',
          });

          if (!autoReply) {
            throw new Error(`Could not play reply move ${replyMove}`);
          }

          gameRef.current = replyGame;
          setFen(replyGame.fen());
          stepIndexRef.current = nextStep + 1;
          playMoveSound(replyGame, autoReply);
          setCheckSquare(findCheckSquare(replyGame));
          console.log('[PuzzleBoard] Auto reply played', {
            replyMove,
            san: autoReply.san,
          });

          // If the auto-reply was the final move, the puzzle is complete
          if (stepIndexRef.current >= solutionMovesRef.current.length) {
            setStatus('solved');
            setStatusMessage('Solved! Loading the next puzzle...');
            playNotifySound();

            if (!solvedGuardRef.current) {
              solvedGuardRef.current = true;
              queueTask(() => {
                onPuzzleSolved?.({
                  moveSan: autoReply.san,
                  puzzleId: currentPuzzle?.id ?? null,
                  rating: currentPuzzle?.rating ?? null,
                });
              }, 180);
            }
            return;
          }

          setStatus('ready');
          setStatusMessage('Your turn again.');
        } catch (error) {
          // Auto-reply failed (bad puzzle data) — recover to 'ready' so board isn't frozen
          console.error('[PuzzleBoard] Auto-reply failed, recovering', error);
          setStatus('ready');
          setStatusMessage('Your turn — the auto-reply could not be played.');
          playIncorrectSound();
        }
      }, 260);

      return true;
    } catch (error) {
      // Unexpected error (e.g. malformed FEN) — just snap back, never freeze the board
      console.error('[PuzzleBoard] Unexpected move error, recovering', error);
      playIncorrectSound();
      return false;
    }
  }, [
    clearInteractionState,
    currentPuzzle?.id,
    currentPuzzle?.rating,
    isBoardLocked,
    onPuzzleSolved,
    queueTask,
    status,
    updateCheckSquare,
  ]);

  // ── Drag-and-drop handler ──
  const handlePieceDrop = useCallback((sourceSquare, targetSquare) => {
    return processMove(sourceSquare, targetSquare);
  }, [processMove]);

  // ── Click-to-move handler ──
  const handleSquareClick = useCallback((square) => {
    if (status !== 'ready' || isBoardLocked) {
      clearInteractionState();
      return;
    }

    const game = gameRef.current;
    const piece = game.get(square);

    // If a piece is already selected and the player clicks a valid target square
    if (selectedSquare) {
      // Clicking the same square deselects
      if (square === selectedSquare) {
        clearInteractionState();
        return;
      }

      // Try to execute the move from selectedSquare → clicked square
      const moved = processMove(selectedSquare, square);

      if (moved) {
        // Move was accepted (correct or solved)
        return;
      }

      // Move failed (illegal or wrong) — if the clicked square has a friendly piece,
      // select that piece instead
      if (piece && piece.color === game.turn()) {
        showLegalMoves(square);
        return;
      }

      // Otherwise just clear
      clearInteractionState();
      return;
    }

    // No piece selected yet — select if it's the side to move
    if (piece && piece.color === game.turn()) {
      showLegalMoves(square);
    } else {
      clearInteractionState();
    }
  }, [clearInteractionState, isBoardLocked, processMove, selectedSquare, showLegalMoves, status]);

  const showOverlay = isBoardLocked || status !== 'ready';
  const overlayMessage = isBoardLocked
    ? lockMessage || 'Your board is locked for this race.'
    : statusMessage;

  // If no valid FEN is loaded, show a loading placeholder instead of the default start position
  const hasBoardPosition = fen !== null;

  return (
    <div className="flex w-full items-center justify-center">
      <div className="flex w-full flex-col items-center">
        <div
          className="mb-4 flex w-full max-w-[80vh] items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-500"
        >
          <span>
            Puzzle {currentPuzzleNumber || 0}
            {puzzleCount ? ` / ${puzzleCount}` : ''}
          </span>
          <span className="truncate text-right">
            {isBoardLocked ? 'Locked' : status === 'ready' ? 'Move now' : statusMessage}
          </span>
        </div>

        <div className="mx-auto w-full max-w-[80vh] flex-shrink-0">
          <div
            ref={boardWrapRef}
            className="analysis-board-shell app-board-shell relative mx-auto aspect-square w-full flex-shrink-0"
          >
            {showOverlay && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/[0.55]">
                <div className="flex flex-col items-center gap-3 text-center">
                  {isBoardLocked ? (
                    <XCircle className="h-10 w-10 text-zinc-300" />
                  ) : status === 'solved' ? (
                    <CheckCircle2 className="h-10 w-10 text-emerald-300" />
                  ) : status === 'error' ? (
                    <XCircle className="h-10 w-10 text-red-300" />
                  ) : (
                    <LoaderCircle className="h-10 w-10 animate-spin text-white/80" />
                  )}
                  <p className="max-w-xs text-sm font-semibold text-white">{overlayMessage}</p>
                </div>
              </div>
            )}

            <div className="absolute inset-0 overflow-hidden">
              {hasBoardPosition ? (
                <Chessboard
                  id="PuzzleRacerBoard"
                  position={fen}
                  boardWidth={boardSize || 520}
                  boardOrientation={boardOrientation}
                  arePiecesDraggable={status === 'ready' && !isBoardLocked}
                  onPieceDragBegin={(piece, sourceSquare) => {
                    showLegalMoves(sourceSquare);
                  }}
                  onPieceDragEnd={() => {
                    clearInteractionState();
                  }}
                  onPieceDrop={handlePieceDrop}
                  onSquareClick={handleSquareClick}
                  {...SHARED_CHESSBOARD_PROPS}
                  customDarkSquareStyle={{ backgroundColor: boardColors.dark }}
                  customLightSquareStyle={{ backgroundColor: boardColors.light }}
                  customPieces={customPieces}
                  customSquareStyles={boardSquareStyles}
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ backgroundColor: boardColors.dark }}
                >
                  <LoaderCircle className="h-10 w-10 animate-spin text-white/40" />
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="mt-4 w-full max-w-[80vh] text-sm text-zinc-400">
          {overlayMessage}
        </p>
      </div>
    </div>
  );
};

export default PuzzleBoard;
