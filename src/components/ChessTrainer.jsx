import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Settings, Lightbulb, ChevronLeft, ChevronRight, BookOpen, Target, Flame, Hourglass, Puzzle, Swords, Home, Crown, ChevronDown, Heart, Trophy, Activity } from 'lucide-react';

import { openingsByCourse } from '../data/openingsByCourse';
import Particles from './Particles';
import { getSavedTheme, saveTheme, buildCustomPieces, PIECE_THEMES, getKnightPreviewUrl, BOARD_THEMES, getSavedBoardTheme, saveBoardTheme, getBoardColors } from '../utils/pieceThemes.jsx';

const OPENINGS_LIST = [
  { id: 'scotch', name: 'Scotch Game' },
  { id: 'italian', name: 'Italian Game' },
  { id: 'ruy-lopez', name: 'Ruy Lopez' },
  { id: 'london', name: 'London System' },
  { id: 'vienna', name: 'Vienna Gambit' },
  { id: 'vienna-counter', name: 'Vienna Counter' },
  { id: 'vienna-game', name: 'Vienna Game' },
  { id: 'fried-liver', name: 'Fried Liver Attack' },
  { id: 'kings-gambit', name: "King's Gambit" },
  { id: 'danish-gambit', name: 'Danish Gambit' },
  { id: 'sicilian', name: 'Sicilian Defense' },
  { id: 'alapin-sicilian', name: 'Alapin Sicilian' },
  { id: 'caro-kann', name: 'Caro-Kann Defense' },
  { id: 'french-gambit', name: 'French Gambit' },
  { id: 'scandinavian', name: 'Scandinavian' },
  { id: 'petrov', name: 'Petrov Defence' },
  { id: 'english', name: 'English Opening' },
  { id: 'qga', name: "Queen's Gambit Acc." },
  { id: 'qgd', name: "Queen's Gambit Dec." },
  { id: 'rousseau', name: 'Rousseau Gambit' },
  { id: 'traxler', name: 'Traxler Counter' },
  { id: 'bishops-opening', name: "Bishop's Opening" },
  { id: 'albin-countergambit', name: 'Albin Countergambit' },
  { id: 'stafford-gambit', name: 'Stafford Gambit' },
  { id: 'englund-gambit', name: 'Englund Gambit' },
  { id: 'ponziani', name: 'Ponziani Opening' },
  { id: 'alien', name: 'Alien Gambit' },
  { id: 'jobava-london', name: 'Jobava London' },
  { id: 'kings-indian', name: "King's Indian" },
];

const moveSound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3');
const captureSound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3');
const checkSound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-check.mp3');

