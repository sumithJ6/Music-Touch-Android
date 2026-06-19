const fs = require('fs');
let file = fs.readFileSync('src/App.tsx', 'utf8');

const insertStr = `  const handleCreatePlaylistWithTracks = (name: string, description: string | undefined, tracks: YTSong[]) => {
    const newPlaylist: YTPlaylist = {
      id: \`local_\${Date.now()}\`,
      name,
      description: description || 'No description provided.',
      songs: tracks,
      createdAt: Date.now(),
      isLocal: true,
    };
    setPlaylists(prev => [newPlaylist, ...prev]);
  };

`;

file = file.replace(
  'const handleCreatePlaylist = (name: string, description?: string) => {',
  insertStr + '  const handleCreatePlaylist = (name: string, description?: string) => {'
);

file = file.replace(
  'onCreatePlaylist={handleCreatePlaylist}',
  'onCreatePlaylist={handleCreatePlaylist}\n          onCreatePlaylistWithTracks={handleCreatePlaylistWithTracks}'
);

fs.writeFileSync('src/App.tsx', file);
