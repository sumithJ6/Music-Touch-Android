const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex1 = /                     playlists=\{playlists\}\n                     onAddToPlaylist=\{\(t, pId\) \=\> \{\n                        setPlaylists\(prev \=\> prev\.map\(p \=\> \{\n                          if \(p\.id \=\=\= pId\) return \{ \.\.\.p, songs: \[\.\.\.p\.songs, t\] \};\n                          return p;\n                        \}\)\);\n                        showToast\("Added to playlist"\);\n                     \}\}\n                     onCreatePlaylistWithTrack=\{handleCreatePlaylistWithTrack\}/g;

code = code.replace(regex1, "");
fs.writeFileSync('src/App.tsx', code);
