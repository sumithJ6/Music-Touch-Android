const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /<QueueList([^>]*?)queue=\{queue\}/g;
code = code.replace(regex, `<QueueList$1queue={queue}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                       setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));
                       showToast("Added to playlist");
                     }}
                     onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}`);

fs.writeFileSync('src/App.tsx', code);
