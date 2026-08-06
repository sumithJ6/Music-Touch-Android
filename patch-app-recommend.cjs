const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("import { logAction, getActions }")) {
  code = "import { logAction, getActions } from './tracking';\n" + code;
}

const handleNextRegex = /const handleNext = \(\) => \{\s*if \(queue\.length > 0\) \{\s*const next = queue\[0\];\s*setQueue\(prev => prev\.slice\(1\)\);\s*handlePlayTrack\(next\);\s*\}\s*\};/m;

const newHandleNext = `
  const handleNext = async () => {
    if (queue.length > 0) {
      const next = queue[0];
      setQueue(prev => prev.slice(1));
      handlePlayTrack(next);
    } else if (currentTrack) {
      // Auto-add recommendation
      try {
        const actions = getActions();
        const res = await fetch('/api/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aiEnabled,
            history,
            recentActions: actions
          })
        });
        const data = await res.json();
        if (data.song) {
          handlePlayTrack(data.song);
          showToast("Autoplaying recommended track");
        }
      } catch (e) {
        console.error(e);
      }
    }
  };
`;

code = code.replace(handleNextRegex, newHandleNext.trim());

// We also need to log action when playing
const handlePlayTrackRegex = /const handlePlayTrack = \(track: YTSong\) => \{/m;
const newHandlePlayTrack = `
  const handlePlayTrack = (track: YTSong) => {
    logAction('play', { name: track.name, artistName: getArtistName(track.artist), videoId: track.videoId });
`;
code = code.replace(handlePlayTrackRegex, newHandlePlayTrack.trim());

fs.writeFileSync('src/App.tsx', code);
console.log("App patched for auto-play");
