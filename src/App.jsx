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
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/analysis" element={<Analysis />} />
        <Route path="/puzzles" element={<PuzzlePage />} />
        <Route path="/practice" element={<PuzzlePage />} />
        <Route path="/course/:courseId" element={<ChessTrainer />} />
        <Route path="/donate" element={<Donation />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/about" element={<About />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/feedback" element={<Feedback />} />
      </Routes>
    </Suspense>
  );
}

export default App;
