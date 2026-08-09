const fs = require('fs');

let code = fs.readFileSync('src/components/YouTubeEmbed.tsx', 'utf8');

const target = `      playerVars: {
        autoplay: isPlaying ? 1 : 0,
        controls: 1,
        disablekb: 1,
        fs: 0,
        rel: 0,
        origin: window.location.origin
      }`;

const replace = `      playerVars: {
        autoplay: isPlaying ? 1 : 0,
        controls: 1,
        disablekb: 1,
        fs: 0,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin
      }`;

code = code.replace(target, replace);
fs.writeFileSync('src/components/YouTubeEmbed.tsx', code);
