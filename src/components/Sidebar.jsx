import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, X } from 'lucide-react';
import chesskonLogo from '../assets/chesskon-logo.svg';
import heartSupportIcon from '../assets/heart support.svg';
import { NavHomeIcon, NavLearnOpeningsIcon, NavDailyPuzzleIcon, NavPuzzlesIcon, NavGameAnalysisIcon } from './icons/NavIcons';

const Sidebar = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const links = [
    { name: 'Home', path: '/', icon: NavHomeIcon, exact: true },
    { name: 'Learn Openings', path: '/courses', icon: NavLearnOpeningsIcon },
    { name: 'Game Analysis', path: '/analysis', icon: NavGameAnalysisIcon },
    { name: 'Daily Puzzle', path: '/puzzles', icon: NavDailyPuzzleIcon },
    { name: 'Puzzle Practice', path: '/practice', icon: NavPuzzlesIcon },
  ];

  return (
    <>
    {/* ── DESKTOP SIDEBAR ── */}
    <aside
      className="hidden lg:flex flex-col justify-between shrink-0 sticky top-0 z-40"
      style={{
        width: 300,
        height: '100vh',
        backgroundColor: 'var(--bg-sidebar)',
        padding: 16,
      }}
    >
      {/* Top Section: Logo + Nav */}
      <div className="flex flex-col" style={{ gap: 24 }}>
        {/* Brand */}
        <div className="flex items-center" style={{ gap: 12, padding: 8, borderRadius: 14 }}>
          <div
            className="flex items-center justify-center shrink-0"
            style={{ width: 40, height: 40 }}
          >
            <img src={chesskonLogo} alt="ChessKon Logo" style={{ width: 40, height: 40 }} />
          </div>
          <span
            style={{
              fontFamily: 'var(--font-logo)',
              fontSize: 32,
              lineHeight: '32px',
              color: '#dab9ff',
            }}
          >
            ChessKon
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col" style={{ gap: 4 }}>
          {links.map((link) => {
            const isActive = link.exact
              ? location.pathname === link.path
              : location.pathname.startsWith(link.path);
            return (
              <Link
                key={link.name}
                to={link.path}
                className="flex items-center"
                style={{
                  gap: 12,
                  padding: '12px 16px',
                  borderRadius: 12,
                  backgroundColor: isActive ? 'var(--bg-nav-active)' : 'transparent',
                  opacity: isActive ? 1 : 0.6,
                  transition: 'background-color 0.15s, opacity 0.15s',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                    e.currentTarget.style.opacity = '0.8';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.opacity = '0.6';
                  }
                }}
              >
                <link.icon
                  style={{ width: 24, height: 24, flexShrink: 0 }}
                  color={isActive ? '#dab9ff' : '#e3e2e3'}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 14,
                    lineHeight: '20px',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#dab9ff' : '#e3e2e3',
                  }}
                >
                  {link.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Support Card */}
      <div
        className="relative overflow-hidden"
        style={{
          borderRadius: 24,
          border: '1px solid rgba(218,185,255,0.1)',
          backgroundColor: '#111417',
          padding: 17,
        }}
      >
        {/* Glow effects */}
        <div
          className="absolute"
          style={{
            top: -20,
            right: -20,
            width: 120,
            height: 120,
            backgroundColor: 'rgba(166,132,255,0.5)',
            filter: 'blur(65px)',
            willChange: 'transform',
          }}
        />
        <div
          className="absolute"
          style={{
            bottom: -20,
            left: -20,
            width: 120,
            height: 120,
            backgroundColor: 'rgba(173,70,255,0.5)',
            filter: 'blur(65px)',
            willChange: 'transform',
          }}
        />

        {/* Content */}
        <div className="relative flex flex-col" style={{ gap: 32 }}>
          {/* Message + Button */}
          <div className="flex flex-col" style={{ gap: 20 }}>
            <div className="flex flex-col" style={{ gap: 4 }}>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 16,
                  lineHeight: '24px',
                  fontWeight: 600,
                  color: '#ffffff',
                }}
              >
                Keep Chesskon free forever.
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  lineHeight: '20px',
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.7)',
                }}
              >
                Please donate to help make this platform free forever and keep us online.
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 12,
                  lineHeight: '16px',
                  fontWeight: 400,
                  color: 'rgba(255,255,255,0.5)',
                  marginTop: 4,
                }}
              >
                Feedback & Queries:<br/>
                <a href="mailto:support@chesskon.com" style={{ color: '#dab9ff', textDecoration: 'none' }}>support@chesskon.com</a>
              </p>
            </div>
            <Link
              to="/donate"
              className="flex items-center justify-center w-full cursor-pointer"
              style={{
                gap: 8,
                padding: '10px 12px',
                borderRadius: 12,
                backgroundImage: 'linear-gradient(138deg, #dab9ff 0%, #bb86fc 100%)',
                border: 'none',
                textDecoration: 'none',
              }}
            >
              <img src={heartSupportIcon} alt="Support Us" style={{ width: 22, height: 22, filter: 'drop-shadow(0px 2px 4px rgba(42, 0, 83, 0.4))' }} />
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  lineHeight: '20px',
                  fontWeight: 600,
                  color: '#2a0053',
                }}
              >
                Support Us
              </span>
            </Link>
          </div>

          {/* Donors Section */}
          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0)',
              paddingTop: 16,
            }}
          >
            <div className="flex flex-col" style={{ gap: 12 }}>
              <div className="flex items-center justify-between">
                <span
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: 12,
                    lineHeight: '16px',
                    fontWeight: 500,
                    color: '#ffffff',
                  }}
                >
                  TOP DONORS
                </span>
                <span
                  className="relative overflow-hidden"
                  style={{
                    padding: '3px 9px',
                    borderRadius: 24,
                    border: '1px solid rgba(255,255,255,0.6)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 12,
                    lineHeight: '16px',
                    fontWeight: 400,
                    color: 'rgba(255,255,255,0.8)',
                  }}
                >
                  0 supporters
                </span>
              </div>
              <div
                className="relative overflow-hidden"
                style={{
                  borderRadius: 16,
                  border: '1px dashed rgba(255,255,255,0.4)',
                  padding: '9px 13px',
                }}
              >
                <div className="flex flex-col" style={{ gap: 4 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 14,
                      lineHeight: '20px',
                      fontWeight: 600,
                      color: '#ffffff',
                    }}
                  >
                    Be our First Donor
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 12,
                      lineHeight: '16px',
                      fontWeight: 400,
                      color: 'rgba(255,255,255,0.7)',
                    }}
                  >
                    Start the support wall and help us
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>

    {/* ── MOBILE HEADER (Matches Inspiration) ── */}
    <header className="lg:hidden flex items-center justify-between w-full px-4 py-3 bg-[#121314] sticky top-0 z-50 border-b border-white/10 shrink-0">
      <Link to="/" className="flex items-center gap-2 text-decoration-none">
        <img src={chesskonLogo} alt="ChessKon" className="w-6 h-6 filter drop-shadow opacity-90" />
        <span className="font-bold text-white tracking-wide" style={{ fontFamily: 'var(--font-logo)', fontSize: '20px', color: '#fff' }}>
          chesskon
        </span>
      </Link>
      
      <div className="flex items-center gap-4">
        <Link to="/donate" className="bg-[#8B5CF6] hover:bg-[#7C3AED] text-white px-4 py-1.5 rounded-lg text-sm font-bold transition-colors">
          Support Us
        </Link>
        <button onClick={() => setIsMobileMenuOpen(true)} className="text-white hover:text-neutral-300">
          <Menu className="w-7 h-7" />
        </button>
      </div>
    </header>

    {/* ── MOBILE MENU OVERLAY ── */}
    {isMobileMenuOpen && (
      <div className="lg:hidden fixed inset-0 z-[100] bg-[#121314] flex flex-col">
        <div className="flex items-center justify-between w-full px-4 py-3 border-b border-white/10">
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-2">
            <img src={chesskonLogo} alt="ChessKon" className="w-6 h-6" />
            <span className="font-bold text-white tracking-wide" style={{ fontFamily: 'var(--font-logo)', fontSize: '20px' }}>
              chesskon
            </span>
          </Link>
          <button onClick={() => setIsMobileMenuOpen(false)} className="text-white hover:text-neutral-300">
            <X className="w-7 h-7" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-2">
          {links.map((link) => {
            const isActive = link.exact
              ? location.pathname === link.path
              : location.pathname.startsWith(link.path);
            return (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-4 px-4 py-4 rounded-xl transition-colors ${isActive ? 'bg-[#8B5CF6]/20' : 'hover:bg-white/5'}`}
              >
                <link.icon style={{ width: 24, height: 24 }} color={isActive ? '#dab9ff' : '#e3e2e3'} />
                <span className={`text-base ${isActive ? 'font-bold text-[#dab9ff]' : 'font-medium text-[#e3e2e3]'}`}>
                  {link.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    )}
    </>
  );
};

export default Sidebar;
