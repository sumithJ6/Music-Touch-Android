const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf8');

// Change type
code = code.replace(/onPlay: \(track: YTSong, index\?: number\) => void;/, "onPlay: (track: YTSong, remaining?: YTSong[]) => void;");

// Update TrackList onPlay call
code = code.replace(/onPlay=\{onPlay\}/, "onPlay={(t, idx) => { onPlay(t, displaySongs.slice(idx + 1)); }}");

fs.writeFileSync('src/components/SearchView.tsx', code);
console.log("SearchView patched");
