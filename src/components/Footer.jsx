import React from 'react';
import { Link } from 'react-router-dom';
import chesskonLogo from '../assets/chesskon-logo.svg';

const Footer = () => {
  return (
    <footer
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-subtle)',
        padding: '40px 24px 24px',
        fontFamily: 'var(--font-body)',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        {/* Top row: Brand + Links */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between" style={{ gap: 32, marginBottom: 32 }}>
          {/* Brand */}
          <div className="flex flex-col" style={{ gap: 12, maxWidth: 300 }}>
            <Link to="/" className="flex items-center" style={{ gap: 10, textDecoration: 'none' }}>
              <img src={chesskonLogo} alt="ChessKon" style={{ width: 32, height: 32 }} />
              <span
                style={{
                  fontFamily: 'var(--font-logo)',
                  fontSize: 24,
                  color: '#dab9ff',
                }}
              >
                ChessKon
              </span>
            </Link>
            <p style={{ fontSize: 13, lineHeight: '20px', color: 'rgba(255,255,255,0.5)' }}>
              Free chess tools for everyone. No accounts, no tracking, no limits.
            </p>
          </div>

          {/* Link columns */}
          <div className="flex flex-wrap" style={{ gap: 48 }}>
            {/* Tools */}
            <div className="flex flex-col" style={{ gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Tools
              </span>
              <Link to="/analysis" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Game Analysis
              </Link>
              <Link to="/courses" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Opening Trainer
              </Link>
              <Link to="/puzzles" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Daily Puzzles
              </Link>
            </div>

            {/* Company */}
            <div className="flex flex-col" style={{ gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Company
              </span>
              <Link to="/about" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                About Us
              </Link>
              <Link to="/donate" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Support Us
              </Link>
              <a href="mailto:contact@chesskon.com" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Contact
              </a>
              <a href="https://ko-fi.com/chesskon" target="_blank" rel="noopener noreferrer" style={{ marginTop: 8 }} className="hover:opacity-80 transition-opacity">
                <img src="https://storage.ko-fi.com/cdn/kofi3.png?v=3" alt="Buy Me a Coffee at ko-fi.com" style={{ height: 36, border: 0 }} />
              </a>
            </div>

            {/* Legal */}
            <div className="flex flex-col" style={{ gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Legal
              </span>
              <Link to="/privacy" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Privacy Policy
              </Link>
              <Link to="/terms" style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', textDecoration: 'none', transition: 'color 0.15s' }} className="hover:text-[#dab9ff]">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'var(--border-subtle)', marginBottom: 20 }} />

        {/* Bottom row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between" style={{ gap: 12 }}>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
            © {new Date().getFullYear()} Chesskon. All rights reserved.
          </span>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
            Powered by Stockfish — 100% free, forever.
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
