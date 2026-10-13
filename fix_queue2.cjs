const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /                     onRemove=\{\(i\) \=\> setQueue\(prev \=\> prev.filter\(\(\_, idx\) \=\> idx \!\=\= i\)\)\}\n                     playlists=\{playlists\}\n                     onAddToPlaylist=\{\(t, pId\) \=\> \{\n                        setPlaylists\(prev \=\> prev.map\(p \=\> \{\n                          if \(p.id \=\=\= pId\) return \{ \.\.\.p, songs: \[\.\.\.p.songs, t\] \};\n                          return p;\n                        \}\)\);\n                        showToast\("Added to playlist"\);\n                     \}\}/g;

code = code.replace(regex, "                     onRemove={(i) => setQueue(prev => prev.filter((_, idx) => idx !== i))}");

fs.writeFileSync('src/App.tsx', code);
