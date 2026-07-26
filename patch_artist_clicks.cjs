const fs = require('fs');

// Patch Player.tsx
let playerCode = fs.readFileSync('src/components/Player.tsx', 'utf8');

playerCode = playerCode.replace(
  `const artistName = getArtistName(currentTrack.artist);`,
  `const artistName = getArtistName(currentTrack.artist);\n  const artistId = Array.isArray(currentTrack.artist) ? currentTrack.artist[0]?.artistId : currentTrack.artist?.artistId;`
);

playerCode = playerCode.replace(
  `<span className="">{artistName || 'Unknown Artist'}</span>`,
  `<span className="hover:underline cursor-pointer hover:text-[var(--text-primary)] transition-colors" onClick={(e) => { e.stopPropagation(); if (onArtistClick && artistId) { setIsNowPlayingOpen(false); onArtistClick(artistId); } }}>{artistName || 'Unknown Artist'}</span>`
);

fs.writeFileSync('src/components/Player.tsx', playerCode);

// Patch TrackList.tsx
let trackListCode = fs.readFileSync('src/components/TrackList.tsx', 'utf8');

if (!trackListCode.includes('onArtistClick')) {
  trackListCode = trackListCode.replace(
    `onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;`,
    `onRemoveFromPlaylist?: (track: YTSong, playlistId: string) => void;\n  onArtistClick?: (id: string) => void;`
  );
  
  trackListCode = trackListCode.replace(
    `onCreatePlaylistWithTrack,`,
    `onCreatePlaylistWithTrack,\n  onArtistClick,`
  );

  trackListCode = trackListCode.replace(
    `<p className="text-[var(--text-secondary)] text-xs truncate mt-1">`,
    `<p className="text-[var(--text-secondary)] text-xs truncate mt-1">`
  );
  
  trackListCode = trackListCode.replace(
    `{getArtistName(track.artist)}`,
    `<span className="hover:underline cursor-pointer hover:text-[var(--text-primary)] transition-colors" onClick={(e) => { e.stopPropagation(); const aId = Array.isArray(track.artist) ? track.artist[0]?.artistId : track.artist?.artistId; if (onArtistClick && aId) onArtistClick(aId); }}>{getArtistName(track.artist)}</span>`
  );
  fs.writeFileSync('src/components/TrackList.tsx', trackListCode);
}
