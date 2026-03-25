import React from 'react';
import { Helmet } from 'react-helmet-async';

const SEO = ({ title, description, keywords }) => {
  const defaultDescription = "Chesskon is a heavily optimized, 100% free chess training platform. Master openings with hands-on repertoires, analyze games with Stockfish 18, and solve daily puzzles without an account or premium subscription fee.";
  const defaultKeywords = "chess, chess openings, chess opening trainer, online chess analysis, stockfish 18, free chess trainer, free chess course, chess puzzles";

  return (
    <Helmet>
      <title>{title ? `${title} | Chesskon` : 'Chesskon - Free Chess Opening Trainer & Analysis'}</title>
      <meta name="description" content={description || defaultDescription} />
      <meta name="keywords" content={keywords || defaultKeywords} />
      
      {/* OpenGraph / Social Meta Tags */}
      <meta property="og:title" content={title ? `${title} | Chesskon` : 'Chesskon - Free Chess Opening Trainer & Analysis'} />
      <meta property="og:description" content={description || defaultDescription} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://chesskon.com" />
      <meta property="og:image" content="https://chesskon.com/og-image.jpg" /> {/* Fallback image reference */}
      
      {/* Twitter Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title ? `${title} | Chesskon` : 'Chesskon - Free Chess Opening Trainer & Analysis'} />
      <meta name="twitter:description" content={description || defaultDescription} />
    </Helmet>
  );
};

export default SEO;
