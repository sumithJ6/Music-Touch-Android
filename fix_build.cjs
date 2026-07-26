const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(/onArtistClick=\{\(id\) => \{ setSelectedArtistId\(id\); setViewMode\('artist'\); \}\}\n\s*onArtistClick=\{\(id\) => \{ setSelectedArtistId\(id\); setViewMode\('artist'\); \}\}/g, `onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}`);
fs.writeFileSync('src/App.tsx', appCode);

let plCode = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');
plCode = plCode.replace(/onArtistClick,\n\s*onArtistClick,/g, `onArtistClick,`);
fs.writeFileSync('src/components/PlaylistsView.tsx', plCode);

