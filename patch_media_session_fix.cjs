const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const targetEffect = `navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
           handleSeek(details.seekTime);
        }
      });`;

const replaceEffect = `navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
           setPlayed(details.seekTime);
           setSeekTo(details.seekTime);
           onPositionChange(details.seekTime);
           setTimeout(() => setSeekTo(undefined), 100);
        }
      });`;

code = code.replace(targetEffect, replaceEffect);
fs.writeFileSync('src/components/Player.tsx', code);
