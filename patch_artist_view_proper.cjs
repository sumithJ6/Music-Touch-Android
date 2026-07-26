const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n\n />`,
  `  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n  onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}\n />`
);

fs.writeFileSync('src/App.tsx', code);
