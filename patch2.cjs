const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Fix the seek reload issue:
code = code.replace(
  `playerRef.current.seekTo(initialPosition || 0, 'seconds');`,
  `if (initialPosition > 0) { playerRef.current.seekTo(initialPosition, 'seconds'); }`
);

// We need a Video button in the controls.
// The user asked to NOT include the toggle for all videos. "don't include the toggle for all videos play them in a screen in background and when the video button is pressed take them to the screen the screen should include all options required"
// Let's replace the `isVideoMode` logic. We'll rename `isNowPlayingOpen` to `isFullScreenVideo` or something.
// Actually, let's just make `isNowPlayingOpen` show the video AND lyrics if we want, or just video.
fs.writeFileSync('src/components/Player.tsx', code);
