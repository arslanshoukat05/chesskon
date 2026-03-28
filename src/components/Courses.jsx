import React, { useState } from 'react';
import SEO from './SEO';
import { Link } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { Filter, Search, ArrowRight, Settings } from 'lucide-react';
import Sidebar from './Sidebar';
import Footer from './Footer';

export const courses = [
  {
    id: 'scotch',
    title: 'Scotch Game',
    description: "Why slowly fight for the center when you can just blow it wide open? Less of an opening and more of a legal cheat code.",
    linesTotal: 27,
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    to: "/course/scotch",
    progress: 10,
    color: 'white',
  },
  {
    id: 'london',
    title: 'London System',
    description: "Warning: Will cause your opponents to hate you. So frustratingly, impenetrably solid that Black will slowly lose their mind trying to break through.",
    linesTotal: 28,
    fen: "rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2",
    to: "/course/london",
    progress: 0,
    color: 'white',
  },
  {
    id: 'italian',
    title: 'Italian Game',
    description: "A timeless classic packed with enough spicy, tactical meatballs to burn your opponent's tongue off. Mamma mia, indeed!",
    linesTotal: 22,
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    to: "/course/italian",
    progress: 0,
    color: 'white',
  },
  {
    id: 'fried-liver',
    title: 'Fried Liver Attack',
    description: "The name sounds like a bad diner meal, but it tastes like a checkmate in 8 moves. Pure, unadulterated aggression.",
    linesTotal: 15,
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 1 4",
    to: "/course/fried-liver",
    progress: 0,
    color: 'white',
  },
  {
    id: 'vienna',
    title: 'Vienna Gambit',
    description: "Bait them with a pawn on move three, completely shatter their position, and then take the pawn back anyway. Chef's kiss.",
    linesTotal: 14,
    fen: "rnbqkb1r/pppp1ppp/5n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - 0 3",
    to: "/course/vienna",
    progress: 0,
    color: 'white',
  },
  {
    id: 'vienna-counter',
    title: 'Vienna Gambit Counter',
    description: "The ultimate antidote. Watch the hope drain from their eyes as you completely dismantle their favorite parlor trick.",
    linesTotal: 14,
    fen: "rnbqkb1r/ppp2ppp/5n2/3pp3/4PP2/2N5/PPPP2PP/R1BQKBNR w KQkq d6 0 4",
    to: "/course/vienna-counter",
    progress: 0,
    color: 'black',
  },
  {
    id: 'rousseau',
    title: 'Rousseau Gambit',
    description: "The best-kept secret in chess. Drop whatever you are doing right now and learn this weapon before everyone else catches on.",
    linesTotal: 24,
    fen: "r1bqkb1r/pppp2pp/2n2n2/4pp2/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq f6 0 4",
    to: "/course/rousseau",
    progress: 0,
    color: 'black',
  },
  {
    id: 'kings-gambit',
    title: "King's Gambit",
    description: "Pawn sacrificed. King exposed. Total disrespect. For absolute gladiators who want blood on the board by move two.",
    linesTotal: 22,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2",
    to: "/course/kings-gambit",
    progress: 0,
    color: 'white',
  },
  {
    id: 'scandinavian',
    title: 'Scandinavian Defence',
    description: "Bring your Queen out on move two and dare them to do something about it. For players who love to live dangerously.",
    linesTotal: 25,
    fen: "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    to: "/course/scandinavian",
    progress: 0,
    color: 'black',
  },
  {
    id: 'caro-kann',
    title: 'Caro-Kann Defense',
    description: "Like a brick wall covered in spikes. Absorb White's attacks effortlessly, then launch a devastating counter-strike when they're exhausted.",
    linesTotal: 28,
    fen: "rnbqkbnr/pp1ppppp/2p5/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 2",
    to: "/course/caro-kann",
    progress: 0,
    color: 'black',
  },
  {
    id: 'english',
    title: 'English Opening',
    description: "Play c4. Sip your tea. Do absolutely nothing for 10 moves. Win anyway. Psychological torture at its finest.",
    linesTotal: 17,
    fen: "rnbqkb1r/pppppppp/5n2/8/2P5/2N5/PP1PPPPP/R1BQKBNR b KQkq - 1 2",
    to: "/course/english",
    progress: 0,
    color: 'white',
  },
  {
    id: 'danish-gambit',
    title: 'Danish Gambit',
    description: "Take a pawn! Take another! Take a third! Give away half your army to build an unstoppable, suffocating tsunami of an attack.",
    linesTotal: 15,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2",
    to: "/course/danish-gambit",
    progress: 0,
    color: 'white',
  },
  {
    id: 'qga',
    title: "Queen's Gambit Accepted",
    description: "Take their free pawn and run. When they foolishly try to win it back, hit them with a brutal trap they never saw coming.",
    linesTotal: 16,
    fen: "rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
    to: "/course/qga",
    progress: 0,
    color: 'white',
  },
  {
    id: 'sicilian',
    title: 'Sicilian Defense',
    description: "Open fire on the queenside. Sharp Sicilian lines with fast, forcing tactics.",
    linesTotal: 38,
    fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    to: "/course/sicilian",
    progress: 0,
    color: 'black',
  },
  {
    id: 'bishops-opening',
    title: "Bishop's Opening",
    description: "Move two: Absolute confusion. Move seven: Complete victory. Master the viral sensation that leaves opponents scratching their heads.",
    linesTotal: 19,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 1 2",
    to: "/course/bishops-opening",
    progress: 0,
    color: 'white',
  },
  {
    id: 'albin-countergambit',
    title: 'Albin Countergambit',
    description: "Sick of playing against the boring Queen's Gambit? Fight fire with fire by violently throwing your own pawn at their face on move two.",
    linesTotal: 17,
    fen: "rnbqkbnr/ppp2ppp/8/3pp3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
    to: "/course/albin-countergambit",
    progress: 0,
    color: 'black',
  },
  {
    id: 'alapin-sicilian',
    title: 'Alapin Sicilian',
    description: "Oh, they think they're slick playing the Sicilian? Slam the door in their face and drag them kicking and screaming into your comfort zone.",
    linesTotal: 21,
    fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR b KQkq - 0 2",
    to: "/course/alapin-sicilian",
    progress: 0,
    color: 'white',
  },
  {
    id: 'french-gambit',
    title: 'French Gambit',
    description: "Voluntarily lock your own bishop in a cage, then spend the next 40 moves slowly squeezing the life out of White.",
    linesTotal: 26,
    fen: "rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2",
    to: "/course/french-gambit",
    progress: 0,
    color: 'black',
  },
  {
    id: 'qgd',
    title: "Queen's Gambit Declined",
    description: "They watched Netflix and think they're Beth Harmon. Shut down their grandmaster dreams with this unbreakable, legendary fortress.",
    linesTotal: 20,
    fen: "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - 1 3",
    to: "/course/qgd",
    progress: 0,
    color: 'white',
  },
  {
    id: 'petrov',
    title: "Petrov Defence",
    description: "They wanted a comfortable, predictable game? Too bad. Drag White out of their prep on move two and make them sweat.",
    linesTotal: 24,
    fen: "rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 1 3",
    to: "/course/petrov",
    progress: 0,
    color: 'black',
  },
  {
    id: 'stafford-gambit',
    title: "Stafford Gambit",
    description: "Deliberately lose a pawn just to scam your opponent out of the entire game. The most fun you can legally have with the black pieces.",
    linesTotal: 20,
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 4 3",
    to: "/course/stafford-gambit",
    progress: 0,
    color: 'black',
  },
  {
    id: 'englund-gambit',
    title: "Englund Gambit",
    description: "Pure adrenaline in opening form. It's a total coin flip: you'll either score a legendary win or crash and burn. Ready to roll the dice?",
    linesTotal: 15,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2",
    to: "/course/englund-gambit",
    progress: 0,
    color: 'black',
  },
  {
    id: 'ponziani',
    title: "Ponziani Opening",
    description: "The ultimate stealth weapon. Casually control the center while secretly laying landmines all over the board. Watch them step right into it.",
    linesTotal: 19,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/2P2N2/PP1P1PPP/RNBQKB1R b KQkq - 0 3",
    to: "/course/ponziani",
    progress: 0,
    color: 'white',
  },
  {
    id: 'ruy-lopez',
    title: "Ruy Lopez",
    description: "The final boss of chess openings. Master this 55-line masterpiece and you won't just win—you will completely outclass them.",
    linesTotal: 55,
    fen: "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    to: "/course/ruy-lopez",
    progress: 0,
    color: 'white',
  },
  {
    id: 'kings-indian',
    title: "King's Indian Defense",
    description: "A dark, highly complex jungle of tactics. Enter at your own risk—but if you master it, you become an unstoppable force of nature.",
    linesTotal: 35,
    fen: "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ - 3 6",
    to: "/course/kings-indian",
    progress: 0,
    color: 'black',
  },
  {
    id: 'traxler',
    title: "Traxler Counter Attack",
    description: "Oh, they want to play the Fried Liver against you? Unleash this terrifying counter-punch and make them deeply regret ever learning chess.",
    linesTotal: 26,
    fen: "r1bqk2r/pppp1Npp/2n2n2/4p3/2B1P3/8/PPPP1KPP/RNBQ3R b kq - 0 5",
    to: "/course/traxler",
    progress: 0,
    color: 'black',
  },
  {
    id: 'vienna-game',
    title: "Vienna Game",
    description: "A slow burn that erupts. 19 variations from copycat blunders to suffocating pins.",
    linesTotal: 19,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2",
    to: "/course/vienna-game",
    progress: 0,
    color: 'white',
  },
  {
    id: 'jobava-london',
    title: "Jobava London",
    description: "The London's cooler, rebellious cousin. Cause early chaos, keep a rock-solid position, and actually have a blast playing chess.",
    linesTotal: 26,
    fen: "rnbqkb1r/pppppppp/5n2/8/3P1B2/2N5/PPP1PPPP/R2QKBNR b KQkq - 3 2",
    to: "/course/jobava-london",
    progress: 0,
    color: 'white',
  },
];

