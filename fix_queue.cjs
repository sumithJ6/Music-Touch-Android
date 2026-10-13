const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex1 = /                     playlists=\{playlists\}\n                     onAddToPlaylist=\{\(t, pId\) \=\> \{\n                       setPlaylists\(prev \=\> prev.map\(p \=\> p.id \=\=\= pId \? \{ \.\.\.p, songs: \[\.\.\.p.songs, t\] \} : p\)\);\n                       showToast\("Added to playlist"\);\n                     \}\}\n                     onCreatePlaylistWithTrack=\{handleCreatePlaylistWithTrack\}\n/g;

code = code.replace(regex1, "");

const regex2 = /<QueueList([^>]*?)queue=\{queue\}/g;
code = code.replace(regex2, "<QueueList$1queue={queue}\n                     playlists={playlists}\n                     onAddToPlaylist={(t, pId) => {\n                       setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));\n                       showToast(\"Added to playlist\");\n                     }}\n                     onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}");

fs.writeFileSync('src/App.tsx', code);
