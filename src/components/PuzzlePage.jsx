import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import SEO from './SEO';
import { Chess } from 'chess.js';
import { playIncorrectSound, playMoveSound, playNotifySound } from '../utils/audio';
import { Chessboard } from 'react-chessboard';
import { useLocation } from 'react-router-dom';
import { Puzzle, Lightbulb, RefreshCw, CheckCircle2, XCircle, SkipForward } from 'lucide-react';
import {
    buildPuzzleMoveRequest,
    fetchDailyPuzzle,
    fetchRandomPuzzle,
    getHintMove,
    isExpectedPuzzleMove,
    uciToMove
} from '../utils/puzzleLogic';
import {
    readPuzzleEloFromSearch,
} from '../utils/puzzleSession';
import { usePuzzlePracticeSession } from '../hooks/usePuzzlePracticeSession';
import Sidebar from './Sidebar';
import {
    SHARED_CHESSBOARD_PROPS,
    getSavedTheme,
    buildCustomPieces,
    getSavedBoardTheme,
    getBoardColors
} from '../utils/pieceThemes.jsx';

const PuzzlePage = () => {
    const location = useLocation();
    const seoTitle = location.pathname === '/practice' ? 'Chess Puzzle Practice' : 'Daily Chess Puzzle';
    const seoDescription = location.pathname === '/practice'
        ? 'Practice free chess puzzles on Chesskon with unlimited attempts, fast board interaction, and tactical training.'
        : 'Solve the daily chess puzzle on Chesskon and sharpen your tactical vision with real positions and instant feedback.';
    const [puzzleData, setPuzzleData] = useState(null);
    const [status, setStatus] = useState('loading'); // loading, ready, playing, solved, failed
    const [errorMessage, setErrorMessage] = useState('');
    
    // Set initial mode based on route
    const [mode, setMode] = useState(() => {
        if (location.pathname === '/practice') return 'practice';
        return 'daily';
    });
    
    const [fen, setFen] = useState('start');
    const [stepIndex, setStepIndex] = useState(0);
    const [hintUsed, setHintUsed] = useState(false);
    const [boardLocked, setBoardLocked] = useState(true);
    
    // Board Interaction State
    const [optionSquares, setOptionSquares] = useState({});
    const [hintArrows, setHintArrows] = useState([]);
    const [moveFrom, setMoveFrom] = useState('');
    
    // Board sizing logic
    const [boardSize, setBoardSize] = useState(400);
    const boardSizeRef = useRef(boardSize);

    // Styling
    const [pieceTheme] = useState(getSavedTheme);
    const customPieces = useMemo(() => buildCustomPieces(pieceTheme), [pieceTheme]);
    const [boardTheme] = useState(getSavedBoardTheme);
    const boardColors = useMemo(() => getBoardColors(boardTheme), [boardTheme]);
    const { session: practiceSession, setPlayerElo, applyOutcome } = usePuzzlePracticeSession();
    const [eloDraft, setEloDraft] = useState(() => String(practiceSession.playerElo));

    const game = useRef(new Chess());
    const loadRequestRef = useRef(0);
    const preloadRequestRef = useRef(0);
    const preloadedPracticePuzzleRef = useRef(null);
    const scheduledTasksRef = useRef(new Set());
    const statusRef = useRef(status);
    const modeRef = useRef(mode);
    const stepIndexRef = useRef(stepIndex);
    const inputLockedRef = useRef(true);
    const practiceSessionRef = useRef(practiceSession);
    const currentAttemptRef = useRef({
        puzzleId: null,
        mode: 'daily',
        outcome: 'pending',
        hintUsed: false,
        rating: null
    });

    const clearScheduledTasks = useCallback(() => {
        scheduledTasksRef.current.forEach((timerId) => window.clearTimeout(timerId));
        scheduledTasksRef.current.clear();
    }, []);

    const updateBoardLock = useCallback((nextLocked) => {
        inputLockedRef.current = nextLocked;
        setBoardLocked(nextLocked);
    }, []);

    const scheduleTask = useCallback((callback, delay) => {
        const timerId = window.setTimeout(() => {
            scheduledTasksRef.current.delete(timerId);
            callback();
        }, delay);

        scheduledTasksRef.current.add(timerId);
        return timerId;
    }, []);

    const resetBoardInteractionState = useCallback(() => {
        setOptionSquares({});
        setHintArrows([]);
        setMoveFrom('');
    }, []);

    const clearPreloadedPracticePuzzle = useCallback(() => {
        preloadRequestRef.current += 1;
        preloadedPracticePuzzleRef.current = null;
    }, []);

    const preloadPracticePuzzle = useCallback(async (excludedIds = []) => {
        const preloadId = preloadRequestRef.current + 1;
        preloadRequestRef.current = preloadId;

        try {
            const nextPuzzle = await fetchRandomPuzzle({
                targetRating: practiceSessionRef.current.playerElo,
                excludedIds
            });

            if (preloadId !== preloadRequestRef.current) return;
            preloadedPracticePuzzleRef.current = nextPuzzle;
        } catch {
            if (preloadId !== preloadRequestRef.current) return;
            preloadedPracticePuzzleRef.current = null;
        }
    }, []);

    const finalizePracticeOutcome = useCallback((outcome, rating) => {
        const currentAttempt = currentAttemptRef.current;
        if (currentAttempt.mode !== 'practice' || currentAttempt.outcome !== 'pending') {
            return practiceSessionRef.current;
        }

        currentAttempt.outcome = outcome;
        practiceSessionRef.current = applyOutcome({
            outcome,
            puzzleRating: rating ?? currentAttempt.rating,
            puzzleId: currentAttempt.puzzleId
        });

        return practiceSessionRef.current;
    }, [applyOutcome]);

    useEffect(() => {
        const updateSize = () => {
            const vh = window.innerHeight;
            const vw = window.innerWidth;
            const sidePanelW = vw >= 768 ? 380 : 0;
            const leftSidebarW = vw >= 1536 ? 288 : vw >= 1280 ? 264 : 0;
            const availableW = vw - sidePanelW - leftSidebarW - 40;
            const availableH = vh - 60;
            const nextSize = Math.max(300, Math.floor(Math.min(availableW, availableH) * 0.95));
            if (nextSize && nextSize !== boardSizeRef.current) {
                boardSizeRef.current = nextSize;
                setBoardSize(nextSize);
            }
        };
        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    useEffect(() => {
        statusRef.current = status;
    }, [status]);

    useEffect(() => {
        modeRef.current = mode;
    }, [mode]);

    useEffect(() => {
        stepIndexRef.current = stepIndex;
    }, [stepIndex]);

    useEffect(() => {
        practiceSessionRef.current = practiceSession;
    }, [practiceSession]);

    useEffect(() => {
        setEloDraft(String(practiceSession.playerElo));
    }, [practiceSession.playerElo]);

    useEffect(() => () => {
        loadRequestRef.current += 1;
        clearScheduledTasks();
        clearPreloadedPracticePuzzle();
    }, [clearPreloadedPracticePuzzle, clearScheduledTasks]);

    const loadPuzzle = useCallback(async (forcedMode = null, options = {}) => {
        const currentMode = forcedMode || modeRef.current;
        const excludedIds = Array.isArray(options.excludedIds) ? options.excludedIds : [];
        const blockedIds = new Set(excludedIds.filter(Boolean));
        const preloadedPracticePuzzle =
            currentMode === 'practice' &&
            preloadedPracticePuzzleRef.current &&
            !blockedIds.has(preloadedPracticePuzzleRef.current.id)
                ? preloadedPracticePuzzleRef.current
                : null;
        const loadId = loadRequestRef.current + 1;
        loadRequestRef.current = loadId;

        clearScheduledTasks();
        updateBoardLock(true);
        resetBoardInteractionState();
        setErrorMessage('');
        setHintUsed(false);
        setStepIndex(0);
        stepIndexRef.current = 0;
        currentAttemptRef.current = {
            puzzleId: null,
            mode: currentMode,
            outcome: 'pending',
            hintUsed: false,
            rating: null
        };

        if (currentMode !== 'practice' || !preloadedPracticePuzzle) {
            setStatus('loading');
        }

        try {
            const data =
                currentMode === 'daily'
                    ? await fetchDailyPuzzle()
                    : preloadedPracticePuzzle ?? await fetchRandomPuzzle({
                        targetRating: practiceSessionRef.current.playerElo,
                        excludedIds
                    });

            if (loadId !== loadRequestRef.current) return;

            if (currentMode === 'practice') {
                preloadedPracticePuzzleRef.current = null;
                preloadPracticePuzzle([data.id, ...excludedIds]);
            } else {
                clearPreloadedPracticePuzzle();
            }

            setPuzzleData(data);
            currentAttemptRef.current = {
                puzzleId: data.id,
                mode: currentMode,
                outcome: 'pending',
                hintUsed: false,
                rating: data.rating
            };

            if (currentMode === 'daily' && data.shouldAnimateIntro) {
                game.current.load(data.beforeFen);
                setFen(data.beforeFen);

                scheduleTask(() => {
                    if (loadId !== loadRequestRef.current) return;

                    try {
                        const introMove = game.current.move(uciToMove(data.introMoveUci));
                        if (introMove) {
                            playMoveSound(game.current, introMove);
                            setFen(game.current.fen());
                        }
                    } catch {
                        setStatus('failed');
                        setErrorMessage('Failed to prepare the puzzle. Please try again later.');
                        updateBoardLock(true);
                        return;
                    }

                    updateBoardLock(false);
                    setStatus('playing');
                }, 800);
            } else {
                game.current.load(data.startFen);
                setFen(data.startFen);
                updateBoardLock(false);
                setStatus('playing');
            }
        } catch {
            if (loadId !== loadRequestRef.current) return;

            setStatus('failed');
            setErrorMessage('Failed to load puzzle. Please try again later.');
            updateBoardLock(true);
        }
    }, [clearPreloadedPracticePuzzle, clearScheduledTasks, preloadPracticePuzzle, resetBoardInteractionState, scheduleTask, updateBoardLock]);

    useEffect(() => {
        const requestedElo = readPuzzleEloFromSearch(location.search);
        if (requestedElo === null) return;

        practiceSessionRef.current = setPlayerElo(requestedElo);
        setEloDraft(String(requestedElo));
        clearPreloadedPracticePuzzle();

        if (location.pathname === '/practice') {
            preloadPracticePuzzle(currentAttemptRef.current.puzzleId ? [currentAttemptRef.current.puzzleId] : []);
        }
    }, [clearPreloadedPracticePuzzle, location.pathname, location.search, preloadPracticePuzzle, setPlayerElo]);

    // Synchronize mode with route changes
    useEffect(() => {
        if (location.pathname === '/practice') setMode('practice');
        else setMode('daily');
    }, [location.pathname]);

    // Reload puzzle when mode changes
    useEffect(() => {
        loadPuzzle(mode);
    }, [mode, loadPuzzle]);

    const applyEloInput = useCallback(() => {
        const nextSession = setPlayerElo(eloDraft);
        practiceSessionRef.current = nextSession;
        setEloDraft(String(nextSession.playerElo));
        clearPreloadedPracticePuzzle();
        preloadPracticePuzzle(currentAttemptRef.current.puzzleId ? [currentAttemptRef.current.puzzleId] : []);
    }, [clearPreloadedPracticePuzzle, eloDraft, preloadPracticePuzzle, setPlayerElo]);

    const handlePieceDrop = useCallback((sourceSquare, targetSquare) => {
        if (!puzzleData || inputLockedRef.current) return false;
        if (statusRef.current !== 'playing' && statusRef.current !== 'failed_move') return false;

        const currentStep = stepIndexRef.current;
        const expectedMove = puzzleData.solution[currentStep];
        if (!expectedMove) return false;

        const moveRequest = buildPuzzleMoveRequest({
            game: game.current,
            sourceSquare,
            targetSquare,
            expectedMove
        });

        if (!moveRequest) return false;

        let moveObj;
        try {
            moveObj = game.current.move(moveRequest);
        } catch {
            return false;
        }

        if (!moveObj) return false;

        if (!isExpectedPuzzleMove(moveObj, expectedMove)) {
            playIncorrectSound();
            game.current.undo();
            setFen(game.current.fen());
            setStatus('failed_move');
            resetBoardInteractionState();

            if (modeRef.current === 'practice') {
                finalizePracticeOutcome('failed', puzzleData.rating);
            }

            return false;
        }

        playMoveSound(game.current, moveObj);
        setFen(game.current.fen());
        setStatus('playing');
        resetBoardInteractionState();

        const nextStep = currentStep + 1;
        stepIndexRef.current = nextStep;
        setStepIndex(nextStep);

        if (nextStep >= puzzleData.solution.length) {
            updateBoardLock(true);

            scheduleTask(() => {
                playNotifySound();
                setStatus('solved');

                if (modeRef.current === 'practice') {
                    finalizePracticeOutcome('solved', puzzleData.rating);
                    scheduleTask(() => {
                        loadPuzzle('practice', {
                            excludedIds: currentAttemptRef.current.puzzleId ? [currentAttemptRef.current.puzzleId] : []
                        });
                    }, 950);
                }
            }, 300);

            return true;
        }

        updateBoardLock(true);

        scheduleTask(() => {
            const replyMove = puzzleData.solution[nextStep];

            try {
                const replyObj = game.current.move(uciToMove(replyMove));
                if (!replyObj) {
                    throw new Error('Missing reply move.');
                }

                playMoveSound(game.current, replyObj);
                setFen(game.current.fen());
                stepIndexRef.current = nextStep + 1;
                setStepIndex(nextStep + 1);
                updateBoardLock(false);
            } catch {
                setStatus('failed');
                setErrorMessage('Failed to advance the puzzle. Please load another one.');
                updateBoardLock(true);
            }
        }, 600);

        return true;
    }, [finalizePracticeOutcome, loadPuzzle, puzzleData, resetBoardInteractionState, scheduleTask, updateBoardLock]);

    const handleHint = useCallback(() => {
        if (!puzzleData || inputLockedRef.current) return;
        if (statusRef.current !== 'playing' && statusRef.current !== 'failed_move') return;

        const hintMove = getHintMove(
            puzzleData.solution,
            stepIndexRef.current,
            currentAttemptRef.current.hintUsed
        );

        if (!hintMove) return;

        currentAttemptRef.current.hintUsed = true;
        setHintUsed(true);
        setHintArrows([[hintMove.from, hintMove.to, 'rgba(255, 255, 0, 0.6)']]);
        scheduleTask(() => setHintArrows([]), 2500);
    }, [puzzleData, scheduleTask]);

    const handleSkipPuzzle = useCallback(() => {
        const currentPuzzleId = currentAttemptRef.current.puzzleId;
        finalizePracticeOutcome('skipped', currentAttemptRef.current.rating);

        loadPuzzle('practice', {
            excludedIds: currentPuzzleId ? [currentPuzzleId] : []
        });
    }, [finalizePracticeOutcome, loadPuzzle]);

    function getMoveOptions(square) {
        if (inputLockedRef.current) return;
        if (statusRef.current !== 'playing' && statusRef.current !== 'failed_move') return;
        
        const moves = game.current.moves({
            square,
            verbose: true
        });
        
        if (moves.length === 0) {
            setOptionSquares({});
            return;
        }

        const newSquares = {};
        moves.map((move) => {
            newSquares[move.to] = {
                background:
                    game.current.get(move.to) && game.current.get(move.to).color !== game.current.get(square).color
                        ? 'radial-gradient(circle, rgba(0,0,0,.3) 85%, transparent 85%)'
                        : 'radial-gradient(circle, rgba(0,0,0,.2) 25%, transparent 25%)',
                borderRadius: '50%'
            };
            return move;
        });

        // Add a highlight to the selected piece
        newSquares[square] = {
            backgroundColor: 'rgba(255, 255, 0, 0.4)'
        };
        setOptionSquares(newSquares);
    }

    function onSquareClick(square) {
        if (inputLockedRef.current) return;
        if (statusRef.current !== 'playing' && statusRef.current !== 'failed_move') return;

        if (moveFrom && optionSquares[square]) {
            const success = handlePieceDrop(moveFrom, square);
            if (success) {
                setMoveFrom('');
                setOptionSquares({});
                return;
            }
        }

        const piece = game.current.get(square);
        if (piece && piece.color === game.current.turn()) {
            setMoveFrom(square);
            getMoveOptions(square);
        } else {
            setMoveFrom('');
            setOptionSquares({});
        }
    }

    return (
        <div className="training-root flex flex-col md:flex-row h-screen text-white overflow-hidden" onContextMenu={e => e.preventDefault()}>
            <SEO title={seoTitle} description={seoDescription} />
            {/* ── LEFT SIDEBAR ── */}
            <Sidebar />

            {/* ── BOARD AREA ── */}
            <div className="flex-1 w-full min-h-0 flex items-center justify-center p-4 md:p-6">
                <div className="app-board-shell w-full max-w-fit">
                    <div style={{ width: `${boardSize}px`, height: `${boardSize}px` }} className="relative overflow-hidden">
                    {status === 'loading' && (
                        <div className="absolute inset-0 z-20 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center">
                            <RefreshCw className="w-8 h-8 text-white animate-spin mb-4" />
                            <p className="text-white font-semibold tracking-wide">Loading Puzzle...</p>
                        </div>
                    )}
                    {status !== 'loading' && puzzleData ? (
                        <Chessboard 
                            id="PuzzleBoard" 
                            position={fen} 
                            {...SHARED_CHESSBOARD_PROPS}
                            onPieceDrop={(source, target) => {
                                 setOptionSquares({});
                                 setMoveFrom('');
                                 return handlePieceDrop(source, target);
                            }}
                            onPieceDragBegin={(piece, sourceSquare) => {
                                 if (boardLocked) return;
                                 setMoveFrom(sourceSquare);
                                 getMoveOptions(sourceSquare);
                            }}
                            onPieceDragEnd={() => setOptionSquares({})}
                            onSquareClick={onSquareClick}
                            boardOrientation={puzzleData.playerColor}
                            customDarkSquareStyle={{ backgroundColor: boardColors.dark }}
                            customLightSquareStyle={{ backgroundColor: boardColors.light }}
                            customPieces={customPieces}
                            customSquareStyles={optionSquares}
                            customArrows={hintArrows}
                        />
                    ) : (
                        <div className="w-full h-full bg-[#111215]" />
                    )}
                </div>
                </div>
            </div>

            {/* ── RIGHT PANEL ── */}
            <div className="w-full md:w-[390px] training-panel flex flex-col h-full border-l border-white/5 z-20 shrink-0">
                {/* Header */}
                <div className="h-16 flex items-center justify-between px-5 border-b border-white/5 shrink-0 bg-black/10 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#6ab0ff]/15 border border-[#6ab0ff]/25 flex items-center justify-center text-[#6ab0ff]">
                            <Puzzle className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                            <span className="platform-section-label">Chesskon</span>
                            <span className="font-semibold text-white">{mode === 'practice' ? 'Puzzle Practice' : 'Daily Puzzle'}</span>
                        </div>
                    </div>
                    <span className="platform-chip text-[11px]">
                        {mode === 'practice' ? 'Rated Session' : 'Fresh Daily'}
                    </span>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 md:p-6 flex flex-col gap-5 styled-scroll">
                    {status === 'failed' ? (
                        <div className="platform-card rounded-[24px] p-6 text-center border-red-500/20 text-red-300">
                            {errorMessage}
                        </div>
                    ) : (
                        <>
                            <div className={`platform-card rounded-[28px] p-5 flex flex-col gap-3 transition-all duration-300 ${
                                status === 'solved'
                                    ? 'border-[#8B5CF6]/35 shadow-[0_18px_40px_rgba(139,92,246,0.18)]'
                                    : status === 'failed_move'
                                        ? 'border-red-500/30 shadow-[0_18px_40px_rgba(188,51,33,0.12)]'
                                        : ''
                            }`}>
                                <div className="flex items-center gap-3">
                                    {status === 'solved' ? <CheckCircle2 className="w-6 h-6 text-[#8B5CF6]" /> :
                                     status === 'failed_move' ? <XCircle className="w-6 h-6 text-red-400" /> :
                                     <Lightbulb className="w-6 h-6 text-yellow-400" />}

                                    <div className="flex flex-col">
                                        <span className="platform-section-label">Current Position</span>
                                        <h2 className="text-lg font-semibold text-white">
                                            {status === 'loading' ? 'Loading...' :
                                             status === 'solved' ? 'Puzzle Solved!' :
                                             (puzzleData?.playerColor === 'white' ? 'White to Move' : 'Black to Move')}
                                        </h2>
                                    </div>
                                </div>

                                <p className="text-sm leading-relaxed text-neutral-400">
                                    {status === 'playing' && (mode === 'practice'
                                        ? 'Find the strongest continuation. Clean solves keep the streak going.'
                                        : 'Find the best move in this featured daily position.')}
                                    {status === 'failed_move' && (mode === 'practice'
                                        ? 'That move misses the solution. You can retry, but the rated result is already recorded.'
                                        : 'That move misses the solution. Try a different continuation.')}
                                    {status === 'solved' && (mode === 'practice'
                                        ? 'Excellent. Your next practice puzzle is loading automatically.'
                                        : 'Excellent! You found the winning sequence.')}
                                </p>
                            </div>

                            {mode === 'practice' && (
                                <>
                                    <div className="platform-card-muted rounded-[24px] p-4 flex flex-col gap-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="platform-section-label">Custom Elo</span>
                                            <span className="platform-chip text-[11px]">Saved Locally</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="number"
                                                min="400"
                                                max="3200"
                                                step="1"
                                                inputMode="numeric"
                                                value={eloDraft}
                                                onChange={(event) => setEloDraft(event.target.value)}
                                                onKeyDown={(event) => {
                                                    if (event.key === 'Enter') {
                                                        event.preventDefault();
                                                        applyEloInput();
                                                    }
                                                }}
                                                className="platform-input"
                                                aria-label="Set custom puzzle Elo"
                                            />
                                            <button
                                                onClick={applyEloInput}
                                                className="platform-button px-4 rounded-2xl bg-[#6ab0ff]/20 hover:bg-[#6ab0ff]/30 text-[#9bd0ff] border border-[#6ab0ff]/20 font-semibold"
                                            >
                                                Set
                                            </button>
                                        </div>
                                        <p className="text-xs leading-relaxed text-neutral-500">
                                            Practice selection uses this rating immediately, and future puzzles preload around it.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="platform-card-muted rounded-[22px] p-4 flex flex-col gap-2">
                                            <span className="platform-section-label">Active Streak</span>
                                            <span className="text-3xl font-semibold text-white">{practiceSession.currentStreak}</span>
                                            <span className="text-xs text-neutral-500">Consecutive clean puzzle solves</span>
                                        </div>
                                        <div className="platform-card-muted rounded-[22px] p-4 flex flex-col gap-2">
                                            <span className="platform-section-label">Longest Streak</span>
                                            <span className="text-3xl font-semibold text-white">{practiceSession.longestStreak}</span>
                                            <span className="text-xs text-neutral-500">Updated when you set a new best</span>
                                        </div>
                                    </div>
                                </>
                            )}

                            {puzzleData && (
                                <div className="flex flex-col gap-3">
                                    <h3 className="platform-section-label">Puzzle Details</h3>
                                    <div className="platform-card-muted rounded-[24px] p-4 space-y-4">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-neutral-400">Rating</span>
                                            <span className="font-semibold text-white">{puzzleData.rating}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-neutral-400">Source</span>
                                            <span className="font-medium text-neutral-200">{puzzleData.source}</span>
                                        </div>
                                        <div className="flex justify-between items-start gap-4 text-sm">
                                            <span className="text-neutral-400 mt-1">Themes</span>
                                            <div className="flex flex-wrap justify-end gap-2">
                                                {puzzleData.themes.slice(0, 4).map(t => (
                                                    <span key={t} className="platform-chip text-[11px]">
                                                        {t}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="mt-auto pt-2 flex flex-col gap-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button
                                        onClick={handleHint}
                                        disabled={hintUsed || boardLocked || (status !== 'playing' && status !== 'failed_move')}
                                        className="platform-button py-3 rounded-2xl bg-[#2a2d33] hover:bg-[#343840] border border-white/10 flex justify-center items-center gap-2 font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >
                                        <Lightbulb className="w-4 h-4 text-yellow-500" />
                                        Get a Hint
                                    </button>
                                    {mode === 'daily' ? (
                                        <button
                                            onClick={() => loadPuzzle('daily')}
                                            className="platform-button py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 flex justify-center items-center gap-2 font-semibold text-sm text-neutral-200"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                            Restart
                                        </button>
                                    ) : (
                                        <button
                                            onClick={handleSkipPuzzle}
                                            className="platform-button py-3 rounded-2xl bg-[#6ab0ff]/20 hover:bg-[#6ab0ff]/30 text-[#9bd0ff] border border-[#6ab0ff]/20 flex justify-center items-center gap-2 font-semibold text-sm"
                                        >
                                            <SkipForward className="w-4 h-4 fill-current" />
                                            {status === 'solved' ? 'Next Puzzle' : 'Skip Puzzle'}
                                        </button>
                                    )}
                                </div>

                                {mode === 'practice' && (
                                    <p className="text-xs leading-relaxed text-neutral-500">
                                        Solved puzzles auto-advance after a short pause. Skipping never changes your Elo or streak.
                                    </p>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PuzzlePage;
