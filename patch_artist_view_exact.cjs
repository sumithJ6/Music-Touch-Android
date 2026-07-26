const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `onAddToPlaylist={handleAddToPlaylist}\n  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n/>\n) : viewMode === 'settings'`,
  `onAddToPlaylist={handleAddToPlaylist}\n  onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n  onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}\n/>\n) : viewMode === 'settings'`
);

// We should also remove the one in QueueList to keep it clean.
code = code.replace(
  `onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n  onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}\n/>\n) : viewMode === 'history'`,
  `onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}\n/>\n) : viewMode === 'history'`
);

fs.writeFileSync('src/App.tsx', code);
