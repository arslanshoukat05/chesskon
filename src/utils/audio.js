let audioCtx = null;
let audioUnlockListenersBound = false;

const buffers = {
    move: null,
    capture: null,
    check: null,
    incorrect: null,
    notify: null,
    castle: null
};

const bufferPromises = {
    move: null,
    capture: null,
    check: null,
    incorrect: null,
    notify: null,
    castle: null
};

const pendingPlaybackCounts = {
    move: 0,
    capture: 0,
    check: 0,
    incorrect: 0,
    notify: 0,
    castle: 0
};

const SOUND_URLS = {
    move: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3',
    capture: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3',
    check: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-check.mp3',
    incorrect: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/illegal.mp3',
    notify: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/notify.mp3',
    castle: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/castle.mp3'
};

const SOUND_TYPES = Object.keys(SOUND_URLS);

const getAudioContext = () => {
    if (typeof window === 'undefined') return null;
    if (audioCtx) return audioCtx;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    audioCtx = new AudioContextClass();
    return audioCtx;
};

const resumeAudioContext = async () => {
    const ctx = getAudioContext();
    if (!ctx) return null;

    if (ctx.state === 'suspended') {
        try {
            await ctx.resume();
        } catch {
            // Browser gesture policies can temporarily block resume; keep audio usable later.
        }
    }

    return ctx;
};

const loadBuffer = async (type) => {
    if (!SOUND_URLS[type]) return null;
    if (buffers[type]) return buffers[type];
    if (bufferPromises[type]) return bufferPromises[type];

    const ctx = getAudioContext();
    if (!ctx) return null;

    bufferPromises[type] = fetch(SOUND_URLS[type])
        .then((response) => response.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => {
            buffers[type] = buffer;
            return buffer;
        })
        .catch((error) => {
            console.error('Audio load error:', error);
            return null;
        })
        .finally(() => {
            bufferPromises[type] = null;
        });

    return bufferPromises[type];
};

const playBufferedSound = (type) => {
    const ctx = getAudioContext();
    const buffer = buffers[type];

    if (!ctx || !buffer || ctx.state === 'suspended') return false;

    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    source.buffer = buffer;
    source.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.onended = () => {
        try {
            source.disconnect();
            gainNode.disconnect();
        } catch {
            // Nodes may already be detached during rapid route changes.
        }
    };
    source.start(0);
    return true;
};

const flushPendingPlayback = (type) => {
    const ctx = getAudioContext();
    if (!ctx || ctx.state === 'suspended' || !buffers[type]) return;

    const playCount = pendingPlaybackCounts[type];
    if (!playCount) return;

    pendingPlaybackCounts[type] = 0;
    for (let index = 0; index < playCount; index += 1) {
        playBufferedSound(type);
    }
};

const preloadRemainingSounds = (excludeType) => {
    SOUND_TYPES.forEach((type) => {
        if (type !== excludeType) {
            void loadBuffer(type);
        }
    });
};

const primeAudio = async (priorityType = null) => {
    const ctx = await resumeAudioContext();
    if (!ctx) return null;

    if (priorityType) {
        await loadBuffer(priorityType);
        preloadRemainingSounds(priorityType);
        flushPendingPlayback(priorityType);
        return ctx;
    }

    await Promise.all(SOUND_TYPES.map((type) => loadBuffer(type)));
    SOUND_TYPES.forEach((type) => flushPendingPlayback(type));
    return ctx;
};

const removeAudioUnlockListeners = () => {
    if (typeof window === 'undefined') return;

    const listenerOptions = { capture: true };
    window.removeEventListener('pointerdown', handleFirstAudioGesture, listenerOptions);
    window.removeEventListener('keydown', handleFirstAudioGesture, listenerOptions);
    window.removeEventListener('touchstart', handleFirstAudioGesture, listenerOptions);
};

function handleFirstAudioGesture() {
    void primeAudio();
    removeAudioUnlockListeners();
}

const bindAudioUnlockListeners = () => {
    if (typeof window === 'undefined' || audioUnlockListenersBound) return;

    audioUnlockListenersBound = true;
    const listenerOptions = { capture: true, passive: true };
    window.addEventListener('pointerdown', handleFirstAudioGesture, listenerOptions);
    window.addEventListener('keydown', handleFirstAudioGesture, { capture: true });
    window.addEventListener('touchstart', handleFirstAudioGesture, listenerOptions);
};

bindAudioUnlockListeners();

export const initAudio = () => {
    void primeAudio();
};

export const playSound = (type) => {
    if (typeof window === 'undefined' || !SOUND_URLS[type]) return;

    bindAudioUnlockListeners();

    const ctx = getAudioContext();
    if (ctx && buffers[type] && ctx.state !== 'suspended') {
        playBufferedSound(type);
        return;
    }

    pendingPlaybackCounts[type] += 1;
    void primeAudio(type);
};

export const playMoveSound = (game, move) => {
    try {
        let type = 'move';
        if (game.inCheck()) {
            type = 'check';
        } else if (move && (move.san === 'O-O' || move.san === 'O-O-O' || (move.flags && (move.flags.includes('k') || move.flags.includes('q'))))) {
            type = 'castle';
        } else if (move && move.captured) {
            type = 'capture';
        }
        playSound(type);
    } catch (e) {
        console.error('Audio play error:', e);
    }
};

export const playIncorrectSound = () => {
    try {
        playSound('incorrect');
    } catch (e) {
        console.error('Audio play error:', e);
    }
};

export const playNotifySound = () => {
    try {
        playSound('notify');
    } catch (e) {
        console.error('Audio play error:', e);
    }
};
