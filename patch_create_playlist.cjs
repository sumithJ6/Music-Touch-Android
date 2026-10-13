const fs = require('fs');

let code = fs.readFileSync('src/App.tsx', 'utf8');

const handleFunction = `  const handleCreatePlaylistWithTrack = (t: YTSong) => {
    const id = Date.now().toString();
    setPlaylists(prev => [...prev, { id, name: 'New Playlist', songs: [t], createdAt: Date.now() }]);
    showToast(\`Created playlist with \${t.name}\`);
  };

  const handleCreatePlaylistWithTracks = (name: string, description: string | undefined, tracks: YTSong[]) => {
    const id = Date.now().toString();
    setPlaylists(prev => [...prev, { id, name, description, songs: tracks, createdAt: Date.now() }]);
    showToast(\`Created playlist: \${name}\`);
  };
`;

code = code.replace(/const handlePlayTrack = /, handleFunction + "\n  const handlePlayTrack = ");

// Replace inline declarations with the handle
code = code.replace(/onCreatePlaylistWithTrack=\{\(t\) \=\> showToast\('Created playlist with ' \+ t\.name\)\}/g, "onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}");
code = code.replace(/onCreatePlaylistWithTrack=\{\(t\) \=\> \{\s+const id = Date\.now\(\)\.toString\(\);\s+setPlaylists\(prev \=\> \[\.\.\.prev, \{ id, name: 'New Playlist', songs: \[t\], createdAt: Date\.now\(\) \}\]\);\s+showToast\("Created playlist"\);\s+\}\}/g, "onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}");

fs.writeFileSync('src/App.tsx', code);
