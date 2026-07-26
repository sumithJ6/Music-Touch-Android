const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `<AlbumView id={selectedAlbumId}`,
  `<AlbumView id={selectedAlbumId} title={selectedAlbumTitle} artist={selectedAlbumArtist}`
);

fs.writeFileSync('src/App.tsx', code);
