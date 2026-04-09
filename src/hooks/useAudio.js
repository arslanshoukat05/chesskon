import { useCallback, useEffect, useRef } from 'react';

const SOUND_SOURCES = {
  correct: [
    'https://lichess1.org/assets/sound/standard/Move.ogg',
    'https://lichess1.org/assets/sound/standard/Move.mp3',
  ],
  wrong: [
    'https://lichess1.org/assets/sound/standard/Error.ogg',
    'https://lichess1.org/assets/sound/standard/Error.mp3',
    'https://lichess1.org/assets/sound/standard/GenericNotify.ogg',
  ],
  race_end: [
    'https://lichess1.org/assets/sound/standard/TournamentOther.ogg',
    'https://lichess1.org/assets/sound/standard/TournamentOther.mp3',
  ],
  rematch_request: [
    'https://lichess1.org/assets/sound/standard/GenericNotify.ogg',
    'https://lichess1.org/assets/sound/standard/GenericNotify.mp3',
    'https://lichess1.org/assets/sound/standard/TournamentOther.ogg',
  ],
};

const SOUND_VOLUMES = {
  correct: 0.52,
  wrong: 0.55,
  race_end: 0.6,
  rematch_request: 0.42,
};

const createAudioInstance = (soundName, urls) => {
  if (typeof Audio === 'undefined' || !urls.length) {
    return null;
  }

  const [primaryUrl, ...fallbackUrls] = urls;
  const audio = new Audio(primaryUrl);
  audio.preload = 'auto';
  audio.volume = SOUND_VOLUMES[soundName] ?? 0.6;

  if (fallbackUrls.length) {
    audio.dataset.fallbackUrls = JSON.stringify(fallbackUrls);
  }

  audio.addEventListener('error', () => {
    const fallbackUrlsSerialized = audio.dataset.fallbackUrls;

    if (!fallbackUrlsSerialized) {
      return;
    }

    try {
      const fallbackUrls = JSON.parse(fallbackUrlsSerialized);

      if (!Array.isArray(fallbackUrls) || !fallbackUrls.length) {
        return;
      }

      const [nextUrl, ...remainingUrls] = fallbackUrls;
      audio.dataset.fallbackUrls = remainingUrls.length ? JSON.stringify(remainingUrls) : '';
      audio.src = nextUrl;
      audio.load();
    } catch (error) {
      console.warn('[useAudio] Could not parse fallback URLs', { soundName, error });
    }
  });

  return audio;
};

export const useAudio = () => {
  const audioMapRef = useRef({});

  useEffect(() => {
    const nextAudioMap = {};

    Object.entries(SOUND_SOURCES).forEach(([soundName, urls]) => {
      nextAudioMap[soundName] = createAudioInstance(soundName, urls);
    });

    audioMapRef.current = nextAudioMap;

    return () => {
      Object.values(nextAudioMap).forEach((audio) => {
        if (!audio) {
          return;
        }

        audio.pause();
        audio.src = '';
      });
    };
  }, []);

  const playSound = useCallback((soundName) => {
    const audio = audioMapRef.current[soundName];

    if (!audio) {
      return;
    }

    audio.currentTime = 0;
    audio.play().catch((error) => {
      console.warn('[useAudio] Audio playback failed', { soundName, error });
    });
  }, []);

  return {
    playCorrect: () => playSound('correct'),
    playRaceEnd: () => playSound('race_end'),
    playRematchRequest: () => playSound('rematch_request'),
    playWrong: () => playSound('wrong'),
  };
};
