import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Courses from './components/Courses';
import Donation from './components/Donation';
import TermsOfService from './components/TermsOfService';
import Feedback from './components/Feedback';
import About from './components/About';
import Privacy from './components/Privacy';

// Lazy-load heavy pages for faster initial load
const Analysis = lazy(() => import('./components/Analysis'));
const PuzzlePage = lazy(() => import('./components/PuzzlePage'));
const PuzzleRacerPage = lazy(() => import('./components/PuzzleRacerPage'));
const ChessTrainer = lazy(() => import('./components/ChessTrainer'));

/* Minimal loading spinner */
const PageLoader = () => (
  <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    height: '100vh', width: '100vw',
    background: '#0A0A0B', color: '#8B5CF6',
    fontFamily: 'Inter, system-ui, sans-serif',
  }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: 40, height: 40, margin: '0 auto 12px',
        border: '3px solid #333', borderTopColor: '#8B5CF6',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.7 }}>Loading...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  </div>
);

function App() {
  return (
    <>
      <a
        href="https://ko-fi.com/chesskon"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          position: 'fixed',
          bottom: '80px',
          right: '32px',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '56px',
          height: '56px',
          backgroundColor: '#FF5E5B',
          borderRadius: '50%',
          boxShadow: '0 4px 14px rgba(255, 94, 91, 0.4)',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(255, 94, 91, 0.6)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 4px 14px rgba(255, 94, 91, 0.4)';
        }}
        title="Support us on Ko-fi"
      >
        <img
          src="https://storage.ko-fi.com/cdn/cup-border.png"
          alt="Ko-fi Logo"
          style={{ width: '32px', height: '32px' }}
        />
      </a>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/puzzles" element={<PuzzlePage />} />
          <Route path="/practice" element={<PuzzlePage />} />
          <Route path="/puzzle-racer" element={<PuzzleRacerPage />} />
          <Route path="/course/:courseId" element={<ChessTrainer />} />
          <Route path="/donate" element={<Donation />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/feedback" element={<Feedback />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
