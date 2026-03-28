import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import SEO from './SEO';
import { Search, Settings, ArrowRight, X, Puzzle, BookOpen } from 'lucide-react';
import { Chessboard } from 'react-chessboard';
import { BOARD_THEMES, getSavedBoardTheme, saveBoardTheme, PIECE_THEMES, getSavedTheme, saveTheme, getKnightPreviewUrl } from '../utils/pieceThemes';
import Footer from './Footer';

import chesscomLogo from '../assets/chess.com-logo.png';
import lichessLogo from '../assets/lichess logo.png';
import pgnLogo from '../assets/pgn logo.svg';
import openingCardImg from '../assets/opening card.svg';
import puzzleCardImg from '../assets/puzzle card.svg';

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

import { courses as ALL_COURSES } from './Courses';

/* ── Shared card wrapper with glow ── */
const GlassCard = ({ children, className = '', style = {}, glowPositions = ['top-right', 'bottom-left'] }) => (
  <div
    className={`relative overflow-hidden ${className}`}
    style={{
      borderRadius: 'var(--radius-card)',
      backgroundImage: 'linear-gradient(180deg, var(--card-gradient-from) 0%, var(--card-gradient-to) 100%)',
      ...style,
    }}
  >
    {/* Overlay border using mix-blend-mode */}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        borderRadius: 'inherit',
        border: '1px solid rgba(255,255,255,0.6)',
        mixBlendMode: 'overlay',
        zIndex: 1,
      }}
    />
    {glowPositions.includes('top-left') && (
      <div className="absolute" style={{ top: -30, left: -30, width: 200, height: 200, backgroundColor: 'var(--glow-purple)', filter: 'blur(100px)', pointerEvents: 'none' }} />
    )}
    {glowPositions.includes('top-right') && (
      <div className="absolute" style={{ top: -20, right: -20, width: 160, height: 160, backgroundColor: 'var(--glow-purple)', filter: 'blur(100px)', pointerEvents: 'none' }} />
    )}
    {glowPositions.includes('bottom-left') && (
      <div className="absolute" style={{ bottom: -20, left: -20, width: 160, height: 160, backgroundColor: 'var(--glow-purple)', filter: 'blur(100px)', pointerEvents: 'none' }} />
    )}
    {glowPositions.includes('bottom-right') && (
      <div className="absolute" style={{ bottom: -30, right: -30, width: 200, height: 200, backgroundColor: 'var(--glow-purple)', filter: 'blur(100px)', pointerEvents: 'none' }} />
    )}
    {children}
  </div>
);

