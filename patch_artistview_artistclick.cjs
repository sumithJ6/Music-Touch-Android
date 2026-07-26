const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf8');

code = code.replace(
  `onAlbumClick }: any) {`,
  `onAlbumClick, onArtistClick }: any) {`
);

code = code.replace(
  /<TrackList /g,
  `<TrackList onArtistClick={onArtistClick} `
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
