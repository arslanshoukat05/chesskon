import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import SEO from './SEO';
import { Link, useLocation } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight, RefreshCw, Upload, Activity, Settings, ArrowLeft, RotateCcw, ArrowRight, Crown, BookOpen, Heart, Trophy, ChevronDown, Globe, RotateCw, FileText, Puzzle } from 'lucide-react';
import { ChesscomIcon, LichessIcon } from './icons/BrandIcons';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { analyzePGN, cpToWinProb } from '../utils/AnalysisLogic';
import { supportsSharedArrayBuffer } from '../utils/ChessEngine';
import { fetchHybridEval } from '../utils/DatabaseAPI';
import FetchGames from './FetchGames';
import analysisLogo from '../assets/analysis.svg';
import rotateBoardIcon from '../assets/rotate board.svg';
import Sidebar from './Sidebar';
import { PIECE_THEMES, SHARED_CHESSBOARD_PROPS, getSavedTheme, saveTheme, buildCustomPieces, getKnightPreviewUrl, BOARD_THEMES, getSavedBoardTheme, saveBoardTheme, getBoardColors } from '../utils/pieceThemes.jsx';
import { playMoveSound, playSound } from '../utils/audio';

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

  { id: 'jobava-london', name: 'Jobava London' },
  { id: 'kings-indian', name: "King's Indian" },
];

const CATEGORY_UI = {
  opening: { label: 'Opening', color: 'text-amber-300', bg: 'bg-[#b6845a]', hex: '#b6845a', icon: 'BK', message: 'A well-known opening move.' },
  forced: { label: 'Forced', color: 'text-slate-300', bg: 'bg-[#64748b]', hex: '#64748b', icon: '⬜', message: 'A forced move.' },
  brilliant: { label: 'Brilliant', color: 'text-teal-300', bg: 'bg-[#1b9e94]', hex: '#1b9e94', icon: '!!', message: 'A brilliant sacrifice!' },
  great: { label: 'Great', color: 'text-sky-300', bg: 'bg-[#5b8baf]', hex: '#5b8baf', icon: '!', message: 'A great critical move.' },
  best: { label: 'Best', color: 'text-lime-300', bg: 'bg-[#8B5CF6]', hex: '#8B5CF6', icon: '★', message: 'You found the best move.' },
  excellent: { label: 'Excellent', color: 'text-lime-200', bg: 'bg-[#8B5CF6]', hex: '#8B5CF6', icon: '+', message: 'An excellent move.' },
  okay: { label: 'Okay', color: 'text-lime-100', bg: 'bg-[#72924f]', hex: '#72924f', icon: '=', message: 'An okay move.' },
  inaccuracy: { label: 'Inaccuracy', color: 'text-yellow-400', bg: 'bg-[#f4ba3e]', hex: '#f4ba3e', icon: '?!', message: 'A small inaccuracy.' },
  mistake: { label: 'Mistake', color: 'text-orange-400', bg: 'bg-[#df7d48]', hex: '#df7d48', icon: '?', message: 'A mistake that gives your opponent an edge.' },
  blunder: { label: 'Blunder', color: 'text-red-400', bg: 'bg-[#bc3321]', hex: '#bc3321', icon: '??', message: 'A serious blunder that changes the game.' }
};

const CATEGORY_ORDER = [
  'opening', 'forced', 'brilliant', 'great', 'best',
  'excellent', 'okay', 'inaccuracy', 'mistake', 'blunder'
];

const ENGINE_OPTIONS = [
  { id: 'stockfish-18-lite-mt', label: 'Stockfish 18 (Multi-Thread)', path: '/stockfish-18-lite.js' },
  { id: 'stockfish-18-lite', label: 'Stockfish 18 Lite (Single)', path: '/stockfish-18-lite-single.js' },
];

/* ── Badge component ── */
const Badge = ({ cat, size = 'md', className = '' }) => {
  const ui = CATEGORY_UI[cat?.toLowerCase()];
  if (!ui) return null;
  const sizeMap = {
    sm: 'w-4 h-4 text-[8px]',
    md: 'w-5 h-5 md:w-6 md:h-6 text-[9px] md:text-[11px]',
    lg: 'w-7 h-7 text-[12px]'
  };
  const sizeClass = sizeMap[size] || sizeMap.md;
  return (
    <div className={`${sizeClass} rounded-full flex items-center justify-center text-white font-bold leading-none ${ui.bg} shadow-sm border border-black/50 ${className}`}>
      <span className={ui.icon.length > 2 ? 'text-[8px] leading-none' : ''}>{ui.icon}</span>
    </div>
  );
};

/* ── Overlay badge on the board ── */
const OverlayBadge = ({ cat, sizePx }) => {
  const ui = CATEGORY_UI[cat?.toLowerCase()];
  if (!ui) return null;
  const fontSize = Math.max(9, Math.floor(sizePx * 0.38));
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold shadow-lg border border-white/70"
      style={{ width: sizePx, height: sizePx, backgroundColor: ui.hex, fontSize }}
    >
      {ui.icon}
    </div>
  );
};

/* ══════════════════════════════════════════════
   Main Analysis Component
   ══════════════════════════════════════════════ */
