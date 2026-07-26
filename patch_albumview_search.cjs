const fs = require('fs');
let code = fs.readFileSync('src/components/AlbumView.tsx', 'utf8');

code = code.replace(
  `export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, onArtistClick }: any) {`,
  `export function AlbumView({ id, title, artist, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, onArtistClick, onSearch }: any) {`
);

code = code.replace(
  `fetch(\`/api/album/\${id}?title=\${encodeURIComponent(title || '')}&artist=\${encodeURIComponent(artist || '')}\`)
      .then(res => res.json())
      .then(data => {
        setAlbum(data);
        setLoading(false);
      });`,
  `fetch(\`/api/album/\${id}?title=\${encodeURIComponent(title || '')}&artist=\${encodeURIComponent(artist || '')}\`)
      .then(res => res.json())
      .then(data => {
        if (!data || data.error || !data.songs || data.songs.length === 0) {
           if (onSearch && (title || (data && data.name))) {
              onSearch(\`\${title || data.name} \${artist || ''}\`.trim());
              return;
           }
        }
        setAlbum(data);
        setLoading(false);
      })
      .catch(err => {
         console.error('Album fetch error:', err);
         if (onSearch && title) {
            onSearch(\`\${title} \${artist || ''}\`.trim());
         } else {
            setLoading(false);
         }
      });`
);

fs.writeFileSync('src/components/AlbumView.tsx', code);

let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(
  /<AlbumView id=\{selectedAlbumId\}/g,
  `<AlbumView id={selectedAlbumId} onSearch={handleSearch}`
);
fs.writeFileSync('src/App.tsx', appCode);

