const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf8');

if (!code.includes('onArtistClick')) {
  code = code.replace(
    `onAddToQueue: (track: YTSong) => void;`,
    `onAddToQueue: (track: YTSong) => void;\n  onArtistClick?: (id: string) => void;`
  );
  
  code = code.replace(
    `export function ExploreView({ history, onPlayTrack, onAddToQueue, onAlbumClick }: ExploreViewProps) {`,
    `export function ExploreView({ history, onPlayTrack, onAddToQueue, onAlbumClick, onArtistClick }: ExploreViewProps) {`
  );
  
  code = code.replace(
    /<p className="text-xs text-zinc-400 leading-tight">\{getArtistName\(track\.artist\)\}<\/p>/g,
    `<p className="text-xs text-zinc-400 leading-tight"><span className="hover:underline cursor-pointer hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); const aId = Array.isArray(track.artist) ? track.artist[0]?.artistId : track.artist?.artistId; if (onArtistClick && aId) onArtistClick(aId); }}>{getArtistName(track.artist)}</span></p>`
  );

  code = code.replace(
    /<span className="text-xs text-zinc-400 leading-tight flex items-center gap-2">\s*\{getArtistName\(track\.artist\)\}/g,
    `<span className="text-xs text-zinc-400 leading-tight flex items-center gap-2"><span className="hover:underline cursor-pointer hover:text-white transition-colors" onClick={(e) => { e.stopPropagation(); const aId = Array.isArray(track.artist) ? track.artist[0]?.artistId : track.artist?.artistId; if (onArtistClick && aId) onArtistClick(aId); }}>{getArtistName(track.artist)}</span>`
  );
  
  fs.writeFileSync('src/components/ExploreView.tsx', code);
}

// And pass it in App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(
  /<ExploreView \n            history=\{history\}\n            onPlayTrack=\{handlePlayTrack\}\n            onAddToQueue=\{handleAddToQueue\}\n            onAlbumClick/g,
  `<ExploreView \n            history={history}\n            onPlayTrack={handlePlayTrack}\n            onAddToQueue={handleAddToQueue}\n            onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}\n            onAlbumClick`
);
fs.writeFileSync('src/App.tsx', appCode);

