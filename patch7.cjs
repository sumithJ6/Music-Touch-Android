const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Fix pointer events
code = code.replace(
  `z-[40] bg-black pointer-events-auto`,
  `z-[40] bg-black pointer-events-none`
);
code = code.replace(
  `pointerEvents: "auto"`,
  `pointerEvents: "none"`
);

// Fix the seek reload issue
code = code.replace(
  `if (playerRef.current && currentTrack && hasSeekedRef.current !== currentTrack.videoId) {
              playerRef.current.seekTo(initialPosition || 0, 'seconds');`,
  `if (playerRef.current && currentTrack && hasSeekedRef.current !== currentTrack.videoId) {
              if (initialPosition && initialPosition > 0) playerRef.current.seekTo(initialPosition, 'seconds');`
);

fs.writeFileSync('src/components/Player.tsx', code);
