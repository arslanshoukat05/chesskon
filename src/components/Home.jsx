import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { User, Trophy, Flame, Filter, Search, Wand2, Globe2, ChevronRight, Play, Activity, Puzzle } from 'lucide-react';
import analysisLogo from '../assets/analysis.svg';

const courses = [
  {
    id: 'scotch',
    title: 'Scotch Game',
    description: "Why slowly fight for the center when you can just blow it wide open? Less of an opening and more of a legal cheat code.",
    linesTotal: 27,
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    to: "/course/scotch",
    progress: 10,
    color: 'white',
    tags: []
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'alien',
    title: 'Alien Gambit',
    description: "Sacrifice a piece right out of the gate for an attack so out-of-this-world, they'll think you're using alien technology. (by OuterSpaceGuy)",
    linesTotal: 19,
    fen: "rnbq1b1r/pp2pkp1/2p2n1p/8/3P4/5N2/PPP2PPP/R1BQKB1R b KQ - 1 7",
    to: "/course/alien",
    progress: 0,
    color: 'white',
    tags: []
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'albin-countergambit',
    title: 'Albin Countergambit',
    description: "Sick of playing against the boring Queen's Gambit? Fight fire with fire by violently throwing your own pawn at their face on move two. Chaos guaranteed.",
    linesTotal: 17,
    fen: "rnbqkbnr/ppp2ppp/8/3pp3/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3",
    to: "/course/albin-countergambit",
    progress: 0,
    color: 'black',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'french-gambit',
    title: 'French Gambit',
    description: "Voluntarily lock your own bishop in a cage, then spend the next 40 moves slowly squeezing the life out of White. An acquired, evil taste.",
    linesTotal: 26,
    fen: "rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2",
    to: "/course/french-gambit",
    progress: 0,
    color: 'black',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'stafford-gambit',
    title: "Stafford Gambit",
    description: "Deliberately lose a pawn just to scam your opponent out of the entire game. The absolute most fun you can legally have with the black pieces.",
    linesTotal: 20,
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 4 3",
    to: "/course/stafford-gambit",
    progress: 0,
    color: 'black',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'englund-gambit',
    title: "Englund Gambit",
    description: "Pure adrenaline in opening form. It’s a total coin flip: you’ll either score a legendary win or crash and burn. Ready to roll the dice?",
    linesTotal: 15,
    fen: "rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2",
    to: "/course/englund-gambit",
    progress: 0,
    color: 'black',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'traxler',
    title: "Traxler Counter Attack",
    description: "Oh, they want to play the Fried Liver against you? Excellent. Unleash this terrifying counter-punch and make them deeply regret ever learning chess.",
    linesTotal: 26,
    fen: "r1bqk2r/pppp1Npp/2n2n2/4p3/2B1P3/8/PPPP1KPP/RNBQ3R b kq - 0 5",
    to: "/course/traxler",
    progress: 0,
    color: 'black',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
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
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  },
  {
    id: 'jobava-london',
    title: "Jobava London",
    description: "The London’s cooler, rebellious cousin. Cause early chaos, keep a rock-solid position, and actually have a blast playing chess.",
    linesTotal: 26,
    fen: "rnbqkb1r/pppppppp/5n2/8/3P1B2/2N5/PPP1PPPP/R2QKBNR b KQkq - 3 2",
    to: "/course/jobava-london",
    progress: 0,
    color: 'white',
    tags: [{ label: 'New', color: 'bg-yellow-400 text-yellow-900' }]
  }
];

const CourseCard = ({ course }) => (
  <div className="bg-[#151515] border border-neutral-800 rounded-2xl p-5 flex flex-col sm:flex-row gap-6 hover:border-neutral-700 transition-all group max-w-full overflow-hidden relative">
    <div className="w-full sm:w-[200px] shrink-0 rounded-lg overflow-hidden border border-neutral-800/80 aspect-square">
      <div className="w-full h-full pointer-events-none">
        <Chessboard
          position={course.fen}
          boardWidth={200}
          boardOrientation={course.color}
          arePiecesDraggable={false}
          customDarkSquareStyle={{ backgroundColor: '#c8a379' }}
          customLightSquareStyle={{ backgroundColor: '#f2e6ce' }}
        />
      </div>
    </div>

    <div className="flex flex-col flex-1 min-w-0">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-xl md:text-2xl font-bold text-white truncate">{course.title}</h3>
        {course.tags.map(tag => (
          <span key={tag.label} className={`text-[11px] font-bold px-2 py-0.5 rounded ${tag.color}`}>
            {tag.label}
          </span>
        ))}
      </div>

      <p className="text-[#a0a0a0] text-[15px] leading-snug mb-6 line-clamp-3 md:line-clamp-4">
        {course.description}
      </p>

      <div className="mt-auto">
        <div className="flex justify-end text-[11px] font-semibold text-neutral-500 mb-2 font-mono uppercase tracking-wider">
          {course.linesTotal} lines total
        </div>
        <div className="h-1.5 w-full bg-[#2a2a2a] rounded-full overflow-hidden mb-5">
          <div
            className="h-full bg-yellow-500 rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${course.progress}%` }}
          />
        </div>

        <Link
          to={course.to}
          className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-yellow-400 transition-colors"
        >
          Start learning <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  </div>
);

