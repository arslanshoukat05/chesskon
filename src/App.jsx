import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ChessTrainer from './components/ChessTrainer';
import Home from './components/Home';
import Analysis from './components/Analysis';
import PuzzlePage from './components/PuzzlePage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/analysis" element={<Analysis />} />
      <Route path="/puzzles" element={<PuzzlePage />} />
      <Route path="/course/:courseId" element={<ChessTrainer />} />
    </Routes>
  );
}

export default App;
