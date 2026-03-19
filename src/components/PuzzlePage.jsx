import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { Link } from 'react-router-dom';
import { Crown, BookOpen, ChevronDown, Heart, Trophy, Puzzle, Lightbulb, RefreshCw, ArrowLeft, CheckCircle2, XCircle, SkipForward } from 'lucide-react';
import { fetchDailyPuzzle, fetchRandomPuzzle } from '../utils/puzzleLogic';
import { openingsByCourse } from '../data/openingsByCourse';
import { getSavedTheme, buildCustomPieces, getSavedBoardTheme, getBoardColors } from '../utils/pieceThemes.jsx';

// Reusing same openings list from Analysis/ChessTrainer
const OPENINGS_LIST = [
  { id: 'scotch', name: 'Scotch Game' }, { id: 'italian', name: 'Italian Game' },
  { id: 'ruy-lopez', name: 'Ruy Lopez' }, { id: 'london', name: 'London System' },
  { id: 'vienna', name: 'Vienna Gambit' }, { id: 'vienna-counter', name: 'Vienna Counter' },
  { id: 'vienna-game', name: 'Vienna Game' }, { id: 'fried-liver', name: 'Fried Liver Attack' },
  { id: 'kings-gambit', name: "King's Gambit" }, { id: 'danish-gambit', name: 'Danish Gambit' },
  { id: 'sicilian', name: 'Sicilian Defense' }, { id: 'alapin-sicilian', name: 'Alapin Sicilian' },
  { id: 'caro-kann', name: 'Caro-Kann Defense' }, { id: 'french-gambit', name: 'French Gambit' },
  { id: 'scandinavian', name: 'Scandinavian' }, { id: 'petrov', name: 'Petrov Defence' },
  { id: 'english', name: 'English Opening' }, { id: 'qga', name: "Queen's Gambit Acc." },
  { id: 'qgd', name: "Queen's Gambit Dec." }, { id: 'rousseau', name: 'Rousseau Gambit' },
  { id: 'traxler', name: 'Traxler Counter' }, { id: 'bishops-opening', name: "Bishop's Opening" },
  { id: 'albin-countergambit', name: 'Albin Countergambit' }, { id: 'stafford-gambit', name: 'Stafford Gambit' },
  { id: 'englund-gambit', name: 'Englund Gambit' }, { id: 'ponziani', name: 'Ponziani Opening' },
  { id: 'alien', name: 'Alien Gambit' }, { id: 'jobava-london', name: 'Jobava London' },
  { id: 'kings-indian', name: "King's Indian" },
];

const moveSound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3');
const captureSound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3');
const notifySound = new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/notify.mp3');

