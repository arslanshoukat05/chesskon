let audioCtx = null;
const buffers = {
    move: null,
    capture: null,
    check: null,
    incorrect: null,
    notify: null,
    castle: null
};

const SOUND_URLS = {
    move: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3',
    capture: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3',
    check: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-check.mp3',
    incorrect: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/illegal.mp3',
    notify: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/notify.mp3',
    castle: 'https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/castle.mp3'
};

const initAudio = () => {
    if (typeof window === 'undefined') return;
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        for (const [key, url] of Object.entries(SOUND_URLS)) {
            fetch(url)
                .then(res => res.arrayBuffer())
                .then(data => audioCtx.decodeAudioData(data))
                .then(buffer => { buffers[key] = buffer; })
                .catch(e => console.error("Audio load error:", e));
        }
    }
};

export const playSound = (type) => {
    if (typeof window === 'undefined') return;
    if (!audioCtx) initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    const buffer = buffers[type];
    if (buffer) {
        const source = audioCtx.createBufferSource();
        const gainNode = audioCtx.createGain();
        source.buffer = buffer;
        source.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        source.onended = () => {
            try {
                source.disconnect();
                gainNode.disconnect();
            } catch {
                // Nodes may already be detached during rapid route changes.
            }
        };
        source.start(0);
    }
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
        console.error("Audio play error:", e);
    }
};

export const playIncorrectSound = () => {
    try {
        playSound('incorrect');
    } catch (e) {
        console.error("Audio play error:", e);
    }
};

export const playNotifySound = () => {
    try {
        playSound('notify');
    } catch (e) {
        console.error("Audio play error:", e);
    }
};