const Home = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterColor, setFilterColor] = useState('all'); // 'all', 'white', 'black'
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  const filteredCourses = courses.filter(course => {
    // Math color filter
    if (filterColor !== 'all' && course.color !== filterColor) {
      return false;
    }
    // Match search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      if (!course.title.toLowerCase().includes(q) && !course.description.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-neutral-800">

      {/* Hero */}
      <main className="max-w-[1400px] mx-auto px-6 pt-20 pb-24">
        <div className="text-center mb-24 relative">
          <h1 className="text-5xl md:text-[56px] font-black mb-6 tracking-tight text-white drop-shadow-sm">
            Chess Opening Courses
          </h1>
          <p className="text-[#a0a0a0] text-lg md:text-[22px] font-medium tracking-tight">
            Opening prep that slaps harder than your coach
          </p>
        </div>

        {/* Daily Puzzles Banner */}
        <div className="mb-16 bg-gradient-to-r from-[#1f2024] to-[#111215] border border-white/10 rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#6ab0ff]/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-4 max-w-2xl text-center md:text-left">
                <div className="flex items-center gap-3 justify-center md:justify-start">
                    <div className="bg-yellow-500/20 p-2 rounded-xl text-yellow-400">
                        <Puzzle className="w-6 h-6" />
                    </div>
                    <span className="text-yellow-400 font-bold uppercase tracking-wider text-sm">New Feature</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">Daily Chess Puzzle</h2>
                <p className="text-[#a0a0a0] text-lg font-medium leading-relaxed">Sharpen your tactical vision with hand-picked puzzles sourced from the Lichess database. A fresh tactical challenge awaits every day!</p>
            </div>
            <Link to="/puzzles" className="relative z-10 whitespace-nowrap px-8 py-4 bg-[#6ab0ff] hover:bg-[#5a9aee] text-white font-bold rounded-2xl transition-all shadow-lg shadow-[#6ab0ff]/20 hover:scale-[1.02] active:scale-[0.98] flex items-center gap-3 text-lg">
                <Play className="w-5 h-5 fill-current" /> Play Daily Puzzle
            </Link>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 mb-10">
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto relative z-20">
            <div className="relative">
              <button
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                className="flex items-center gap-2.5 px-5 py-3 bg-[#111111] border border-white/10 hover:border-white/20 rounded-xl transition-all text-[15px] font-bold text-neutral-200 whitespace-nowrap w-full sm:w-auto justify-center"
              >
                <Filter className="w-4 h-4" /> Filters {filterColor !== 'all' && `(${filterColor})`}
              </button>

              {isFilterDropdownOpen && (
                <div className="absolute top-[110%] left-0 bg-[#111111] border border-white/10 rounded-xl shadow-xl w-48 overflow-hidden z-30">
                  <div className="flex flex-col text-[14px] font-semibold text-neutral-300">
                    <button
                      onClick={() => { setFilterColor('all'); setIsFilterDropdownOpen(false); }}
                      className={`text-left px-4 py-3 hover:bg-white/5 transition-colors ${filterColor === 'all' ? 'text-white bg-white/5' : ''}`}
                    >
                      All Courses
                    </button>
                    <button
                      onClick={() => { setFilterColor('white'); setIsFilterDropdownOpen(false); }}
                      className={`text-left px-4 py-3 hover:bg-white/5 transition-colors border-t border-white/5 ${filterColor === 'white' ? 'text-white bg-white/5' : ''}`}
                    >
                      Play as White
                    </button>
                    <button
                      onClick={() => { setFilterColor('black'); setIsFilterDropdownOpen(false); }}
                      className={`text-left px-4 py-3 hover:bg-white/5 transition-colors border-t border-white/5 ${filterColor === 'black' ? 'text-white bg-white/5' : ''}`}
                    >
                      Play as Black
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="relative w-full sm:w-72 lg:w-80">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-[45%] text-[#777]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search openings..."
                className="w-full bg-[#111111] border border-white/5 rounded-xl py-3 pl-11 pr-4 text-[15px] text-neutral-200 placeholder-[#777] focus:outline-none focus:border-white/20 transition-all font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 w-full lg:w-auto">
            <span className="text-[13px] font-semibold text-[#777] uppercase tracking-widest hidden xl:block mr-2">
              3/647 lines learned
            </span>
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <Link to="/analysis" className="flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-5 py-3 bg-[#111111] border border-white/10 hover:border-white/20 hover:bg-white/5 rounded-xl transition-all text-[14px] font-bold text-white whitespace-nowrap">
                <img src={analysisLogo} alt="" className="w-[28px] h-[28px]" /> Analyze your Game for free
              </Link>
            </div>
          </div>
        </div>

        {/* Grid */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-8">
            {filteredCourses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-[#a0a0a0]">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <h3 className="text-xl font-bold text-white mb-2">No courses found</h3>
            <p className="text-sm">Try adjusting your filters or search query.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