const Analysis = () => {
  const location = useLocation();
  const [pgnInput, setPgnInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [reportData, setReportData] = useState(null);
  const [currentMoveIndex, setCurrentMoveIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [reviewPhase, setReviewPhase] = useState('summary'); // 'summary' | 'review'
  const [analysisSettings, setAnalysisSettings] = useState({
    engineId: supportsSharedArrayBuffer() ? 'stockfish-18-lite-mt' : 'stockfish-18-lite',
    maxTimeSec: 2,
    multiPV: 2,
    threads: 'auto',
    hash: 128,
    useTime: false,
    depth: 18
  });
  const [boardSize, setBoardSize] = useState(520);
  // Read navigation state from Dashboard for initial values
  const navState = location.state;
  const [inputTab, setInputTab] = useState(() => {
    if (navState?.platform) return navState.platform;
    return 'chess.com';
  });
  const [boardOrientation, setBoardOrientation] = useState('white');
  const [playerNames, setPlayerNames] = useState({ white: 'White', black: 'Black' });
  const [initialUsername, setInitialUsername] = useState(() => {
    if (navState?.username) return navState.username;
    return '';
  });
  const [pieceTheme, setPieceTheme] = useState(getSavedTheme);

  const customPieces = useMemo(() => buildCustomPieces(pieceTheme), [pieceTheme]);

  const handlePieceThemeChange = (themeId) => {
    setPieceTheme(themeId);
    saveTheme(themeId);
  };

  const [boardTheme, setBoardTheme] = useState(getSavedBoardTheme);
  const boardColors = useMemo(() => getBoardColors(boardTheme), [boardTheme]);
  const handleBoardThemeChange = (themeId) => {
    setBoardTheme(themeId);
    saveBoardTheme(themeId);
  };

  const [rightClickedSquares, setRightClickedSquares] = useState({});

  const onSquareRightClick = (square) => {
    setRightClickedSquares(prev => {
      const newSquares = { ...prev };
      if (newSquares[square]) {
        delete newSquares[square];
      } else {
        newSquares[square] = { backgroundColor: 'rgba(235, 97, 80, 0.8)' };
      }
      return newSquares;
    });
  };

  const onSquareClick = () => {
    setRightClickedSquares({});
  };

  const moveListRef = useRef(null);
  const boardWrapRef = useRef(null);
  const boardSizeRef = useRef(0);
  const hybridDebounceRef = useRef(null);
  const abortControllerRef = useRef(null);
  const prevMoveIndexRef = useRef(currentMoveIndex);

  useEffect(() => {
    setRightClickedSquares({});
    if (reportData && currentMoveIndex !== prevMoveIndexRef.current) {
      if (currentMoveIndex > prevMoveIndexRef.current) {
        const move = reportData.history[currentMoveIndex];
        if (move) {
          try {
            const fenBefore = currentMoveIndex === 0 ? reportData.initialFen : reportData.history[currentMoveIndex - 1].fen;
            const temp = new Chess(fenBefore);
            const mv = temp.move(move.san);
            playMoveSound(temp, mv);
          } catch(e) {}
        }
      } else {
        try { playSound('move'); } catch(e) {}
      }
    }
    prevMoveIndexRef.current = currentMoveIndex;
  }, [currentMoveIndex, reportData]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  /* ── Handle PGN auto-analyze from Dashboard navigation ── */
  const hasHandledNavState = useRef(false);
  useEffect(() => {
    if (hasHandledNavState.current) return;
    if (!navState) return;
    hasHandledNavState.current = true;

    if (navState.platform === 'pgn' && navState.pgnData) {
      // Restore newlines that get stripped by single-line input fields
      const restored = navState.pgnData
        .replace(/\]\s*\[/g, ']\n[')       // newline between headers
        .replace(/\]\s*(\d+\.)/g, ']\n\n$1'); // newline before move text
      setPgnInput(restored);
      // Auto-analyze after a tick so state is settled
      setTimeout(() => {
        handleAnalyze(restored);
      }, 200);
    }

    // Clear the navigation state so refreshing doesn't re-trigger
    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Hybrid eval cache (FEN → API result) ── */
  const [hybridCache, setHybridCache] = useState({});
  const [hybridLoading, setHybridLoading] = useState(false);

  /* ── Extract player names from PGN headers ── */
  const extractPlayerNames = (pgn) => {
    const whiteMatch = pgn.match(/\[White\s+"([^"]+)"\]/);
    const blackMatch = pgn.match(/\[Black\s+"([^"]+)"\]/);
    setPlayerNames({
      white: whiteMatch ? whiteMatch[1] : 'White',
      black: blackMatch ? blackMatch[1] : 'Black',
    });
  };

  /* ── Analysis handler ── */
  const handleAnalyze = async (pgnOverride) => {
    const pgn = pgnOverride || pgnInput;
    if (!pgn.trim() || isAnalyzing) return;
    if (pgnOverride) setPgnInput(pgnOverride);
    
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();
    
    extractPlayerNames(pgn);
    setIsAnalyzing(true);
    setIsPlaying(false);
    setCurrentMoveIndex(-1);
    setReviewPhase('summary');

    try {
      const selectedEngine = ENGINE_OPTIONS.find(opt => opt.id === analysisSettings.engineId) || ENGINE_OPTIONS[0];
      const data = await analyzePGN(pgn, setProgressText, {
        ...analysisSettings,
        enginePath: selectedEngine.path,
        abortSignal: abortControllerRef.current.signal
      });
      setReportData(data);
    } catch (e) {
      console.error(e);
      if (e?.message?.includes('aborted')) return;
      if (String(e?.message || '').includes('Engine failed')) {
        alert('Engine failed to load. Please refresh and try again.');
      } else {
        alert('Failed to parse PGN. Try full PGN with headers or SAN moves like "1. e4 e5 2. Nf3 Nc6".');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  /* ── Handoff from FetchGames component ── */
  const handleAnalyzeGame = (pgnString) => {
    handleAnalyze(pgnString);
  };

  /* ── Board rotation ── */
  const toggleBoardOrientation = () => {
    setBoardOrientation(prev => prev === 'white' ? 'black' : 'white');
  };

  /* ── Board sizing (fill Chrome viewport) ── */
  useEffect(() => {
    const updateSize = () => {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      // Side panel plus the desktop sidebar, which now appears at xl and scales by breakpoint.
      const sidePanelW = vw >= 768 ? 400 : 0;
      const leftSidebarW = vw >= 1536 ? 288 : vw >= 1280 ? 264 : 0;
      const availableW = vw - sidePanelW - leftSidebarW - 60; // 60px for eval bar + padding
      const availableH = vh - 56; // 56px for player bars
      const nextSize = Math.max(300, Math.floor(Math.min(availableW, availableH) * 0.95)); // 5% smaller
      if (nextSize && nextSize !== boardSizeRef.current) {
        boardSizeRef.current = nextSize;
        setBoardSize(nextSize);
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  /* ── Derived state ── */
  const currentFen = useMemo(() => {
    if (!reportData) return new Chess().fen();
    if (currentMoveIndex === -1) return reportData.initialFen;
    return reportData.history[currentMoveIndex].fen;
  }, [reportData, currentMoveIndex]);

  const currentEval = useMemo(() => {
    if (!reportData) return { type: 'cp', value: 0 };
    if (currentMoveIndex === -1) return { type: 'cp', value: 30 };
    return reportData.history[currentMoveIndex].evalAfter;
  }, [reportData, currentMoveIndex]);

  const evalPercentage = useMemo(() => {
    if (currentEval.type === 'mate') return currentEval.value > 0 ? 100 : 0;
    return cpToWinProb(currentEval.value);
  }, [currentEval]);

  const graphData = useMemo(() => {
    if (!reportData) return [];
    return reportData.history.map((m, idx) => {
      let wp = 50;
      if (m.evalAfter.type === 'mate') {
        wp = m.evalAfter.value > 0 ? 100 : 0;
      } else {
        wp = cpToWinProb(m.evalAfter.value);
      }
      const val = (wp - 50) / 5;
      return { val, category: m.category, san: m.san, idx };
    });
  }, [reportData]);

  const selectedEngine = useMemo(() => {
    return ENGINE_OPTIONS.find(opt => opt.id === analysisSettings.engineId) || ENGINE_OPTIONS[0];
  }, [analysisSettings.engineId]);

  const activeMove = useMemo(() => {
    if (!reportData || currentMoveIndex === -1) return null;
    return reportData.history[currentMoveIndex];
  }, [reportData, currentMoveIndex]);

  /* ── On-demand hybrid eval (1s debounce, review mode only) ── */
  useEffect(() => {
    if (!reportData || reviewPhase !== 'review' || currentMoveIndex < 0) return;
    const fen = reportData.history[currentMoveIndex]?.fen;
    if (!fen || hybridCache[fen]) return;

    if (hybridDebounceRef.current) clearTimeout(hybridDebounceRef.current);
    setHybridLoading(true);
    hybridDebounceRef.current = setTimeout(async () => {
      try {
        const result = await fetchHybridEval(fen);
        if (result) {
          setHybridCache(prev => ({ ...prev, [fen]: result }));
        }
      } catch { /* ignore */ }
      setHybridLoading(false);
    }, 1000);

    return () => {
      if (hybridDebounceRef.current) clearTimeout(hybridDebounceRef.current);
    };
  }, [currentMoveIndex, reportData, reviewPhase]);

  /* ── Get hybrid data for current position ── */
  const hybridData = useMemo(() => {
    if (!activeMove) return null;
    return hybridCache[activeMove.fen] || null;
  }, [activeMove, hybridCache]);

  /* ── Best move SAN conversion ── */
  const bestMoveSan = useMemo(() => {
    if (!activeMove) return null;
    // Get the position BEFORE this move was played
    const prevFen = currentMoveIndex === 0
      ? reportData?.initialFen
      : reportData?.history[currentMoveIndex - 1]?.fen;
    if (!prevFen) return null;

    const bestUci = activeMove.bestLine?.[0];
    if (!bestUci || bestUci.length < 4) return null;

    try {
      const tempChess = new Chess(prevFen);
      const from = bestUci.slice(0, 2);
      const to = bestUci.slice(2, 4);
      const promotion = bestUci.length > 4 ? bestUci[4] : undefined;
      const mv = tempChess.move({ from, to, promotion });
      return mv ? mv.san : bestUci;
    } catch {
      return bestUci;
    }
  }, [activeMove, currentMoveIndex, reportData]);

  const bestMoveEval = useMemo(() => {
    if (!activeMove?.pvLines?.length) return null;
    return activeMove.pvLines[0]?.score || activeMove.evalBefore;
  }, [activeMove]);

  /* ── Arrow / highlight helpers ── */
  const uciToSquares = (uci) => {
    if (!uci || uci.length < 4) return null;
    return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
  };

  const arrowColorForCategory = (catKey) => {
    switch (catKey) {
      case 'blunder': return '#d9534f';
      case 'mistake': return '#f2994a';
      case 'inaccuracy': return '#f2c94c';
      default: return '#7ed957';
    }
  };

  const getBoardPixelSize = () => boardWrapRef.current?.clientWidth || boardSize || 520;

  const getSquareMetrics = useCallback((square, renderedBoardSize = getBoardPixelSize()) => {
    if (!square || square.length < 2) return null;

    const fileIndex = 'abcdefgh'.indexOf(square[0]);
    const rankNumber = Number.parseInt(square[1], 10);

    if (fileIndex < 0 || !rankNumber) return null;

    const squareSize = renderedBoardSize / 8;
    const column = boardOrientation === 'white' ? fileIndex : 7 - fileIndex;
    const row = boardOrientation === 'white' ? 8 - rankNumber : rankNumber - 1;

    return {
      left: column * squareSize,
      top: row * squareSize,
      squareSize,
      centerX: column * squareSize + squareSize / 2,
      centerY: row * squareSize + squareSize / 2,
    };
  }, [boardOrientation, boardSize]);

  const highlightSquares = useMemo(() => {
    if (!activeMove) return rightClickedSquares;
    const catKey = activeMove.category?.toLowerCase();
    const ui = CATEGORY_UI[catKey];
    if (!ui) return rightClickedSquares;
    const highlightColor = ui.hex;
    const softFill = `${highlightColor}33`;
    return {
      ...rightClickedSquares,
      [activeMove.from]: { boxShadow: `inset 0 0 0 3px ${highlightColor}`, backgroundColor: softFill, ...(rightClickedSquares[activeMove.from] || {}) },
      [activeMove.to]: { boxShadow: `inset 0 0 0 3px ${highlightColor}`, backgroundColor: softFill, ...(rightClickedSquares[activeMove.to] || {}) }
    };
  }, [activeMove, rightClickedSquares]);

  const bestMoveArrow = useMemo(() => {
    if (!activeMove) return null;
    const catKey = activeMove.category?.toLowerCase();

    // Show only the single best move arrow, colored by move quality
    const bestUci = activeMove.bestLine?.[0];
    const bestSquares = uciToSquares(bestUci);
    if (bestSquares) {
      return {
        from: bestSquares.from,
        to: bestSquares.to,
        color: arrowColorForCategory(catKey),
      };
    }

    return null;
  }, [activeMove]);

  /* ── Eval formatting ── */
  const formatEval = (score) => {
    if (!score) return '+0.00';
    if (score.type === 'mate') return `M${Math.abs(score.value)}`;
    const numeric = score.value / 100;
    return `${numeric >= 0 ? '+' : ''}${numeric.toFixed(2)}`;
  };

  /* ── Source indicator ── */
  const SourceBadge = ({ source, loading }) => {
    if (loading) return <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-neutral-400 animate-pulse">⏳</span>;
    if (!source) return null;
    const badges = {
      cloud: { icon: '☁️', label: 'Cloud', bg: 'bg-sky-500/20', text: 'text-sky-300' },
      book: { icon: '📖', label: 'Book', bg: 'bg-amber-500/20', text: 'text-amber-300' },
      tablebase: { icon: '♟', label: 'TB', bg: 'bg-purple-500/20', text: 'text-purple-300' },
      local: { icon: '💻', label: 'Local', bg: 'bg-neutral-500/20', text: 'text-neutral-400' },
    };
    const b = badges[source] || badges.local;
    return (
      <span className={`text-[9px] ${b.bg} ${b.text} px-1.5 py-0.5 rounded font-semibold inline-flex items-center gap-0.5`}>
        <span>{b.icon}</span> {b.label}
      </span>
    );
  };

  /* ── Opening Explorer win bar ── */
  const ExplorerBar = ({ data }) => {
    if (!data || data.source !== 'book') return null;
    return (
      <div className="mt-1.5 px-3 py-2 bg-[#1a1b1f] rounded-lg border border-white/5">
        <div className="flex items-center justify-between text-[10px] text-neutral-400 mb-1">
          <span>📖 Opening Stats ({data.totalGames.toLocaleString()} games)</span>
        </div>
        <div className="flex h-4 rounded overflow-hidden text-[9px] font-bold">
          <div className="bg-slate-200 text-black flex items-center justify-center" style={{ width: `${data.whitePercent}%` }}>
            {data.whitePercent > 8 && `${data.whitePercent}%`}
          </div>
          <div className="bg-neutral-500 text-white flex items-center justify-center" style={{ width: `${data.drawPercent}%` }}>
            {data.drawPercent > 8 && `${data.drawPercent}%`}
          </div>
          <div className="bg-neutral-800 text-neutral-300 flex items-center justify-center" style={{ width: `${data.blackPercent}%` }}>
            {data.blackPercent > 8 && `${data.blackPercent}%`}
          </div>
        </div>
        {data.topMoves?.length > 0 && (
          <div className="mt-1.5 space-y-0.5">
            {data.topMoves.slice(0, 3).map((m, i) => (
              <div key={i} className="flex items-center gap-2 text-[10px] text-neutral-400">
                <span className="text-white font-semibold w-10">{m.san}</span>
                <span className="text-green-400">{m.total ? Math.round(m.white / m.total * 100) : 0}%</span>
                <span className="text-neutral-500">{m.total ? Math.round(m.draws / m.total * 100) : 0}%</span>
                <span className="text-red-400">{m.total ? Math.round(m.black / m.total * 100) : 0}%</span>
                <span className="text-neutral-600 ml-auto">{m.total?.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* ── Settings ── */
  const updateSetting = (key, value) => {
    setAnalysisSettings(prev => ({ ...prev, [key]: value }));
  };

  /* ── Navigation ── */
  const goToStart = () => { setIsPlaying(false); setCurrentMoveIndex(-1); };
  const goToEnd = () => { setIsPlaying(false); reportData && setCurrentMoveIndex(reportData.history.length - 1); };
  const goToNext = useCallback(() => {
    setIsPlaying(false);
    reportData && setCurrentMoveIndex(p => Math.min(reportData.history.length - 1, p + 1));
  }, [reportData]);
  const goToPrev = () => { setIsPlaying(false); setCurrentMoveIndex(p => Math.max(-1, p - 1)); };

  const countCat = (color, cat) => reportData?.categories[color][cat] || 0;

  const togglePlay = () => {
    if (!reportData) return;
    if (isPlaying) { setIsPlaying(false); return; }
    if (currentMoveIndex === -1) setCurrentMoveIndex(0);
    setIsPlaying(true);
  };

  const startReview = () => {
    setReviewPhase('review');
    setCurrentMoveIndex(0);
  };

  const backToSummary = () => {
    setReviewPhase('summary');
    setCurrentMoveIndex(-1);
    setIsPlaying(false);
  };

  /* ── Scroll to active move ── */
  useEffect(() => {
    if (moveListRef.current && reviewPhase === 'review') {
      const activeEl = moveListRef.current.querySelector('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentMoveIndex, reviewPhase]);

  /* ── Auto-play ── */
  useEffect(() => {
    if (!isPlaying || !reportData) return;
    const intervalId = setInterval(() => {
      setCurrentMoveIndex(prev => {
        if (!reportData) return prev;
        const lastIndex = reportData.history.length - 1;
        if (prev >= lastIndex) { setIsPlaying(false); return prev; }
        return prev + 1;
      });
    }, 650);
    return () => clearInterval(intervalId);
  }, [isPlaying, reportData]);

  /* ── Keyboard navigation ── */
  useEffect(() => {
    if (!reportData || reviewPhase !== 'review') return;
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goToNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goToPrev(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reportData, reviewPhase, goToNext]);

  /* ── Board badge overlay ── */
  const renderBoardBadge = () => {
    if (!activeMove || !activeMove.to) return null;
    const catKey = activeMove.category?.toLowerCase();
    if (!catKey) return null;
    const showBadge = ['blunder', 'mistake', 'inaccuracy', 'okay', 'excellent', 'best', 'great', 'brilliant', 'forced', 'opening'].includes(catKey);
    if (!showBadge) return null;
    const squareMetrics = getSquareMetrics(activeMove.to);
    if (!squareMetrics) return null;
    const badgeSize = Math.max(18, Math.floor(squareMetrics.squareSize * 0.36));
    const left = squareMetrics.left + squareMetrics.squareSize * 0.8;
    const top = squareMetrics.top + squareMetrics.squareSize * 0.28;
    return (
      <div className="analysis-board-badge" style={{ left, top }}>
        <OverlayBadge cat={catKey} sizePx={badgeSize} />
      </div>
    );
  };

  const renderBoardArrow = () => {
    if (!bestMoveArrow) return null;

    const renderedBoardSize = getBoardPixelSize();
    const from = getSquareMetrics(bestMoveArrow.from, renderedBoardSize);
    const to = getSquareMetrics(bestMoveArrow.to, renderedBoardSize);

    if (!from || !to) return null;

    const dx = to.centerX - from.centerX;
    const dy = to.centerY - from.centerY;
    const distance = Math.hypot(dx, dy);

    if (!distance) return null;

    const ux = dx / distance;
    const uy = dy / distance;
    const px = -uy;
    const py = ux;
    const shaftInset = from.squareSize * 0.18;
    const arrowHeadLength = Math.max(18, from.squareSize * 0.48);
    const arrowStroke = Math.max(8, from.squareSize * 0.13);
    const arrowHeadWidth = Math.max(12, arrowStroke * 1.75);
    const startX = from.centerX + ux * shaftInset;
    const startY = from.centerY + uy * shaftInset;
    const shaftEndX = to.centerX - ux * arrowHeadLength;
    const shaftEndY = to.centerY - uy * arrowHeadLength;
    const leftX = shaftEndX + px * arrowHeadWidth;
    const leftY = shaftEndY + py * arrowHeadWidth;
    const rightX = shaftEndX - px * arrowHeadWidth;
    const rightY = shaftEndY - py * arrowHeadWidth;
    const arrowOpacity = 0.92;

    return (
      <svg
        className="analysis-board-arrow"
        width={renderedBoardSize}
        height={renderedBoardSize}
        viewBox={`0 0 ${renderedBoardSize} ${renderedBoardSize}`}
      >
        <line
          x1={startX}
          y1={startY}
          x2={shaftEndX}
          y2={shaftEndY}
          stroke={bestMoveArrow.color}
          strokeWidth={arrowStroke}
          opacity={arrowOpacity}
        />
        <polygon
          points={`${to.centerX},${to.centerY} ${leftX},${leftY} ${rightX},${rightY}`}
          fill={bestMoveArrow.color}
          opacity={arrowOpacity}
        />
      </svg>
    );
  };

  /* ── Category message for best move banner ── */
  const getBannerInfo = () => {
    if (!activeMove) return null;
    const catKey = activeMove.category?.toLowerCase();
    const ui = CATEGORY_UI[catKey];
    if (!ui) return null;

    const isNegative = ['blunder', 'mistake', 'inaccuracy', 'okay'].includes(catKey);
    const bannerBg = isNegative ? ui.hex : '#8B5CF6';

    let message = ui.message;
    if (catKey === 'opening' && activeMove.openingName) {
      message = `Opening: ${activeMove.openingName}`;
    }

    return {
      catKey,
      label: ui.label,
      icon: ui.icon,
      message,
      bannerBg,
      bestMoveSan,
      bestMoveEval,
      playedSan: activeMove.san,
      isNegative,
    };
  };

  /* ── Move list rendering ── */
  const renderMovePairs = () => {
    if (!reportData) return null;
    const pairs = [];
    for (let i = 0; i < reportData.history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        w: reportData.history[i],
        wIdx: i,
        b: reportData.history[i + 1] || null,
        bIdx: i + 1
      });
    }

    return (
      <div className="flex flex-col text-sm font-mono" ref={moveListRef}>
        {pairs.map((p) => (
          <div key={p.num} className="flex items-center py-1 px-2 hover:bg-white/5 transition-colors">
            <div className="w-8 text-neutral-500 font-semibold text-xs">{p.num}.</div>

            <button
              data-active={currentMoveIndex === p.wIdx}
              className={`flex-1 flex items-center gap-1.5 cursor-pointer transition-colors px-2 py-1 rounded ${currentMoveIndex === p.wIdx ? 'bg-white/10 font-bold text-white' : 'text-neutral-300 hover:text-white'}`}
              onClick={() => setCurrentMoveIndex(p.wIdx)}
            >
              <Badge cat={p.w.category.toLowerCase()} size="sm" />
              <span className={`truncate ${CATEGORY_UI[p.w.category.toLowerCase()]?.color || ''}`}>{p.w.san}</span>
            </button>

            {p.b ? (
              <button
                data-active={currentMoveIndex === p.bIdx}
                className={`flex-1 flex items-center gap-1.5 cursor-pointer transition-colors px-2 py-1 rounded ${currentMoveIndex === p.bIdx ? 'bg-white/10 font-bold text-white' : 'text-neutral-300 hover:text-white'}`}
                onClick={() => setCurrentMoveIndex(p.bIdx)}
              >
                <Badge cat={p.b.category.toLowerCase()} size="sm" />
                <span className={`truncate ${CATEGORY_UI[p.b.category.toLowerCase()]?.color || ''}`}>{p.b.san}</span>
              </button>
            ) : (
              <div className="flex-1" />
            )}
          </div>
        ))}
      </div>
    );
  };

  /* ── Graph dot with category color ── */
  const CustomDot = (props) => {
    const { cx, cy, index } = props;
    if (index !== currentMoveIndex || !reportData) return null;
    const move = reportData.history[index];
    const catKey = move?.category?.toLowerCase();
    const ui = CATEGORY_UI[catKey];
    return (
      <circle cx={cx} cy={cy} r={5} fill={ui?.hex || '#fff'} stroke="#fff" strokeWidth={2} />
    );
  };

  /* ══════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════ */
  return (
    <div className="analysis-root flex flex-col md:flex-row h-screen text-white overflow-hidden">
        <SEO
          title="Chess Game Analysis with Stockfish 18"
          description="Analyze chess games free in your browser with Stockfish 18, PGN import, and account lookup for Chess.com and Lichess on Chesskon."
        />
      <Sidebar />

      {/* ── BOARD AREA ── */}
      <div className="flex-1 w-full min-h-0 flex flex-col items-center justify-center p-4 md:p-6 gap-2">
        {/* Top player bar — shows the opponent side */}
        {(() => {
          const topColor = boardOrientation === 'white' ? 'black' : 'white';
          const topName = topColor === 'white' ? playerNames.white : playerNames.black;
          const topAccuracy = reportData ? (topColor === 'white' ? reportData.accuracy.white : reportData.accuracy.black) : null;
          const topBg = topColor === 'black' ? 'bg-neutral-700' : 'bg-slate-200';
          const topText = topColor === 'black' ? '' : 'text-black';
          const topIcon = topColor === 'black' ? '♚' : '♔';
          return (
            <div className="analysis-player-strip w-full flex justify-between items-center px-3 py-2 text-[12px] text-neutral-400" style={{ maxWidth: `${boardSize + 64}px` }}>
              <div className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded ${topBg} flex items-center justify-center text-[10px] font-bold ${topText}`}>{topIcon}</div>
                <span className="font-semibold tracking-wide">{topName}</span>
              </div>
              {topAccuracy && <span className="font-mono text-[11px] bg-black/40 px-2 py-0.5 rounded">{topAccuracy}</span>}
            </div>
          );
        })()}

        {/* Board + Eval Bar wrapper */}
        <div className="w-full flex gap-3 items-stretch justify-center" style={{ maxWidth: `${boardSize + 64}px`, height: `${boardSize}px` }}>
          {/* Eval bar */}
          <div className="analysis-eval-bar w-7 md:w-8 flex flex-col rounded-xl overflow-hidden relative shrink-0">
            <div
              className="absolute bottom-0 w-full bg-slate-200 transition-all duration-300"
              style={{ height: `${boardOrientation === 'white' ? evalPercentage : (100 - evalPercentage)}%` }}
            />
            <div className="absolute top-1/2 w-full h-[1px] bg-neutral-600 z-10" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <span className="text-[10px] md:text-xs font-bold font-mono rotate-[-90deg] whitespace-nowrap text-white mix-blend-difference drop-shadow-md">
                {formatEval(currentEval)}
              </span>
            </div>
          </div>

          {/* Board */}
          <div className="flex-1 min-w-0 flex items-center justify-center">
            <div className="analysis-board-shell app-board-shell relative w-full aspect-square flex items-center justify-center" style={{ maxWidth: `${boardSize}px`, maxHeight: `${boardSize}px` }}>
              <div ref={boardWrapRef} className="relative w-full h-full overflow-hidden">
                <Chessboard
                  {...SHARED_CHESSBOARD_PROPS}
                  position={currentFen}
                  arePiecesDraggable={false}
                  boardOrientation={boardOrientation}
                  customDarkSquareStyle={{ backgroundColor: boardColors.dark }}
                  customLightSquareStyle={{ backgroundColor: boardColors.light }}
                  customSquareStyles={highlightSquares}
                  customPieces={customPieces}
                  boardWidth={boardSize || 520}
                  onSquareRightClick={onSquareRightClick}
                  onSquareClick={onSquareClick}
                />
                {renderBoardArrow()}
                {renderBoardBadge()}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom player bar + rotate button */}
        {(() => {
          const botColor = boardOrientation;
          const botName = botColor === 'white' ? playerNames.white : playerNames.black;
          const botAccuracy = reportData ? (botColor === 'white' ? reportData.accuracy.white : reportData.accuracy.black) : null;
          const botBg = botColor === 'black' ? 'bg-neutral-700' : 'bg-slate-200';
          const botText = botColor === 'black' ? '' : 'text-black';
          const botIcon = botColor === 'black' ? '♚' : '♔';
          return (
            <div className="analysis-player-strip w-full flex justify-between items-center px-3 py-2 text-[12px] text-neutral-400" style={{ maxWidth: `${boardSize + 64}px` }}>
              <div className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded ${botBg} flex items-center justify-center text-[10px] font-bold ${botText}`}>{botIcon}</div>
                <span className="font-semibold tracking-wide">{botName}</span>
              </div>
              <div className="flex items-center gap-2">
                {botAccuracy && <span className="font-mono text-[11px] bg-black/40 px-2 py-0.5 rounded">{botAccuracy}</span>}
                <button
                  onClick={toggleBoardOrientation}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
                  title="Flip board"
                >
                  <img src={rotateBoardIcon} alt="Flip board" className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── RIGHT: Side Panel ── */}
      <div className="w-full md:w-[380px] lg:w-[400px] analysis-panel analysis-side-panel border-l border-white/5 flex flex-col max-h-screen shrink-0">

        {/* ── Source Selection Panel (no report yet) ── */}
        {!reportData && !isAnalyzing && (
          <div className="p-5 flex flex-col gap-4 h-full">
            <div className="flex items-start justify-between">
              <h2 className="font-bold text-xl flex flex-col">
                <img src={analysisLogo} alt="Analysis" className="w-8 h-8 mb-2" />
                Game Review
              </h2>
              <button
                onClick={() => setShowSettings(true)}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-neutral-300"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            {/* ── 3 Source Cards (Chess.com / Lichess / PGN) ── */}
            <div className="grid grid-cols-3 gap-2">
              {/* Chess.com */}
              <button
                onClick={() => setInputTab('chess.com')}
                className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl border-2 transition-all ${
                  inputTab === 'chess.com'
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 shadow-lg shadow-[#8B5CF6]/10'
                    : 'border-white/[0.06] bg-[#1E1E22] hover:bg-[#282a2f] hover:border-white/10'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${
                  inputTab === 'chess.com' ? 'bg-[#8B5CF6] text-white' : 'bg-white/5 text-neutral-400'
                }`}>
                  <ChesscomIcon className="w-5 h-5" />
                </div>
                <span className={`text-[11px] font-bold ${
                  inputTab === 'chess.com' ? 'text-[#8B5CF6]' : 'text-neutral-400'
                }`}>Chess.com</span>
              </button>

              {/* Lichess */}
              <button
                onClick={() => setInputTab('lichess')}
                className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl border-2 transition-all ${
                  inputTab === 'lichess'
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 shadow-lg shadow-[#8B5CF6]/10'
                    : 'border-white/[0.06] bg-[#1E1E22] hover:bg-[#282a2f] hover:border-white/10'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${
                  inputTab === 'lichess' ? 'bg-white text-black' : 'bg-white/5 text-neutral-400'
                }`}>
                  <LichessIcon className="w-5 h-5" />
                </div>
                <span className={`text-[11px] font-bold ${
                  inputTab === 'lichess' ? 'text-[#8B5CF6]' : 'text-neutral-400'
                }`}>Lichess.org</span>
              </button>

              {/* PGN */}
              <button
                onClick={() => setInputTab('pgn')}
                className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl border-2 transition-all ${
                  inputTab === 'pgn'
                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 shadow-lg shadow-[#8B5CF6]/10'
                    : 'border-white/[0.06] bg-[#1E1E22] hover:bg-[#282a2f] hover:border-white/10'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg ${
                  inputTab === 'pgn' ? 'bg-[#06B6D4] text-white' : 'bg-white/5 text-neutral-400'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>
                <span className={`text-[11px] font-bold ${
                  inputTab === 'pgn' ? 'text-[#8B5CF6]' : 'text-neutral-400'
                }`}>PGN</span>
              </button>
            </div>

            {/* ── Tab content ── */}
            {inputTab === 'pgn' ? (
              <>
                <div className="analysis-panel-subtle border border-white/10 rounded-xl p-4 shadow-lg">
                  <h3 className="font-semibold text-[14px] mb-2">Load game from PGN</h3>
                  <textarea
                    value={pgnInput}
                    onChange={e => setPgnInput(e.target.value)}
                    placeholder={"[Event \"Casual Game\"]\n[White \"Player1\"]\n[Black \"Player2\"]\n\n1. e4 e5 2. Nf3 ..."}
                    className="w-full h-36 bg-[#0f1012] border border-white/5 rounded-lg p-3 text-sm text-neutral-300 placeholder-neutral-600 focus:outline-none focus:border-[#8B5CF6]/60 resize-none font-mono"
                  />
                  <button className="w-full mt-2 py-2 bg-[#26282d] hover:bg-[#2e3137] text-sm font-semibold rounded-lg border border-white/5 flex items-center justify-center gap-2 transition-colors">
                    <Upload className="w-4 h-4" /> Upload PGN File
                  </button>
                </div>
                <button
                  onClick={() => handleAnalyze()}
                  disabled={!pgnInput.trim() || isAnalyzing}
                  className="w-full py-3.5 bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-lg flex justify-center items-center gap-2 text-[15px]"
                >
                  <Activity className="w-5 h-5" /> Analyze Game
                </button>
              </>
            ) : (
              <FetchGames platform={inputTab} onSelectGame={handleAnalyzeGame} initialUsername={initialUsername} />
            )}
          </div>
        )}

        {/* ── Analyzing spinner ── */}
        {isAnalyzing && (() => {
          const pctMatch = progressText.match(/(\d+)%/);
          const pct = pctMatch ? parseInt(pctMatch[1], 10) : 0;
          return (
            <div className="p-8 flex flex-col items-center justify-center h-full gap-5">
              <RefreshCw className="w-10 h-10 text-[#8B5CF6] animate-spin" />
              <div className="text-center">
                <p className="font-bold text-xl mb-2">Analyzing Game...</p>
                <p className="text-sm text-neutral-400 font-mono tracking-wide">{progressText}</p>
              </div>
              <div className="w-48 h-2 bg-neutral-800 rounded-full overflow-hidden mt-4">
                <div 
                  className="h-full bg-[#8B5CF6] rounded-full transition-all duration-300 ease-out" 
                  style={{ width: `${pct}%` }} 
                />
              </div>
            </div>
          );
        })()}

        {/* ══════ PHASE 1: Summary ══════ */}
        {reportData && !isAnalyzing && reviewPhase === 'summary' && (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-[#24262b] border-b border-white/5 shrink-0">
              <img src={analysisLogo} alt="Analysis" className="w-5 h-5" />
              <span className="font-bold text-[15px]">Game Review</span>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[10px] text-neutral-500 font-mono">
                  {analysisSettings.useTime ? `time ${analysisSettings.maxTimeSec}s` : `d${analysisSettings.depth}`} · {selectedEngine.label}
                </span>
                <button onClick={() => setShowSettings(true)} className="p-1.5 text-neutral-400 hover:text-white transition-colors" title="Settings">
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto styled-scroll">
              {/* Eval graph */}
              <div className="h-[80px] w-full bg-[#1a1b1f] border-b border-[#333]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={graphData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="san" hide />
                    <YAxis domain={[-10, 10]} hide />
                    <ReferenceLine y={0} stroke="#555" strokeDasharray="3 3" />
                    <Area type="monotone" dataKey="val" stroke="#fff" fill="#8B5CF6" fillOpacity={0.15} strokeWidth={1.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Players + Accuracy */}
              <div className="flex justify-around items-start px-4 py-4 border-b border-[#2a2a2a]">
                {/* White */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded bg-slate-200 border-2 border-[#444] flex items-center justify-center">
                    <span className="text-black font-bold text-lg">♔</span>
                  </div>
                  <span className="font-semibold text-[12px] text-neutral-300 max-w-[90px] truncate text-center">{playerNames.white}</span>
                  <div className="bg-white text-black font-black text-lg px-3 py-1 rounded shadow">{reportData.accuracy.white}</div>
                  {reportData.estimatedElo && (
                    <div className="flex flex-col items-center mt-1">
                      <span className="text-[11px] text-neutral-400 font-mono">~{reportData.estimatedElo.white} Elo</span>
                      <span className="text-[9px] text-neutral-500 font-mono mt-0.5">{reportData.acpl.white} ACPL</span>
                    </div>
                  )}
                </div>

                {/* Label */}
                <div className="flex flex-col items-center justify-center pt-2">
                  <span className="text-[11px] text-neutral-500 uppercase tracking-wider font-bold">Accuracy</span>
                </div>

                {/* Black */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded bg-[#333] border-2 border-[#8B5CF6] flex items-center justify-center">
                    <span className="text-white font-bold text-lg">♚</span>
                  </div>
                  <span className="font-semibold text-[12px] text-neutral-300 max-w-[90px] truncate text-center">{playerNames.black}</span>
                  <div className="bg-[#2c2b29] text-white font-black text-lg px-3 py-1 rounded border border-[#444]">{reportData.accuracy.black}</div>
                  {reportData.estimatedElo && (
                    <div className="flex flex-col items-center mt-1">
                      <span className="text-[11px] text-neutral-400 font-mono">~{reportData.estimatedElo.black} Elo</span>
                      <span className="text-[9px] text-neutral-500 font-mono mt-0.5">{reportData.acpl.black} ACPL</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Classification table */}
              <div className="flex flex-col px-4 py-3 gap-0.5">
                {CATEGORY_ORDER.map(catKey => {
                  const ui = CATEGORY_UI[catKey];
                  const wCount = countCat('w', catKey);
                  const bCount = countCat('b', catKey);
                  return (
                    <div key={catKey} className="flex items-center justify-between py-1.5 px-1 rounded hover:bg-white/5 transition-colors cursor-default">
                      <span className="font-bold text-[14px] w-8 text-center" style={{ color: wCount > 0 ? '#fff' : '#555' }}>
                        {wCount}
                      </span>
                      <div className="flex items-center gap-2 justify-center flex-1">
                        <span className={`text-[12px] font-bold capitalize ${ui.color} opacity-80`}>{ui.label}</span>
                        <Badge cat={catKey} size="sm" />
                      </div>
                      <span className="font-bold text-[14px] w-8 text-center" style={{ color: bCount > 0 ? '#fff' : '#555' }}>
                        {bCount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Start Review button */}
            <div className="p-4 shrink-0 border-t border-[#333] flex flex-col gap-2">
              <button
                onClick={startReview}
                className="review-start-btn w-full py-3.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-bold rounded-xl transition-all shadow-lg flex justify-center items-center gap-2 text-[15px] hover:scale-[1.01] active:scale-[0.99]"
              >
                Start Review
              </button>
              <button
                onClick={() => setReportData(null)}
                className="w-full py-2.5 bg-[#2b2d32] hover:bg-[#353840] border border-white/10 text-neutral-300 font-semibold rounded-xl transition-all flex justify-center items-center gap-2 text-[14px]"
              >
                Review New Game
              </button>
            </div>
          </div>
        )}

        {/* ══════ PHASE 2: Move-by-Move Review ══════ */}
        {reportData && !isAnalyzing && reviewPhase === 'review' && (() => {
          const banner = getBannerInfo();
          return (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center gap-2 px-3 py-2.5 bg-[#24262b] border-b border-white/5 shrink-0">
                <button onClick={backToSummary} className="p-1.5 hover:bg-white/10 rounded-lg text-neutral-400 hover:text-white transition-colors">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Activity className="w-4 h-4 text-[#8B5CF6]" />
                <span className="font-bold text-[14px]">Game Review</span>
                <span className="ml-auto flex items-center gap-1.5">
                  <SourceBadge source={hybridData?.source} loading={hybridLoading && !hybridData} />
                  <span className="text-[10px] text-neutral-500 font-mono">
                    Move {currentMoveIndex + 1}/{reportData.history.length}
                  </span>
                </span>
              </div>

              {/* Best move banner */}
              {banner && currentMoveIndex >= 0 && (
                <div className="shrink-0">
                  <div className="review-banner px-4 py-3" style={{ background: `linear-gradient(135deg, ${banner.bannerBg}, ${banner.bannerBg}dd)` }}>
                    <div className="flex items-start gap-3">
                      <Badge cat={banner.catKey} size="lg" className="mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold text-white text-[14px]">
                            {bestMoveSan
                              ? `${bestMoveSan} is best`
                              : `${banner.playedSan} — ${banner.label}`
                            }
                          </span>
                          {bestMoveEval && (
                            <span className="text-[11px] font-mono bg-black/30 px-1.5 py-0.5 rounded text-white/90">
                              {formatEval(bestMoveEval)}
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-white/80 leading-snug">{banner.message}</p>
                      </div>
                    </div>
                  </div>

                  {/* Retry / Next */}
                  <div className="flex gap-2 px-3 py-2 bg-[#1f2024] border-b border-[#333]">
                    <button
                      onClick={goToPrev}
                      disabled={currentMoveIndex <= 0}
                      className="flex-1 py-2 rounded-lg bg-[#2b2d32] hover:bg-[#353840] border border-white/10 text-[13px] font-semibold text-neutral-300 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-30"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retry
                    </button>
                    <button
                      onClick={goToNext}
                      disabled={currentMoveIndex >= reportData.history.length - 1}
                      className="flex-1 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-[13px] font-semibold text-white flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      Next <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Opening Explorer stats (if available) */}
                  <ExplorerBar data={hybridData} />
                </div>
              )}

              {/* Move list */}
              <div className="flex-1 min-h-0 overflow-y-auto bg-[#17181b] styled-scroll">
                {renderMovePairs()}
              </div>

              {/* Bottom eval graph */}
              <div className="h-[55px] shrink-0 bg-[#1a1b1f] border-t border-[#333]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={graphData}>
                    <XAxis dataKey="san" hide />
                    <YAxis domain={[-10, 10]} hide />
                    <ReferenceLine y={0} stroke="#555" strokeDasharray="2 2" />
                    <Area
                      type="monotone"
                      dataKey="val"
                      stroke="#8B5CF6"
                      fill="#8B5CF6"
                      fillOpacity={0.7}
                      strokeWidth={1.5}
                      dot={<CustomDot />}
                      activeDot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Navigation controls */}
              <div className="px-3 py-2 border-t border-[#333] shrink-0 bg-[#151619]">
                <div className="flex items-center justify-center gap-1">
                  <button onClick={goToStart} className="review-nav-btn p-2 hover:bg-white/10 rounded-lg text-neutral-400 hover:text-white transition-colors" title="Start">
                    <SkipBack className="w-5 h-5" />
                  </button>
                  <button onClick={goToPrev} disabled={currentMoveIndex <= -1} className="review-nav-btn p-2 hover:bg-white/10 rounded-lg text-neutral-400 hover:text-white transition-colors disabled:opacity-30" title="Previous">
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button onClick={togglePlay} className="p-2.5 bg-[#8B5CF6] hover:bg-[#8B5CF6] rounded-full text-white transition-colors shadow-lg" title={isPlaying ? 'Pause' : 'Play'}>
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                  <button onClick={goToNext} disabled={reportData && currentMoveIndex === reportData.history.length - 1} className="review-nav-btn p-2 hover:bg-white/10 rounded-lg text-neutral-400 hover:text-white transition-colors disabled:opacity-30" title="Next">
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  <button onClick={goToEnd} className="review-nav-btn p-2 hover:bg-white/10 rounded-lg text-neutral-400 hover:text-white transition-colors" title="End">
                    <SkipForward className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── Settings Modal ── */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-[400px] max-w-[92vw] max-h-[85vh] overflow-y-auto rounded-2xl bg-[#1f2024] border border-white/10 shadow-2xl p-5 styled-scroll">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm text-neutral-400 font-semibold">Settings</div>
                <div className="text-lg font-bold">Analysis</div>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-neutral-300 text-sm"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <label className="text-neutral-300">Chess Engine</label>
                <span className="text-white font-medium text-sm">Stockfish 18 Lite</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-neutral-300">Analysis Mode</label>
                <select
                  value={analysisSettings.useTime ? 'time' : 'depth'}
                  onChange={(e) => updateSetting('useTime', e.target.value === 'time')}
                  className="bg-[#2b2d32] text-white rounded-md px-3 py-2 border border-white/10 w-[180px]"
                >
                  <option value="depth">Depth</option>
                  <option value="time">Time</option>
                </select>
              </div>
              {analysisSettings.useTime ? (
                <div className="flex items-center justify-between gap-3">
                  <label className="text-neutral-300">Maximum Time</label>
                  <select
                    value={analysisSettings.maxTimeSec}
                    onChange={(e) => updateSetting('maxTimeSec', Number(e.target.value))}
                    className="bg-[#2b2d32] text-white rounded-md px-3 py-2 border border-white/10 w-[180px]"
                  >
                    <option value={0.5}>0.5 sec</option>
                    <option value={1}>1 sec</option>
                    <option value={2}>2 sec</option>
                    <option value={3}>3 sec</option>
                    <option value={5}>5 sec</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <label className="text-neutral-300">Depth</label>
                  <select
                    value={analysisSettings.depth}
                    onChange={(e) => updateSetting('depth', Number(e.target.value))}
                    className="bg-[#2b2d32] text-white rounded-md px-3 py-2 border border-white/10 w-[180px]"
                  >
                    <option value={14}>14</option>
                    <option value={16}>16</option>
                    <option value={18}>18</option>
                    <option value={20}>20</option>
                    <option value={22}>22</option>
                  </select>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <label className="text-neutral-300">Number of Lines</label>
                <select
                  value={analysisSettings.multiPV}
                  onChange={(e) => updateSetting('multiPV', Number(e.target.value))}
                  className="bg-[#2b2d32] text-white rounded-md px-3 py-2 border border-white/10 w-[180px]"
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-neutral-300">Threads</label>
                <select
                  value={analysisSettings.threads}
                  onChange={(e) => updateSetting('threads', Number(e.target.value))}
                  className="bg-[#2b2d32] text-white rounded-md px-3 py-2 border border-white/10 w-[180px]"
                >
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                  <option value={5}>5</option>
                  <option value={6}>6</option>
                </select>
              </div>
              <div className="text-xs text-neutral-500 leading-snug">
                Depth mode is slower but closer to Chess.com. Time mode is faster for quick reviews.
              </div>

              {/* ── Board Settings ── */}
              <div className="border-t border-white/10 pt-4 mt-2">
                <div className="text-lg font-bold mb-4">Board</div>
                <label className="text-neutral-300 text-sm font-semibold block mb-3">Piece Style</label>
                <div className="grid grid-cols-3 gap-2">
                  {PIECE_THEMES.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => handlePieceThemeChange(theme.id)}
                      className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-all ${
                        pieceTheme === theme.id
                          ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                      }`}
                    >
                      <img
                        src={getKnightPreviewUrl(theme.id)}
                        alt={theme.label}
                        className="w-10 h-10"
                        loading="lazy"
                      />
                      <span className={`text-[10px] font-bold ${
                        pieceTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-400'
                      }`}>{theme.label}</span>
                    </button>
                  ))}
                </div>

                {/* Board Color */}
                <label className="text-neutral-300 text-sm font-semibold block mb-3 mt-4">Board Color</label>
                <div className="grid grid-cols-3 gap-2">
                  {BOARD_THEMES.map(theme => (
                    <button
                      key={theme.id}
                      onClick={() => handleBoardThemeChange(theme.id)}
                      className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-all ${
                        boardTheme === theme.id
                          ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                      }`}
                    >
                      {/* Mini checkerboard preview */}
                      <div className="w-10 h-10 grid grid-cols-4 grid-rows-4 rounded overflow-hidden">
                        {Array.from({ length: 16 }).map((_, i) => {
                          const row = Math.floor(i / 4);
                          const col = i % 4;
                          const isLight = (row + col) % 2 === 0;
                          return <div key={i} style={{ backgroundColor: isLight ? theme.light : theme.dark }} />;
                        })}
                      </div>
                      <span className={`text-[10px] font-bold ${
                        boardTheme === theme.id ? 'text-[#8B5CF6]' : 'text-neutral-400'
                      }`}>{theme.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analysis;
