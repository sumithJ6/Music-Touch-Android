const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /<AlbumView id=\{selectedAlbumId\}/g,
  `<AlbumView id={selectedAlbumId} onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}`
);

code = code.replace(
  /<PlaylistsView\n/g,
  `<PlaylistsView\n            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}\n`
);

code = code.replace(
  /<ArtistView\n/g,
  `<ArtistView\n            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}\n`
);

fs.writeFileSync('src/App.tsx', code);
