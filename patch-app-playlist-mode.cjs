const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

if (!code.includes("const [viewPlaylistsMode")) {
    const insertStateAfter = "const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);";
    code = code.replace(insertStateAfter, insertStateAfter + "\n  const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');");
}

const playlistsMatch = /viewPlaylistsMode=\{'list'\}\s*setViewPlaylistsMode=\{\(\) => \{\}\}/;
code = code.replace(playlistsMatch, "viewPlaylistsMode={viewPlaylistsMode}\n               setViewPlaylistsMode={setViewPlaylistsMode}");

fs.writeFileSync('src/App.tsx', code);
console.log("Playlists mode state patched");
