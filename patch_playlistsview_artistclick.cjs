const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

code = code.replace(
  `onAlbumClick,`,
  `onAlbumClick,\n  onArtistClick,`
);

code = code.replace(
  `<TrackList`,
  `<TrackList onArtistClick={onArtistClick}`
);

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
