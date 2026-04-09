import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { createClient } from '@supabase/supabase-js';

const TARGET_INSERT_COUNT = Number(process.env.PUZZLE_TARGET_COUNT ?? 3000);
const MAX_RATING = Number(process.env.PUZZLE_MAX_RATING ?? 1500);
const MIN_RATING = Number(process.env.PUZZLE_MIN_RATING ?? 0);
const INSERT_BATCH_SIZE = Number(process.env.PUZZLE_BATCH_SIZE ?? 100);
const DEFAULT_TABLE_NAME = process.env.PUZZLE_TABLE_NAME ?? 'puzzles';

const parseEnvFile = (rawContents) => rawContents
  .split(/\r?\n/)
  .forEach((line) => {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      return;
    }

    const separatorIndex = trimmedLine.indexOf('=');

    if (separatorIndex === -1) {
      return;
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();

    if (!key || process.env[key]) {
      return;
    }

    let value = trimmedLine.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith('\'') && value.endsWith('\''))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  });

const loadLocalEnvFiles = () => {
  const envPaths = ['.env.local', '.env']
    .map((fileName) => path.resolve(process.cwd(), fileName))
    .filter((filePath, index, filePaths) => filePaths.indexOf(filePath) === index);

  envPaths.forEach((filePath) => {
    if (!fs.existsSync(filePath)) {
      return;
    }

    console.log('[seedPuzzles] Loading environment file', { filePath });
    parseEnvFile(fs.readFileSync(filePath, 'utf8'));
  });
};

const parseCsvLine = (line) => {
  const values = [];
  let currentValue = '';
  let isInsideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const nextCharacter = line[index + 1];

    if (character === '"') {
      if (isInsideQuotes && nextCharacter === '"') {
        currentValue += '"';
        index += 1;
      } else {
        isInsideQuotes = !isInsideQuotes;
      }
      continue;
    }

    if (character === ',' && !isInsideQuotes) {
      values.push(currentValue);
      currentValue = '';
      continue;
    }

    currentValue += character;
  }

  values.push(currentValue);
  return values;
};

const getSupabaseCredentials = () => {
  loadLocalEnvFiles();

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    || process.env.SUPABASE_SECRET_KEY
    || process.env.SUPABASE_KEY;

  if (!supabaseUrl) {
    throw new Error('Missing SUPABASE_URL or VITE_SUPABASE_URL.');
  }

  if (!supabaseKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY.');
  }

  return { supabaseKey, supabaseUrl };
};

const csvFilePath = process.argv[2];

if (!csvFilePath) {
  console.error('Usage: node scripts/seedPuzzles.js <path-to-lichess-puzzles.csv>');
  process.exit(1);
}

const resolvedCsvFilePath = path.resolve(process.cwd(), csvFilePath);

if (!fs.existsSync(resolvedCsvFilePath)) {
  console.error('[seedPuzzles] CSV file not found', { resolvedCsvFilePath });
  process.exit(1);
}

const { supabaseKey, supabaseUrl } = getSupabaseCredentials();
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
  },
});

const insertBatch = async (batch, batchNumber) => {
  if (!batch.length) {
    return 0;
  }

  console.log('[seedPuzzles] Inserting batch', {
    batchNumber,
    batchSize: batch.length,
  });

  const { data, error } = await supabase
    .from(DEFAULT_TABLE_NAME)
    .upsert(batch, {
      onConflict: 'fen',
      ignoreDuplicates: true,
    })
    .select('id');

  if (error) {
    console.error('[seedPuzzles] Batch insert failed', { batchNumber, error });
    throw error;
  }

  const insertedCount = data?.length ?? 0;
  console.log('[seedPuzzles] Batch inserted', {
    batchNumber,
    insertedCount,
  });
  return insertedCount;
};

const seedPuzzles = async () => {
  console.log('[seedPuzzles] Starting seed run', {
    resolvedCsvFilePath,
    maxRating: MAX_RATING,
    minRating: MIN_RATING,
    targetInsertCount: TARGET_INSERT_COUNT,
  });

  const fileStream = fs.createReadStream(resolvedCsvFilePath, { encoding: 'utf8' });
  const lineReader = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let isHeaderRow = true;
  let lineNumber = 0;
  let insertedCount = 0;
  let seenEligibleLines = 0;
  let batchNumber = 0;
  let pendingBatch = [];

  for await (const line of lineReader) {
    lineNumber += 1;

    if (isHeaderRow) {
      isHeaderRow = false;
      console.log('[seedPuzzles] Header row detected');
      continue;
    }

    if (!line.trim()) {
      continue;
    }

    const columns = parseCsvLine(line);

    if (columns.length < 4) {
      console.warn('[seedPuzzles] Skipping malformed row', { lineNumber });
      continue;
    }

    const [, fen, moves, ratingRaw] = columns;
    const rating = Number.parseInt(ratingRaw, 10);

    if (!fen || !moves || Number.isNaN(rating)) {
      continue;
    }

    if (rating < MIN_RATING || rating > MAX_RATING) {
      continue;
    }

    const parsedMoves = moves
      .split(' ')
      .map((move) => move.trim())
      .filter(Boolean);

    if (!parsedMoves.length) {
      continue;
    }

    pendingBatch.push({
      fen,
      moves: parsedMoves,
      rating,
    });
    seenEligibleLines += 1;

    if (seenEligibleLines % 250 === 0) {
      console.log('[seedPuzzles] Progress snapshot', {
        lineNumber,
        seenEligibleLines,
        pendingBatchSize: pendingBatch.length,
        insertedCount,
      });
    }

    if (pendingBatch.length >= INSERT_BATCH_SIZE) {
      batchNumber += 1;
      const insertedFromBatch = await insertBatch(pendingBatch, batchNumber);
      insertedCount += insertedFromBatch;
      pendingBatch = [];

      if (insertedCount >= TARGET_INSERT_COUNT) {
        break;
      }
    }
  }

  if (pendingBatch.length && insertedCount < TARGET_INSERT_COUNT) {
    batchNumber += 1;
    const insertedFromBatch = await insertBatch(
      pendingBatch.slice(0, Math.max(0, TARGET_INSERT_COUNT - insertedCount)),
      batchNumber,
    );
    insertedCount += insertedFromBatch;
  }

  console.log('[seedPuzzles] Seed complete', {
    insertedCount,
    lineNumber,
    targetReached: insertedCount >= TARGET_INSERT_COUNT,
  });
};

seedPuzzles().catch((error) => {
  console.error('[seedPuzzles] Fatal error', error);
  process.exit(1);
});
