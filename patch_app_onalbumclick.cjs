const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /onAlbumClick=\{\(id\) => \{ setSelectedAlbumId\(id\); setViewMode\('album'\); \}\}/g,
  `onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}`
);

fs.writeFileSync('src/App.tsx', code);