const ChessTrainer = () => {
    const navigate = useNavigate();
    const { courseId } = useParams();
    const openings = openingsByCourse[courseId] || openingsByCourse.scotch;
    const gameRef = useRef(new Chess());
    const [fen, setFen] = useState(gameRef.current.fen());

    const [pieceTheme, setPieceTheme] = useState(getSavedTheme);
    const customPieces = React.useMemo(() => buildCustomPieces(pieceTheme), [pieceTheme]);
    const handlePieceThemeChange = (themeId) => { setPieceTheme(themeId); saveTheme(themeId); };

    const [boardTheme, setBoardTheme] = React.useState(getSavedBoardTheme);
    const boardColors = React.useMemo(() => getBoardColors(boardTheme), [boardTheme]);
    const handleBoardThemeChange = (themeId) => { setBoardTheme(themeId); saveBoardTheme(themeId); };
    
    // Line Selection State
    const [currentLineIndex, setCurrentLineIndex] = useState(0);
    const selectedLine = openings[currentLineIndex];
    const steps = selectedLine ? selectedLine.steps : [];
    const playerColor = selectedLine?.playerColor || 'w';
    const opponentColor = playerColor === 'w' ? 'b' : 'w';

    // Mode State
    const [playMode, setPlayMode] = useState('learn'); // 'learn' or 'practice'
    const [practiceQueue, setPracticeQueue] = useState([]);
    const [practiceStats, setPracticeStats] = useState({ mastered: [], needsReview: [], currentDefect: null });
    const [showReport, setShowReport] = useState(false);
    
    // Flatten steps into plies: [{move, color, instruction}]
    const plies = React.useMemo(() => {
        let p = [];
        steps.forEach(step => {
            if (playerColor === 'b') {
                p.push({ move: step.white, color: 'w' });
                if (step.black) {
                    p.push({ move: step.black, color: 'b', instruction: step.instruction });
                }
            } else {
                p.push({ move: step.white, color: 'w', instruction: step.instruction });
                if (step.black) {
                    p.push({ move: step.black, color: 'b' });
                }
            }
        });
        return p;
    }, [steps, playerColor]);

    // Ply Navigation State
    const [maxPlyReached, setMaxPlyReached] = useState(0);
    const [currentPlyIndex, setCurrentPlyIndex] = useState(0);
    
    const [feedback, setFeedback] = useState(null);
    const [isComplete, setIsComplete] = useState(false);
    const [waitingForBlack, setWaitingForBlack] = useState(false);
    const [selectedSquare, setSelectedSquare] = useState(null);
    const [optionSquares, setOptionSquares] = useState({});
    const [showHint, setShowHint] = useState(false);

    // Context Menus State
    const [isModeOpen, setIsModeOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSelectLineOpen, setIsSelectLineOpen] = useState(false);

    const modeMenuRef = useRef(null);
    const settingsMenuRef = useRef(null);
    const selectLineMenuRef = useRef(null);

    const totalPlies = plies.length;

    // Board sizing
    const [boardSize, setBoardSize] = useState(520);
    const boardSizeRef = useRef(0);
    const boardWrapRef = useRef(null);
    
    // Determine the furthest instruction reached
    const getInstruction = () => {
        if (currentPlyIndex === 0) return plies[0]?.instruction;
        // Find the most recent instruction from the plies we've seen
        for (let i = Math.min(currentPlyIndex, totalPlies - 1); i >= 0; i--) {
            if (plies[i].instruction) return plies[i].instruction;
        }
        return null;
    };
    
    const currentInstruction = getInstruction();

    // Handle clicks outside to close menus
    useEffect(() => {
        function handleClickOutside(event) {
            if (modeMenuRef.current && !modeMenuRef.current.contains(event.target)) setIsModeOpen(false);
            if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target)) setIsSettingsOpen(false);
            if (selectLineMenuRef.current && !selectLineMenuRef.current.contains(event.target)) setIsSelectLineOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    function resetTrainer() {
        gameRef.current = new Chess();
        setFen(gameRef.current.fen());
        setMaxPlyReached(0);
        setCurrentPlyIndex(0);
        setFeedback(null);
        setIsComplete(false);
        setWaitingForBlack(false);
        setSelectedSquare(null);
        setShowHint(false);
    }

    // Auto-play initial opponent moves when playing as Black
    useEffect(() => {
        if (currentPlyIndex === 0 && plies.length > 0 && plies[0].color === opponentColor) {
            setWaitingForBlack(true);
            setTimeout(() => {
                const game = gameRef.current;
                const firstPly = plies[0];
                try {
                    const move = game.move(firstPly.move);
                    if (move) {
                        if (game.inCheck()) { checkSound.currentTime = 0; checkSound.play().catch(()=>{}); }
                        else if (move.captured) { captureSound.currentTime = 0; captureSound.play().catch(()=>{}); }
                        else { moveSound.currentTime = 0; moveSound.play().catch(()=>{}); }
                    }
                } catch (e) {}
                setFen(game.fen());
                setCurrentPlyIndex(1);
                setMaxPlyReached(1);
                setWaitingForBlack(false);
            }, 500);
        }
    }, [currentPlyIndex, plies, opponentColor]);

    useEffect(() => {
        setPlayMode('learn');
        setShowReport(false);
        setPracticeQueue([]);
        setPracticeStats({ mastered: [], needsReview: [], currentDefect: null });
        setCurrentLineIndex(0);
        setIsModeOpen(false);
        setIsSettingsOpen(false);
        setIsSelectLineOpen(false);
        setTimeout(() => resetTrainer(), 0);
    }, [courseId]);

    /* ── Board sizing (fill available space like Analysis) ── */
    useEffect(() => {
        const updateSize = () => {
            const vh = window.innerHeight;
            const vw = window.innerWidth;
            const sidePanelW = vw >= 768 ? 380 : 0;
            const leftSidebarW = vw >= 768 ? 160 : 0;
            const availableW = vw - sidePanelW - leftSidebarW - 40;
            const availableH = vh - 80;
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
    
    function changeLine(idx) {
        setPlayMode('learn');
        setShowReport(false);
        setCurrentLineIndex(idx);
        setIsSelectLineOpen(false);
        setIsSettingsOpen(false);
        // Defer reset slightly to avoid state batching hiccups
        setTimeout(() => resetTrainer(), 0);
    }

    function startPracticeMode() {
        setIsModeOpen(false);
        setPlayMode('practice');
        setShowReport(false);
        setPracticeStats({ mastered: [], needsReview: [], currentDefect: null });
        
        // Shuffle all opening indices
        const indices = openings.map((_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        
        setPracticeQueue(indices);
        
        if (indices.length > 0) {
            setCurrentLineIndex(indices[0]);
            setTimeout(() => resetTrainer(), 0);
        } else {
            setShowReport(true);
        }
    }

    function startLearnMode() {
        setIsModeOpen(false);
        setPlayMode('learn');
        setShowReport(false);
        setCurrentLineIndex(0);
        setTimeout(() => resetTrainer(), 0);
    }

    const moveToNextPracticeVariation = useCallback((statsToUpdate) => {
        setPracticeQueue(prevQueue => {
            const newQueue = [...prevQueue];
            newQueue.shift(); // Remove the current line
            
            if (newQueue.length > 0) {
                // Load next random variation
                setCurrentLineIndex(newQueue[0]);
                setTimeout(() => resetTrainer(), 0);
            } else {
                // Queue is empty, show report
                setShowReport(true);
            }
            return newQueue;
        });
        
        if (statsToUpdate) {
             setPracticeStats(statsToUpdate);
        }
    }, []);

    const goToPreviousStep = useCallback(() => {
        if (currentPlyIndex > 0) {
            const newIndex = currentPlyIndex - 1;
            setCurrentPlyIndex(newIndex);
            
            // Rebuild game state up to newIndex
            const tempGame = new Chess();
            for (let i = 0; i < newIndex; i++) {
                try { tempGame.move(plies[i].move); } catch(e) {}
            }
            gameRef.current = tempGame;
            setFen(tempGame.fen());
            
            setIsComplete(false);
            setFeedback(null);
            setSelectedSquare(null);
            setShowHint(false);
            setWaitingForBlack(false);
        }
    }, [currentPlyIndex, plies]);

    const goToNextStep = useCallback(() => {
        if (currentPlyIndex < maxPlyReached) {
            const nextPly = plies[currentPlyIndex];
            const tempGame = new Chess(gameRef.current.fen());
            try { tempGame.move(nextPly.move); } catch(e) {}
            
            gameRef.current = tempGame;
            setFen(tempGame.fen());
            
            const newIndex = currentPlyIndex + 1;
            setCurrentPlyIndex(newIndex);
            
            if (newIndex >= totalPlies) {
                setIsComplete(true);
                setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
            } else {
                setFeedback(null);
            }
            
            setSelectedSquare(null);
            setShowHint(false);
        }
    }, [currentPlyIndex, maxPlyReached, totalPlies, plies]);

    const tryMove = useCallback((sourceSquare, targetSquare) => {
        if (isComplete || waitingForBlack || currentPlyIndex !== maxPlyReached) return false;

        const game = gameRef.current;
        const currentPly = plies[currentPlyIndex];
        if (!currentPly || currentPly.color !== playerColor) return false;

        let move;
        try {
            move = game.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q',
            });
        } catch {
            return false;
        }

        if (!move) return false;

        // Play sound
        try {
            if (game.inCheck()) { checkSound.currentTime = 0; checkSound.play().catch(()=>{}); }
            else if (move.captured) { captureSound.currentTime = 0; captureSound.play().catch(()=>{}); }
            else { moveSound.currentTime = 0; moveSound.play().catch(()=>{}); }
        } catch (e) {}

        if (move.san !== currentPly.move) {
            game.undo();
            
            if (playMode === 'practice') {
                // Failure in practice mode: log off-book move, mark as Needs Review, and go to next
                const offBookMove = move.san;
                setFeedback({ type: 'error', message: `Incorrect move (${offBookMove}). Moving to next...` });
                setShowHint(false);
                
                const currentLineName = openings[currentLineIndex].name;
                const newStats = {
                    ...practiceStats,
                    needsReview: [...practiceStats.needsReview, { name: currentLineName, offBookMove }]
                };
                setPracticeStats(newStats);
                
                // Advance almost immediately
                setTimeout(() => {
                    moveToNextPracticeVariation();
                }, 1500);

                return false;
            } else {
                setFeedback({ type: 'error', message: 'Inaccurate move, try again.' });
                setShowHint(false);
                return false;
            }
        }

        // Correct White move
        setFen(game.fen());
        setFeedback({ type: 'success', message: 'Correct!' });
        setSelectedSquare(null);
        setShowHint(false);
        
        const nextIndex = currentPlyIndex + 1;
        setCurrentPlyIndex(nextIndex);
        setMaxPlyReached(Math.max(maxPlyReached, nextIndex));

        // If next ply is opponent's, play it automatically
        const nextPly = plies[nextIndex];
        if (nextPly && nextPly.color === opponentColor) {
            setWaitingForBlack(true);
            setTimeout(() => {
                const blackMove = game.move(nextPly.move);
                try {
                    if (blackMove) {
                        if (game.inCheck()) { checkSound.currentTime = 0; checkSound.play().catch(()=>{}); }
                        else if (blackMove.captured) { captureSound.currentTime = 0; captureSound.play().catch(()=>{}); }
                        else { moveSound.currentTime = 0; moveSound.play().catch(()=>{}); }
                    }
                } catch (e) {}

                setFen(game.fen());
                setWaitingForBlack(false);
                
                const indexAfterBlack = nextIndex + 1;
                setCurrentPlyIndex(indexAfterBlack);
                setMaxPlyReached(Math.max(maxPlyReached, indexAfterBlack));

                if (indexAfterBlack >= totalPlies) {
                    setIsComplete(true);
                    if (playMode === 'practice') {
                         setFeedback({ type: 'success', message: "Mastered!" });
                         const currentLineName = openings[currentLineIndex].name;
                         const newStats = {
                             ...practiceStats,
                             mastered: [...practiceStats.mastered, currentLineName]
                         };
                         setPracticeStats(newStats);
                         setTimeout(() => moveToNextPracticeVariation(), 1500);
                    } else {
                         setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
                    }
                } else {
                    setFeedback(null);
                }
            }, 500);
        } else {
             if (nextIndex >= totalPlies) {
                setIsComplete(true);
                if (playMode === 'practice') {
                     setFeedback({ type: 'success', message: "Mastered!" });
                     const currentLineName = openings[currentLineIndex].name;
                     const newStats = {
                         ...practiceStats,
                         mastered: [...practiceStats.mastered, currentLineName]
                     };
                     setPracticeStats(newStats);
                     setTimeout(() => moveToNextPracticeVariation(), 1500);
                } else {
                     setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
                }
            } else {
                setFeedback(null);
            }
        }

        return true;
    }, [currentPlyIndex, maxPlyReached, isComplete, waitingForBlack, totalPlies, plies]);

    function onPieceDrop(sourceSquare, targetSquare) {
        setOptionSquares({});
        setSelectedSquare(null);
        return tryMove(sourceSquare, targetSquare);
    }

    function getMoveOptions(square) {
        if (isComplete || waitingForBlack) return;
        
        const moves = gameRef.current.moves({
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
                    gameRef.current.get(move.to) && gameRef.current.get(move.to).color !== gameRef.current.get(square).color
                        ? 'radial-gradient(circle, rgba(0,0,0,.3) 85%, transparent 85%)'
                        : 'radial-gradient(circle, rgba(0,0,0,.2) 25%, transparent 25%)',
                borderRadius: '50%'
            };
            return move;
        });

        setOptionSquares(newSquares);
    }

    function onSquareClick(square, piece) {
        if (isComplete || waitingForBlack) return;

        if (selectedSquare) {
            if (selectedSquare === square) {
                setSelectedSquare(null);
                setOptionSquares({});
                return;
            }
            const moved = tryMove(selectedSquare, square);
            if (!moved) {
                if (piece && piece.startsWith(playerColor)) {
                    setSelectedSquare(square);
                    getMoveOptions(square);
                } else {
                    setSelectedSquare(null);
                    setOptionSquares({});
                }
            } else {
                setSelectedSquare(null);
                setOptionSquares({});
            }
        } else {
            if (piece && piece.startsWith(playerColor)) {
                setSelectedSquare(square);
                getMoveOptions(square);
            } else {
                setOptionSquares({});
            }
        }
    }

    const customSquareStyles = { ...optionSquares };
    if (selectedSquare) {
        customSquareStyles[selectedSquare] = {
            ...customSquareStyles[selectedSquare],
            backgroundColor: 'rgba(255, 255, 0, 0.4)',
            borderRadius: '4px',
        };
    }

    // Add hint square style if needed
    const customArrows = [];
    if (showHint && !isComplete && currentPlyIndex < totalPlies) {
        const currentPly = plies[currentPlyIndex];
        if (currentPly && currentPly.color === playerColor) {
            try {
                const tempGame = new Chess(gameRef.current.fen());
                const move = tempGame.move(currentPly.move);
                if (move) {
                    customSquareStyles[move.from] = {
                        backgroundColor: 'rgba(255, 255, 0, 0.4)',
                        borderRadius: '4px',
                    };
                    customArrows.push([move.from, move.to, "rgba(255, 255, 0, 0.6)"]);
                }
            } catch (e) {
                console.error("Failed to parse hint move", e);
            }
        }
    }

    const progressPercent = (Math.min(maxPlyReached, totalPlies) / totalPlies) * 100;
    const isEditing = currentPlyIndex !== maxPlyReached;

    // --- Material Advantage Calculation ---
    const computeMaterial = () => {
        const board = gameRef.current.board();
        const counts = { w: { p:0, n:0, b:0, r:0, q:0 }, b: { p:0, n:0, b:0, r:0, q:0 } };
        board.forEach(row => {
            row.forEach(piece => {
                if (piece) counts[piece.color][piece.type]++;
            });
        });

        // Starting pieces
        const start = { p:8, n:2, b:2, r:2, q:1 };
        
        // Captured pieces = start - current
        const wCaptured = []; // pieces White has captured (Black pieces missing from board)
        const bCaptured = []; // pieces Black has captured (White pieces missing from board)
        
        const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9 };
        let wScore = 0;
        let bScore = 0;

        for (const type in start) {
            const bMiss = start[type] - counts.b[type];
            const wMiss = start[type] - counts.w[type];
            
            for (let i = 0; i < bMiss; i++) {
                wCaptured.push(type);
                wScore += pieceValues[type];
            }
            for (let i = 0; i < wMiss; i++) {
                bCaptured.push(type);
                bScore += pieceValues[type];
            }
        }

        // Sort by value descending for display
        const sortOrder = { q:1, r:2, b:3, n:4, p:5 };
        wCaptured.sort((a,b) => sortOrder[a] - sortOrder[b]);
        bCaptured.sort((a,b) => sortOrder[a] - sortOrder[b]);

        return { wCaptured, bCaptured, wScore, bScore };
    };

    const { wCaptured, bCaptured, wScore, bScore } = computeMaterial();
    const wAdvantage = wScore > bScore ? wScore - bScore : 0;
    const bAdvantage = bScore > wScore ? bScore - wScore : 0;

    // Piece Unicode Mapping
    const pieceIcons = {
        p: '♟', n: '♞', b: '♝', r: '♜', q: '♛'
    };

    return (
        <div className="flex flex-col md:flex-row h-screen w-full text-white overflow-hidden bg-[#1a1c20]" onContextMenu={e => e.preventDefault()}>
            {/* ── LEFT SIDEBAR ── */}
            <div className="hidden md:flex flex-col w-40 bg-[#111215] border-r border-white/5 py-3 px-2 gap-1 shrink-0 z-30">
                <Link to="/" className="flex items-center gap-2 px-2 py-2 rounded-xl bg-[#7ba646] hover:bg-[#6b943d] transition-colors mb-2 shadow-lg">
                    <Crown className="w-5 h-5 text-white shrink-0" />
                    <span className="text-[13px] font-bold text-white truncate">Chess Trainer</span>
                </Link>
                <div className="relative group">
                    <button className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-neutral-400 hover:text-white">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span className="text-[12px] font-semibold truncate">Openings</span>
                        <ChevronDown className="w-3 h-3 ml-auto opacity-50" />
                    </button>
                    {/* Flyout Wrapper (padding bridges the gap) */}
                    <div className="absolute left-full top-0 pl-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                        <div className="w-52 max-h-[70vh] flex flex-col bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                            <div className="px-3 py-2 text-[10px] uppercase tracking-wider text-neutral-500 font-bold shrink-0 bg-[#1f2024] border-b border-white/5 z-10">
                                Openings
                            </div>
                            <div className="overflow-y-auto styled-scroll py-1">
                                {OPENINGS_LIST.map(o => (
                                    <Link key={o.id} to={`/course/${o.id}`} className="block px-3 py-1.5 text-[12px] text-neutral-300 hover:text-white hover:bg-white/5 transition-colors truncate">
                                        {o.name}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                
                <Link to="/analysis" className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-neutral-400 hover:text-white mt-1">
                    <Activity className="w-4 h-4 shrink-0" />
                    <span className="text-[12px] font-semibold truncate">Analysis</span>
                </Link>
                <Link to="/puzzles" className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-neutral-400 hover:text-white mt-1">
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span className="text-[12px] font-semibold truncate">Puzzles</span>
                </Link>

                <div className="flex-1" />
                <button className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-white/5 hover:bg-pink-500/20 transition-colors text-neutral-400 hover:text-pink-400 group">
                    <Heart className="w-4 h-4 shrink-0 group-hover:fill-pink-400" />
                    <span className="text-[12px] font-semibold truncate">Support Us</span>
                </button>
                <button className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-white/5 hover:bg-amber-500/20 transition-colors text-neutral-400 hover:text-amber-400">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span className="text-[12px] font-semibold truncate">Top Donors</span>
                </button>
            </div>

            {/* ── BOARD AREA ── */}
            <div className="flex-1 w-full min-h-0 flex flex-col items-center justify-center p-0 md:p-2 gap-0">
                {/* Progress bar */}
                <div className="w-full flex justify-center mb-2">
                    <div className="w-[60%] max-w-[500px] bg-white/10 rounded-full h-2 overflow-hidden flex">
                        <div
                            className="h-full rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${progressPercent}%`, background: 'linear-gradient(to right, #4285F4, #EA4335, #FBBC05, #34A853)' }}
                        />
                    </div>
                </div>

                {/* Top capture bar */}
                <div className="h-7 flex items-center gap-2 px-1 opacity-80" style={{ maxWidth: `${boardSize}px`, width: '100%' }}>
                    {(playerColor === 'w' ? bCaptured : wCaptured).length > 0 && (
                        <div className="flex -space-x-[1px]">
                            {(playerColor === 'w' ? bCaptured : wCaptured).map((p, i) => (
                                <span key={i} className={`text-[18px] leading-none ${p === 'p' ? '-ml-0.5' : ''}`}>{pieceIcons[p]}</span>
                            ))}
                        </div>
                    )}
                    {(playerColor === 'w' ? bAdvantage : wAdvantage) > 0 && <span className="text-[13px] font-bold text-neutral-400">+{playerColor === 'w' ? bAdvantage : wAdvantage}</span>}
                </div>

                {/* Board */}
                <div className="relative" style={{ maxWidth: `${boardSize}px`, maxHeight: `${boardSize}px`, width: '100%' }}>
                    <div ref={boardWrapRef} className="relative w-full aspect-square">
                        {/* Select Line Modal */}
                        {isSelectLineOpen && (
                            <div ref={selectLineMenuRef} className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 bg-[#1f2024] shadow-2xl rounded-xl z-50 border border-white/10 overflow-hidden">
                                <div className="p-4 border-b border-white/10">
                                    <h3 className="text-white font-bold text-lg">Select Variation</h3>
                                </div>
                                <div className="max-h-60 overflow-y-auto styled-scroll">
                                    {openings.map((line, idx) => (
                                        <button
                                            key={line.id}
                                            onClick={() => changeLine(idx)}
                                            className={`w-full text-left px-4 py-3 hover:bg-white/5 border-b border-white/5 transition-colors ${currentLineIndex === idx ? 'bg-white/10' : ''}`}
                                        >
                                            <p className={`font-semibold ${currentLineIndex === idx ? 'text-[#7ba646]' : 'text-neutral-300'}`}>{line.name}</p>
                                            <p className="text-neutral-500 text-xs mt-1">{line.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <Chessboard
                            id="OpeningTrainer"
                            position={fen}
                            onPieceDrop={onPieceDrop}
                            onPieceDragBegin={(piece, sourceSquare) => {
                                if (piece.startsWith(playerColor)) {
                                    setSelectedSquare(sourceSquare);
                                    getMoveOptions(sourceSquare);
                                }
                            }}
                            onPieceDragEnd={() => {
                                setOptionSquares({});
                                setSelectedSquare(null);
                            }}
                            onSquareClick={onSquareClick}
                            boardOrientation={playerColor === 'w' ? 'white' : 'black'}
                            customDarkSquareStyle={{ backgroundColor: boardColors.dark }}
                            customLightSquareStyle={{ backgroundColor: boardColors.light }}
                            animationDuration={300}
                            arePiecesDraggable={!isComplete && !waitingForBlack && !isSelectLineOpen}
                            customPieces={customPieces}
                            customSquareStyles={customSquareStyles}
                            customArrows={customArrows}
                            boardWidth={boardSize || 520}
                        />
                    </div>
                </div>

                {/* Bottom capture bar */}
                <div className="h-7 flex items-center gap-2 px-1 opacity-80" style={{ maxWidth: `${boardSize}px`, width: '100%' }}>
                    {(playerColor === 'w' ? wCaptured : bCaptured).length > 0 && (
                        <div className="flex -space-x-[1px]">
                            {(playerColor === 'w' ? wCaptured : bCaptured).map((p, i) => (
                                <span key={i} className={`text-[18px] leading-none ${p === 'p' ? '-ml-0.5' : ''}`}>{pieceIcons[p]}</span>
                            ))}
                        </div>
                    )}
                    {(playerColor === 'w' ? wAdvantage : bAdvantage) > 0 && <span className="text-[13px] font-bold text-neutral-400">+{playerColor === 'w' ? wAdvantage : bAdvantage}</span>}
                </div>
            </div>

            {/* ── RIGHT PANEL ── */}
            <div className={`w-full md:w-[380px] shrink-0 flex flex-col bg-[#1f2024] border-l border-white/5 overflow-hidden transition-opacity ${isSelectLineOpen ? 'opacity-30' : 'opacity-100'}`} style={{ height: '100vh' }}>
                {/* Header */}
                <div className="flex flex-col gap-1 p-4 border-b border-white/10 shrink-0">
                    <div className="flex items-center gap-2">
                        <Link to="/" className="p-1 hover:bg-white/10 rounded-md transition-colors text-neutral-400 hover:text-white mr-2">
                            <Home className="w-[18px] h-[18px]" />
                        </Link>
                        {playMode === 'practice' ? (
                            <Target className="w-5 h-5 text-red-500" />
                        ) : (
                            <BookOpen className="w-5 h-5 text-[#7ba646]" />
                        )}
                        <span className="text-[15px] font-bold text-white">
                            {playMode === 'practice' ? 'Practice' : 'Learn'}
                        </span>
                        <span className="ml-auto text-xs text-neutral-500 font-mono">
                            {playMode === 'practice'
                                ? `Line ${openings.length - practiceQueue.length} / ${openings.length}`
                                : `Ply ${currentPlyIndex} / ${totalPlies}`
                            }
                        </span>
                    </div>
                    {!showReport && selectedLine && (
                        <div className="flex items-center gap-2 mt-1 pl-7">
                            <span className="text-[14px] font-medium text-neutral-400 leading-tight">
                                {playMode === 'practice' ? '???' : selectedLine.name}
                            </span>
                            {playMode !== 'practice' && (
                                <button
                                    onClick={() => setIsSelectLineOpen(true)}
                                    className="p-1 hover:bg-white/10 rounded transition-colors text-neutral-500 hover:text-white"
                                    title="Select Line"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Content / Chat Area */}
                <div className="flex-1 p-5 overflow-y-auto space-y-6 flex flex-col">
                    <div className="flex items-start gap-3 w-full">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 relative overflow-hidden border border-white/10 bg-white/5">
                            <span className="relative text-xl leading-none font-sans mt-[-2px]">
                                {playMode === 'practice' ? '🎯' : '♙'}
                            </span>
                        </div>
                        <div className="relative bg-white/5 text-neutral-300 border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3 text-sm font-medium max-w-[90%]">
                            {playMode === 'practice' ? (
                                "Practice Mode Active: No hints allowed."
                            ) : (
                                isComplete
                                    ? "Excellent! You've completed the line. Hit reset or pick another variation!"
                                    : (isEditing ? "Reviewing past moves..." : currentInstruction || "Your turn!")
                            )}
                        </div>
                    </div>
                    {feedback && feedback.type === 'error' && (
                        <div className="flex items-start gap-3 w-full justify-end">
                            <div className="relative bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl rounded-tr-sm px-4 py-2 text-sm max-w-[90%]">
                                {feedback.message}
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Toolbar */}
                <div className="p-3 border-t border-white/10 flex items-center justify-between shrink-0 relative">
                    {/* Settings Popup */}
                    {isSettingsOpen && (
                        <div ref={settingsMenuRef} className="absolute bottom-[110%] left-2 w-72 bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden text-[13px] font-semibold text-neutral-300 z-20">
                            <div className="px-4 py-3 border-b border-white/10">
                                <div className="text-xs text-neutral-500 font-semibold">Settings</div>
                                <div className="text-base font-bold text-white">Board</div>
                            </div>
                            <div className="p-3">
                                <div className="text-[11px] uppercase tracking-wider text-neutral-500 font-bold mb-2">Piece Style</div>
                                <div className="grid grid-cols-3 gap-1.5 mb-3">
                                    {PIECE_THEMES.map(theme => (
                                        <button
                                            key={theme.id}
                                            onClick={() => handlePieceThemeChange(theme.id)}
                                            className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                                                pieceTheme === theme.id
                                                    ? 'border-[#d4a843] bg-[#d4a843]/10'
                                                    : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                                            }`}
                                        >
                                            <img src={getKnightPreviewUrl(theme.id)} alt={theme.label} className="w-8 h-8" loading="lazy" />
                                            <span className={`text-[9px] font-bold ${
                                                pieceTheme === theme.id ? 'text-[#d4a843]' : 'text-neutral-500'
                                            }`}>{theme.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="p-3 border-t border-white/10">
                                <div className="text-[11px] uppercase tracking-wider text-neutral-500 font-bold mb-2">Board Color</div>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {BOARD_THEMES.map(theme => (
                                        <button
                                            key={theme.id}
                                            onClick={() => handleBoardThemeChange(theme.id)}
                                            className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                                                boardTheme === theme.id
                                                    ? 'border-[#d4a843] bg-[#d4a843]/10'
                                                    : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                                            }`}
                                        >
                                            <div className="w-8 h-8 grid grid-cols-4 grid-rows-4 rounded overflow-hidden">
                                                {Array.from({ length: 16 }).map((_, i) => {
                                                    const row = Math.floor(i / 4);
                                                    const col = i % 4;
                                                    const isLight = (row + col) % 2 === 0;
                                                    return <div key={i} style={{ backgroundColor: isLight ? theme.light : theme.dark }} />;
                                                })}
                                            </div>
                                            <span className={`text-[9px] font-bold ${
                                                boardTheme === theme.id ? 'text-[#d4a843]' : 'text-neutral-500'
                                            }`}>{theme.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="border-t border-white/10">
                                <button
                                    className="flex items-center justify-between w-full px-4 py-3 hover:bg-white/5 transition-colors text-red-400"
                                    onClick={() => { resetTrainer(); setIsSettingsOpen(false); }}
                                >
                                    <span>Reset Progress</span>
                                </button>
                            </div>
                        </div>
                    )}

                    <button
                        onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                        className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-white/10 text-neutral-400 transition-colors"
                    >
                        <Settings className="w-[18px] h-[18px]" />
                    </button>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setShowHint(!showHint)}
                            disabled={isEditing || playMode === 'practice' || showReport}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md border border-white/10 transition-colors ${
                                (isEditing || playMode === 'practice' || showReport) ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/5 text-[#7ba646]'
                            }`}
                        >
                            <Lightbulb className="w-[18px] h-[18px]" />
                            <span className="text-sm font-semibold">Hint</span>
                        </button>

                        <div className="relative">
                            {isModeOpen && (
                                <div ref={modeMenuRef} className="absolute bottom-[110%] right-0 w-64 bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden py-2 font-medium z-20">
                                    <button onClick={startLearnMode} className={`flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left ${playMode === 'learn' ? 'bg-white/5' : 'group'}`}>
                                        <BookOpen className={`w-6 h-6 flex-shrink-0 ${playMode === 'learn' ? 'text-[#7ba646]' : 'text-[#7ba646] opacity-50 group-hover:opacity-100'}`} />
                                        <div className="flex flex-col">
                                            <span className={`text-sm font-bold ${playMode === 'learn' ? 'text-white' : 'text-neutral-300 opacity-50 group-hover:opacity-100'}`}>Learn</span>
                                            <span className="text-neutral-500 text-xs">Explore your repertoire</span>
                                        </div>
                                    </button>
                                    <button onClick={startPracticeMode} className={`flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left ${playMode === 'practice' ? 'bg-white/5' : 'group'}`}>
                                        <Target className={`w-6 h-6 flex-shrink-0 ${playMode === 'practice' ? 'text-red-500' : 'text-red-500 opacity-50 group-hover:opacity-100'}`} />
                                        <div className="flex flex-col">
                                            <span className={`text-sm font-bold ${playMode === 'practice' ? 'text-white' : 'text-neutral-300 opacity-50 group-hover:opacity-100'}`}>Practice</span>
                                            <span className="text-neutral-500 text-xs">Test your repertoire</span>
                                        </div>
                                    </button>
                                    <button className="flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left group">
                                        <Flame className="w-6 h-6 text-orange-400 flex-shrink-0 opacity-50 group-hover:opacity-100" />
                                        <div className="flex flex-col">
                                            <span className="text-neutral-300 text-sm font-bold opacity-50 group-hover:opacity-100">Drill</span>
                                            <span className="text-neutral-500 text-xs">Learn 3 lines to unlock</span>
                                        </div>
                                    </button>
                                    <button className="flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left group">
                                        <Hourglass className="w-6 h-6 text-yellow-500 flex-shrink-0 opacity-50 group-hover:opacity-100" />
                                        <div className="flex flex-col">
                                            <span className="text-neutral-300 text-sm font-bold opacity-50 group-hover:opacity-100">Time Trials</span>
                                            <span className="text-neutral-500 text-xs">Learn 3 lines to unlock</span>
                                        </div>
                                    </button>
                                    <button className="flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left group">
                                        <Puzzle className="w-6 h-6 text-green-500 flex-shrink-0 opacity-50 group-hover:opacity-100" />
                                        <div className="flex flex-col">
                                            <span className="text-neutral-300 text-sm font-bold opacity-50 group-hover:opacity-100">Puzzles</span>
                                            <span className="text-neutral-500 text-xs">Learn 2 lines to unlock</span>
                                        </div>
                                    </button>
                                    <button className="flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left group">
                                        <Swords className="w-6 h-6 text-purple-500 flex-shrink-0 opacity-50 group-hover:opacity-100" />
                                        <div className="flex flex-col">
                                            <span className="text-neutral-300 text-sm font-bold opacity-50 group-hover:opacity-100">Arena</span>
                                            <span className="text-neutral-500 text-xs">Learn 2 lines to unlock</span>
                                        </div>
                                    </button>
                                </div>
                            )}
                            <button
                                onClick={() => setIsModeOpen(!isModeOpen)}
                                className="flex items-center gap-2 px-5 py-2 rounded-md border border-white/10 hover:bg-white/5 text-neutral-300 transition-colors"
                            >
                                <span className="text-sm font-semibold">Mode</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={goToPreviousStep}
                            disabled={currentPlyIndex === 0}
                            className={`w-8 h-8 flex items-center justify-center rounded transition-colors ${currentPlyIndex === 0 ? 'text-neutral-600 cursor-not-allowed' : 'hover:bg-white/10 text-neutral-300 hover:text-white'}`}
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            onClick={goToNextStep}
                            disabled={currentPlyIndex >= maxPlyReached}
                            className={`w-8 h-8 flex items-center justify-center rounded transition-colors ${currentPlyIndex >= maxPlyReached ? 'text-neutral-600 cursor-not-allowed' : 'hover:bg-white/10 text-neutral-300 hover:text-white'}`}
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Performance Report Modal */}
            {showReport && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-[#1f2024] rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-8 md:p-12 relative border border-white/10">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center">
                                <Target className="w-6 h-6 text-red-500" />
                            </div>
                            <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">Performance Report</h2>
                        </div>
                        <p className="text-neutral-500 mb-8 font-medium">Your practice session results have been tabulated.</p>
                        <div className="text-6xl font-black text-white mb-8 border-b border-white/10 pb-8 tracking-tighter">
                            {practiceStats.mastered.length}
                            <span className="text-neutral-500 text-3xl font-medium tracking-normal"> / {openings.length} lines mastered</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                            {practiceStats.needsReview.length > 0 ? (
                                <div>
                                    <h3 className="text-sm font-bold text-red-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                        Needs Review ({practiceStats.needsReview.length})
                                    </h3>
                                    <ul className="space-y-3 max-h-60 overflow-y-auto pr-2 styled-scroll">
                                        {practiceStats.needsReview.map((item, i) => (
                                            <li key={i} className="text-sm border border-red-500/20 bg-red-500/5 rounded-xl p-4 transition-colors hover:bg-red-500/10">
                                                <div className="font-bold text-white">{item.name}</div>
                                                <div className="text-red-400 mt-1 font-medium bg-red-500/10 inline-block px-2 py-0.5 rounded text-xs">
                                                    Off-book move: {item.offBookMove}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                                <div>
                                    <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-widest mb-4">Needs Review</h3>
                                    <div className="text-sm text-neutral-500 italic p-4 bg-white/5 rounded-xl border border-white/10">Flawless! No lines need review.</div>
                                </div>
                            )}
                            <div>
                                <h3 className="text-sm font-bold text-green-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                    Mastered ({practiceStats.mastered.length})
                                </h3>
                                {practiceStats.mastered.length > 0 ? (
                                    <ul className="text-sm space-y-2 max-h-60 overflow-y-auto pr-2 styled-scroll">
                                        {practiceStats.mastered.map((name, i) => (
                                            <li key={i} className="flex items-start gap-3 p-2 hover:bg-white/5 rounded-lg transition-colors">
                                                <div className="w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                                </div>
                                                <span className="font-medium text-white">{name}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="text-sm text-neutral-500 italic p-4 bg-white/5 rounded-xl border border-white/10">No lines mastered yet. Keep trying!</div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={startLearnMode}
                            className="w-full py-4 bg-[#7ba646] hover:bg-[#6b943d] text-white text-lg font-bold rounded-2xl transition-all shadow-xl active:scale-[0.98]"
                        >
                            Return to Learn Mode
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};


export default ChessTrainer;
