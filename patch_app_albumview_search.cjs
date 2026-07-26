const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<AlbumView id=\{selectedAlbumId\} onArtistClick=\{\(id\) => \{ setSelectedArtistId\(id\); setViewMode\('artist'\); \}\}/g,
  `<AlbumView id={selectedAlbumId} onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }} onSearch={(q) => { handleSearch(q); setViewMode('search'); }}`
);

fs.writeFileSync('src/App.tsx', code);
