const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<AlbumView\s+id=\{selectedAlbumId\}/,
  `<AlbumView\n            id={selectedAlbumId}\n            title={selectedAlbumTitle}\n            artist={selectedAlbumArtist}\n            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}\n            onSearch={(q) => { handleSearch(q); setViewMode('search'); }}`
);

fs.writeFileSync('src/App.tsx', code);