const PuzzlePage = () => {
    const [puzzleData, setPuzzleData] = useState(null);
    const [status, setStatus] = useState('loading'); // loading, ready, playing, solved, failed
    const [errorMessage, setErrorMessage] = useState('');
    const [mode, setMode] = useState('dashboard'); // 'dashboard', 'daily', 'practice'
    
    const [fen, setFen] = useState('start');
    const [stepIndex, setStepIndex] = useState(0);
    const [hintUsed, setHintUsed] = useState(false);
    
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

    const game = useRef(new Chess());

    useEffect(() => {
        const updateSize = () => {
            const vh = window.innerHeight;
            const vw = window.innerWidth;
            const sidePanelW = vw >= 768 ? 380 : 0;
            const leftSidebarW = vw >= 768 ? 160 : 0;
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

    const loadPuzzle = async (forcedMode = null) => {
        const currentMode = forcedMode || mode;
        
        if (currentMode === 'dashboard') {
            setStatus('ready');
            setFen('start');
            setPuzzleData(null);
            return;
        }

        try {
            setStatus('loading');
            setErrorMessage('');
            
            const data = await (currentMode === 'daily' ? fetchDailyPuzzle() : fetchRandomPuzzle());
            setPuzzleData(data);
            
            if (data.isDaily) {
                // Set up board just before the blunder
                game.current.load(data.fenBeforeBlunder);
                setFen(data.fenBeforeBlunder);
                setStepIndex(0);
                setHintUsed(false);
                
                // Wait 1 second, then animate the blunder
                setTimeout(() => {
                    const move = game.current.move(data.blunderMove);
                    if (move) {
                        if (game.current.inCheck()) checkSound?.play().catch(() => {});
                        else if (move.captured) captureSound?.play().catch(() => {});
                        else moveSound?.play().catch(() => {});
                        setFen(game.current.fen());
                    }
                    setStatus('playing');
                }, 1000);
            } else {
                // Practice sequence starts exactly on user's turn
                game.current.load(data.fenBeforeBlunder);
                setFen(data.fenBeforeBlunder);
                setStepIndex(0);
                setHintUsed(false);
                setStatus('playing');
            }
        } catch (err) {
            setStatus('failed');
            setErrorMessage('Failed to load puzzle. Please try again later.');
        }
    };

    // Reload puzzle when mode changes
    useEffect(() => {
        loadPuzzle(mode);
    }, [mode]);

    const moveSound = useMemo(() => typeof Audio !== 'undefined' ? new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3') : null, []);
    const captureSound = useMemo(() => typeof Audio !== 'undefined' ? new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3') : null, []);
    const notifySound = useMemo(() => typeof Audio !== 'undefined' ? new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/notify.mp3') : null, []);
    const checkSound = useMemo(() => typeof Audio !== 'undefined' ? new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-check.mp3') : null, []);

    // Set volumes
    useEffect(() => {
        if (moveSound) moveSound.volume = 0.5;
        if (captureSound) captureSound.volume = 0.5;
        if (notifySound) notifySound.volume = 0.5;
        if (checkSound) checkSound.volume = 0.5;
    }, [moveSound, captureSound, notifySound, checkSound]);

    const handlePieceDrop = (sourceSquare, targetSquare, piece) => {
        if (status !== 'playing' && status !== 'failed_move') return false;

        const promotion = piece[1].toLowerCase() ?? 'q';
        const uciMove = sourceSquare + targetSquare + (piece.charAt(1).toLowerCase() === 'p' && (targetSquare.charAt(1) === '8' || targetSquare.charAt(1) === '1') ? promotion : '');
        
        // Puzzle solution is essentially UCI moves
        const expectedMove = puzzleData.solution[stepIndex];
        
        // Try the move
        let moveObj;
        try {
           moveObj = game.current.move({ from: sourceSquare, to: targetSquare, promotion: promotion });
        } catch(e) {
           return false; // illegal
        }

        if (!moveObj) return false;

        // Compare with expected UCI
        const isCorrect = (sourceSquare + targetSquare) === expectedMove.substring(0, 4) &&
                          (expectedMove.length === 5 ? promotion === expectedMove[4] : true);

        if (isCorrect) {
            // Correct move!
            if (game.current.inCheck()) checkSound?.play().catch(() => {});
            else if (moveObj.captured) captureSound?.play().catch(() => {});
            else moveSound?.play().catch(() => {});
            
            setFen(game.current.fen());
            setStatus('playing');
            setOptionSquares({});
            setHintArrows([]);
            setMoveFrom('');

            const nextStep = stepIndex + 1;
            setStepIndex(nextStep);

            // Is the puzzle over?
            if (nextStep >= puzzleData.solution.length) {
                setTimeout(() => {
                    notifySound.play().catch(()=>{});
                    setStatus('solved');
                }, 300);
            } else {
                // Opponent's reply
                setTimeout(() => {
                    const replyUci = puzzleData.solution[nextStep];
                    const rFrom = replyUci.substring(0, 2);
                    const rTo = replyUci.substring(2, 4);
                    const rProm = replyUci.length === 5 ? replyUci[4] : undefined;
                    
                    const replyObj = game.current.move({ from: rFrom, to: rTo, promotion: rProm });
                    if (replyObj) {
                        if (game.current.inCheck()) checkSound?.play().catch(() => {});
                        else if (replyObj.captured) captureSound?.play().catch(() => {});
                        else moveSound?.play().catch(() => {});
                        setFen(game.current.fen());
                        setStepIndex(nextStep + 1);
                    }
                }, 600);
            }
            return true;
        } else {
            // Wrong move
            game.current.undo();
            setFen(game.current.fen());
            setStatus('failed_move');
            setOptionSquares({});
            setMoveFrom('');
            return false;
        }
    };

    const handleHint = () => {
        if (status !== 'playing' && status !== 'failed_move') return;
        setHintUsed(true);
        const expectedUci = puzzleData.solution[stepIndex];
        const from = expectedUci.substring(0,2);
        const to = expectedUci.substring(2,4);
        
        setHintArrows([[from, to, 'rgba(255, 255, 0, 0.6)']]);
        setTimeout(() => setHintArrows([]), 2500);
    };

    function getMoveOptions(square) {
        if (status !== 'playing' && status !== 'failed_move') return;
        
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
        if (status !== 'playing' && status !== 'failed_move') return;

        if (moveFrom && optionSquares[square]) {
            const pieceStr = game.current.get(moveFrom);
            const pieceStrFormatted = pieceStr ? pieceStr.type + pieceStr.color : '';
            const success = handlePieceDrop(moveFrom, square, pieceStrFormatted);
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
        <div className="flex flex-col md:flex-row h-screen text-white overflow-hidden bg-[#1a1c20]" onContextMenu={e => e.preventDefault()}>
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
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span className="text-[12px] font-semibold truncate">Analysis</span>
                </Link>

                <Link to="/puzzles" className="w-full flex items-center gap-2 px-2 py-2 rounded-xl bg-[#4a90e2]/20 hover:bg-[#4a90e2]/30 transition-colors text-[#6ab0ff] hover:text-white mt-1">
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
            <div className="flex-1 w-full min-h-0 flex items-center justify-center p-0 md:p-2">
                <div style={{ width: `${boardSize}px`, height: `${boardSize}px` }} className="relative shadow-2xl rounded-sm">
                    {status === 'loading' && mode !== 'dashboard' && (
                        <div className="absolute inset-0 z-20 bg-black/50 flex flex-col items-center justify-center backdrop-blur-sm rounded-sm">
                            <RefreshCw className="w-8 h-8 text-white animate-spin mb-4" />
                            <p className="text-white font-semibold">Loading Puzzle...</p>
                        </div>
                    )}
                    <Chessboard 
                        id="PuzzleBoard" 
                        position={fen} 
                        onPieceDrop={(source, target, piece) => {
                             setOptionSquares({});
                             setMoveFrom('');
                             return handlePieceDrop(source, target, piece);
                        }}
                        onPieceDragBegin={(piece, sourceSquare) => {
                             setMoveFrom(sourceSquare);
                             getMoveOptions(sourceSquare);
                        }}
                        onPieceDragEnd={() => setOptionSquares({})}
                        onSquareClick={onSquareClick}
                        boardOrientation={puzzleData?.playerColor || 'white'}
                        customDarkSquareStyle={{ backgroundColor: boardColors.dark }}
                        customLightSquareStyle={{ backgroundColor: boardColors.light }}
                        customPieces={customPieces}
                        customSquareStyles={optionSquares}
                        customArrows={hintArrows}
                        animationDuration={300}
                    />
                </div>
            </div>

            {/* ── RIGHT PANEL ── */}
            <div className="w-full md:w-[380px] bg-[#1f2024] flex flex-col h-full border-l border-white/5 z-20 shrink-0">
                {/* Header */}
                <div className="h-14 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-[#1a1c20]">
                    <div className="flex items-center gap-3">
                        {mode !== 'dashboard' && (
                            <button onClick={() => setMode('dashboard')} className="text-neutral-400 hover:text-white transition-colors">
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                        )}
                        <div className="flex items-center gap-2 text-[#6ab0ff]">
                            <Puzzle className="w-5 h-5" />
                            <span className="font-bold text-sm tracking-wide">Puzzles</span>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 styled-scroll">
                    {mode === 'dashboard' ? (
                        <div className="flex flex-col gap-4 h-full">
                            {/* Coach Message Banner */}
                            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-start gap-4">
                                <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                                    <span className="text-xl">🧔</span>
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-amber-400 mb-1">Coach Tommy</h3>
                                    <p className="text-xs text-neutral-300 leading-relaxed">Ready to sharpen your tactical skills? Choose your puzzle adventure!</p>
                                </div>
                            </div>

                            {/* Top Solvers Placeholder */}
                            <div className="mt-2 mb-2">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-[13px] font-bold text-white flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500"/> Top Solvers</h3>
                                    <span className="text-[10px] text-neutral-500 font-bold uppercase cursor-pointer hover:text-white transition-colors">View All &rarr;</span>
                                </div>
                                <div className="flex flex-col gap-2">
                                    {[
                                        {name: 'Mateo_on_yt', score: 7455, str: 738, acc: '86%'},
                                        {name: 'eliminator_crak', score: 3030, str: 14, acc: '91%'},
                                        {name: 'Norway_fighter8', score: 3035, str: 22, acc: '78%'}
                                    ].map((u, i) => (
                                        <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-[10px] font-black text-black">{i+1}</div>
                                                <div className="flex flex-col">
                                                    <span className="text-[12px] font-bold text-neutral-200">{u.name}</span>
                                                    <span className="text-[10px] text-neutral-500 font-mono">{u.score.toLocaleString()}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 text-[10px] font-mono">
                                                <span className="text-amber-500 flex items-center gap-1"><RefreshCw className="w-3 h-3"/> {u.str}</span>
                                                <span className="text-neutral-400 bg-black/40 px-1 rounded">{u.acc}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Huge Action Buttons */}
                            <div className="flex flex-col gap-3 mt-auto pt-4">
                                <button 
                                    onClick={() => setMode('practice')}
                                    className="relative w-full p-4 rounded-xl bg-[#f0b021] hover:bg-[#ffbe2e] transition-all flex flex-col items-center justify-center gap-1 shadow-[0_0_20px_rgba(240,176,33,0.2)] group overflow-hidden"
                                >
                                    <div className="absolute top-2 right-2 px-2 py-0.5 bg-[#1f2024] rounded-md text-[#f0b021] text-[10px] font-black tracking-wider shadow-sm">FREE</div>
                                    <div className="flex items-center gap-2 text-[#1f2024]">
                                        <Puzzle className="w-6 h-6 fill-current" />
                                        <span className="font-extrabold text-lg">Classic Puzzles</span>
                                    </div>
                                    <span className="text-sm text-[#1f2024]/80 font-bold group-hover:text-[#1f2024] transition-colors">Solve tactical problems</span>
                                </button>

                                <button 
                                    onClick={() => setMode('daily')}
                                    className="relative w-full p-4 rounded-xl bg-gradient-to-br from-[#2a2d33] to-[#1f2024] hover:from-[#343840] hover:to-[#2a2d33] border border-white/5 border-b-black/50 transition-all flex flex-col items-center justify-center gap-1 shadow-lg"
                                >
                                    <div className="flex items-center gap-2 text-white">
                                        <BookOpen className="w-5 h-5 text-[#6ab0ff]" />
                                        <span className="font-extrabold text-lg">Daily Puzzle</span>
                                    </div>
                                    <span className="text-sm text-neutral-400 font-semibold">A new challenge every day</span>
                                </button>

                                <button 
                                    disabled
                                    className="relative w-full py-3 px-4 rounded-xl bg-[#1a1c20] border border-white/5 opacity-60 flex flex-col items-center justify-center gap-0.5 cursor-not-allowed"
                                >
                                    <div className="absolute top-2 right-2 text-neutral-500 text-[10px] font-black tracking-wider">SOON</div>
                                    <div className="flex items-center gap-2 text-white/70">
                                        <span className="font-bold text-[15px] flex items-center gap-1">🎯 Mistake Corrector</span>
                                    </div>
                                    <span className="text-[11px] text-neutral-500 font-semibold">Learn from your blunders</span>
                                </button>
                            </div>
                        </div>
                    ) : status === 'failed' ? (
                        <div className="text-center p-6 bg-red-500/10 rounded-xl border border-red-500/20 text-red-400">
                            {errorMessage}
                        </div>
                    ) : (
                        <>
                            {/* Status Banner */}
                            <div className={`p-5 rounded-2xl flex flex-col gap-2 transition-all duration-300 shadow-lg ${
                                status === 'solved' ? 'bg-[#7ba646]/20 border border-[#7ba646]/30' : 
                                status === 'failed_move' ? 'bg-red-500/20 border border-red-500/30' :
                                'bg-white/5 border border-white/10'
                            }`}>
                                <div className="flex items-center gap-3">
                                    {status === 'solved' ? <CheckCircle2 className="w-6 h-6 text-[#7ba646]" /> : 
                                     status === 'failed_move' ? <XCircle className="w-6 h-6 text-red-400" /> : 
                                     <Lightbulb className="w-6 h-6 text-yellow-400" />}
                                    
                                    <h2 className="text-lg font-bold">
                                        {status === 'loading' ? 'Loading...' :
                                         status === 'playing' ? (puzzleData?.playerColor === 'white' ? 'White to Move' : 'Black to Move') :
                                         status === 'failed_move' ? 'Incorrect Move' : 'Puzzle Solved!'}
                                    </h2>
                                </div>
                                
                                <p className="text-sm text-neutral-400">
                                    {status === 'playing' && 'Find the best move in this position.'}
                                    {status === 'failed_move' && 'That is not the correct solution. Try again!'}
                                    {status === 'solved' && 'Excellent! You found the winning sequence.'}
                                </p>
                            </div>

                            {/* Puzzle Info */}
                            {puzzleData && (
                                <div className="flex flex-col gap-3">
                                    <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Puzzle Details</h3>
                                    <div className="bg-[#111215] p-4 rounded-xl space-y-3">
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-neutral-400">Rating</span>
                                            <span className="font-bold text-white">{puzzleData.rating}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="text-neutral-400">Themes</span>
                                            <div className="flex flex-wrap justify-end gap-1">
                                                {puzzleData.themes.slice(0, 3).map(t => (
                                                    <span key={t} className="px-2 py-0.5 bg-white/10 text-xs rounded text-neutral-300 truncate max-w-[120px]">{t}</span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="mt-auto pt-6 flex flex-col gap-3">
                                <div className="flex gap-3">
                                    <button 
                                        onClick={handleHint}
                                        disabled={status !== 'playing' && status !== 'failed_move'}
                                        className="flex-1 py-3 rounded-xl bg-[#2a2d33] hover:bg-[#343840] transition-colors flex justify-center items-center gap-2 font-bold disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >
                                        <Lightbulb className="w-4 h-4 text-yellow-500" />
                                        Get a Hint
                                    </button>
                                    {mode === 'daily' ? (
                                        <button 
                                            onClick={() => loadPuzzle('daily')}
                                            className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors flex justify-center items-center gap-2 font-bold text-sm text-neutral-300"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                            Restart
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={() => loadPuzzle('practice')}
                                            className="flex-1 py-3 rounded-xl bg-[#6ab0ff]/20 hover:bg-[#6ab0ff]/30 text-[#6ab0ff] transition-colors flex justify-center items-center gap-2 font-bold text-sm"
                                        >
                                            <SkipForward className="w-4 h-4 fill-current" />
                                            {status === 'solved' ? 'Next Puzzle' : 'Skip Puzzle'}
                                        </button>
                                    )}
                                </div>
                                <button onClick={() => setMode('dashboard')} className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors flex justify-center items-center gap-2 font-bold text-[12px] text-neutral-400 shadow-sm border border-white/5">
                                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Puzzle Menu
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PuzzlePage;
