const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `onAddToPlaylist={handleAddToPlaylist}\n            onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n          />`,
  `onAddToPlaylist={handleAddToPlaylist}\n            onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n            onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}\n          />`
);

fs.writeFileSync('src/App.tsx', code);
