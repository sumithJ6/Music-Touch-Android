const fs = require('fs');
let code = fs.readFileSync('src/components/AlbumView.tsx', 'utf8');

code = code.replace(
  `export function AlbumView({ id, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack }: any)`,
  `export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack }: any)`
);

code = code.replace(
  `fetch('/api/album/' + id)`,
  `fetch(\`/api/album/\${id}?title=\${encodeURIComponent(title || '')}&artist=\${encodeURIComponent(artist || '')}\`)`
);

fs.writeFileSync('src/components/AlbumView.tsx', code);