/* ── Shared glass card ── */
const GlassCard = ({ children, className = '', style = {} }) => (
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

const CourseCard = ({ course }) => (
  <GlassCard className="course-catalog-card hover:scale-[1.01] transition-transform duration-300">
    {/* Chessboard thumbnail */}
    <div
      className="course-catalog-board relative shrink-0 rounded-xl overflow-hidden"
    >
      {/* Overlay border */}
      <div className="absolute inset-0 pointer-events-none" style={{ border: '1px solid rgba(255,255,255,0.6)', mixBlendMode: 'overlay', borderRadius: 'inherit', zIndex: 1 }} />
      <div className="w-full h-full">
        <Chessboard
          position={course.fen}
          boardOrientation={course.color}
          arePiecesDraggable={false}
          showBoardNotation={false}
          customDarkSquareStyle={{ backgroundColor: '#8B5CF6' }}
          customLightSquareStyle={{ backgroundColor: '#f2ebfb' }}
        />
      </div>
    </div>

    {/* Content */}
    <div className="course-catalog-content">
      <div className="course-catalog-summary">
        {/* Title + Lines badge */}
        <div className="course-catalog-header">
          <div className="course-catalog-copy gap-1">
            <h3 className="font-heading text-lg sm:text-xl lg:text-2xl font-bold text-white whitespace-normal leading-tight">
              {course.title}
            </h3>
            <p className="font-body text-xs sm:text-sm lg:text-sm text-neutral-400 line-clamp-3 md:line-clamp-none leading-snug">
              {course.description}
            </p>
          </div>
          <div className="relative hidden md:flex flex-col items-end shrink-0 overflow-hidden bg-white/5 rounded-xl px-3 py-1.5">
            <div className="absolute inset-0 pointer-events-none" style={{ border: '1px solid rgba(255,255,255,0.6)', mixBlendMode: 'overlay', borderRadius: 'inherit', zIndex: 1 }} />
            <span className="text-[10px] text-neutral-400 font-bold tracking-wider">LINES</span>
            <span className="text-xl font-heading font-bold text-white leading-none">{course.linesTotal}</span>
          </div>
        </div>

        {/* Progress (Desktop only or tiny on mobile) */}
        <div className="flex flex-col mt-1 md:mt-2 w-full md:max-w-[80%]">
          <div className="relative overflow-hidden h-1.5 md:h-3 rounded-full bg-white/10">
            {course.progress > 0 && (
              <div className="h-full rounded-full bg-gradient-to-r from-[#8736f6] to-[#dfb1ff]" style={{ width: `${course.progress}%` }} />
            )}
          </div>
        </div>
      </div>

      {/* MOBILE CTA */}
      <div className="mt-2 pt-3 md:hidden border-t border-white/10 flex items-center justify-between gap-3">
        <Link to={course.to} className="text-[11px] sm:text-xs font-bold text-neutral-300 hover:text-white flex items-center gap-1 shrink-0">
          {course.progress > 0 ? 'Resume line →' : 'Try the first line →'}
        </Link>
        <span className="text-[10px] text-neutral-500 font-bold text-right">{course.linesTotal} lines total</span>
      </div>

    </div>

    {/* DESKTOP CTA */}
    <GlassPill className="course-catalog-cta hidden md:flex p-3">
      <div className="course-catalog-cta-copy gap-1">
        <span className="font-body text-sm font-bold text-white">
          {course.progress > 0 ? `Continue mastering the ${course.title}` : `Ready to master the ${course.title}?`}
        </span>
        <span className="font-body text-xs text-neutral-400">
          {course.progress > 0 ? `Pick up where you left off.` : `Learn the first line and start playing it.`}
        </span>
      </div>
      <Link
        to={course.to}
        className="course-catalog-cta-button flex items-center justify-center rounded-xl bg-gradient-to-br from-[#dab9ff] to-[#bb86fc] px-4 py-2.5 gap-1 shrink-0 transition-transform active:scale-95"
      >
        <span className="font-body text-sm font-bold text-[#2a0053] whitespace-nowrap">
          {course.progress > 0 ? 'Resume learning' : 'Start learning'}
        </span>
        <ArrowRight className="w-4 h-4 text-[#2a0053]" />
      </Link>
    </GlassPill>
  </GlassCard>
);

const Courses = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterColor, setFilterColor] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const coursesStructuredData = React.useMemo(() => {
    const siteUrl = 'https://chesskon.com';
    const itemListId = `${siteUrl}/courses#course-list`;

    return [
      {
        '@type': 'CollectionPage',
        name: 'Chess Opening Courses',
        url: `${siteUrl}/courses`,
        description: 'Study free interactive chess opening courses on ChessKon and train practical lines for both White and Black.',
        mainEntity: {
          '@id': itemListId,
        },
      },
      {
        '@type': 'ItemList',
        '@id': itemListId,
        name: 'ChessKon Opening Course Catalog',
        numberOfItems: courses.length,
        itemListElement: courses.map((course, index) => ({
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

  const enhancedCourses = courses.map((c, i) => {
    try {
      const data = JSON.parse(localStorage.getItem('chesskon_progress')) || {};
      if (data[c.id]) {
        const completedLines = data[c.id].completedLines || [];
        const uniqueCompleted = new Set(completedLines).size;
        return {
          ...c,
          progress: Math.round(Math.min((uniqueCompleted / c.linesTotal) * 100, 100)),
          lastInteracted: data[c.id].lastInteracted || 0,
          defaultOrder: i
        };
      }
    } catch (e) { }
    return { ...c, progress: 0, lastInteracted: 0, defaultOrder: i };
  });

  const sortedCourses = [...enhancedCourses].sort((a, b) => {
    if (b.lastInteracted !== a.lastInteracted) {
      return b.lastInteracted - a.lastInteracted;
    }
    return a.defaultOrder - b.defaultOrder;
  });

  const filtered = sortedCourses.filter(c => {
    if (filterColor !== 'all' && c.color !== filterColor) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="app-shell select-none">
      <SEO
        title="Free Chess Opening Courses"
        description="Study free interactive chess opening courses on the Italian Game, London System, Sicilian Defense, Queen's Gambit, Caro-Kann, and more with ChessKon."
        structuredData={coursesStructuredData}
      />
      <Sidebar />

      <main className="app-main app-main-scroll styled-scroll">

        {/* ── Header ── */}
        <div className="app-page-header flex flex-col gap-4 pt-6 pb-4 md:flex-row md:items-center md:justify-between md:pt-8 md:pb-6 xl:pt-9 xl:pb-7">
          <div className="flex flex-col items-center md:items-start text-center md:text-left" style={{ gap: 4 }}>
            <h1 className="font-heading text-3xl md:text-[40px] leading-tight font-bold text-white m-0 tracking-tight">
              Master Openings. Win Faster.
            </h1>
            <p className="font-body text-xs md:text-sm text-neutral-400 m-0 px-4 md:px-0">
              Start exploiting your opponent's mistakes from move one.
            </p>
          </div>
          <div className="flex w-full flex-col items-center gap-4 md:w-auto">
            {/* Search */}
            <div className="relative flex w-full items-center overflow-hidden md:w-[360px] xl:w-[425px]" style={{ border: '1px solid rgba(255,255,255,0.15)', borderRadius: 16, padding: '12px 16px', gap: 12 }}>
              <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: 'rgba(255,255,255,0.5)', mixBlendMode: 'overlay', borderRadius: 'inherit' }} />
              <Search style={{ width: 20, height: 20, color: 'rgba(205,195,212,0.7)', flexShrink: 0 }} />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search openings..."
                style={{ background: 'none', border: 'none', outline: 'none', fontFamily: 'var(--font-body)', fontSize: 14, color: '#fff', width: '100%' }}
                className="placeholder:text-[rgba(205,195,212,0.7)]"
              />
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="app-page-section flex flex-col gap-4 pb-8 md:gap-6 md:pb-10 xl:pb-12">

          {/* Section title + filter */}
          <div className="hidden md:flex items-center justify-between">
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, lineHeight: '40px', fontWeight: 700, color: '#e3e2e3', margin: 0 }}>
              Discover
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 400, color: 'rgba(255,255,255,0.4)', marginLeft: 12 }}>
                ({filtered.length})
              </span>
            </h2>

            {/* Filter dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center cursor-pointer"
                style={{
                  gap: 8, padding: '10px 16px', borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.15)', background: '#1b1c1d',
                  fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#e3e2e3',
                }}
              >
                <Filter style={{ width: 16, height: 16 }} />
                {filterColor === 'all' ? 'All Courses' : filterColor === 'white' ? 'Play as White' : 'Play as Black'}
              </button>
              {isFilterOpen && (
                <div
                  className="absolute right-0 flex flex-col overflow-hidden z-20"
                  style={{ top: '110%', borderRadius: 12, border: '1px solid rgba(255,255,255,0.15)', backgroundColor: '#1b1c1d', minWidth: 180 }}
                >
                  {['all', 'white', 'black'].map(opt => (
                    <button
                      key={opt}
                      onClick={() => { setFilterColor(opt); setIsFilterOpen(false); }}
                      style={{
                        padding: '12px 16px', textAlign: 'left', background: filterColor === opt ? 'rgba(218,185,255,0.1)' : 'none',
                        border: 'none', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 500,
                        color: filterColor === opt ? '#dab9ff' : '#e3e2e3', cursor: 'pointer',
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      {opt === 'all' ? 'All Courses' : opt === 'white' ? 'Play as White' : 'Play as Black'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Course grid */}
          {filtered.length > 0 ? (
            <div className="course-catalog-grid" style={{ gap: 26 }}>
              {filtered.map(course => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center" style={{ padding: '80px 0', gap: 12 }}>
              <Search style={{ width: 48, height: 48, color: 'rgba(255,255,255,0.2)' }} />
              <span style={{ fontFamily: 'var(--font-heading)', fontSize: 20, fontWeight: 600, color: '#fff' }}>No courses found</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>Try adjusting your search or filter.</span>
            </div>
          )}
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default Courses;
