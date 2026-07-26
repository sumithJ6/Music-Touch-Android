const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// The block is:
// <ArtistView
// id={selectedArtistId}
// ...
// onAddToPlaylist={handleAddToPlaylist}
//   onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
// />
// ) : viewMode === 'settings' ? (

const re = /<ArtistView[\s\S]*?onCreatePlaylistWithTrack=\{handleCreatePlaylistWithTrack\}[\s\S]*?\/>/;
code = code.replace(re, (match) => {
  return match.replace(/\/>$/, "  onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}\n/>");
});

fs.writeFileSync('src/App.tsx', code);
