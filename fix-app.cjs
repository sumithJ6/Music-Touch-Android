const fs = require('fs');
let file = fs.readFileSync('src/App.tsx', 'utf8');

file = file.replace(
  '          onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}\n          onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}',
  '          onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}'
);

fs.writeFileSync('src/App.tsx', file);
