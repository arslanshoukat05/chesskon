export const SITE_URL = 'https://chesskon.com';
export const SITE_NAME = 'Chesskon';
export const SITE_ALTERNATE_NAMES = ['ChessKon', 'Chess Kon'];
export const DEFAULT_TITLE = 'Free Chess Opening Trainer, Puzzles & Analysis';
export const HOMEPAGE_TITLE = `${SITE_NAME} - ${DEFAULT_TITLE}`;
export const BRAND_DESCRIPTION = 'Chesskon is the free chess training platform for opening courses, Stockfish 18 analysis, tactical puzzles, and practical game improvement.';
export const HOMEPAGE_DESCRIPTION = 'Chesskon is the free chess training platform for opening courses, Stockfish 18 analysis, and tactical puzzles. Train with Chesskon to learn openings, review games, and improve without paywalls.';
export const DEFAULT_KEYWORDS = 'Chesskon, ChessKon, Chess Kon, chesskon.com, free chess opening trainer, chess analysis, Stockfish 18, daily chess puzzles, chess opening courses';
export const DEFAULT_IMAGE = `${SITE_URL}/og-image.svg`;

export const normalizePath = (pathname = '/') => {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
};

export const toAbsoluteUrl = (pathname = '/') => `${SITE_URL}${normalizePath(pathname)}`;
