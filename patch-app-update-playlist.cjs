const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const updatePlaylistFunction = `
  const handleUpdatePlaylist = (playlistId: string, updates: Partial<YTPlaylist>) => {
    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        return { ...p, ...updates };
      }
      return p;
    }));
  };
`;

if (!code.includes('handleUpdatePlaylist')) {
  // Insert it before handleAddToPlaylist
  code = code.replace(
    'const handleAddToPlaylist =',
    updatePlaylistFunction + '\n  const handleAddToPlaylist ='
  );
}

// Now we need to pass it to PlaylistsView
code = code.replace(
  /onDeletePlaylist=\{handleDeletePlaylist\}/g,
  "onDeletePlaylist={handleDeletePlaylist}\n          onUpdatePlaylist={handleUpdatePlaylist}"
);

fs.writeFileSync('src/App.tsx', code);
