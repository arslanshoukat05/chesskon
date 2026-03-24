const sounds = {
    move: new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-self.mp3'),
    capture: new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/capture.mp3'),
    check: new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/move-check.mp3'),
    incorrect: new Audio('https://images.chesscomfiles.com/chess-themes/sounds/_MP3_/default/illegal.mp3')
};

// Pre-load
Object.values(sounds).forEach(audio => {
    audio.load();
});

export const playMoveSound = (game, move) => {
    try {
        let type = 'move';
        if (game.inCheck()) {
            type = 'check';
        } else if (move && move.captured) {
            type = 'capture';
        }
        
        const audio = sounds[type];
        if (audio) {
            audio.currentTime = 0;
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => {
                    // Autoplay prevented. Silently handle.
                    console.log("Audio play blocked by browser:", error);
                });
            }
        }
    } catch (e) {
        console.error("Audio play error:", e);
    }
};

export const playIncorrectSound = () => {
    try {
        const audio = sounds.incorrect;
        if (audio) {
            audio.currentTime = 0;
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch(error => console.log("Audio play blocked:", error));
            }
        }
    } catch (e) {
        console.error("Audio play error:", e);
    }
};
