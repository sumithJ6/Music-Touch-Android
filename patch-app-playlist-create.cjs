const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  "onCreatePlaylist={(name) => { setPlaylists(prev => [...prev, {id: Date.now().toString(), name, songs: [], createdAt: Date.now()}]); showToast('Playlist created'); }}",
  "onCreatePlaylist={(name) => { setPlaylists(prev => [...prev, {id: 'local_' + Date.now().toString(), name, songs: [], createdAt: Date.now(), isLocal: true}]); showToast('Playlist created'); }}"
);

fs.writeFileSync('src/App.tsx', code);
console.log("Playlist create patched");
