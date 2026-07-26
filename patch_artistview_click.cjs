const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf8');

code = code.replace(
  /onClick=\{\(\) => onAlbumClick && onAlbumClick\(album\.albumId \|\| album\.playlistId\)\}/g,
  `onClick={() => onAlbumClick && onAlbumClick(album.albumId || album.playlistId, album.title || album.name, artist?.name)}`
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
