const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Replace the placeholder we added earlier in fix-app.cjs
const searchPlayMatch = /onPlay=\{\(track, idx\) => \{\s*handlePlayTrack\(track\);\s*\}\}/;
const searchPlayRepl = `onPlay={(track, remaining) => {
                 handlePlayTrack(track);
                 if (remaining && remaining.length > 0) {
                     setQueue(remaining);
                 }
              }}`;
code = code.replace(searchPlayMatch, searchPlayRepl);

fs.writeFileSync('src/App.tsx', code);
console.log("App queue patched");
