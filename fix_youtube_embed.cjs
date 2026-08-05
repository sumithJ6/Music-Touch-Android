const fs = require('fs');
let code = fs.readFileSync('src/components/YouTubeEmbed.tsx', 'utf8');

code = code.replace(/query: string;/g, 'videoId?: string;');
code = code.replace(/query,/g, 'videoId,');
code = code.replace(/query \?:/g, 'videoId ? :');
code = code.replace(/listType: 'search',\n\s*list: query/g, 'videoId: videoId');
code = code.replace(/loadPlaylist/g, 'loadVideoById');

// Update playerVars
code = code.replace(/playerVars: \{[\s\S]*?\},/, `playerVars: {
        autoplay: isPlaying ? 1 : 0,
        controls: 1,
        disablekb: 1,
        fs: 0,
        rel: 0,
        origin: window.location.origin
      },`);

fs.writeFileSync('src/components/YouTubeEmbed.tsx', code);

let playerCode = fs.readFileSync('src/components/Player.tsx', 'utf8');
playerCode = playerCode.replace(/query=\{query\}/g, 'videoId={currentTrack?.videoId}');
fs.writeFileSync('src/components/Player.tsx', playerCode);
