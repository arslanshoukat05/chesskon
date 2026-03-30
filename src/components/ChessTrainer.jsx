import React, { useState, useRef, useCallback, useEffect } from 'react';
import SEO from './SEO';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { useParams, Link } from 'react-router-dom';
import { Settings, Lightbulb, ChevronLeft, ChevronRight, BookOpen, Target, Flame, Hourglass, Puzzle, Swords, Home, Crown, ChevronDown, Heart, Trophy, Activity } from 'lucide-react';

import { openingsByCourse } from '../data/openingsByCourse';
import Sidebar from './Sidebar';
import { courses as COURSE_CATALOG } from './Courses';
import { SHARED_CHESSBOARD_PROPS, getSavedTheme, saveTheme, buildCustomPieces, PIECE_THEMES, getKnightPreviewUrl, BOARD_THEMES, getSavedBoardTheme, saveBoardTheme, getBoardColors } from '../utils/pieceThemes.jsx';
import { getMoveExplanation } from '../utils/chessExplanations';
import { playMoveSound, playIncorrectSound } from '../utils/audio';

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

const ChessTrainer = () => {
    const { courseId } = useParams();
    const courseName = OPENINGS_LIST.find(o => o.id === courseId)?.name || (courseId ? courseId.charAt(0).toUpperCase() + courseId.slice(1) : 'Learn');
    const courseMeta = React.useMemo(() => COURSE_CATALOG.find((course) => course.id === courseId), [courseId]);
    const coursePath = courseMeta?.to || (courseId ? `/course/${courseId}` : '/courses');
    const trainerDescription = courseMeta?.description
        ? `Train the ${courseMeta.title} with interactive move-by-move repetition on Chesskon. ${courseMeta.description}`
        : (
            courseName
                ? `Train the ${courseName} with interactive move-by-move repetition, opening ideas, and practical lines on Chesskon.`
                : 'Train chess openings with interactive move-by-move repetition, practical lines, and hands-on board work on Chesskon.'
        );
    const trainerStructuredData = React.useMemo(() => {
        if (!courseId) return null;

        const siteUrl = 'https://chesskon.com';
        const courseTitle = courseMeta?.title || courseName;
        const courseDescription = courseMeta?.description || `Interactive ${courseTitle} opening training with practical lines on Chesskon.`;
        const courseUrl = `${siteUrl}${coursePath}`;

        return [
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    {
                        '@type': 'ListItem',
                        position: 1,
                        name: 'Home',
                        item: `${siteUrl}/`,
                    },
                    {
                        '@type': 'ListItem',
                        position: 2,
                        name: 'Courses',
                        item: `${siteUrl}/courses`,
                    },
                    {
                        '@type': 'ListItem',
                        position: 3,
                        name: courseTitle,
                        item: courseUrl,
                    },
                ],
            },
            {
                '@type': 'Course',
                name: courseTitle,
                description: courseDescription,
                url: courseUrl,
                provider: {
                    '@type': 'Organization',
                    name: 'Chesskon',
                    url: siteUrl,
                },
                learningResourceType: 'Interactive chess opening trainer',
            },
        ];
    }, [courseId, courseMeta, courseName, coursePath]);
    const openings = openingsByCourse[courseId] || openingsByCourse.scotch;
    const gameRef = useRef(new Chess());
    const [fen, setFen] = useState(() => new Chess().fen());

    const [pieceTheme, setPieceTheme] = useState(getSavedTheme);
    const customPieces = React.useMemo(() => buildCustomPieces(pieceTheme), [pieceTheme]);
    const handlePieceThemeChange = (themeId) => { setPieceTheme(themeId); saveTheme(themeId); };

    const [boardTheme, setBoardTheme] = React.useState(getSavedBoardTheme);
    const boardColors = React.useMemo(() => getBoardColors(boardTheme), [boardTheme]);
    const handleBoardThemeChange = (themeId) => { setBoardTheme(themeId); saveBoardTheme(themeId); };
    
    // Line Selection State
    const [currentLineIndex, setCurrentLineIndex] = useState(0);
    const selectedLine = openings[currentLineIndex] ?? null;
    const selectedLineId = selectedLine?.id ?? `${courseId}-${currentLineIndex}`;
    const steps = React.useMemo(() => selectedLine?.steps ?? [], [selectedLine]);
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
    const [trainerResetKey, setTrainerResetKey] = useState(0);

    // Context Menus State
    const [isModeOpen, setIsModeOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isSelectLineOpen, setIsSelectLineOpen] = useState(false);

    const modeMenuRef = useRef(null);
    const settingsMenuRef = useRef(null);
    const selectLineMenuRef = useRef(null);
    const timeoutIdsRef = useRef(new Set());
    const openingLeadInRef = useRef('');

    const clearScheduledTimeouts = useCallback(() => {
        timeoutIdsRef.current.forEach((timeoutId) => {
            window.clearTimeout(timeoutId);
        });
        timeoutIdsRef.current.clear();
    }, []);

    const cancelScheduledTimeout = useCallback((timeoutId) => {
        if (timeoutId === undefined || timeoutId === null) return;
        window.clearTimeout(timeoutId);
        timeoutIdsRef.current.delete(timeoutId);
    }, []);

    const scheduleTimeout = useCallback((callback, delay) => {
        const timeoutId = window.setTimeout(() => {
            timeoutIdsRef.current.delete(timeoutId);
            callback();
        }, delay);

        timeoutIdsRef.current.add(timeoutId);
        return timeoutId;
    }, []);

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

    useEffect(() => {
        return () => {
            clearScheduledTimeouts();
        };
    }, [clearScheduledTimeouts]);

    const resetTrainer = useCallback(() => {
        clearScheduledTimeouts();
        openingLeadInRef.current = '';
        gameRef.current = new Chess();
        setFen(gameRef.current.fen());
        setMaxPlyReached(0);
        setCurrentPlyIndex(0);
        setFeedback(null);
        setIsComplete(false);
        setWaitingForBlack(false);
        setSelectedSquare(null);
        setOptionSquares({});
        setShowHint(false);
        setTrainerResetKey((value) => value + 1);
    }, [clearScheduledTimeouts]);

    // Auto-play initial opponent moves when playing as Black
    useEffect(() => {
        const shouldAutoPlayLeadIn =
            playerColor === 'b' &&
            currentPlyIndex === 0 &&
            maxPlyReached === 0 &&
            plies.length > 0 &&
            plies[0].color === 'w';

        if (!shouldAutoPlayLeadIn) {
            return undefined;
        }

        const openingLeadInKey = `${selectedLineId}:${trainerResetKey}`;
        if (openingLeadInRef.current === openingLeadInKey) {
            return undefined;
        }

        openingLeadInRef.current = openingLeadInKey;
        setWaitingForBlack(true);
        const timeoutId = scheduleTimeout(() => {
            const game = gameRef.current;
            const firstPly = plies[0];
            let move = null;

            try {
                move = game.move(firstPly.move);
                if (move) {
                    playMoveSound(game, move);
                }
            } catch {
                // Ignore bad line data and leave the board in a safe state.
            }

            if (!move) {
                setWaitingForBlack(false);
                return;
            }

            setFen(game.fen());
            setCurrentPlyIndex(1);
            setMaxPlyReached(1);
            setWaitingForBlack(false);
        }, 500);

        return () => {
            cancelScheduledTimeout(timeoutId);
        };
    }, [cancelScheduledTimeout, currentPlyIndex, maxPlyReached, playerColor, plies, scheduleTimeout, selectedLineId, trainerResetKey]);

    const markLineCompleted = useCallback(() => {
        try {
            if (playMode !== 'learn') return;
            const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
            if (!data[courseId]) data[courseId] = { completedLines: [], currentLine: 0 };
            if (!data[courseId].completedLines) data[courseId].completedLines = [];
            
            if (!data[courseId].completedLines.includes(currentLineIndex)) {
                data[courseId].completedLines.push(currentLineIndex);
            }
            data[courseId].lastInteracted = Date.now();
            localStorage.setItem('chesskon_progress', JSON.stringify(data));
        } catch {
            // Ignore local persistence issues and keep the trainer usable.
        }
    }, [courseId, currentLineIndex, playMode]);

    useEffect(() => {
        clearScheduledTimeouts();
        setPlayMode('learn');
        setShowReport(false);
        setPracticeQueue([]);
        setPracticeStats({ mastered: [], needsReview: [], currentDefect: null });
        
        let initialLine = 0;
        try {
            const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
            if (data[courseId] && data[courseId].currentLine !== undefined && data[courseId].currentLine < openings.length) {
                initialLine = data[courseId].currentLine;
            }
            if (!data[courseId]) data[courseId] = { completedLines: [], currentLine: initialLine };
            data[courseId].lastInteracted = Date.now();
            localStorage.setItem('chesskon_progress', JSON.stringify(data));
        } catch {
            // Ignore local persistence issues and fall back to the first line.
        }

        setCurrentLineIndex(initialLine);
        setIsModeOpen(false);
        setIsSettingsOpen(false);
        setIsSelectLineOpen(false);
        resetTrainer();
    }, [clearScheduledTimeouts, courseId, openings.length, resetTrainer]);

    /* ── Board sizing (fill available space like Analysis) ── */
    useEffect(() => {
        const updateSize = () => {
            const vh = window.innerHeight;
            const vw = window.innerWidth;
            const sidePanelW = vw >= 768 ? 380 : 0;
            const leftSidebarW = vw >= 1536 ? 288 : vw >= 1280 ? 264 : 0;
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
        
        try {
            const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
            if (!data[courseId]) data[courseId] = { completedLines: [] };
            data[courseId].currentLine = idx;
            localStorage.setItem('chesskon_progress', JSON.stringify(data));
        } catch {
            // Ignore local persistence issues and keep the active line in memory.
        }

        setIsSelectLineOpen(false);
        setIsSettingsOpen(false);
        resetTrainer();
    }

    function startPracticeMode() {
        setIsModeOpen(false);
        try {
            const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
            const completedLines = (data[courseId] && data[courseId].completedLines) ? data[courseId].completedLines : [];
            
            if (completedLines.length === 0) {
                setFeedback({ type: 'error', message: "You haven't completed any variations to practice yet! Master some lines in Learn mode first." });
                scheduleTimeout(() => setFeedback(null), 4000);
                return;
            }

            setPlayMode('practice');
            setShowReport(false);
            setPracticeStats({ mastered: [], needsReview: [], currentDefect: null });
            
            // Shuffle only completed opening indices
            const indices = [...new Set(completedLines)];
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            
            setPracticeQueue(indices);
            
            if (indices.length > 0) {
                setCurrentLineIndex(indices[0]);
                resetTrainer();
            } else {
                setShowReport(true);
            }
        } catch (error) {
            console.error(error);
        }
    }

    function startLearnMode() {
        setIsModeOpen(false);
        setPlayMode('learn');
        setShowReport(false);
        setCurrentLineIndex(0);
        resetTrainer();
    }

    const moveToNextPracticeVariation = useCallback((statsToUpdate) => {
        setPracticeQueue(prevQueue => {
            const newQueue = [...prevQueue];
            newQueue.shift(); // Remove the current line
            
            if (newQueue.length > 0) {
                // Load next random variation
                setCurrentLineIndex(newQueue[0]);
                resetTrainer();
            } else {
                // Queue is empty, show report
                setShowReport(true);
            }
            return newQueue;
        });
        
        if (statsToUpdate) {
             setPracticeStats(statsToUpdate);
        }
    }, [resetTrainer]);

    const goToPreviousStep = useCallback(() => {
        if (currentPlyIndex > 0) {
            clearScheduledTimeouts();
            const newIndex = currentPlyIndex - 1;
            setCurrentPlyIndex(newIndex);
            
            // Rebuild game state up to newIndex
            const tempGame = new Chess();
            for (let i = 0; i < newIndex; i++) {
                try { tempGame.move(plies[i].move); } catch {
                    // Ignore malformed historical plies while rebuilding the board.
                }
            }
            gameRef.current = tempGame;
            setFen(tempGame.fen());
            playMoveSound(tempGame, null);
            
            setIsComplete(false);
            setFeedback(null);
            setSelectedSquare(null);
            setShowHint(false);
            setWaitingForBlack(false);
        }
    }, [clearScheduledTimeouts, currentPlyIndex, plies]);

    const goToNextStep = useCallback(() => {
        if (currentPlyIndex < maxPlyReached) {
            clearScheduledTimeouts();
            const nextPly = plies[currentPlyIndex];
            const tempGame = new Chess(gameRef.current.fen());
            let move;
            try { move = tempGame.move(nextPly.move); } catch {
                // Ignore malformed navigation plies and keep the current board.
            }
            
            gameRef.current = tempGame;
            setFen(tempGame.fen());
            if (move) playMoveSound(tempGame, move);
            
            const newIndex = currentPlyIndex + 1;
            setCurrentPlyIndex(newIndex);
            
            if (newIndex >= totalPlies) {
                setIsComplete(true);
                setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
                markLineCompleted();
            } else {
                setFeedback(null);
            }
            
            setSelectedSquare(null);
            setShowHint(false);
        }
    }, [clearScheduledTimeouts, currentPlyIndex, markLineCompleted, maxPlyReached, plies, totalPlies]);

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

        playMoveSound(game, move);

        if (move.san !== currentPly.move) {
            game.undo();
            
            if (playMode === 'practice') {
                playIncorrectSound();
                // Failure in practice mode: log off-book move, mark as Needs Review, and go to next
                const offBookMove = move.san;
                setFeedback({ type: 'error', message: `Incorrect move (${offBookMove}). Moving to next...` });
                setShowHint(false);
                
                const currentLineName = openings[currentLineIndex].name;
                setPracticeStats(prevStats => ({
                    ...prevStats,
                    needsReview: [...prevStats.needsReview, { name: currentLineName, offBookMove }]
                }));
                
                // Advance almost immediately
                scheduleTimeout(() => {
                    moveToNextPracticeVariation();
                }, 1500);

                return false;
            } else {
                playIncorrectSound();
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
        setMaxPlyReached(prevMaxPlyReached => Math.max(prevMaxPlyReached, nextIndex));

        // If next ply is opponent's, play it automatically
        const nextPly = plies[nextIndex];
        if (nextPly && nextPly.color === opponentColor) {
            setWaitingForBlack(true);
            scheduleTimeout(() => {
                let blackMove = null;

                try {
                    blackMove = game.move(nextPly.move);
                    if (blackMove) {
                        playMoveSound(game, blackMove);
                    }
                } catch {
                    // A stale delayed reply should not crash the trainer.
                }

                setFen(game.fen());
                setWaitingForBlack(false);
                
                const indexAfterBlack = nextIndex + 1;
                setCurrentPlyIndex(indexAfterBlack);
                setMaxPlyReached(prevMaxPlyReached => Math.max(prevMaxPlyReached, indexAfterBlack));

                if (indexAfterBlack >= totalPlies) {
                    setIsComplete(true);
                    if (playMode === 'practice') {
                         setFeedback({ type: 'success', message: "Mastered!" });
                         const currentLineName = openings[currentLineIndex].name;
                         setPracticeStats(prevStats => ({
                             ...prevStats,
                             mastered: [...prevStats.mastered, currentLineName]
                         }));
                         scheduleTimeout(() => moveToNextPracticeVariation(), 1500);
                    } else {
                         setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
                         markLineCompleted();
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
                     setPracticeStats(prevStats => ({
                         ...prevStats,
                         mastered: [...prevStats.mastered, currentLineName]
                     }));
                     scheduleTimeout(() => moveToNextPracticeVariation(), 1500);
                } else {
                     setFeedback({ type: 'success', message: "Line complete! Masterful play!" });
                     markLineCompleted();
                }
            } else {
                setFeedback(null);
            }
        }

        return true;
    }, [currentLineIndex, currentPlyIndex, isComplete, markLineCompleted, maxPlyReached, moveToNextPracticeVariation, openings, opponentColor, playerColor, playMode, plies, scheduleTimeout, totalPlies, waitingForBlack]);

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
                const tempGame = new Chess(fen);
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
    const { wCaptured, bCaptured, wScore, bScore } = React.useMemo(() => {
        const board = new Chess(fen).board();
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
    }, [fen]);
    const wAdvantage = wScore > bScore ? wScore - bScore : 0;
    const bAdvantage = bScore > wScore ? bScore - wScore : 0;

    // Piece Unicode Mapping
    const pieceIcons = {
        p: '♟', n: '♞', b: '♝', r: '♜', q: '♛'
    };

    return (
        <div className="flex flex-col md:flex-row h-screen w-full overflow-hidden bg-[#121314]" onContextMenu={e => e.preventDefault()}>
      <SEO
          title={courseName ? `${courseName} Opening Trainer` : 'Chess Opening Trainer'}
          description={trainerDescription}
          canonicalPath={coursePath}
          structuredData={trainerStructuredData}
        />
            <Sidebar />

            {/* ── BOARD AREA ── */}
            <div className="flex-1 w-full min-h-0 flex flex-col items-center justify-center px-4 pt-4 pb-0 md:p-2 gap-3 md:gap-0">
                {/* ── MOBILE HEADER & INSTRUCTION (Hidden on desktop) ── */}
                <div className="w-full md:hidden flex flex-col gap-4 max-w-[500px]">
                   {/* Mobile Header (Matches Inspiration) */}
                   <div className="flex items-center justify-between w-full">
                       <button onClick={() => window.history.back()} className="w-9 h-9 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 text-white transition-colors">
                           <ChevronLeft className="w-5 h-5" />
                       </button>
                       <div className="flex items-center gap-2 bg-[#8B5CF6]/10 px-4 py-2 rounded-xl border border-[#8B5CF6]/20 shadow-[0_0_15px_rgba(139,92,246,0.15)]">
                           {playMode === 'practice' ? <Target className="w-4 h-4 text-red-500" /> : <BookOpen className="w-4 h-4 text-[#8B5CF6]" />}
                           <span className="text-[13px] font-bold text-white tracking-wide">{playMode === 'practice' ? 'Practice' : courseName}</span>
                           <span className="text-[11px] text-[#dab9ff] font-mono ml-1 font-bold">
                               #{playMode === 'practice' ? practiceStats.mastered.length + practiceStats.needsReview.length + 1 : currentPlyIndex}
                           </span>
                       </div>
                   </div>
                   
                   {/* Mobile Instruction Bubble (Matches Inspiration) */}
                   <div className="w-full bg-[#f8f9fa] text-neutral-900 p-4 rounded-2xl shadow-xl border border-black/5 relative relative z-10">
                      <div className="font-semibold text-[15px] leading-snug tracking-tight">
                         {playMode === 'practice' ? (
                             "Practice Mode Active: No hints allowed."
                         ) : (
                             isComplete ? "🎉 Variation Mastered! Ready for the next one?" : (isEditing ? "Reviewing past moves..." : currentInstruction || "Your turn!")
                         )}
                      </div>
                      <div className="absolute -bottom-2 left-6 w-4 h-4 bg-[#f8f9fa] transform rotate-45 border-r border-b border-black/5" />
                   </div>
                </div>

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
                                <div className="max-h-[400px] overflow-y-auto styled-scroll">
                                    {openings.map((line, idx) => (
                                        <button
                                            key={line.id}
                                            onClick={() => changeLine(idx)}
                                            className={`w-full text-left px-4 py-3 hover:bg-white/5 border-b border-white/5 transition-colors ${currentLineIndex === idx ? 'bg-white/10' : ''}`}
                                        >
                                            <p className={`font-semibold ${currentLineIndex === idx ? 'text-[#8B5CF6]' : 'text-neutral-300'}`}>{line.name}</p>
                                            <p className="text-neutral-500 text-xs mt-1">{line.description}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

              <Chessboard
                {...SHARED_CHESSBOARD_PROPS}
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
            <div className={`hidden md:flex w-full md:w-[380px] shrink-0 flex-col relative overflow-hidden transition-opacity ${isSelectLineOpen ? 'opacity-30' : 'opacity-100'}`} style={{ height: '100vh', backgroundColor: '#0a0a0b', borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
                {/* Subtle glow inside right panel */}
                <div className="absolute top-[-50px] right-[-50px] w-48 h-48 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)' }} />
                
                {/* Desktop Header */}
                <div className="flex flex-col gap-3 p-5 border-b border-white/10 shrink-0 relative z-10">
                    <div className="flex items-center gap-3">
                        {playMode === 'practice' ? (
                            <Target className="w-5 h-5 text-red-500" />
                        ) : (
                            <BookOpen className="w-5 h-5 text-[#8B5CF6]" />
                        )}
                        <span className="text-lg font-bold text-white tracking-wide">
                            {playMode === 'practice' ? 'Practice' : courseName}
                        </span>
                        <span className="ml-auto text-xs text-neutral-500 font-mono font-medium tracking-wider">
                            {playMode === 'practice'
                                ? `Line ${practiceStats.mastered.length + practiceStats.needsReview.length + 1} / ${practiceStats.mastered.length + practiceStats.needsReview.length + practiceQueue.length}`
                                : `Ply ${currentPlyIndex} / ${totalPlies}`
                            }
                        </span>
                    </div>
                    {!showReport && selectedLine && (
                        <div className="mt-1">
                            <button
                                onClick={() => playMode !== 'practice' && setIsSelectLineOpen(true)}
                                className={`group flex items-center justify-between w-full px-3 py-2 rounded-xl border border-white/10 bg-white/5 transition-all outline-none ${playMode !== 'practice' ? 'hover:bg-white/10 hover:border-white/20 cursor-pointer' : 'cursor-default'}`}
                            >
                                <span className={`text-[14px] font-semibold leading-tight ${playMode === 'practice' ? 'text-neutral-500' : 'text-neutral-300 group-hover:text-white transition-colors'}`}>
                                    {playMode === 'practice' ? '???' : selectedLine.name}
                                </span>
                                {playMode !== 'practice' && (
                                    <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-white transition-colors" />
                                )}
                            </button>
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
                                isComplete ? (
                                    <div className="flex flex-col gap-3">
                                        <div className="flex items-center gap-2 text-[#8B5CF6] font-bold text-base">
                                            <span>🎉 Variation Mastered!</span>
                                        </div>
                                        <p className="text-neutral-300 text-sm">
                                            Excellent job completing this line. Ready for the next one?
                                        </p>
                                        <button
                                            onClick={() => {
                                                if (currentLineIndex < openings.length - 1) {
                                                    changeLine(currentLineIndex + 1);
                                                } else {
                                                    resetTrainer();
                                                }
                                            }}
                                            className="mt-2 w-full py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-bold rounded-xl transition-all shadow-lg active:scale-95 flex justify-center items-center gap-2"
                                        >
                                            {currentLineIndex < openings.length - 1 ? 'Play Next Variation' : 'Reset Course'}
                                            {currentLineIndex < openings.length - 1 && <ChevronRight className="w-4 h-4" />}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-2">
                                        <span>{isEditing ? "Reviewing past moves..." : currentInstruction || "Your turn!"}</span>
                                        {!isEditing && playMode === 'learn' && plies[currentPlyIndex] && (
                                            <span className="text-[#dab9ff] opacity-90 text-[13px] italic leading-snug">
                                                💡 {getMoveExplanation(plies[currentPlyIndex].move)}
                                            </span>
                                        )}
                                    </div>
                                )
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

                {/* ── DESKTOP TOOLBAR (Inside Right Panel on desktop only) ── */}
                <div className="hidden md:flex w-full shrink-0 p-3 border-t border-white/10 items-center justify-between bg-[#0a0a0b] relative z-20 overflow-visible mt-auto">
                    {/* Settings Popup Desktop */}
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
                                                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                                                    : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                                            }`}
                                        >
                                            <img src={getKnightPreviewUrl(theme.id)} alt={theme.label} className="w-8 h-8" loading="lazy" />
                                            <span className={`text-[9px] font-bold ${
                                                pieceTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-500'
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
                                                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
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
                                                boardTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-500'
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
                            onClick={() => {
                                if (showHint) {
                                    // Auto-move triggered on double click
                                    const currentPly = plies[currentPlyIndex];
                                    if (currentPly && currentPly.color === playerColor) {
                                        const tempGame = new Chess(gameRef.current.fen());
                                        const move = tempGame.move(currentPly.move);
                                        if (move) {
                                            tryMove(move.from, move.to, move.promotion);
                                        }
                                    }
                                } else {
                                    setShowHint(true);
                                }
                            }}
                            disabled={isEditing || playMode === 'practice' || showReport}
                            className={`flex items-center gap-2 px-4 py-2 rounded-md border border-white/10 transition-colors ${
                                (isEditing || playMode === 'practice' || showReport) ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/5 text-[#8B5CF6]'
                            }`}
                        >
                            <Lightbulb className="w-[18px] h-[18px]" />
                            <span className="text-sm font-semibold">Hint</span>
                        </button>

                        <div className="relative">
                            {isModeOpen && (
                                <div ref={modeMenuRef} className="absolute bottom-[110%] right-0 w-64 bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden py-2 font-medium z-20">
                                    <button onClick={startLearnMode} className={`flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left ${playMode === 'learn' ? 'bg-white/5' : 'group'}`}>
                                        <BookOpen className={`w-6 h-6 flex-shrink-0 ${playMode === 'learn' ? 'text-[#8B5CF6]' : 'text-[#8B5CF6] opacity-50 group-hover:opacity-100'}`} />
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
                            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-colors ${currentPlyIndex === 0 ? 'text-neutral-600 bg-white/5 cursor-not-allowed' : 'bg-white/10 hover:bg-white/20 text-white shadow-lg'}`}
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </button>
                        <button
                            onClick={goToNextStep}
                            disabled={currentPlyIndex >= maxPlyReached}
                            className={`w-8 h-8 flex items-center justify-center rounded transition-all duration-200 ${currentPlyIndex >= maxPlyReached ? 'text-neutral-600 cursor-not-allowed' : 'hover:bg-white/10 hover:scale-110 text-neutral-300 hover:text-white'}`}
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* ── MOBILE TOOLBAR ── */}
            {/* The mobile toolbar appears below the Board Area and is separated out natively */}
            <div className="md:hidden w-full flex-shrink-0 bg-[#0a0a0b] border-t border-white/10 z-20 pb-safe">
                <div className="flex items-center justify-between p-3 relative">
                {isSettingsOpen && (
                    <div className="absolute bottom-[110%] left-2 w-72 bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden text-[13px] font-semibold text-neutral-300 z-[100]">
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
                                                ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                                                : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 hover:scale-105'
                                        }`}
                                    >
                                        <img src={getKnightPreviewUrl(theme.id)} alt={theme.label} className="w-8 h-8" loading="lazy" />
                                        <span className={`text-[9px] font-bold ${
                                            pieceTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-500'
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
                                                ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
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
                                            boardTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-500'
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
                    className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-white/10 hover:scale-105 text-neutral-400 hover:text-white transition-all duration-200"
                >
                    <Settings className="w-[18px] h-[18px]" />
                </button>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => {
                            if (showHint) {
                                const currentPly = plies[currentPlyIndex];
                                if (currentPly && currentPly.color === playerColor) {
                                    const tempGame = new Chess(gameRef.current.fen());
                                    const move = tempGame.move(currentPly.move);
                                    if (move) { tryMove(move.from, move.to, move.promotion); }
                                }
                            } else { setShowHint(true); }
                        }}
                        disabled={isEditing || playMode === 'practice' || showReport}
                        className={`flex items-center gap-2 px-4 py-2 rounded-md border border-white/10 transition-colors ${
                            (isEditing || playMode === 'practice' || showReport) ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/5 text-[#8B5CF6]'
                        }`}
                    >
                        <Lightbulb className="w-[18px] h-[18px]" />
                        <span className="text-sm font-semibold">Hint</span>
                    </button>

                    <div className="relative z-[100]">
                        {isModeOpen && (
                            <div className="absolute bottom-[110%] right-0 w-64 bg-[#1f2024] border border-white/10 rounded-xl shadow-2xl overflow-hidden py-2 font-medium">
                                <button onClick={startLearnMode} className={`flex items-center gap-4 w-full px-4 py-3 hover:bg-white/5 transition-colors text-left ${playMode === 'learn' ? 'bg-white/5' : 'group'}`}>
                                    <BookOpen className={`w-6 h-6 flex-shrink-0 ${playMode === 'learn' ? 'text-[#8B5CF6]' : 'text-[#8B5CF6] opacity-50 group-hover:opacity-100'}`} />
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
                            </div>
                        )}
                        <button
                            onClick={() => setIsModeOpen(!isModeOpen)}
                            className="flex items-center gap-2 px-5 py-2 rounded-md border border-white/10 hover:bg-white/10 hover:border-white/30 text-neutral-300 hover:text-white transition-all duration-200"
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
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4">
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
                            <span className="text-neutral-500 text-3xl font-medium tracking-normal"> / {practiceStats.mastered.length + practiceStats.needsReview.length} lines mastered</span>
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
                                <h3 className="text-sm font-bold text-purple-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                    Mastered ({practiceStats.mastered.length})
                                </h3>
                                {practiceStats.mastered.length > 0 ? (
                                    <ul className="text-sm space-y-2 max-h-60 overflow-y-auto pr-2 styled-scroll">
                                        {practiceStats.mastered.map((name, i) => (
                                            <li key={i} className="flex items-start gap-3 p-2 hover:bg-white/5 rounded-lg transition-colors">
                                                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                                                    <div className="w-2 h-2 rounded-full bg-purple-500"></div>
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
                            className="w-full py-4 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-lg font-bold rounded-2xl transition-all shadow-xl active:scale-[0.98]"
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
