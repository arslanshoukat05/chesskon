/**
 * pieceThemes.jsx
 * ───────────────
 * Generates `customPieces` for react-chessboard from Lichess piece SVGs
 * served via GitHub raw content.
 * Also manages board color themes.
 */

const BASE =
  'https://raw.githubusercontent.com/lichess-org/lila/master/public/piece';

/* ══════════════════════════════════
   PIECE THEMES
   ══════════════════════════════════ */
export const PIECE_THEMES = [
  { id: 'maestro',            label: 'Maestro' },
  { id: 'cburnett',           label: 'Cburnett' },
  { id: 'merida',             label: 'Merida' },
  { id: 'pixel',              label: 'Pixel' },
  { id: 'shahi-ivory-brown',  label: 'Shahi Ivory' },
  { id: 'staunty',            label: 'Staunty' },
];

export const DEFAULT_THEME = 'maestro';

const STORAGE_KEY = 'chess-trainer-piece-theme';

export const getSavedTheme = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

export const saveTheme = (themeId) => {
  try {
    localStorage.setItem(STORAGE_KEY, themeId);
  } catch { /* noop */ }
};

const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];

export const buildCustomPieces = (themeId) => {
  const pieces = {};
  PIECE_CODES.forEach((code) => {
    const url = `${BASE}/${themeId}/${code}.svg`;
    pieces[code] = ({ squareWidth }) => (
      <img
        src={url}
        alt={code}
        style={{ width: squareWidth, height: squareWidth }}
      />
    );
  });
  return pieces;
};

export const getKnightPreviewUrl = (themeId) =>
  `${BASE}/${themeId}/wN.svg`;

/* ══════════════════════════════════
   BOARD COLOR THEMES
   ══════════════════════════════════ */
export const BOARD_THEMES = [
  {
    id: 'purple',
    label: 'Chesskon Purple',
    light: '#f2ebfb',
    dark:  '#8B5CF6',
  },
  {
    id: 'blue',
    label: 'Blue',
    light: '#dee3e6',
    dark:  '#4f86d4',
  },
  {
    id: 'green',
    label: 'Green',
    light: '#ebecd0',
    dark:  '#779556',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    light: '#eeeed2',
    dark:  '#3d8b37',
  },
];

export const DEFAULT_BOARD_THEME = 'purple';

const BOARD_STORAGE_KEY = 'chess-trainer-board-theme';

export const getSavedBoardTheme = () => {
  try {
    return localStorage.getItem(BOARD_STORAGE_KEY) || DEFAULT_BOARD_THEME;
  } catch {
    return DEFAULT_BOARD_THEME;
  }
};

export const saveBoardTheme = (themeId) => {
  try {
    localStorage.setItem(BOARD_STORAGE_KEY, themeId);
  } catch { /* noop */ }
};

export const getBoardColors = (themeId) => {
  const theme = BOARD_THEMES.find(t => t.id === themeId) || BOARD_THEMES[0];
  return { light: theme.light, dark: theme.dark };
};
