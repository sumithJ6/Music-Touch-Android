const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<AlbumView\n/g,
  `<AlbumView\n`
);

// We need to add title={selectedAlbumTitle} artist={selectedAlbumArtist} onArtistClick={...} onSearch={...}
code = code.replace(
  /<AlbumView\n            id=\{selectedAlbumId\}\n/g,
  `<AlbumView\n            id={selectedAlbumId}\n            title={selectedAlbumTitle}\n            artist={selectedAlbumArtist}\n            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}\n            onSearch={(q) => { handleSearch(q); setViewMode('search'); }}\n`
);

fs.writeFileSync('src/App.tsx', code);
