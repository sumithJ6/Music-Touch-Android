const fs = require('fs');
let code = fs.readFileSync('src/components/AlbumView.tsx', 'utf8');

code = code.replace(
  `export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack }: any) {`,
  `export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, onArtistClick }: any) {`
);

code = code.replace(
  `<TrackList`,
  `<TrackList onArtistClick={onArtistClick}`
);

fs.writeFileSync('src/components/AlbumView.tsx', code);
