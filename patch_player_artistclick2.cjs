const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  /interface PlayerProps \{/g,
  `interface PlayerProps {\n  onArtistClick?: (id: string) => void;`
);

code = code.replace(
  /export function Player\(\{\s*currentTrack,/g,
  `export function Player({ \n  currentTrack,\n  onArtistClick,`
);

code = code.replace(
  /<div className="text-\[10px\] md:text-sm text-zinc-400 font-medium truncate">\{currentTrack\.artist\.name\}<\/div>/g,
  `<div className="text-[10px] md:text-sm text-zinc-400 font-medium truncate hover:underline cursor-pointer transition-colors hover:text-white" onClick={(e) => { e.stopPropagation(); if (onArtistClick && currentTrack.artist.artistId) { setIsNowPlayingOpen(false); onArtistClick(currentTrack.artist.artistId); } }}>{currentTrack.artist.name}</div>`
);

fs.writeFileSync('src/components/Player.tsx', code);