/* ── Glass overlay pill ── */
const GlassPill = ({ children, style = {}, className = '' }) => (
  <div
    className={`relative overflow-hidden ${className}`}
    style={{ borderRadius: 16, ...style }}
  >
    {/* Overlay fill */}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ backgroundColor: 'rgba(255,255,255,0.5)', mixBlendMode: 'overlay', borderRadius: 'inherit' }}
    />
    {/* Overlay border */}
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ border: '1px solid rgba(255,255,255,0.8)', mixBlendMode: 'overlay', borderRadius: 'inherit', zIndex: 1 }}
    />
    {children}
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [activeSource, setActiveSource] = useState('chess.com');

  const displayCourses = React.useMemo(() => {
    let recent = [];
    try {
      const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
      const interacted = ALL_COURSES.map(c => {
        const pData = data[c.id];
        if (pData) {
          const completedLines = pData.completedLines || [];
          const uniqueCompleted = new Set(completedLines).size;
          return {
            ...c,
            courseId: c.id,
            name: c.title,
            totalLines: c.linesTotal,
            coveragePercent: Math.round(Math.min((uniqueCompleted / c.linesTotal) * 100, 100)),
            boardOrientation: c.color,
            cta: uniqueCompleted > 0 ? `Continue mastering the ${c.title}` : `Ready to master the ${c.title}?`,
            ctaSub: uniqueCompleted > 0 ? `Pick up where you left off.` : `Learn the first line and start playing it.`,
            hasPrimaryButton: true,
            lastInteracted: pData.lastInteracted || 0
          };
        }
        return null;
      }).filter(Boolean);

      interacted.sort((a, b) => b.lastInteracted - a.lastInteracted);
      recent = interacted;
    } catch (e) { }

    const defaults = [
      ALL_COURSES.find(c => c.id === 'italian'),
      ALL_COURSES.find(c => c.id === 'qgd'),
      ALL_COURSES.find(c => c.id === 'caro-kann'),
      ALL_COURSES.find(c => c.id === 'sicilian')
    ].filter(Boolean).map((c, i) => ({
      ...c,
      courseId: c.id,
      name: c.title,
      totalLines: c.linesTotal,
      coveragePercent: 0,
      boardOrientation: c.color,
      cta: `Ready to master the ${c.title}?`,
      ctaSub: `Learn the first line and start playing it.`,
      hasPrimaryButton: i === 0
    }));

    const combined = [...recent];
    for (const d of defaults) {
      if (!combined.find(c => c.courseId === d.courseId)) {
        combined.push(d);
      }
    }
    return combined.slice(0, 4);
  }, []);

  const homeStructuredData = React.useMemo(() => {
    const siteUrl = 'https://chesskon.com';
    const featuredCourseIds = ['italian', 'qgd', 'caro-kann', 'sicilian'];
    const featuredCourses = featuredCourseIds
      .map((id) => ALL_COURSES.find((course) => course.id === id))
      .filter(Boolean);
    const faqEntries = [
      {
        question: 'Is Chesskon really 100% free?',
        answer: 'Yes. ChessKon has no premium subscription, no hidden fees, and no ads, so anyone can train chess for free.',
      },
      {
        question: 'Do I need to create an account?',
        answer: 'No account is required. ChessKon saves your opening progress and board preferences locally in your browser.',
      },
      {
        question: 'How does the Opening Trainer work?',
        answer: 'The opening trainer is interactive. You play the moves on the board, ChessKon responds with the planned line, and you build repetition with practical move-by-move training.',
      },
      {
        question: 'What engine powers the Game Analysis?',
        answer: 'ChessKon uses a browser-based WebAssembly build of Stockfish for fast game analysis directly on your device.',
      },
    ];

    return [
      {
        '@type': 'FAQPage',
        mainEntity: faqEntries.map((entry) => ({
          '@type': 'Question',
          name: entry.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: entry.answer,
          },
        })),
      },
      {
        '@type': 'ItemList',
        name: 'Featured Chess Opening Courses',
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        numberOfItems: featuredCourses.length,
        itemListElement: featuredCourses.map((course, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Course',
            name: course.title,
            description: course.description,
            url: `${siteUrl}${course.to}`,
            provider: {
              '@type': 'Organization',
              name: 'ChessKon',
              url: siteUrl,
            },
          },
        })),
      },
    ];
  }, []);

  // Settings State
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [pieceTheme, setPieceTheme] = useState(getSavedTheme());
  const [boardTheme, setBoardTheme] = useState(getSavedBoardTheme());

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Close the search dropdown/settings if pressing escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowSearchDropdown(false);
        setShowSettingsModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const updatePieceTheme = (id) => { setPieceTheme(id); saveTheme(id); };
  const updateBoardTheme = (id) => { setBoardTheme(id); saveBoardTheme(id); };

  const handleFetch = () => {
    if (!username.trim()) return;
    if (activeSource === 'pgn') {
      navigate('/analysis', { state: { platform: 'pgn', pgnData: username } });
    } else {
      const platform = activeSource === 'lichess' ? 'lichess' : 'chess.com';
      navigate('/analysis', { state: { platform, username: username.trim() } });
    }
  };

  return (
    <div className="app-shell select-none">
      <SEO
        title="Free Chess Opening Trainer, Puzzles & Analysis"
        description="ChessKon is a free chess training platform with interactive opening courses, Stockfish 18 game analysis, daily puzzles, and practical tools to improve faster."
        structuredData={homeStructuredData}
      />
      <Sidebar
        mobileMenuAction={{
          label: 'System Settings',
          description: 'Board theme and piece style',
          icon: Settings,
          onClick: () => setShowSettingsModal(true),
        }}
      />

      <main className="app-main app-main-scroll styled-scroll">
        {/* ── Header ── */}
        <div className="app-page-header flex flex-col gap-4 pt-6 pb-4 md:flex-row md:items-center md:justify-between md:pt-8 md:pb-6 xl:pt-9 xl:pb-7">
          <div className="flex flex-col items-center md:items-start text-center md:text-left" style={{ gap: 4 }}>
            <h1 className="font-heading text-3xl md:text-[40px] leading-tight font-bold text-white m-0">
              Home
            </h1>
            <p className="font-body text-xs md:text-sm text-neutral-400 m-0 px-4 md:px-0">
              Deep dive into your strategy and find the winning moves.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center justify-center gap-4 md:w-auto md:justify-end xl:gap-6">
            {/* Search */}
            <div className="relative w-full md:w-[360px] xl:w-[425px]">
              <div
                className="relative z-30 flex w-full items-center overflow-hidden"
                style={{
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 16,
                  padding: '12px 16px',
                  gap: 12,
                }}
              >
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: 'rgba(255,255,255,0.1)', mixBlendMode: 'overlay', borderRadius: 'inherit' }} />
                <Search style={{ width: 20, height: 20, color: 'rgba(205, 195, 212, 0.7)', flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Search Openings, Puzzles..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(e.target.value.length > 0);
                  }}
                  onFocus={() => { if (searchQuery.length > 0) setShowSearchDropdown(true); }}
                  onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
                  style={{
                    background: 'none',
                    border: 'none',
                    outline: 'none',
                    fontFamily: 'var(--font-body)',
                    fontSize: 14,
                    lineHeight: '20px',
                    fontWeight: 400,
                    color: '#fff',
                    width: '100%',
                  }}
                  className="placeholder:text-[rgba(205,195,212,0.7)]"
                />
              </div>

              {/* Search Dropdown */}
              {showSearchDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-[#1b1c1d] border border-white/10 rounded-xl shadow-2xl z-40 max-h-[400px] overflow-y-auto styled-scroll py-2">
                  {searchQuery.toLowerCase().includes('puzz') && (
                    <div className="px-2 pb-2 mb-2 border-b border-white/5">
                      <div className="px-3 py-1 text-xs font-bold text-neutral-500 uppercase">Puzzles</div>
                      <button onClick={() => navigate('/puzzles')} className="w-full text-left px-3 py-2 hover:bg-[#8B5CF6]/20 rounded-lg flex items-center gap-3 transition-colors">
                        <BookOpen className="w-4 h-4 text-[#6ab0ff]" />
                        <span className="text-sm font-semibold text-white">Daily Puzzle</span>
                      </button>
                      <button onClick={() => navigate('/practice')} className="w-full text-left px-3 py-2 hover:bg-[#8B5CF6]/20 rounded-lg flex items-center gap-3 transition-colors">
                        <Puzzle className="w-4 h-4 text-[#f0b021]" />
                        <span className="text-sm font-semibold text-white">Classic Puzzles</span>
                      </button>
                    </div>
                  )}
                  <div className="px-2">
                    <div className="px-3 py-1 text-xs font-bold text-neutral-500 uppercase">Courses</div>
                    {OPENINGS_LIST.filter(op => op.name.toLowerCase().includes(searchQuery.toLowerCase())).length > 0 ? (
                      OPENINGS_LIST.filter(op => op.name.toLowerCase().includes(searchQuery.toLowerCase())).map(opening => (
                        <button key={opening.id} onClick={() => navigate('/course/' + opening.id)} className="w-full text-left px-3 py-2 hover:bg-[#8B5CF6]/20 rounded-lg flex items-center gap-3 transition-colors">
                          <img src={openingCardImg} alt="" className="w-4 h-4 opacity-70" />
                          <span className="text-sm font-semibold text-neutral-200">{opening.name}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-4 text-center text-sm text-neutral-500">No courses found matching "{searchQuery}"</div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {/* Settings */}
            <button
              onClick={() => setShowSettingsModal(true)}
              className="hidden md:flex items-center justify-center cursor-pointer transition-colors hover:bg-white/5"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: '#1b1c1d',
                border: '1px solid rgba(255,255,255,0.15)',
                flexShrink: 0,
              }}
            >
              <Settings style={{ width: 24, height: 24, color: 'rgba(205,195,212,0.7)' }} />
            </button>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="app-page-section flex flex-col gap-8 pb-8 md:gap-12 md:pb-10 xl:pb-12">
          {/* ── Top Cards Row ── */}
          <div
            className="dashboard-top-grid"
            style={{ gap: 26 }}
          >
            {/* Analysis Card (spans 2 cols) */}
            <GlassCard
              className="dashboard-top-grid__wide flex flex-col"
              style={{ padding: 25, gap: 22 }}
              glowPositions={['top-left', 'bottom-right']}
            >
              <div className="relative flex flex-col" style={{ gap: 4 }}>
                <h2
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 24,
                    lineHeight: '32px',
                    fontWeight: 600,
                    color: '#ffffff',
                    margin: 0,
                  }}
                >
                  Analyze your games with ChessKon
                </h2>
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 16,
                    lineHeight: '24px',
                    fontWeight: 400,
                    color: 'rgba(255,255,255,0.6)',
                    margin: 0,
                  }}
                >
                  Connect your chess account or upload a PGN file to analyze games and enhance your play.
                </p>
              </div>

              {/* Source buttons row */}
              <div className="grid grid-cols-3 gap-3 md:gap-5">
                {/* Chess.com */}
                <button
                  onClick={() => setActiveSource('chess.com')}
                  className="flex flex-col items-center justify-center cursor-pointer relative"
                  style={{
                    gap: 8,
                    padding: '12px 8px',
                    borderRadius: 20,
                    border: activeSource === 'chess.com' ? '1px solid #7544c4' : '1px solid rgba(255,255,255,0.15)',
                    background: activeSource === 'chess.com' ? 'linear-gradient(135deg, #5c32a8 0%, #462285 100%)' : 'rgba(255,255,255,0.03)',
                    boxShadow: activeSource === 'chess.com' ? '0 0 20px rgba(92, 50, 168, 0.4)' : 'none',
                    minWidth: 0,
                  }}
                >
                  <img src={chesscomLogo} alt="Chess.com" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} />
                  <span className="font-heading text-xs sm:text-sm md:text-[15px] font-bold text-white text-center">Chess.com</span>
                </button>

                {/* Lichess */}
                <button
                  onClick={() => setActiveSource('lichess')}
                  className="flex flex-col items-center justify-center cursor-pointer relative"
                  style={{
                    gap: 8,
                    padding: '12px 8px',
                    borderRadius: 20,
                    border: activeSource === 'lichess' ? '1px solid #7544c4' : '1px solid rgba(255,255,255,0.15)',
                    background: activeSource === 'lichess' ? 'linear-gradient(135deg, #5c32a8 0%, #462285 100%)' : 'rgba(255,255,255,0.03)',
                    boxShadow: activeSource === 'lichess' ? '0 0 20px rgba(92, 50, 168, 0.4)' : 'none',
                    minWidth: 0,
                  }}
                >
                  <img src={lichessLogo} alt="Lichess" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} />
                  <span className="font-heading text-xs sm:text-sm md:text-[15px] font-bold text-white text-center">Lichess</span>
                </button>

                {/* PGN Upload */}
                <button
                  onClick={() => setActiveSource('pgn')}
                  className="flex flex-col items-center justify-center cursor-pointer relative"
                  style={{
                    gap: 8,
                    padding: '12px 8px',
                    borderRadius: 20,
                    border: activeSource === 'pgn' ? '1px solid #7544c4' : '1px solid rgba(255,255,255,0.15)',
                    background: activeSource === 'pgn' ? 'linear-gradient(135deg, #5c32a8 0%, #462285 100%)' : 'rgba(255,255,255,0.03)',
                    boxShadow: activeSource === 'pgn' ? '0 0 20px rgba(92, 50, 168, 0.4)' : 'none',
                    minWidth: 0,
                  }}
                >
                  <img src={pgnLogo} alt="PGN" style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }} />
                  <span className="font-heading text-xs sm:text-sm md:text-[15px] font-bold text-white text-center">PGN</span>
                </button>
              </div>

              {/* Username input row */}
              <div className="relative flex flex-col" style={{ gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '20px', fontWeight: 600, color: '#fff' }}>
                  {activeSource === 'pgn' ? 'Paste PGN' : activeSource === 'lichess' ? 'Lichess username' : 'Chess.com username'}
                </span>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div
                    className="flex flex-1 items-center relative overflow-hidden"
                    style={{
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 16,
                      padding: '12px 16px',
                      gap: 12,
                      minWidth: 0,
                    }}
                  >
                    <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: 'rgba(255,255,255,0.5)', mixBlendMode: 'overlay', borderRadius: 'inherit' }} />
                    <Search style={{ width: 20, height: 20, color: 'rgba(205,195,212,0.7)', flexShrink: 0 }} />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={activeSource === 'pgn' ? 'Paste your PGN data here...' : `Enter your ${activeSource} username`}
                      style={{
                        background: 'none',
                        border: 'none',
                        outline: 'none',
                        fontFamily: 'var(--font-body)',
                        fontSize: 14,
                        lineHeight: '20px',
                        fontWeight: 400,
                        color: '#fff',
                        width: '100%',
                      }}
                      className="placeholder:text-[rgba(205,195,212,0.8)]"
                      onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
                    />
                  </div>
                  <button
                    onClick={handleFetch}
                    className="w-full sm:w-[188px] shrink-0 flex items-center justify-center gap-2 py-[12px] bg-[#8B5CF6] hover:bg-[#7C3AED] hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                    style={{ borderRadius: 16 }}
                  >
                    <Search className="w-[18px] h-[18px]" />
                    <span className="font-body text-[14px] font-bold text-[#fafafa]">Analyze Match</span>
                  </button>
                </div>
              </div>
            </GlassCard>

            {/* Openings Card */}
            <GlassCard
              className="flex flex-col justify-between"
              style={{ padding: 25 }}
              glowPositions={['top-right', 'bottom-left']}
            >
              <div className="relative flex flex-col" style={{ gap: 12 }}>
                <div
                  className="flex items-center justify-center"
                  style={{ width: 45, height: 45 }}
                >
                  <img src={openingCardImg} alt="Openings" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <div className="flex flex-col" style={{ gap: 4 }}>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, lineHeight: '32px', fontWeight: 600, color: '#fff', margin: 0 }}>
                    Openings
                  </h3>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 400, color: 'rgba(255,255,255,0.6)', margin: 0 }}>
                    Learn and master new chess openings through interactive, guided courses.
                  </p>
                </div>
              </div>
              <GlassPill className="flex items-center" style={{ padding: 13, gap: 12 }}>
                <div className="flex-1 flex flex-col" style={{ gap: 4, minWidth: 0 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: '#fff' }}>Master your first moves</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '16px', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>Theory, ideas, traps and plans</span>
                </div>
                <button
                  onClick={() => navigate('/courses')}
                  className="flex items-center justify-center cursor-pointer"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundImage: 'linear-gradient(101deg, #dab9ff 0%, #bb86fc 100%)',
                    border: 'none',
                    flexShrink: 0,
                    padding: 8,
                  }}
                >
                  <ArrowRight style={{ width: 24, height: 24, color: '#2a0053' }} />
                </button>
              </GlassPill>
            </GlassCard>

            {/* Puzzles Card */}
            <GlassCard
              className="flex flex-col justify-between"
              style={{ padding: 25 }}
              glowPositions={['top-left', 'bottom-right']}
            >
              <div className="relative flex flex-col" style={{ gap: 12 }}>
                <div
                  className="flex items-center justify-center"
                  style={{ width: 45, height: 45 }}
                >
                  <img src={puzzleCardImg} alt="Puzzles" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <div className="flex flex-col" style={{ gap: 4 }}>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: 24, lineHeight: '32px', fontWeight: 600, color: '#fff', margin: 0 }}>
                    Puzzles
                  </h3>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 400, color: 'rgba(255,255,255,0.6)', margin: 0 }}>
                    Sharpen your tactical vision with curated puzzles from real master games.
                  </p>
                </div>
              </div>
              <GlassPill className="flex items-center" style={{ padding: 13, gap: 12 }}>
                <div className="flex-1 flex flex-col" style={{ gap: 4, minWidth: 0 }}>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: '#fff' }}>Train tactical vision</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '16px', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>Forks, mates, pins and combinations</span>
                </div>
                <button
                  onClick={() => navigate('/puzzles')}
                  className="flex items-center justify-center cursor-pointer"
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    backgroundColor: 'rgba(166,132,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    flexShrink: 0,
                    padding: 9,
                  }}
                >
                  <ArrowRight style={{ width: 24, height: 24, color: '#dab9ff' }} />
                </button>
              </GlassPill>
            </GlassCard>

          </div>

          {/* ── Chess Opening Courses ── */}
          <div className="flex flex-col" style={{ gap: 24 }}>
            {/* Section header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 32,
                  lineHeight: '40px',
                  fontWeight: 700,
                  color: '#e3e2e3',
                  margin: 0,
                }}
              >
                Chess Opening Courses
              </h2>
              <button
                onClick={() => navigate('/courses')}
                className="cursor-pointer"
                style={{
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  lineHeight: '20px',
                  fontWeight: 600,
                  color: '#dab9ff',
                }}
              >
                View All OPENINGS
              </button>
            </div>

            {/* Courses Grid */}
            <div
              className="opening-course-grid"
              style={{ gap: 26 }}
            >
              {displayCourses.map((course) => (
                <GlassCard
                  key={course.courseId}
                  className="featured-course-card"
                  glowPositions={[]}
                >
                  {/* Chessboard thumbnail */}
                  <div
                    className="featured-course-board"
                    style={{
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <Chessboard
                      position={course.fen}
                      boardWidth={220}
                      boardOrientation={course.boardOrientation}
                      arePiecesDraggable={false}
                      showBoardNotation={false}
                      customDarkSquareStyle={{ backgroundColor: '#8B5CF6' }}
                      customLightSquareStyle={{ backgroundColor: '#f2ebfb' }}
                    />
                  </div>

                  {/* Card content */}
                  <div className="featured-course-content relative" style={{ gap: 20 }}>
                    <div className="featured-course-meta" style={{ gap: 22 }}>
                      {/* Title + Lines badge row */}
                      <div className="featured-course-header">
                        <div className="featured-course-copy" style={{ gap: 8 }}>
                          <h4 className="featured-course-title">
                            {course.name}
                          </h4>
                          <p className="featured-course-description">
                            {course.description}
                          </p>
                        </div>
                        <GlassPill
                          className="flex flex-col items-center justify-center shrink-0"
                          style={{ width: 64, height: 62, gap: 2, borderRadius: 14 }}
                        >
                          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 11, lineHeight: '12px', fontWeight: 800, color: '#525252ff', letterSpacing: '0.05em' }}>
                            LINES
                          </span>
                          <span style={{ fontFamily: 'var(--font-heading)', fontSize: 24, lineHeight: '24px', fontWeight: 800, color: '#fff' }}>
                            {course.totalLines}
                          </span>
                        </GlassPill>
                      </div>

                      {/* Progress bar */}
                      <div className="flex flex-col" style={{ gap: 8 }}>
                        <div
                          className="relative overflow-hidden"
                          style={{ height: 12, borderRadius: 12, width: '100%' }}
                        >
                          <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: 'rgba(255,255,255,0.15)', mixBlendMode: 'overlay', borderRadius: 'inherit' }} />
                          <div
                            style={{
                              height: '100%',
                              width: `${course.coveragePercent}%`,
                              borderRadius: 28,
                              backgroundImage: 'linear-gradient(90deg, #8736f6, #dfb1ff)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* CTA row */}
                    <GlassPill className="featured-course-cta" style={{ padding: 13 }}>
                      <div className="featured-course-cta-copy">
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: '#fff' }}>{course.cta}</span>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '16px', fontWeight: 400, color: 'rgba(255,255,255,0.7)' }}>{course.ctaSub}</span>
                      </div>
                      {course.hasPrimaryButton ? (
                        <button
                          onClick={() => navigate(`/course/${course.courseId}`)}
                          className="featured-course-cta-button flex items-center justify-center cursor-pointer"
                          style={{
                            borderRadius: 12,
                            backgroundImage: 'linear-gradient(127deg, #dab9ff 0%, #bb86fc 100%)',
                            border: 'none',
                            padding: '10px 16px 10px 16px',
                            gap: 4,
                            flexShrink: 0,
                          }}
                        >
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: '#2a0053', whiteSpace: 'nowrap' }}>
                            {course.coveragePercent > 0 ? 'Resume learning' : 'Try the first line'}
                          </span>
                          <ArrowRight style={{ width: 20, height: 20, color: '#2a0053' }} />
                        </button>
                      ) : (
                        <button
                          onClick={() => navigate(`/course/${course.courseId}`)}
                          className="featured-course-cta-button flex items-center justify-center cursor-pointer"
                          style={{
                            width: 38,
                            height: 40,
                            borderRadius: 12,
                            backgroundColor: 'rgba(166,132,255,0.1)',
                            border: '1px solid rgba(255,255,255,0.2)',
                            flexShrink: 0,
                            padding: 9,
                          }}
                        >
                          <ArrowRight style={{ width: 20, height: 20, color: '#dab9ff' }} />
                        </button>
                      )}
                    </GlassPill>
                    <Link
                      to={`/course/${course.courseId}`}
                      className="featured-course-mobile-link mt-1 pt-3 border-t border-white/10"
                    >
                      {course.coveragePercent > 0 ? 'Resume line →' : 'Try the first line →'}
                    </Link>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </div>

        {/* ── Settings Modal ── */}
        {showSettingsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <div className="bg-[#1b1c1d] border border-white/10 rounded-2xl w-full max-w-[500px] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between p-4 border-b border-white/5 bg-[#161718]">
                <div className="flex items-center gap-3 text-white font-bold text-lg">
                  <div className="p-1.5 rounded-lg bg-[#8B5CF6]/20">
                    <Settings className="w-5 h-5 text-[#8B5CF6]" />
                  </div>
                  System Settings
                </div>
                <button onClick={() => setShowSettingsModal(false)} className="p-1 rounded hover:bg-white/10 transition-colors text-neutral-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex flex-col gap-8 overflow-y-auto max-h-[70vh] styled-scroll">

                {/* Board Theme */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold text-white uppercase tracking-wider">Board Theme</label>
                    <span className="text-xs text-neutral-500 font-semibold">{BOARD_THEMES.find(t => t.id === boardTheme)?.label}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {BOARD_THEMES.map(t => (
                      <button
                        key={t.id}
                        onClick={() => updateBoardTheme(t.id)}
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${boardTheme === t.id ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 ring-1 ring-[#8B5CF6]' : 'border-white/5 hover:border-white/20 bg-[#161718] hover:bg-[#1a1c20]'}`}
                      >
                        <div className="w-full h-12 rounded flex p-1 shadow-inner" style={{ background: t.light }}>
                          <div className="w-1/2 h-full shadow-sm rounded-sm" style={{ background: t.dark }}></div>
                        </div>
                        <span className="text-xs font-bold text-neutral-300">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Piece Theme */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-bold text-white uppercase tracking-wider">Piece Set</label>
                    <span className="text-xs text-neutral-500 font-semibold">{PIECE_THEMES.find(t => t.id === pieceTheme)?.label}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {PIECE_THEMES.map(t => (
                      <button
                        key={t.id}
                        onClick={() => updatePieceTheme(t.id)}
                        className={`flex flex-col items-center gap-3 p-3 rounded-xl border transition-all ${pieceTheme === t.id ? 'border-[#8B5CF6] bg-[#8B5CF6]/10 ring-1 ring-[#8B5CF6]' : 'border-white/5 hover:border-white/20 bg-[#161718] hover:bg-[#1a1c20]'}`}
                      >
                        <div className="h-10 flex items-center justify-center">
                          <img src={getKnightPreviewUrl(t.id)} alt={t.label} className="h-full object-contain filter drop-shadow-md" />
                        </div>
                        <span className="text-xs font-bold text-neutral-300 truncate w-full text-center">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ── FAQ Section ── */}
        <div className="app-page-footer flex flex-col gap-8 pb-12 md:pb-16">
          <div className="flex flex-col items-center text-center gap-4 mb-4">
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, lineHeight: '40px', fontWeight: 700, color: '#e3e2e3', margin: 0 }}>
              Frequently Asked Questions
            </h2>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, color: 'rgba(255,255,255,0.6)', maxWidth: 600 }}>
              Everything you need to know about Chesskon and how it can help you master the game.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-[1000px] w-full mx-auto">
            <div className="bg-[#1b1c1d] border border-white/10 p-6 rounded-2xl flex flex-col gap-3">
              <h3 className="text-[#dab9ff] font-bold text-lg font-heading">Is Chesskon really 100% free?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                Yes! There are no premium subscriptions, no hidden fees, and absolutely no advertisements. We built this platform because we believe powerful chess training should be accessible to everyone.
              </p>
            </div>
            <div className="bg-[#1b1c1d] border border-white/10 p-6 rounded-2xl flex flex-col gap-3">
              <h3 className="text-[#dab9ff] font-bold text-lg font-heading">Do I need to create an account?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                No account is required. All of your opening training progress, theme settings, and preferences are automatically saved locally in your browser so you can pick up exactly where you left off.
              </p>
            </div>
            <div className="bg-[#1b1c1d] border border-white/10 p-6 rounded-2xl flex flex-col gap-3">
              <h3 className="text-[#dab9ff] font-bold text-lg font-heading">How does the Opening Trainer work?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                We use an interactive, hands-on approach. Instead of just reading notation, you play the moves directly on the board. The system automatically responds with the opponent's best moves and typical deviations, helping you build core muscle memory.
              </p>
            </div>
            <div className="bg-[#1b1c1d] border border-white/10 p-6 rounded-2xl flex flex-col gap-3">
              <h3 className="text-[#dab9ff] font-bold text-lg font-heading">What engine powers the Game Analysis?</h3>
              <p className="text-neutral-400 text-sm leading-relaxed">
                Our Game Analysis tool runs a highly optimized WebAssembly (WASM) implementation of Stockfish directly in your browser. This means you get grandmaster-level evaluation instantly, safely, and securely without relying on external servers.
              </p>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
};

/* ── Inline SVG icons matching Figma ── */
const BookOpenIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 7C5 5.89543 5.89543 5 7 5H12C14.2091 5 16 6.79086 16 9V26C16 24.3431 14.6569 23 13 23H7C5.89543 23 5 22.1046 5 21V7Z" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
    <path d="M27 7C27 5.89543 26.1046 5 25 5H20C17.7909 5 16 6.79086 16 9V26C16 24.3431 17.3431 23 19 23H25C26.1046 23 27 22.1046 27 21V7Z" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
  </svg>
);

const PuzzleIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 6H12C8.68629 6 6 8.68629 6 12V20C6 23.3137 8.68629 26 12 26H20C23.3137 26 26 23.3137 26 20V12C26 8.68629 23.3137 6 20 6Z" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" />
    <path d="M16 11V16L20 18" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export default Dashboard;
