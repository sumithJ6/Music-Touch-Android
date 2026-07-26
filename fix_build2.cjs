const fs = require('fs');
let appCode = fs.readFileSync('src/App.tsx', 'utf8');

// The replacement was probably missing newlines or something.
appCode = appCode.replace(/onArtistClick=\{\(id\) => \{ setSelectedArtistId\(id\); setViewMode\('artist'\); \}\}\s*onArtistClick=\{\(id\) => \{ setSelectedArtistId\(id\); setViewMode\('artist'\); \}\}/g, `onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}`);

// Let's just find and replace PlaylistsView section
const playlistsMatch = /<PlaylistsView[^>]+onArtistClick=[^>]+onArtistClick=[^>]+>/s.exec(appCode);
if (playlistsMatch) {
  console.log("Found duplicate in PlaylistsView");
}

fs.writeFileSync('src/App.tsx', appCode);

