const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

code = code.replace(
  /const handleOpenPlaylist = \(playlist: YTPlaylist\) => \{\n\s*setSelectedPlaylist\(playlist\);\n\s*setViewPlaylistsMode\('detail'\);\n\s*\};/,
  `const handleOpenPlaylist = (playlist: YTPlaylist) => {
    setSelectedPlaylist(playlist);
    setViewPlaylistsMode('detail');
    setIsEditing(false);
  };`
);

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
