const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

code = code.replace(
  /onClick=\{\(\) => onAlbumClick && onAlbumClick\(album\.id\)\}/g,
  `onClick={() => onAlbumClick && onAlbumClick(album.id, album.title, album.artist)}`
);

fs.writeFileSync('src/components/PlaylistsView.tsx', code);

let albumCode = fs.readFileSync('src/components/AlbumView.tsx', 'utf8');
albumCode = albumCode.replace(
  `newSaved = [...savedAlbums, { id, title: album.title || album.name, thumbnails: album.thumbnails }];`,
  `newSaved = [...savedAlbums, { id, title: album.title || album.name, artist: album.artist?.name, thumbnails: album.thumbnails }];`
);
fs.writeFileSync('src/components/AlbumView.tsx', albumCode);
